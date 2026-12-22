// ============================================================================
// uvm_env.sv —— 电量计寄存器验证环境的 UVM 骨架（interface + agent + env + tests）
//
// 这个文件的定位是“可读的骨架”，不是可综合/可生产直接复用的 VIP：
//   - 只覆盖总线读写与寄存器语义，不建模模拟前端、不建模时间（tick）；
//   - 记分板用一份影子寄存器模型做参考，读数据与模型不一致即报错；
//   - 覆盖率按“地址 × 访问类型”建模，回归收敛看 covergroup，而不是行覆盖率；
//   - UVM 类不开 package，编译顺序 uvm_env.sv → sva_gauge.sv → tb_top.sv。
//
// 运行（需 VCS/Xcelium + UVM，本机未安装；见 Makefile 命令模板）：
//   make sim SIM=xrun
//   make sim SIM=vcs
// ============================================================================
`timescale 1ns/1ps

// ----------------------------------------------------------------------------
// 1. 接口：主机侧总线 + 模拟前端激励，driver/monitor 都通过 virtual interface 访问
// ----------------------------------------------------------------------------
interface gauge_if (input logic clk);
    logic        rst_n;
    logic        bus_wr;
    logic        bus_rd;
    logic [7:0]  bus_addr;
    logic [15:0] bus_wdata;
    logic [15:0] bus_rdata;
    logic [15:0] meas_voltage_mv;
    logic [15:0] meas_current_ma;
    logic [15:0] meas_temp_0k1;
    logic [15:0] meas_soc_pct;
    logic [15:0] meas_rm_mah;
    logic [15:0] meas_fcc_mah;
    logic [15:0] meas_cycle_cnt;
    logic [15:0] meas_soh_pct;
    logic        sleep_state;
    logic        evt_por;
    logic        evt_ov;
    logic        evt_uv;
    logic        evt_oc;
    logic        evt_ot;
    logic        evt_comm_err;
    logic        gauge_en;
    logic        alert_n;

    clocking drv_cb @(posedge clk);
        default input #1step output #0;
        output bus_wr, bus_rd, bus_addr, bus_wdata;
        output meas_voltage_mv, meas_current_ma, meas_temp_0k1, meas_soc_pct;
        output meas_rm_mah, meas_fcc_mah, meas_cycle_cnt, meas_soh_pct;
        output sleep_state, evt_por, evt_ov, evt_uv, evt_oc, evt_ot, evt_comm_err;
        input  bus_rdata, gauge_en, alert_n;
    endclocking

    clocking mon_cb @(posedge clk);
        default input #1step;
        input rst_n, bus_wr, bus_rd, bus_addr, bus_wdata, bus_rdata;
        input gauge_en, alert_n;
    endclocking

    modport DRV (clocking drv_cb);
    modport MON (clocking mon_cb);
endinterface

// ----------------------------------------------------------------------------
// 2. 事务：一次总线访问（读或写）
// ----------------------------------------------------------------------------
class gauge_item extends uvm_sequence_item;
    typedef enum bit { OP_WRITE = 1'b0, OP_READ = 1'b1 } op_e;

    rand op_e        op;
    rand bit [7:0]   addr;
    rand bit [15:0]  wdata;
         bit [15:0]  rdata;

    `uvm_object_utils(gauge_item)

    function new(string name = "gauge_item");
        super.new(name);
    endfunction

    function string convert2string();
        return $sformatf("%s addr=0x%02h data=0x%04h",
                         (op == OP_WRITE) ? "WR" : "RD", addr,
                         (op == OP_WRITE) ? wdata : rdata);
    endfunction
endclass

