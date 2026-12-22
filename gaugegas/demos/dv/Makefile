# ============================================================================
# demos/dv/Makefile —— 验证 Lab 的编译 / 仿真 / 回归 / 覆盖率入口
#
# 本机（Windows + MSYS2，Python 3.14.3）只装了 Python，没有 VCS / Xcelium：
#   make regress / regress-base / list / clean   本机可跑，靠 Python 行为模型
#   make sim / cov / lint                        需要公司内网 EDA 机器，本机必然报找不到命令
# 本机没有任何一行 SV/UVM 被真正编译或仿真过，所以这里不提供任何仿真输出。
#
# 常用：
#   make help
#   make regress                      # 全量 18 条用例 × 3 轮（默认，可跑）
#   make regress-base                 # 只跑 testplan v1 的 15 条（演示覆盖率空洞）
#   make regress-waive                # 带 3 条 waive 的门禁放行演示（exit 0）
#   make list                         # 只打印回归列表，不执行
#   make sim SIM=xrun TEST=gauge_reg_test SEED=20260501
#   make cov                          # 合并覆盖率并出报告（需 EDA）
# ============================================================================

PYTHON      ?= python
CSV         ?= testlist.csv
STAGE       ?= all
ROUNDS      ?= 3
SEED        ?= 20260501
SIM         ?= xrun
TEST        ?= gauge_smoke_test
UVM_HOME    ?= $(UVM_HOME)
VERBOSITY   ?= UVM_LOW
RTL_DIR     ?= ../digital
BUILD       ?= build
COV_DIR     ?= cov_work

# 编译顺序：接口/环境 → 断言集 → 顶层（顶层实例化 sva_meas，也实例化 DUT）
TB_SRC  := uvm_env.sv sva_gauge.sv tb_top.sv
RTL_SRC := $(RTL_DIR)/gauge_regs.v
ALL_SRC := $(TB_SRC) $(RTL_SRC)

.PHONY: all help regress regress-base regress-waive list sim sim-xrun sim-vcs \
        cov cov-xrun cov-vcs lint clean

all: regress

# ----------------------------------------------------------------------------
# 0) help
# ----------------------------------------------------------------------------
help:
	@echo "GaugeGas / demos/dv —— 验证 Lab 入口"
	@echo ""
	@echo "本机可跑（纯 Python，无需 EDA）："
	@echo "  make regress       全量 18 条用例 × 3 轮，打印列表/逐轮/覆盖率/门禁"
	@echo "  make regress-base  只跑 v1 testplan 的 15 条，演示 85% 平台期与 6 个空洞"
	@echo "  make regress-waive 3 条失败带 bug 号 waive，演示门禁条件通过（exit 0）"
	@echo "  make list          只生成回归列表，不执行"
	@echo "  make clean         删除本目录生成物"
	@echo ""
	@echo "需要 VCS/Xcelium 的机器："
	@echo "  make sim SIM=xrun TEST=gauge_reg_test SEED=20260501"
	@echo "  make sim SIM=vcs  TEST=gauge_stress_test"
	@echo "  make cov SIM=xrun  合并 cov_work 并出报告"
	@echo "  make lint          用 verilator 做语法/宽度检查（可选）"

# ----------------------------------------------------------------------------
# 1) 纯 Python 回归（本机可跑，Demo 1）
# ----------------------------------------------------------------------------
regress:
	$(PYTHON) regression.py --csv $(CSV) --stage $(STAGE) --rounds $(ROUNDS) --seed $(SEED)

regress-base:
	$(PYTHON) regression.py --csv $(CSV) --stage base --rounds $(ROUNDS) --seed $(SEED)

# 三条失败都带 bug 号 waive：门禁变 PASS，但报告仍逐条列出失败事实
regress-waive:
	$(PYTHON) regression.py --csv $(CSV) --stage all --rounds $(ROUNDS) --seed $(SEED) \
	    --waive t_random_stress:GG-2401 \
	    --waive t_soc_charge_boundary:GG-2402 \
	    --waive t_i2c_timeout_busy:GG-2403

list:
	$(PYTHON) regression.py --csv $(CSV) --stage $(STAGE) --list

# ----------------------------------------------------------------------------
# 2) UVM 仿真（公司内网机器；本机没有 xrun/vcs，make sim 会失败，这是预期行为）
# ----------------------------------------------------------------------------
sim:
ifeq ($(SIM),vcs)
	$(MAKE) sim-vcs
else
	$(MAKE) sim-xrun
endif

sim-xrun:
	xrun -64bit -sv -uvm -uvmhome $(UVM_HOME) -timescale 1ns/1ps \
	     -access +rwc -covoverwrite -coverage all \
	     -svseed $(SEED) \
	     +UVM_TESTNAME=$(TEST) +UVM_VERBOSITY=$(VERBOSITY) \
	     $(ALL_SRC)

sim-vcs:
	vcs -full64 -sverilog -ntb_opts uvm-1.2 -timescale=1ns/1ps \
	    -debug_access+all -kdb -lca -cm line+cond+fsm+tgl+branch \
	    -cm_dir $(BUILD)/simv.vdb \
	    $(ALL_SRC) -o $(BUILD)/simv
	./$(BUILD)/simv +UVM_TESTNAME=$(TEST) +UVM_VERBOSITY=$(VERBOSITY) \
	    +ntb_random_seed=$(SEED)

# ----------------------------------------------------------------------------
# 3) 覆盖率合并 / 报告（.vdb 与 cov_work 都是工具私有格式，不能用脚本手工拼）
# ----------------------------------------------------------------------------
cov:
ifeq ($(SIM),vcs)
	$(MAKE) cov-vcs
else
	$(MAKE) cov-xrun
endif

cov-xrun:
	imc -load $(COV_DIR)/scope -exec "merge -overwrite -out $(COV_DIR)/merge; report -out $(BUILD)/cov_report"

cov-vcs:
	urg -dir $(BUILD)/simv.vdb -report $(BUILD)/urgReport -format both

# ----------------------------------------------------------------------------
# 4) 可选的静态检查：verilator 能抓宽度、未驱动、锁存推断这类低级错
# ----------------------------------------------------------------------------
lint:
	verilator --lint-only -Wall -Wno-fatal --timing \
	    $(RTL_SRC) tb_top.sv sva_gauge.sv 2>&1 | tee $(BUILD)/lint.log

# ----------------------------------------------------------------------------
# 5) 清理（只删生成物，不动源码与 testlist.csv）
# ----------------------------------------------------------------------------
clean:
	rm -rf $(BUILD) $(COV_DIR) xcelium.d xrun.history *.log *.vcd *.fsdb *.vpd \
	       simv simv.daidir csrc urgReport cov_report
