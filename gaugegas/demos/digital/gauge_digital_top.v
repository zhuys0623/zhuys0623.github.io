`timescale 1ns/1ps
// ============================================================================
// gauge_digital_top.v —— 数字部分顶层：把 I2C 协议层与寄存器语义层接起来
//
// 分工：
//   - i2c_slave.v：把 SCL/SDA 字节流翻译成“地址 + 16 位数据”；
//   - gauge_regs.v：存寄存器、做 W1C、生成 ALERT；
//   - 本文件：引脚映射、三态 SDA、常量/默认连接，给综合与门级仿真一个入口。
//
// 为什么需要这一层：
//   - 综合脚本以本模块为 TOP（synth.tcl 里 set TOP "gauge_digital_top"），
//     否则 elaborate 找不到顶层；同时顶层端口就是芯片的对外引脚边界；
//   - 测试台可以按需例化子模块做白盒测试，也可以例化本模块做顶层冒烟。
//
// 本文件未经本机仿真（无 iverilog/verilator、无 EDA），以代码评审为主。
// ============================================================================
module gauge_digital_top #(
    parameter [15:0] DEVICE_TYPE = 16'h5610,  // 器件型号（典型值，以 datasheet 为准）
    parameter [15:0] FW_VERSION  = 16'h0102,
    parameter [15:0] HW_VERSION  = 16'h0003,
    parameter [6:0]  SLAVE_ADDR  = 7'h0B      // 7 位 I2C 从机地址（典型值）
) (
    input  wire        clk,
    input  wire        rst_n,

    // ---- I2C 引脚：SDA 为开漏双向，SCL 只做输入（本 demo 不拉伸时钟）----
    input  wire        scl_i,
    inout  wire        sda,

    // ---- AFE / 电量计测量输入（真实芯片由模拟前端采样后送入）----
    input  wire [15:0] meas_voltage_mv,   // 电压，mV
    input  wire [15:0] meas_current_ma,   // 电流，mA（有符号：充电为正）
    input  wire [15:0] meas_temp_0k1,     // 温度，0.1 K
    input  wire [15:0] meas_soc_pct,      // 荷电状态，%
    input  wire [15:0] meas_rm_mah,       // 剩余容量，mAh
    input  wire [15:0] meas_fcc_mah,      // 满充容量，mAh
    input  wire [15:0] meas_cycle_cnt,    // 循环次数
    input  wire [15:0] meas_soh_pct,      // 健康度，%
    input  wire        sleep_state,       // 低功耗状态指示

    // ---- 事件输入（来自 AFE 中断或命令解析，电平脉冲）----
    input  wire        evt_por,
    input  wire        evt_ov,
    input  wire        evt_uv,
    input  wire        evt_oc,
    input  wire        evt_ot,
    input  wire        evt_comm_err,

    // ---- 对外状态与控制 ----
    output wire        gauge_en,
    output wire [7:0]  trim_offset,
    output wire        alert_n,            // 低有效告警引脚（开漏，外部上拉）
    output wire        cmd_seal_pulse,
    output wire        cmd_reset_pulse,
    output wire        cmd_ship_pulse
);

    // ------------------------------------------------------------------
    // SDA 三态：i2c_slave 用 sda_low=1 表示“拉低”，释放时交给外部上拉
    // ------------------------------------------------------------------
    wire sda_i;
    wire sda_low;
    assign sda   = sda_low ? 1'b0 : 1'bz;
    assign sda_i = sda;

    // ------------------------------------------------------------------
    // 协议层 ↔ 语义层：一次 16 位写字/读字事务
    //   reg_wr / reg_rd 是单周期脉冲；reg_addr 是命令字节（寄存器地址）
    // ------------------------------------------------------------------
    wire [7:0]  reg_addr;
    wire        reg_wr;
    wire        reg_rd;
    wire [15:0] reg_wdata;
    wire [15:0] reg_rdata;

    i2c_slave #(
        .SLAVE_ADDR (SLAVE_ADDR)
    ) u_i2c_slave (
        .clk       (clk),
        .rst_n     (rst_n),
        .scl_i     (scl_i),
        .sda_i     (sda_i),
        .sda_low   (sda_low),
        .scl_low   (),              // 本 demo 不拉伸时钟，悬空
        .reg_addr  (reg_addr),
        .reg_wr    (reg_wr),
        .reg_wdata (reg_wdata),
        .reg_rd    (reg_rd),
        .reg_rdata (reg_rdata)
    );

    gauge_regs #(
        .DEVICE_TYPE (DEVICE_TYPE),
        .FW_VERSION  (FW_VERSION),
        .HW_VERSION  (HW_VERSION)
    ) u_gauge_regs (
        .clk             (clk),
        .rst_n           (rst_n),
        .bus_wr          (reg_wr),
        .bus_rd          (reg_rd),
        .bus_addr        (reg_addr),
        .bus_wdata       (reg_wdata),
        .bus_rdata       (reg_rdata),
        .bus_ack         (),        // 单周期事务，本 demo 不使用握手
        .meas_voltage_mv (meas_voltage_mv),
        .meas_current_ma (meas_current_ma),
        .meas_temp_0k1   (meas_temp_0k1),
        .meas_soc_pct    (meas_soc_pct),
        .meas_rm_mah     (meas_rm_mah),
        .meas_fcc_mah    (meas_fcc_mah),
        .meas_cycle_cnt  (meas_cycle_cnt),
        .meas_soh_pct    (meas_soh_pct),
        .sleep_state     (sleep_state),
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

endmodule