// ----------------------------------------------------------------------------
// 3. Driver：把事务翻译成总线时序（单周期读写，与 RTL 的 bus_ack 语义一致）
// ----------------------------------------------------------------------------
class gauge_driver extends uvm_driver #(gauge_item);
    `uvm_component_utils(gauge_driver)

    virtual gauge_if.DRV vif;

    function new(string name, uvm_component parent);
        super.new(name, parent);
    endfunction

    function void build_phase(uvm_phase phase);
        super.build_phase(phase);
        if (!uvm_config_db#(virtual gauge_if.DRV)::get(this, "", "vif", vif))
            `uvm_fatal("NOVIF", "driver 没有拿到 virtual interface")
    endfunction

    task run_phase(uvm_phase phase);
        vif.drv_cb.bus_wr   <= 1'b0;
        vif.drv_cb.bus_rd   <= 1'b0;
        vif.drv_cb.bus_addr <= 8'h00;
        vif.drv_cb.bus_wdata<= 16'h0000;
        forever begin
            seq_item_port.get_next_item(req);
            drive_one(req);
            seq_item_port.item_done();
        end
    endtask

    task drive_one(gauge_item tr);
        @(vif.drv_cb);
        vif.drv_cb.bus_addr <= tr.addr;
        if (tr.op == gauge_item::OP_WRITE) begin
            vif.drv_cb.bus_wr    <= 1'b1;
            vif.drv_cb.bus_wdata <= tr.wdata;
            @(vif.drv_cb);
            vif.drv_cb.bus_wr    <= 1'b0;
        end else begin
            vif.drv_cb.bus_rd    <= 1'b1;
            @(vif.drv_cb);
            tr.rdata = vif.drv_cb.bus_rdata;
            vif.drv_cb.bus_rd    <= 1'b0;
        end
        @(vif.drv_cb);
    endtask
endclass

// ----------------------------------------------------------------------------
// 4. Monitor：只看总线，把每次访问打包成事务送给记分板和覆盖率
// ----------------------------------------------------------------------------
class gauge_monitor extends uvm_monitor;
    `uvm_component_utils(gauge_monitor)

    virtual gauge_if.MON vif;
    uvm_analysis_port #(gauge_item) ap;

    function new(string name, uvm_component parent);
        super.new(name, parent);
        ap = new("ap", this);
    endfunction

    function void build_phase(uvm_phase phase);
        super.build_phase(phase);
        if (!uvm_config_db#(virtual gauge_if.MON)::get(this, "", "vif", vif))
            `uvm_fatal("NOVIF", "monitor 没有拿到 virtual interface")
    endfunction

    task run_phase(uvm_phase phase);
        gauge_item tr;
        forever begin
            @(vif.mon_cb);
            if (!vif.mon_cb.rst_n) continue;
            if (vif.mon_cb.bus_wr) begin
                tr = gauge_item::type_id::create("tr");
                tr.op    = gauge_item::OP_WRITE;
                tr.addr  = vif.mon_cb.bus_addr;
                tr.wdata = vif.mon_cb.bus_wdata;
                ap.write(tr);
            end else if (vif.mon_cb.bus_rd) begin
                tr = gauge_item::type_id::create("tr");
                tr.op    = gauge_item::OP_READ;
                tr.addr  = vif.mon_cb.bus_addr;
                tr.rdata = vif.mon_cb.bus_rdata;
                ap.write(tr);
            end
        end
    endtask
endclass

