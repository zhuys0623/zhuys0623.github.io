`timescale 1ns/1ps
// ============================================================================
// tb_top.sv —— UVM 仿真顶层 + 电量计行为模型
//
// 结构：
//   tb_top
//     ├─ u_if    : gauge_if（接口在 uvm_env.sv 顶部定义）
//     ├─ u_model : gauge_model（库仑积分 / SOC 引擎行为模型，产生 meas_* 激励）
//     ├─ u_meas  : sva_meas（SOC 单调、库仑溢出、扩展计数一致性断言）
//     └─ dut     : gauge_regs（RTL 在 ../digital/gauge_regs.v，SVA bind 在 sva_gauge.sv）
//
// 时间压缩：真实芯片的计量 tick 是 1 s，仿真里 16 个时钟（16 MHz → 1 µs）跑一次。
// 断言只检查「相邻 tick 之间的相对关系」，不检查绝对物理时间，所以压缩不影响结论。
//
// 运行（需 VCS/Xcelium + UVM，本机未安装，不提供伪仿真结果）：
//   make sim SIM=xrun
//   make sim SIM=vcs
// ============================================================================
module tb_top;

    logic clk;
    logic rst_n;
    logic signed [15:0] cur_ma;

    // 16 MHz 系统时钟（62.5 ns 周期），与 gauge.sdc 的 clk_sys 定义一致
    initial clk = 1'b0;
    always #31.25 clk = ~clk;

    gauge_if u_if (clk);

    // ------------------------------------------------------------------
    // 电量计行为模型：电流剖面 → 库仑积分 → SOC；16 位原始累加器故意允许回绕，
    // 由 8 位扩展计数吸收进位。断言 a_cc_ext_is_high_half 检查两者永远一致，
    // 这就是「库仑计溢出」这类 bug 最便宜的抓法。
    // ------------------------------------------------------------------
    gauge_model #(
        .TICK_CYCLES  (16),
        .CAPACITY_MAH (2200)
    ) u_model (
        .clk        (clk),
        .rst_n      (rst_n),
        .cur_ma     (cur_ma),
        .tick       (),
        .soc_pct    (),
        .rm_mah     (),
        .voltage_mv (),
        .cc_raw     (),
        .cc_ext     (),
        .cc_total   (),
        .cc_ovf     (),
        .evt        ()
    );

    // 接口上的模拟前端输入全部来自模型（DUT 的 meas_* 是只读镜像）
    assign u_if.rst_n           = rst_n;
    assign u_if.meas_voltage_mv = u_model.voltage_mv;
    assign u_if.meas_current_ma = cur_ma;
    assign u_if.meas_temp_0k1   = 16'd2980;              // 25.0 ℃，0.1 K/LSB
    assign u_if.meas_soc_pct    = u_model.soc_pct;
    assign u_if.meas_rm_mah     = u_model.rm_mah;
    assign u_if.meas_fcc_mah    = 16'd2200;
    assign u_if.meas_cycle_cnt  = 16'd17;
    assign u_if.meas_soh_pct    = 16'd96;
    assign u_if.sleep_state     = 1'b0;
    assign u_if.evt_por         = 1'b0;
    assign u_if.evt_ov          = u_model.evt[0];
    assign u_if.evt_uv          = u_model.evt[1];
    assign u_if.evt_oc          = u_model.evt[2];
    assign u_if.evt_ot          = u_model.evt[3];
    assign u_if.evt_comm_err    = u_model.evt[4];

    // 模型侧断言：SOC 单调 / 步长、库仑扩展一致性、溢出粘滞
    sva_meas u_meas (
        .clk      (clk),
        .rst_n    (rst_n),
        .tick     (u_model.tick),
        .cur_ma   (cur_ma),
        .soc_pct  (u_model.soc_pct),
        .cc_raw   (u_model.cc_raw),
        .cc_ext   (u_model.cc_ext),
        .cc_total (u_model.cc_total),
        .cc_ovf   (u_model.cc_ovf)
    );

    // ------------------------------------------------------------------
    // DUT：寄存器文件 + 保护比较器 + 命令脉冲
    // ------------------------------------------------------------------
    gauge_regs #(
        .DEVICE_TYPE (16'h5610),
        .FW_VERSION  (16'h0102),
        .HW_VERSION  (16'h0003)
    ) dut (
        .clk               (clk),
        .rst_n             (rst_n),
        .bus_wr            (u_if.bus_wr),
        .bus_rd            (u_if.bus_rd),
        .bus_addr          (u_if.bus_addr),
        .bus_wdata         (u_if.bus_wdata),
        .bus_rdata         (u_if.bus_rdata),
        .bus_ack           (u_if.bus_ack),
        .meas_voltage_mv   (u_if.meas_voltage_mv),
        .meas_current_ma   (u_if.meas_current_ma),
        .meas_temp_0k1     (u_if.meas_temp_0k1),
        .meas_soc_pct      (u_if.meas_soc_pct),
        .meas_rm_mah       (u_if.meas_rm_mah),
        .meas_fcc_mah      (u_if.meas_fcc_mah),
        .meas_cycle_cnt    (u_if.meas_cycle_cnt),
        .meas_soh_pct      (u_if.meas_soh_pct),
        .sleep_state       (u_if.sleep_state),
        .evt_por           (u_if.evt_por),
        .evt_ov            (u_if.evt_ov),
        .evt_uv            (u_if.evt_uv),
        .evt_oc            (u_if.evt_oc),
        .evt_ot            (u_if.evt_ot),
        .evt_comm_err      (u_if.evt_comm_err),
        .gauge_en          (u_if.gauge_en),
        .trim_offset       (),
        .alert_n           (u_if.alert_n),
        .cmd_seal_pulse    (),
        .cmd_reset_pulse   (),
        .cmd_ship_pulse    ()
    );

    // ------------------------------------------------------------------
    // 波形与生命周期
    // ------------------------------------------------------------------
    initial begin
        $dumpfile("tb_top.vcd");
        $dumpvars(0, tb_top);
    end

    // 主机总线预置：打开 ALERT（CTRL[4]）、清屏蔽，让告警通路在仿真一开始就活着
    task automatic bus_write(input logic [7:0] addr, input logic [15:0] data);
        @(posedge clk);
        u_if.bus_wr    <= 1'b1;
        u_if.bus_addr  <= addr;
        u_if.bus_wdata <= data;
        @(posedge clk);
        u_if.bus_wr    <= 1'b0;
    endtask

    initial begin
        rst_n = 1'b0;
        u_if.bus_wr    = 1'b0;
        u_if.bus_rd    = 1'b0;
        u_if.bus_addr  = 8'h00;
        u_if.bus_wdata = 16'h0000;
        #200ns;
        rst_n = 1'b1;
        bus_write(8'h00, 16'h0010);   // ALERT_EN=1
        bus_write(8'h1E, 16'h0000);   // ALERT_MASK 全开
        // 把 virtual interface 交给 driver/monitor，然后启动 UVM
        uvm_config_db#(virtual gauge_if.DRV)::set(null, "*", "vif", u_if);
        uvm_config_db#(virtual gauge_if.MON)::set(null, "*", "vif", u_if);
        run_test();
    end

    // 看门狗：防止 sequence 卡死导致回归挂起（UVM phase timeout 之外再加一道）
    initial begin
        #500us;
        $fatal(1, "[TB] 看门狗超时：500 us 内仿真未结束");
    end

endmodule

// ============================================================================
// gauge_model —— 库仑积分 + SOC 演进的行为模型
//
//   cur_ma  ：正=充电、负=放电（与 RTL 的 meas_current_ma 符号约定一致）
//   cc_raw  ：16 位原始库仑累加器（会回绕，真实芯片里也是 16 位）
//   cc_ext  ：8 位扩展计数，每次回绕 ±1 —— 与 cc_raw 拼成 32 位连续量
//   cc_total：32 位连续累加量，单位 mA·s（演示用 LSB=1 mA·s，真实芯片小几个数量级）
//   soc_pct ：由 32 位连续量算，clamp 到 0~100，保证「充不放、放不充」的单调性
// ============================================================================
module gauge_model #(
    parameter int TICK_CYCLES    = 16,
    parameter int CAPACITY_MAH   = 2200
) (
    input  logic               clk,
    input  logic               rst_n,
    output logic signed [15:0] cur_ma,
    output logic               tick,
    output logic [15:0]        soc_pct,
    output logic [15:0]        rm_mah,
    output logic [15:0]        voltage_mv,
    output logic signed [15:0] cc_raw,
    output logic signed [7:0]  cc_ext,
    output logic signed [31:0] cc_total,
    output logic               cc_ovf,
    output logic [4:0]         evt
);
    localparam int CAP_MA_S = CAPACITY_MAH * 3600;   // 2200 mAh = 7,920,000 mA·s
    localparam int TICK_MAX = 36;                    // 一个电流剖面周期：放电/静置/充电

    int                cyc;
    int                tick_cnt;
    int                raw_i, ext_i, total_i, soc_i, volt_i;
    logic signed [15:0] cur_n;

    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            cyc        <= 0;
            tick_cnt   <= 0;
            tick       <= 1'b0;
            cur_ma     <= 16'sd0;
            soc_pct    <= 16'd55;
            rm_mah     <= 16'd1210;
            voltage_mv <= 16'd3805;
            cc_raw     <= 16'sd0;
            cc_ext     <= 8'sd0;
            cc_total   <= 32'sd0;
            cc_ovf     <= 1'b0;
            evt        <= 5'b0;
        end else begin
            tick <= 1'b0;
            if (cyc == TICK_CYCLES - 1) begin
                cyc      <= 0;
                tick     <= 1'b1;
                tick_cnt <= (tick_cnt == TICK_MAX - 1) ? 0 : tick_cnt + 1;

                // 电流剖面：0~23 放电 2 A，24~27 静置，28~35 充电 1.5 A
                if (tick_cnt < 24)      cur_n = -16'sd2000;
                else if (tick_cnt < 28) cur_n = 16'sd0;
                else                    cur_n = 16'sd1500;
                cur_ma <= cur_n;

                // 库仑积分：放电量取正（cc_total 增加 = SOC 下降）
                total_i = cc_total - cur_n;
                raw_i   = cc_raw - cur_n;

                // 16 位原始累加器回绕：扩展计数吸收进位，32 位连续量保持连续
                if (raw_i > 32767) begin
                    ext_i = cc_ext + 1;
                    raw_i = raw_i - 65536;
                end else if (raw_i < -32768) begin
                    ext_i = cc_ext - 1;
                    raw_i = raw_i + 65536;
                end else begin
                    ext_i = cc_ext;
                end
                cc_raw   <= raw_i[15:0];
                cc_ext   <= ext_i[7:0];
                cc_total <= total_i;
                cc_ovf   <= cc_ovf || (ext_i == 127) || (ext_i == -128);

                // SOC：用 32 位连续量算，clamp 到 0~100（饱和而不是回绕）
                if (total_i <= 0)             soc_i = 100;
                else if (total_i >= CAP_MA_S) soc_i = 0;
                else                          soc_i = 100 - (total_i * 100) / CAP_MA_S;
                soc_pct <= soc_i[15:0];
                rm_mah  <= (CAPACITY_MAH * soc_i) / 100;

                // 电压 = OCV(SOC) + 内阻压降；只用于告警/极性通路，不追精度
                volt_i = 3270 + soc_i * 12 + cur_n / 50;
                if (volt_i > 4600) volt_i = 4600;
                if (volt_i < 2800) volt_i = 2800;
                voltage_mv <= volt_i[15:0];

                // 事件自检：每 30 个 tick 注入一拍 OV，用于覆盖 ALERT 通路
                evt[0] <= (tick_cnt == 29);
                evt[1] <= (volt_i < 3000);
                evt[2] <= (cur_n > 16'sd4000) || (cur_n < -16'sd4000);
                evt[3] <= 1'b0;
                evt[4] <= 1'b0;
            end else begin
                cyc <= cyc + 1;
            end
        end
    end

endmodule
