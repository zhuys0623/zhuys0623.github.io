# =============================================================================
# atpg.tcl —— Synopsys TetraMAX ATPG（全扫描 stuck-at）模板
# 目标：对 scan_insert.tcl 产出的 gauge_scan 网表跑 ATPG，导出 STIL 与故障列表
# 运行环境：TetraMAX shell（需 license），本机未安装、未执行
# 调用方式（真实服务器）：
#   tmax -shell -f demos/dft/atpg.tcl -x "run_atpg" | tee atpg.log
# 说明：故障列表 CSV（sample_faults.csv）就是 `report_faults -class all` 的结果整理成
#       fault_coverage.py 能读的列，属于典型的"工具报告 -> 项目脚本"衔接件。
# =============================================================================

# ---- 1. 读网表 -------------------------------------------------------------
# 用扫描插入后的网表（含 test_se/test_si/test_so 与压缩逻辑），不要用 RTL
read_netlist out/gauge_scan/gauge_scan.v
read_netlist lib/s35bcd_stdcells.v
# 模拟宏与 OTP 阵列按黑盒处理：此时它们的输出引脚无内部结构，
# 对应故障会被 ATPG 判成"不可测"（CSV 里的 AU 类），这是设计选择不是 bug。
set_build -black_box u_otp/u_wrap/otp_array
set_build -black_box u_afe_dig/u_sigma/cap_array

# ---- 2. 建模型 + 设计规则检查（DRC）---------------------------------------
set_build -auto_black_box              ;# 未例化的空模块自动做黑盒，避免 build 失败
run_build_model gauge_scan             ;# 注意：用插入后的顶层名，不是 gauge_digital
run_drc out/gauge_scan/gauge_scan.spf  ;# 协议文件来自 scan_insert.tcl

# TetraMAX 的 DRC 会报：不可控时钟、不可观测输出、扫描链冲突。
# DRC 不通过时 `run_atpg` 只会给你一个很低的覆盖率，而不是报错——先看 DRC 报告。
report_drc -summary > out/gauge_scan/atpg_drc.rpt

# ---- 3. ATPG 设置 ----------------------------------------------------------
# abort_limit：单故障回溯上限。默认 100 已够；调到 1000 只对极少数难测故障有用，
# 但会让运行时间线性增长，量产回归里不要盲目加大。
set_atpg -abort_limit 100 -merge high
# 随机填充（random fill）能提高未测电路的可观测性，但会增加测试功耗；
# 电量计是低功耗芯片，量产 pattern 用 X-fill，不要用 random fill。
set_atpg -fill X

# ---- 4. 加故障 + 跑 ATPG ---------------------------------------------------
add_faults -all                        ;# 等价于 -model stuck（默认），全扫描
run_atpg -auto_compression             ;# 自动识别插入时的压缩结构，不需要手工指定

# 覆盖率报告：TetraMAX 打印的 "test coverage" 分母已经剔除 AU/BLOCKED/TIED，
# 和 fault_coverage.py 的口径一致；若不一致，先对齐工具版本与 `set_atpg -class` 设置。
report_faults -summary
report_faults -class all -verbose > out/gauge_scan/faults_class_all.rpt
report_gates -summary > out/gauge_scan/gates.rpt

# ---- 5. 导出交付物 ---------------------------------------------------------
# STIL 给 ATE（配合 03-test/02-cp.html 里的测试程序），WGL/Verilog 给仿真回归
write_patterns out/gauge_scan/gauge_scan.stil -format stil -replace
write_patterns out/gauge_scan/gauge_scan.wgl  -format wgl  -replace
write_patterns out/gauge_scan/gauge_scan.v    -format verilog -replace
write_faults out/gauge_scan/faults_all.txt -class all -replace

# 把 faults_class_all.rpt 用 awk/python 转成 CSV（fault_id,net,instance,pin,fault_type,class,
# detected,detect_pattern,block）后，即可用 fault_coverage.py 做二次分析。
puts "\[ATPG\] 结束：先确认 report_faults 的测试覆盖率，再决定要不要补 pattern"