// ----------------------------------------------------------------------------
// 5. 记分板：影子寄存器模型 + 读比对（self-checking 的核心）
// ----------------------------------------------------------------------------
class gauge_scoreboard extends uvm_scoreboard;
    `uvm_component_utils(gauge_scoreboard)

    uvm_analysis_imp #(gauge_item, gauge_scoreboard) imp;

    bit [15:0] mem[bit [7:0]];
    int        n_wr, n_rd, n_err;

    function new(string name, uvm_component parent);
        super.new(name, parent);
        imp = new("imp", this);
    endfunction

    function void build_phase(uvm_phase phase);
        super.build_phase(phase);
        reset_model();
    endfunction

    // 与 regmap.csv 一致的复位值（典型值，以 datasheet 为准）
    function void reset_model();
        mem.delete();
        mem[8'h00] = 16'h0000;  // CONTROL
        mem[8'h02] = 16'h0000;  // STATUS
        mem[8'h04] = 16'h0000;  // FLAGS
        mem[8'h06] = 16'h0000;  // VOLTAGE
        mem[8'h08] = 16'h0000;  // CURRENT
        mem[8'h0A] = 16'h0000;  // TEMPERATURE
        mem[8'h0C] = 16'h0000;  // SOC
        mem[8'h0E] = 16'h0000;  // REM_CAP
        mem[8'h10] = 16'h0000;  // FULL_CAP
        mem[8'h12] = 16'h0000;  // CYCLE_CNT
        mem[8'h14] = 16'h0000;  // SOH
        mem[8'h16] = 16'h0000;  // PROTECT_CFG
        mem[8'h18] = 16'h1130;  // OV_THRESH
        mem[8'h1A] = 16'h0AF0;  // UV_THRESH
        mem[8'h1C] = 16'h1388;  // OC_THRESH
        mem[8'h1E] = 16'hFFFF;  // ALERT_MASK
        mem[8'h20] = 16'h0000;  // ALERT_STATUS
        mem[8'h24] = 16'h5610;  // DEVICE_TYPE
        mem[8'h26] = 16'h0102;  // FW_VERSION
        mem[8'h28] = 16'h0003;  // HW_VERSION
        mem[8'h2A] = 16'h0080;  // TRIM_OFFSET（8 位，读回零扩展）
        // 0x22 COMMAND 为 WO，不建模存储
    endfunction

    function bit [15:0] access_of(bit [7:0] a);
        case (a)
            8'h00, 8'h04, 8'h06, 8'h08, 8'h0A, 8'h0C, 8'h0E, 8'h10,
            8'h12, 8'h14, 8'h16, 8'h18, 8'h1A, 8'h1C, 8'h1E, 8'h2A: return 16'h0000; // rw
            8'h02, 8'h20: return 16'h0001;                                          // w1c
            8'h22:        return 16'h0002;                                          // wo
            default:      return 16'h0003;                                          // ro
        endcase
    endfunction

    function bit [15:0] width_mask(bit [7:0] a);
        return (a == 8'h2A) ? 16'h00FF : 16'hFFFF;
    endfunction

    function void write(gauge_item tr);
        if (tr.op == gauge_item::OP_WRITE) begin
            n_wr++;
            case (access_of(tr.addr))
                16'h0000: mem[tr.addr] = tr.wdata & width_mask(tr.addr); // rw
                16'h0001: mem[tr.addr] = mem[tr.addr] & ~tr.wdata;      // w1c
                16'h0002: ;                                              // wo 不可读
                default:  ;                                              // ro 忽略写
            endcase
        end else begin
            bit [15:0] expected, actual;
            n_rd++;
            expected = (access_of(tr.addr) == 16'h0002) ? 16'h0000 : mem[tr.addr];
            if (tr.addr == 8'h2A) expected = {8'h00, mem[tr.addr][7:0]};
            if (mem.exists(tr.addr) == 0) expected = 16'h0000;          // 未映射读 0
            actual = tr.rdata;
            if (actual !== expected) begin
                n_err++;
                `uvm_error("SB_MISMATCH",
                    $sformatf("读 %s 期望 0x%04h 实际 0x%04h", tr.convert2string(), expected, actual))
            end
        end
    endfunction

    function void check_phase(uvm_phase phase);
        if (n_err != 0)
            `uvm_error("SB_SUMMARY", $sformatf("共 %0d 次读比对错误（写 %0d 次 / 读 %0d 次）", n_err, n_wr, n_rd))
        else
            `uvm_info("SB_SUMMARY", $sformatf("记分板零错误（写 %0d 次 / 读 %0d 次）", n_wr, n_rd), UVM_LOW)
    endfunction
endclass

