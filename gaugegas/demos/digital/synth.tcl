# =============================================================================
# synth.tcl —— 电量计数字部分的最小综合脚本（Synopsys Design Compiler）
#
# 本机没有安装 Design Compiler，本文件只做结构评审，未执行。
# 真实项目里这套脚本要进版本库、带参数、带日志归档，见 README 的“从 demo 到
# 量产脚本”一节。
#
# 运行（在 DC 的 shell 里）：
#   dc_shell -64bit -f synth.tcl | tee log/synth.log
# 或用 Makefile 封装：
#   make synth
# =============================================================================

# -----------------------------------------------------------------------------
# 0. 参数：路径按仓库布局给默认值，允许从环境变量覆盖（量产 CI 里由流水线注入）
# -----------------------------------------------------------------------------
set RTL_DIR   [expr {[info exists env(RTL_DIR)]   ? $env(RTL_DIR)   : "../digital"}]
set OUT_DIR   [expr {[info exists env(OUT_DIR)]   ? $env(OUT_DIR)   : "./out"}]
set LIB_DB    [expr {[info exists env(LIB_DB)]    ? $env(LIB_DB)    : "/pdk/tsmc40/stdcell/ss.lib"}]
set TOP       "gauge_digital_top"
set TARGET_MHZ 16

file mkdir $OUT_DIR
file mkdir ./log

# 目标库/链接库：所有时序、面积、功耗数字都来自这里，换库 = 换签核结论
set target_library $LIB_DB
set link_library   [list "*" $LIB_DB]

# 工作条件：ss 角 + 125℃ + 0.9×VDD，综合阶段先按最坏角收敛，后端再扫全角
# 工艺库名（ss_125c_0p81v 等）随 PDK 不同而不同，改库时同步改这一行
set_operating_conditions -max ss_125c_0p81v -min ff_-40c_0p99v

# -----------------------------------------------------------------------------
# 1. 读入设计：RTL 全部 .v，加上生成器产出的译码骨架（out/gauge_regs_dec.v）
# -----------------------------------------------------------------------------
set rtl_files [concat \
    [glob -nocomplain $RTL_DIR/gauge_digital_top.v] \
    [glob -nocomplain $RTL_DIR/gauge_regs.v] \
    [glob -nocomplain $RTL_DIR/i2c_slave.v] \
    [glob -nocomplain $RTL_DIR/out/gauge_regs_dec.v] \
    [glob -nocomplain $RTL_DIR/../rtl/*.v]]

if {[llength $rtl_files] == 0} {
    error "没有找到 RTL 源文件，检查 RTL_DIR=$RTL_DIR"
}
foreach f $rtl_files { puts "read_verilog $f" }
analyze -format verilog -library WORK $rtl_files
elaborate $TOP -parameters "DEVICE_TYPE=16'h5610" -architecture verilog

# 参数未定义的端口在 elaborate 阶段就会报错，这里先人为设成常量做 case analysis
set_case_analysis 0 [get_ports test_mode]

# -----------------------------------------------------------------------------
# 2. 读约束：SDC 先做语法检查再 link，避免“约束读了个寂寞”
# -----------------------------------------------------------------------------
read_sdc $RTL_DIR/gauge.sdc
check_timing -verbose > ./log/check_timing.rpt

# 时钟树与 IO 延迟的合理性检查（缺 create_clock 会导致整条路径不分析）
report_clocks  > ./log/clocks.rpt
report_clock -skew > ./log/clock_skew.rpt

# -----------------------------------------------------------------------------
# 3. link + 设计检查：未解析的库单元、黑盒、多驱动都会在这一步暴露
# -----------------------------------------------------------------------------
link
check_design > ./log/check_design.rpt

# -----------------------------------------------------------------------------
# 4. 综合：面积/时序折中，先 compile_ultra 再 increment
#    -gate_clock：门控时钟插入，低功耗必须开
#    -retime：寄存器重定时，I2C 到寄存器的组合路径较长时可以吃到收益
# -----------------------------------------------------------------------------
set_max_area 0
set_max_dynamic_power 0
compile_ultra -gate_clock -retime -timing_high_effort_script

# -----------------------------------------------------------------------------
# 5. 约束修补后增量优化（综合后立刻看时序，别等后端）
# -----------------------------------------------------------------------------
report_qor            > ./log/qor.rpt
report_timing -max_paths 20 -nworst 5 -delay max > ./log/timing_max.rpt
report_timing -max_paths 20 -nworst 5 -delay min > ./log/timing_min.rpt
report_area -hierarchy > ./log/area.rpt
report_power           > ./log/power.rpt
report_constraint -all_violators > ./log/violators.rpt

# 建立时间违例超过 5% 周期时直接 fail，防止“带病”流到后端
set wns [get_attribute [get_timing_paths -delay max -nworst 1] slack]
puts "WNS = $wns ns"
if {$wns < [expr {-0.05 * 62.5}]} {
    error "建立时间余量不足（WNS=$wns ns），拒绝写出网表"
}

# -----------------------------------------------------------------------------
# 6. 网表/约束/功耗交付：后端读 def + netlist + sdc，三方必须同版本
# -----------------------------------------------------------------------------
write -format verilog -hierarchy -output $OUT_DIR/${TOP}_syn.v
write_sdc -version 2.1 $OUT_DIR/${TOP}_syn.sdc
write_sdf $OUT_DIR/${TOP}_syn.sdf
write_parasitics -format SPEF -output $OUT_DIR/${TOP}_syn.spef
report_netlist_summary > ./log/netlist_summary.rpt

# 低功耗：UPF 在综合阶段先做一致性检查，形式检查在后端继续
if {[file exists $RTL_DIR/gauge.upf]} {
    load_upf $RTL_DIR/gauge.upf
    check_mv_design -verbose > ./log/upf_check.rpt
}

# -----------------------------------------------------------------------------
# 7. 会话与结果归档：CI 里用 save_session 方便复现，禁止只留 log 不留 session
# -----------------------------------------------------------------------------
save_session $OUT_DIR/synth_session
puts "综合完成：$OUT_DIR/${TOP}_syn.v"
exit
