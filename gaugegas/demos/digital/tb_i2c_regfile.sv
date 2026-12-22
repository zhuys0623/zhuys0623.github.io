`timescale 1ns/1ps
// ============================================================================
// tb_i2c_regfile.sv —— I2C 从机 + 寄存器文件的自检测试台（SV，非 UVM）
//
// 用途：
//   1) 用“位敲”方式（bit-bang）在 SCL/SDA 上模拟 MCU，走完整的 SMBus 读/写字；
//   2) 把每次写更新到参考模型（model），每次读与模型比对，统计 pass/fail；
//   3) 覆盖寄存器地址、访问类型、读写宽度，输出覆盖率摘要。
//
// 运行（在本目录 demos/digital 下，需要 VCS/Xcelium，本机未安装）：
//   vcs -full64 -sverilog -timescale=1ns/1ps tb_i2c_regfile.sv \
//       i2c_slave.v gauge_regs.v -o simv && ./simv
//   xrun -64bit -sv tb_i2c_regfile.sv i2c_slave.v gauge_regs.v
//
// 说明：本机没有 iverilog/verilator，本文件未执行仿真，只做语法与结构评审。
// ============================================================================
module tb_i2c_regfile;

    // ------------------------------------------------------------------
    // 时钟/复位
    // ------------------------------------------------------------------
    reg clk = 1'b0;
    always #5 clk = ~clk;          // 100 MHz，远快于 1 MHz 的 I2C 位速率

    reg rst_n;

    // ------------------------------------------------------------------
    // I2C 总线：主机开漏（sda_master_low=1 表示拉低），总线上拉
    // ------------------------------------------------------------------
    reg  scl_master_low;
    reg  sda_master_low;
    wire sda_slave_low;
    wire scl_slave_low;
    wire scl_line_low = scl_master_low | scl_slave_low;
    wire sda_line_low = sda_master_low | sda_slave_low;
    wire scl_i = ~scl_line_low;
    wire sda_i = ~sda_line_low;

    // ------------------------------------------------------------------
    // 被测设计：I2C 从机 + 寄存器文件
    // ------------------------------------------------------------------
    wire [7:0]  reg_addr;
    wire        reg_wr;
    wire [15:0] reg_wdata;
    wire        reg_rd;
    wire [15:0] reg_rdata;

    i2c_slave #(.SLAVE_ADDR(7'h0B)) u_i2c (
        .clk      (clk),
        .rst_n    (rst_n),
        .scl_i    (scl_i),
        .sda_i    (sda_i),
        .sda_low  (sda_slave_low),
        .scl_low  (scl_slave_low),
        .reg_addr (reg_addr),
        .reg_wr   (reg_wr),
        .reg_wdata(reg_wdata),
        .reg_rd   (reg_rd),
        .reg_rdata(reg_rdata)
    );

    reg  [15:0] meas_voltage_mv;
    reg  [15:0] meas_current_ma;
    reg  [15:0] meas_temp_0k1;
    reg  [15:0] meas_soc_pct;
    reg  [15:0] meas_rm_mah;
    reg  [15:0] meas_fcc_mah;
    reg  [15:0] meas_cycle_cnt;
    reg  [15:0] meas_soh_pct;
    reg         evt_por, evt_ov, evt_uv, evt_oc, evt_ot, evt_comm_err;

    wire        gauge_en;
    wire [7:0]  trim_offset;
    wire        alert_n;
    wire        cmd_seal_pulse, cmd_reset_pulse, cmd_ship_pulse;

    gauge_regs u_regs (
        .clk             (clk),
        .rst_n           (rst_n),
        .bus_wr          (reg_wr),
        .bus_rd          (reg_rd),
        .bus_addr        (reg_addr),
        .bus_wdata       (reg_wdata),
        .bus_rdata       (reg_rdata),
        .bus_ack         (),
        .meas_voltage_mv (meas_voltage_mv),
        .meas_current_ma (meas_current_ma),
        .meas_temp_0k1   (meas_temp_0k1),
        .meas_soc_pct    (meas_soc_pct),
        .meas_rm_mah     (meas_rm_mah),
        .meas_fcc_mah    (meas_fcc_mah),
        .meas_cycle_cnt  (meas_cycle_cnt),
        .meas_soh_pct    (meas_soh_pct),
        .sleep_state     (1'b0),
        .evt_por         (evt_por),
        .evt_ov          (evt_ov),
        .evt_uv          (evt_uv),
        .evt_oc          (evt_oc),
        .evt_ot          (evt_ot),
        .evt_comm_err    (evt_comm_err),
        .gauge_en        (gauge_en),
        .trim_offset     (trim_offset),
        .alert_n         (alert_n),
        .cmd_seal_pulse  (cmd_seal_pulse),
        .cmd_reset_pulse (cmd_reset_pulse),
        .cmd_ship_pulse  (cmd_ship_pulse)
    );

    // ------------------------------------------------------------------
    // 主机侧 bit-bang 原语（半周期 500 ns → 1 MHz）
    // ------------------------------------------------------------------
    localparam int HALF = 500;
    localparam [6:0] SLAVE_ADDR_7 = 7'h0B;

    task automatic i2c_start();
        scl_master_low = 1'b0;   // 释放 SCL
        sda_master_low = 1'b0;   // 释放 SDA
        #HALF;
        sda_master_low = 1'b1;   // SCL 高时 SDA 下拉 = START
        #HALF;
        scl_master_low = 1'b1;   // SCL 拉低，进入第 1 位
        #HALF;
    endtask

    task automatic i2c_stop();
        scl_master_low = 1'b1;
        sda_master_low = 1'b1;   // 先拉低数据
        #HALF;
        scl_master_low = 1'b0;   // 释放时钟
        #HALF;
        sda_master_low = 1'b0;   // SCL 高时 SDA 上拉 = STOP
        #HALF;
    endtask

    task automatic i2c_send_bit(input bit b);
        scl_master_low = 1'b1;         // SCL 低时改数据
        sda_master_low = ~b;           // 主机开漏：0 → 拉低
        #HALF;
        scl_master_low = 1'b0;         // SCL 高，从机采样
        #HALF;
    endtask

    task automatic i2c_send_byte(input [7:0] b);
        for (int i = 7; i >= 0; i--)
            i2c_send_bit(b[i]);
        i2c_send_bit(1'b0);            // 第 9 位：主机拉低 = ACK
    endtask

    task automatic i2c_read_bit(output bit b);
        scl_master_low = 1'b1;         // SCL 低：释放 SDA，从机换数据
        sda_master_low = 1'b0;
        #HALF;
        scl_master_low = 1'b0;         // SCL 高：主机采样
        #HALF;
        b = ~sda_line_low;
    endtask

    task automatic i2c_read_byte(output [7:0] b, input bit ack);
        for (int i = 7; i >= 0; i--)
            i2c_read_bit(b[i]);
        // 第 9 位：ack=1 → 主机拉低（ACK）；ack=0 → 释放（NACK）
        i2c_send_bit(ack ? 1'b0 : 1'b1);
    endtask

    // SMBus 写字：地址 ← cmd 字节，随后低字节、高字节
    task automatic i2c_write_word(input [7:0] addr, input [15:0] data);
        i2c_start();
        i2c_send_byte({SLAVE_ADDR_7, 1'b0});
        i2c_send_byte(addr);
        i2c_send_byte(data[7:0]);
        i2c_send_byte(data[15:8]);
        i2c_stop();
    endtask

    // SMBus 读字：先写命令，再重复 START 读两字节
    task automatic i2c_read_word(input [7:0] addr, output [15:0] data);
        bit [7:0] lo, hi;
        i2c_start();
        i2c_send_byte({SLAVE_ADDR_7, 1'b0});
        i2c_send_byte(addr);
        i2c_start();                        // 重复 START
        i2c_send_byte({SLAVE_ADDR_7, 1'b1});
        i2c_read_byte(lo, 1'b1);            // 主机 ACK
        i2c_read_byte(hi, 1'b0);            // 主机 NACK
        i2c_stop();
        data = {hi, lo};
    endtask

    // ------------------------------------------------------------------
    // 参考模型与检查
    // ------------------------------------------------------------------
    reg [15:0] model [0:255];
    int pass_cnt = 0;
    int fail_cnt = 0;

    task automatic init_model();
        foreach (model[i]) model[i] = 16'h0000;
        model[8'h00] = 16'h0000;   // CONTROL
        model[8'h16] = 16'h0000;   // PROTECT_CFG
        model[8'h18] = 16'h1130;   // OV_THRESH
        model[8'h1A] = 16'h0AF0;   // UV_THRESH
        model[8'h1C] = 16'h1388;   // OC_THRESH
        model[8'h1E] = 16'hFFFF;   // ALERT_MASK，复位全屏蔽
        model[8'h2A] = 16'h0080;   // TRIM_OFFSET
    endtask

    task automatic check(input string name, input [15:0] got, input [15:0] exp);
        if (got === exp) begin
            pass_cnt++;
            $display("  [PASS] %-28s rd=0x%04h", name, got);
        end else begin
            fail_cnt++;
            $display("  [FAIL] %-28s rd=0x%04h exp=0x%04h", name, got, exp);
        end
    endtask

    // 读一个寄存器并与模型（rw）或期望值（ro/w1c）比对
    task automatic check_read(input string name, input [7:0] addr,
                              input [15:0] exp);
        reg [15:0] rd;
        i2c_read_word(addr, rd);
        check(name, rd, exp);
    endtask

    // 写后回读：更新模型并比对
    task automatic write_and_check(input string name, input [7:0] addr,
                                   input [15:0] data);
        reg [15:0] rd;
        i2c_write_word(addr, data);
        model[addr] = data;
        i2c_read_word(addr, rd);
        check(name, rd, data);
    endtask

    // ------------------------------------------------------------------
    // 覆盖率：地址覆盖 + 访问类型覆盖（合并进回归时按合并后的覆盖率看）
    // ------------------------------------------------------------------
    covergroup cg_bus @(posedge clk);
        cp_addr: coverpoint reg_addr {
            bins control   = {8'h00};
            bins status    = {8'h02};
            bins protect   = {8'h16, 8'h18, 8'h1A, 8'h1C};
            bins alert     = {8'h1E, 8'h20};
            bins info      = {8'h24, 8'h26, 8'h28};
            bins meas      = {8'h06, 8'h08, 8'h0A, 8'h0C, 8'h0E, 8'h10};
        }
        cp_kind: coverpoint {reg_wr, reg_rd} {
            bins wr = {2'b10};
            bins rd = {2'b01};
        }
        cross cp_addr, cp_kind;
    endgroup

    cg_bus cg = new();

    // ------------------------------------------------------------------
    // 激励
    // ------------------------------------------------------------------
    initial begin
        rst_n = 1'b0;
        scl_master_low = 1'b1;
        sda_master_low = 1'b0;
        meas_voltage_mv = 16'd3700;
        meas_current_ma = 16'd500;
        meas_temp_0k1   = 16'd2980;
        meas_soc_pct    = 16'd55;
        meas_rm_mah     = 16'd1200;
        meas_fcc_mah    = 16'd2200;
        meas_cycle_cnt  = 16'd17;
        meas_soh_pct    = 16'd96;
        {evt_por, evt_ov, evt_uv, evt_oc, evt_ot, evt_comm_err} = 6'b000000;
        repeat (10) @(posedge clk);
        rst_n = 1'b1;
        repeat (10) @(posedge clk);
        init_model();

        $display("\n=== tb_i2c_regfile: SMBus 读写与寄存器语义 ===");

        // 1) 复位值：器件标识与默认阈值
        check_read("DEVICE_TYPE",       8'h24, 16'h5610);
        check_read("FW_VERSION",        8'h26, 16'h0102);
        check_read("HW_VERSION",        8'h28, 16'h0003);
        check_read("CONTROL",           8'h00, 16'h0000);
        check_read("ALERT_MASK",        8'h1E, 16'hFFFF);
        check_read("OV_THRESH 默认",    8'h18, 16'h1130);

        // 2) 可写寄存器回读
        write_and_check("CONTROL 使能",     8'h00, 16'h0013);
        write_and_check("OV_THRESH 改写",   8'h18, 16'h1500);
        write_and_check("ALERT_MASK 解除",  8'h1E, 16'hFFF0);
        write_and_check("TRIM_OFFSET",      8'h2A, 16'h0088);

        // 3) 只读寄存器：写不进去
        i2c_write_word(8'h06, 16'hDEAD);
        check_read("VOLTAGE 仍为采样值", 8'h06, meas_voltage_mv);
        check_read("CURRENT 仍为采样值", 8'h08, meas_current_ma);

        // 4) 保护比较：电压 > OV_THRESH 且 OV_EN=1 → STATUS[1] 置位
        write_and_check("PROTECT_CFG 开 OV", 8'h16, 16'h0001);
        meas_voltage_mv = 16'h1600;          // 高于 0x1500
        repeat (4) @(posedge clk);
        check_read("STATUS OV 置位", 8'h02, 16'h0002);

        // 5) W1C：先把电压降回阈值以下，避免比较器又把标志置起来
        meas_voltage_mv = 16'd3700;
        repeat (2) @(posedge clk);
        i2c_write_word(8'h02, 16'h0002);
        check_read("STATUS W1C 清零", 8'h02, 16'h0000);

        // 6) 事件脉冲：evt_ot 置位 OT，再次 W1C
        evt_ot = 1'b1;
        @(posedge clk);
        evt_ot = 1'b0;
        repeat (2) @(posedge clk);
        check_read("STATUS OT 置位", 8'h02, 16'h0010);
        i2c_write_word(8'h02, 16'h0010);
        check_read("STATUS OT 清位", 8'h02, 16'h0000);

        // 7) WO 寄存器：读回 0
        check_read("COMMAND 读回 0", 8'h22, 16'h0000);

        // 8) ALERT：解除屏蔽并置 OV 后 alert_n 拉低
        write_and_check("ALERT_MASK 开 OV", 8'h1E, 16'hFFFE);
        meas_voltage_mv = 16'h1600;
        repeat (4) @(posedge clk);
        if (alert_n === 1'b0) begin
            pass_cnt++;
            $display("  [PASS] %-28s alert_n=0", "ALERT 输出");
        end else begin
            fail_cnt++;
            $display("  [FAIL] %-28s alert_n=1 exp=0", "ALERT 输出");
        end

        repeat (20) @(posedge clk);
        $display("\n=== 结果: %0d passed, %0d failed ===", pass_cnt, fail_cnt);
        $display("覆盖率（地址 × 访问类型）：%.1f%%", cg.get_coverage());
        if (fail_cnt != 0) $fatal(1, "测试失败：%0d 项不匹配", fail_cnt);
        $finish;
    end

    // 超时保护：防止协议卡死导致仿真挂住
    initial begin
        #2_000_000;
        $fatal(1, "超时：I2C 事务未在 2 ms 内完成");
    end

endmodule