// ----------------------------------------------------------------------------
// 6. 覆盖率：地址 × 访问类型 + W1C/命令/保护阈值等关键场景
// ----------------------------------------------------------------------------
class gauge_coverage extends uvm_subscriber #(gauge_item);
    `uvm_component_utils(gauge_coverage)

    gauge_item cur;
    covergroup cg_bus;
        option.per_instance = 1;
        cp_addr: coverpoint cur.addr {
            bins b_control = {8'h00}; bins b_status = {8'h02};
            bins b_flags   = {8'h04}; bins b_meas[]  = {8'h06,8'h08,8'h0A,8'h0C,8'h0E,8'h10,8'h12,8'h14};
            bins b_prot[]  = {8'h16,8'h18,8'h1A,8'h1C,8'h1E,8'h20};
            bins b_cmd     = {8'h22}; bins b_id[]    = {8'h24,8'h26,8'h28,8'h2A};
            bins b_unmapped = default;
        }
        cp_op: coverpoint cur.op {
            bins b_write = {gauge_item::OP_WRITE};
            bins b_read  = {gauge_item::OP_READ};
        }
        cp_addr_x_op: cross cp_addr, cp_op;
    endgroup

    function new(string name, uvm_component parent);
        super.new(name, parent);
        cg_bus = new();
    endfunction

    function void write(gauge_item t);
        cur = t;
        cg_bus.sample();
    endfunction

    function void report_phase(uvm_phase phase);
        `uvm_info("COV", $sformatf("cg_bus 覆盖率 = %.1f%%", cg_bus.get_coverage()), UVM_LOW)
    endfunction
endclass

// ----------------------------------------------------------------------------
// 7. Agent / Env
// ----------------------------------------------------------------------------
class gauge_agent extends uvm_agent;
    `uvm_component_utils(gauge_agent)

    gauge_driver                      drv;
    gauge_monitor                     mon;
    uvm_sequencer #(gauge_item)       sqr;

    function new(string name, uvm_component parent);
        super.new(name, parent);
    endfunction

    function void build_phase(uvm_phase phase);
        super.build_phase(phase);
        mon = gauge_monitor::type_id::create("mon", this);
        if (get_is_active() == UVM_ACTIVE) begin
            drv = gauge_driver::type_id::create("drv", this);
            sqr = uvm_sequencer#(gauge_item)::type_id::create("sqr", this);
        end
    endfunction

    function void connect_phase(uvm_phase phase);
        if (get_is_active() == UVM_ACTIVE)
            drv.seq_item_port.connect(sqr.seq_item_export);
    endfunction
endclass

class gauge_env extends uvm_env;
    `uvm_component_utils(gauge_env)

    gauge_agent      agent;
    gauge_scoreboard sb;
    gauge_coverage   cov;

    function new(string name, uvm_component parent);
        super.new(name, parent);
    endfunction

    function void build_phase(uvm_phase phase);
        super.build_phase(phase);
        agent = gauge_agent::type_id::create("agent", this);
        sb    = gauge_scoreboard::type_id::create("sb", this);
        cov   = gauge_coverage::type_id::create("cov", this);
        // vif 由测试在 start_of_simulation 前用 config_db 通配符下发，driver/monitor 各自 get
    endfunction

    function void connect_phase(uvm_phase phase);
        agent.mon.ap.connect(sb.imp);
        agent.mon.ap.connect(cov.analysis_export);
    endfunction
endclass

