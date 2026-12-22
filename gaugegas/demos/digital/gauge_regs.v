`timescale 1ns/1ps
// ============================================================================
// gauge_regs.v —— 电量计寄存器文件（RTL，节选自主干工程的 demo 版本）
//
// 角色：
//   - 对上：接受 i2c_slave 解析出来的“字访问”（8 位命令码 + 16 位数据）；:
//   - 对下：把 AFE 采样值、比较器事件、固件命令整理成主机可读的寄存器视图；
//   - 附带最小保护逻辑：过压/欠压/过流比较 + ALERT 引脚。
//
// 地址表见 demos/digital/regmap.csv。
// regmap_gen.py 由该表生成 gauge_regs_dec.v（纯译码骨架）；本文件是手写版本，
// 增加了 W1C 置位、保护比较、命令脉冲与 ALERT 生成——“表驱动”与“手写逻辑”
// 的分界就在这里：地址与位域跟表走，行为策略留在人手里。
//
// 本文件未在本机做仿真（本机没有 iverilog/verilator），只做代码评审；
// 语法目标是 Verilog-2001 + 可综合子集。
// ============================================================================
module gauge_regs #(
    parameter [15:0] DEVICE_TYPE = 16'h5610,  // 器件型号（典型值，以 datasheet 为准）
    parameter [15:0] FW_VERSION  = 16'h0102,
    parameter [15:0] HW_VERSION  = 16'h0003
) (
    input  wire        clk,
    input  wire        rst_n,

    // ---- 主机侧字访问（来自 i2c_slave 的字节拼装）----
    input  wire        bus_wr,
    input  wire        bus_rd,
    input  wire [7:0]  bus_addr,
    input  wire [15:0] bus_wdata,
    output reg  [15:0] bus_rdata,
    output wire        bus_ack,

    // ---- AFE 采样通路（由计量引擎周期性更新）----
    input  wire [15:0] meas_voltage_mv,
    input  wire [15:0] meas_current_ma,   // 有符号：充电为正、放电为负
    input  wire [15:0] meas_temp_0k1,     // 0.1 K
    input  wire [15:0] meas_soc_pct,
    input  wire [15:0] meas_rm_mah,
    input  wire [15:0] meas_fcc_mah,
    input  wire [15:0] meas_cycle_cnt,
    input  wire [15:0] meas_soh_pct,

    // ---- 低功耗状态机 ----
    input  wire        sleep_state,

    // ---- 事件输入（比较器/数字逻辑置位，电平保持到清标志）----
    input  wire        evt_por,
    input  wire        evt_ov,
    input  wire        evt_uv,
    input  wire        evt_oc,
    input  wire        evt_ot,
    input  wire        evt_comm_err,

    // ---- 对外状态与命令 ----
    output wire        gauge_en,
    output wire [7:0]  trim_offset,
    output wire        alert_n,
    output wire        cmd_seal_pulse,
    output wire        cmd_reset_pulse,
    output wire        cmd_ship_pulse
);

    // ------------------------------------------------------------------
    // 地址常量：与 regmap.csv 一一对应，改表时两边一起改（生成器负责比对）
    // ------------------------------------------------------------------
    localparam [7:0] A_CONTROL      = 8'h00;
    localparam [7:0] A_STATUS       = 8'h02;
    localparam [7:0] A_FLAGS        = 8'h04;
    localparam [7:0] A_VOLTAGE      = 8'h06;
    localparam [7:0] A_CURRENT      = 8'h08;
    localparam [7:0] A_TEMPERATURE  = 8'h0A;
    localparam [7:0] A_SOC          = 8'h0C;
    localparam [7:0] A_REM_CAP      = 8'h0E;
    localparam [7:0] A_FULL_CAP     = 8'h10;
    localparam [7:0] A_CYCLE_CNT    = 8'h12;
    localparam [7:0] A_SOH          = 8'h14;
    localparam [7:0] A_PROTECT_CFG  = 8'h16;
    localparam [7:0] A_OV_THRESH    = 8'h18;
    localparam [7:0] A_UV_THRESH    = 8'h1A;
    localparam [7:0] A_OC_THRESH    = 8'h1C;
    localparam [7:0] A_ALERT_MASK   = 8'h1E;
    localparam [7:0] A_ALERT_STATUS = 8'h20;
    localparam [7:0] A_COMMAND      = 8'h22;
    localparam [7:0] A_DEVICE_TYPE  = 8'h24;
    localparam [7:0] A_FW_VERSION   = 8'h26;
    localparam [7:0] A_HW_VERSION   = 8'h28;
    localparam [7:0] A_TRIM_OFFSET  = 8'h2A;

    // ------------------------------------------------------------------
    // 寄存器实体
    // ------------------------------------------------------------------
    reg [15:0] r_control;        // 0x00 RW
    reg [15:0] r_status;         // 0x02 W1C
    reg [15:0] r_protect_cfg;    // 0x16 RW
    reg [15:0] r_ov_thresh;      // 0x18 RW
    reg [15:0] r_uv_thresh;      // 0x1A RW
    reg [15:0] r_oc_thresh;      // 0x1C RW
    reg [15:0] r_alert_mask;     // 0x1E RW
    reg [15:0] r_alert_status;   // 0x20 W1C
    reg [7:0]  r_trim_offset;    // 0x2A RW

    reg cmd_seal_r;
    reg cmd_reset_r;
    reg cmd_ship_r;

    // ------------------------------------------------------------------
    // 只读视图：测量值直接来自 AFE，不在寄存器文件里再存一份
    // ------------------------------------------------------------------
    wire signed [15:0] cur_s = meas_current_ma;
    wire [15:0] cur_mag = cur_s[15] ? (16'h0000 - cur_s) : cur_s;
    wire [15:0] flags_word = {11'b0, sleep_state, (meas_soc_pct == 16'd0),
                              (meas_soc_pct >= 16'd100), (cur_s < 16'sd0), (cur_s > 16'sd0)};

    wire comp_ov = (meas_voltage_mv > r_ov_thresh);
    wire comp_uv = (meas_voltage_mv < r_uv_thresh);
    wire comp_oc = (cur_mag > r_oc_thresh);

    assign bus_ack    = bus_wr | bus_rd;
    assign gauge_en   = r_control[0];
    assign trim_offset = r_trim_offset;

    // 命令脉冲：写 COMMAND 的对应位产生一拍脉冲，交给上层状态机消费
    assign cmd_seal_pulse  = cmd_seal_r;
    assign cmd_reset_pulse = cmd_reset_r;
    assign cmd_ship_pulse  = cmd_ship_r;

    // ALERT 为低有效：使能 + 有未屏蔽告警时拉低
    assign alert_n = ~(r_control[4] &&
                       (|(r_alert_status[3:0] & ~r_alert_mask[3:0])));

    // ------------------------------------------------------------------
    // 写译码 + W1C 清标志 + 事件置位
    //   同一拍里“写 1 清零”与“事件置位”冲突时，事件优先（安全侧）。
    // ------------------------------------------------------------------
    always @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            r_control      <= 16'h0000;
            r_status       <= 16'h0000;
            r_protect_cfg  <= 16'h0000;
            r_ov_thresh    <= 16'h1130;   // 4.4 V 量级，典型值
            r_uv_thresh    <= 16'h0AF0;   // 2.8 V 量级，典型值
            r_oc_thresh    <= 16'h1388;   // 5 A 量级，典型值
            r_alert_mask   <= 16'hFFFF;   // 复位默认全屏蔽，防止上电误报
            r_alert_status <= 16'h0000;
            r_trim_offset  <= 8'h80;      // 中值，产线 Trim 后改写
            cmd_seal_r     <= 1'b0;
            cmd_reset_r    <= 1'b0;
            cmd_ship_r     <= 1'b0;
        end else begin
            // 命令脉冲默认清零，保持单拍
            cmd_seal_r  <= 1'b0;
            cmd_reset_r <= 1'b0;
            cmd_ship_r  <= 1'b0;

            if (bus_wr) begin
                case (bus_addr)
                    A_CONTROL: begin
                        r_control[0] <= bus_wdata[0];  // GAUGE_EN
                        r_control[1] <= bus_wdata[1];  // ADC_START（自清零由上层做）
                        r_control[2] <= bus_wdata[2];  // SLEEP_EN
                        r_control[3] <= bus_wdata[3];  // SHIP_EN
                        r_control[4] <= bus_wdata[4];  // ALERT_EN
                    end
                    A_STATUS: begin                    // W1C
                        if (bus_wdata[0]) r_status[0] <= 1'b0;
                        if (bus_wdata[1]) r_status[1] <= 1'b0;
                        if (bus_wdata[2]) r_status[2] <= 1'b0;
                        if (bus_wdata[3]) r_status[3] <= 1'b0;
                        if (bus_wdata[4]) r_status[4] <= 1'b0;
                        if (bus_wdata[5]) r_status[5] <= 1'b0;
                    end
                    A_PROTECT_CFG: r_protect_cfg[4:0] <= bus_wdata[4:0];
                    A_OV_THRESH:   r_ov_thresh  <= bus_wdata;
                    A_UV_THRESH:   r_uv_thresh  <= bus_wdata;
                    A_OC_THRESH:   r_oc_thresh  <= bus_wdata;
                    A_ALERT_MASK:  r_alert_mask <= bus_wdata;
                    A_ALERT_STATUS: begin              // W1C
                        if (bus_wdata[0]) r_alert_status[0] <= 1'b0;
                        if (bus_wdata[1]) r_alert_status[1] <= 1'b0;
                        if (bus_wdata[2]) r_alert_status[2] <= 1'b0;
                        if (bus_wdata[3]) r_alert_status[3] <= 1'b0;
                    end
                    A_COMMAND: begin
                        if (bus_wdata[0]) cmd_seal_r  <= 1'b1;
                        if (bus_wdata[1]) cmd_reset_r <= 1'b1;
                        if (bus_wdata[2]) cmd_ship_r  <= 1'b1;
                    end
                    A_TRIM_OFFSET: r_trim_offset <= bus_wdata[7:0];
                    default: ;                         // 未映射地址：忽略写
                endcase
            end

            // ---- 事件置位（后赋值优先，覆盖同拍的 W1C 清零）----
            if (evt_por)       r_status[0] <= 1'b1;
            if (evt_ov)        r_status[1] <= 1'b1;
            if (evt_uv)        r_status[2] <= 1'b1;
            if (evt_oc)        r_status[3] <= 1'b1;
            if (evt_ot)        r_status[4] <= 1'b1;
            if (evt_comm_err)  r_status[5] <= 1'b1;

            // 保护比较器置位（使能位在 PROTECT_CFG 里）
            if (comp_ov && r_protect_cfg[0]) r_status[1] <= 1'b1;
            if (comp_uv && r_protect_cfg[1]) r_status[2] <= 1'b1;
            if (comp_oc && r_protect_cfg[2]) r_status[3] <= 1'b1;

            // 告警状态：与保护事件同步置位，供 ALERT 引脚与主机告警处理使用
            if (evt_ov || (comp_ov && r_protect_cfg[0])) r_alert_status[0] <= 1'b1;
            if (evt_uv || (comp_uv && r_protect_cfg[1])) r_alert_status[1] <= 1'b1;
            if (evt_oc || (comp_oc && r_protect_cfg[2])) r_alert_status[2] <= 1'b1;
            if (evt_ot) r_alert_status[3] <= 1'b1;
        end
    end

    // ------------------------------------------------------------------
    // 读回多路：RO 直接取采样值，WO 读回 0，其余读寄存器
    // ------------------------------------------------------------------
    always @(*) begin
        case (bus_addr)
            A_CONTROL:      bus_rdata = r_control;
            A_STATUS:       bus_rdata = r_status;
            A_FLAGS:        bus_rdata = flags_word;
            A_VOLTAGE:      bus_rdata = meas_voltage_mv;
            A_CURRENT:      bus_rdata = meas_current_ma;
            A_TEMPERATURE:  bus_rdata = meas_temp_0k1;
            A_SOC:          bus_rdata = meas_soc_pct;
            A_REM_CAP:      bus_rdata = meas_rm_mah;
            A_FULL_CAP:     bus_rdata = meas_fcc_mah;
            A_CYCLE_CNT:    bus_rdata = meas_cycle_cnt;
            A_SOH:          bus_rdata = meas_soh_pct;
            A_PROTECT_CFG:  bus_rdata = r_protect_cfg;
            A_OV_THRESH:    bus_rdata = r_ov_thresh;
            A_UV_THRESH:    bus_rdata = r_uv_thresh;
            A_OC_THRESH:    bus_rdata = r_oc_thresh;
            A_ALERT_MASK:   bus_rdata = r_alert_mask;
            A_ALERT_STATUS: bus_rdata = r_alert_status;
            A_COMMAND:      bus_rdata = 16'h0000;             // WO
            A_DEVICE_TYPE:  bus_rdata = DEVICE_TYPE;
            A_FW_VERSION:   bus_rdata = FW_VERSION;
            A_HW_VERSION:   bus_rdata = HW_VERSION;
            A_TRIM_OFFSET:  bus_rdata = {8'h00, r_trim_offset};
            default:        bus_rdata = 16'h0000;             // 未映射地址读 0
        endcase
    end

endmodule