// ----------------------------------------------------------------------------
// 8. Sequences：冒烟 / 全寄存器遍历 / 随机压测
// ----------------------------------------------------------------------------
class gauge_base_seq extends uvm_sequence #(gauge_item);
    `uvm_object_utils(gauge_base_seq)

    function new(string name = "gauge_base_seq");
        super.new(name);
    endfunction

    task rd(bit [7:0] a);
        gauge_item tr = gauge_item::type_id::create("tr");
        start_item(tr);
        tr.op = gauge_item::OP_READ; tr.addr = a;
        finish_item(tr);
    endtask

    task wr(bit [7:0] a, bit [15:0] d);
        gauge_item tr = gauge_item::type_id::create("tr");
        start_item(tr);
        tr.op = gauge_item::OP_WRITE; tr.addr = a; tr.wdata = d;
        finish_item(tr);
    endtask
endclass

class gauge_smoke_seq extends gauge_base_seq;
    `uvm_object_utils(gauge_smoke_seq)
    function new(string name = "gauge_smoke_seq"); super.new(name); endfunction

    task body();
        rd(8'h24);                          // DEVICE_TYPE 应为 0x5610
        rd(8'h26);                          // FW_VERSION
        wr(8'h00, 16'h0011);                // GAUGE_EN + ALERT_EN（告警通路必须一直开着）
        rd(8'h00);
        wr(8'h02, 16'h001F);                // W1C 全清
        rd(8'h02);
    endtask
endclass

class gauge_reg_seq extends gauge_base_seq;
    `uvm_object_utils(gauge_reg_seq)
    function new(string name = "gauge_reg_seq"); super.new(name); endfunction

    task body();
        bit [7:0] addrs[$] = '{8'h06,8'h08,8'h0A,8'h0C,8'h0E,8'h10,8'h12,8'h14,
                              8'h16,8'h18,8'h1A,8'h1C,8'h1E,8'h20,8'h2A};
        foreach (addrs[i]) rd(addrs[i]);
        wr(8'h18, 16'h1200); rd(8'h18);
        wr(8'h0E, 16'h04D2); rd(8'h0E);
        wr(8'h2A, 16'h00C8); rd(8'h2A);
        wr(8'h24, 16'hDEAD); rd(8'h24);     // RO 写忽略，读回应仍为 0x5610
    endtask
endclass

class gauge_stress_seq extends gauge_base_seq;
    `uvm_object_utils(gauge_stress_seq)
    function new(string name = "gauge_stress_seq"); super.new(name); endfunction

    task body();
        bit [7:0]  a;
        bit [15:0] d;
        repeat (300) begin
            if ($urandom_range(0, 1)) begin
                a = $urandom_range(0, 8'h2A) & ~8'h01;   // 只打对齐地址
                d = $urandom;
                wr(a, d);
            end else begin
                a = $urandom_range(0, 8'h2A) & ~8'h01;
                rd(a);
            end
        end
    endtask
endclass

// ----------------------------------------------------------------------------
// 9. Tests：base 负责起环境与超时，子类只换 sequence
// ----------------------------------------------------------------------------
class gauge_base_test extends uvm_test;
    `uvm_component_utils(gauge_base_test)

    gauge_env env;

    function new(string name, uvm_component parent);
        super.new(name, parent);
    endfunction

    function void build_phase(uvm_phase phase);
        super.build_phase(phase);
        env = gauge_env::type_id::create("env", this);
    endfunction

    task run_phase(uvm_phase phase);
        gauge_base_seq seq;
        phase.raise_objection(this);
        seq = gauge_base_seq::type_id::create("seq");
        seq.start(env.agent.sqr);
        #(40us);
        phase.drop_objection(this);
    endtask
endclass

class gauge_smoke_test extends gauge_base_test;
    `uvm_component_utils(gauge_smoke_test)
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    task run_phase(uvm_phase phase);
        gauge_smoke_seq seq;
        phase.raise_objection(this);
        seq = gauge_smoke_seq::type_id::create("seq");
        seq.start(env.agent.sqr);
        #(40us);
        phase.drop_objection(this);
    endtask
endclass

class gauge_reg_test extends gauge_base_test;
    `uvm_component_utils(gauge_reg_test)
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    task run_phase(uvm_phase phase);
        gauge_reg_seq seq;
        phase.raise_objection(this);
        seq = gauge_reg_seq::type_id::create("seq");
        seq.start(env.agent.sqr);
        #(40us);
        phase.drop_objection(this);
    endtask
endclass

class gauge_stress_test extends gauge_base_test;
    `uvm_component_utils(gauge_stress_test)
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    task run_phase(uvm_phase phase);
        gauge_stress_seq seq;
        phase.raise_objection(this);
        seq = gauge_stress_seq::type_id::create("seq");
        seq.start(env.agent.sqr);
        #(40us);
        phase.drop_objection(this);
    endtask
endclass
