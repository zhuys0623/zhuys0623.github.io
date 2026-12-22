// ----------------------------------------------------------------------------
// gauge_regs_dec.v —— 由 demos/digital/regmap_gen.py 从 regmap.csv 自动生成
// 请勿手工编辑；改映射表后重新运行：python demos/digital/regmap_gen.py
//
// 约定：
//   - bus_addr 为 8 位 SMBus 命令码，bus_wdata/bus_rdata 为 16 位小端字；
//   - rw/wo/w1c 寄存器在本模块内实现；ro 寄存器直接由输入端口驱动；
//   - W1C 的“置位”路径由事件逻辑在上层完成，本文件只生成“写 1 清零”。
// ----------------------------------------------------------------------------
`timescale 1ns/1ps

module gauge_regs_dec (
  input  wire        clk,
  input  wire        rst_n,
  input  wire        bus_wr,
  input  wire        bus_rd,
  input  wire [7:0]  bus_addr,
  input  wire [15:0] bus_wdata,
  output reg  [15:0] bus_rdata,
  output wire        bus_ack,
  input  wire [15:0] ro_flags,  // 0x04 FLAGS：放电中
  input  wire [15:0] ro_voltage,  // 0x06 VOLTAGE：电芯电压 mV
  input  wire [15:0] ro_current,  // 0x08 CURRENT：电流 mA 有符号
  input  wire [15:0] ro_temperature,  // 0x0A TEMPERATURE：温度 0.1K
  input  wire [15:0] ro_soc,  // 0x0C SOC：相对 SOC 百分比
  input  wire [15:0] ro_rem_cap,  // 0x0E REM_CAP：剩余容量 mAh
  input  wire [15:0] ro_full_cap,  // 0x10 FULL_CAP：满充容量 mAh
  input  wire [15:0] ro_cycle_cnt,  // 0x12 CYCLE_CNT：循环次数
  input  wire [15:0] ro_soh,  // 0x14 SOH：健康度百分比
  input  wire [15:0] ro_device_type,  // 0x24 DEVICE_TYPE：器件型号
  input  wire [15:0] ro_fw_version,  // 0x26 FW_VERSION：固件版本
  input  wire [15:0] ro_hw_version  // 0x28 HW_VERSION：硬件版本
);

  // ------------------------------ 地址常量 ------------------------------
  localparam [7:0] ADDR_CONTROL        = 8'h00;
  localparam [7:0] ADDR_STATUS         = 8'h02;
  localparam [7:0] ADDR_FLAGS          = 8'h04;
  localparam [7:0] ADDR_VOLTAGE        = 8'h06;
  localparam [7:0] ADDR_CURRENT        = 8'h08;
  localparam [7:0] ADDR_TEMPERATURE    = 8'h0A;
  localparam [7:0] ADDR_SOC            = 8'h0C;
  localparam [7:0] ADDR_REM_CAP        = 8'h0E;
  localparam [7:0] ADDR_FULL_CAP       = 8'h10;
  localparam [7:0] ADDR_CYCLE_CNT      = 8'h12;
  localparam [7:0] ADDR_SOH            = 8'h14;
  localparam [7:0] ADDR_PROTECT_CFG    = 8'h16;
  localparam [7:0] ADDR_OV_THRESH      = 8'h18;
  localparam [7:0] ADDR_UV_THRESH      = 8'h1A;
  localparam [7:0] ADDR_OC_THRESH      = 8'h1C;
  localparam [7:0] ADDR_ALERT_MASK     = 8'h1E;
  localparam [7:0] ADDR_ALERT_STATUS   = 8'h20;
  localparam [7:0] ADDR_COMMAND        = 8'h22;
  localparam [7:0] ADDR_DEVICE_TYPE    = 8'h24;
  localparam [7:0] ADDR_FW_VERSION     = 8'h26;
  localparam [7:0] ADDR_HW_VERSION     = 8'h28;
  localparam [7:0] ADDR_TRIM_OFFSET    = 8'h2A;

  // ------------------------------ 寄存器 --------------------------------
  reg [15:0] r_control;              // 0x00 RW，5 个字段
  reg [15:0] r_status;               // 0x02 W1C，6 个字段
  reg [15:0] r_protect_cfg;          // 0x16 RW，5 个字段
  reg [15:0] r_ov_thresh;            // 0x18 RW，1 个字段
  reg [15:0] r_uv_thresh;            // 0x1A RW，1 个字段
  reg [15:0] r_oc_thresh;            // 0x1C RW，1 个字段
  reg [15:0] r_alert_mask;           // 0x1E RW，1 个字段
  reg [15:0] r_alert_status;         // 0x20 W1C，4 个字段
  reg [15:0] r_command;              // 0x22 WO，3 个字段
  reg [7:0] r_trim_offset;           // 0x2A RW，1 个字段

  assign bus_ack = bus_wr | bus_rd;

  // ------------------------------ 写译码 --------------------------------
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      r_control            <= 16'h0000;
      r_status             <= 16'h0000;
      r_protect_cfg        <= 16'h0000;
      r_ov_thresh          <= 16'h1130;
      r_uv_thresh          <= 16'h0AF0;
      r_oc_thresh          <= 16'h1388;
      r_alert_mask         <= 16'hFFFF;
      r_alert_status       <= 16'h0000;
      r_command            <= 16'h0000;
      r_trim_offset        <= 8'h80;
    end else if (bus_wr) begin
      case (bus_addr)
        ADDR_CONTROL: begin
          r_control[0:0] <= bus_wdata[0:0];  // GAUGE_EN[0:0] 计量引擎使能
          r_control[1:1] <= bus_wdata[1:1];  // ADC_START[1:1] ADC 单次启动自清零
          r_control[2:2] <= bus_wdata[2:2];  // SLEEP_EN[2:2] 允许进入 SLEEP
          r_control[3:3] <= bus_wdata[3:3];  // SHIP_EN[3:3] 运输模式使能
          r_control[4:4] <= bus_wdata[4:4];  // ALERT_EN[4:4] ALERT 引脚使能
        end
        ADDR_STATUS: begin
          if (bus_wdata[0]) r_status[0] <= 1'b0;  // POR[0:0] 上电复位标志
          if (bus_wdata[1]) r_status[1] <= 1'b0;  // OV[1:1] 过压事件
          if (bus_wdata[2]) r_status[2] <= 1'b0;  // UV[2:2] 欠压事件
          if (bus_wdata[3]) r_status[3] <= 1'b0;  // OC[3:3] 过流事件
          if (bus_wdata[4]) r_status[4] <= 1'b0;  // OT[4:4] 过温事件
          if (bus_wdata[5]) r_status[5] <= 1'b0;  // COMM_ERR[5:5] I2C 通信错误
        end
        ADDR_PROTECT_CFG: begin
          r_protect_cfg[0:0] <= bus_wdata[0:0];  // OV_EN[0:0] 过压保护使能
          r_protect_cfg[1:1] <= bus_wdata[1:1];  // UV_EN[1:1] 欠压保护使能
          r_protect_cfg[2:2] <= bus_wdata[2:2];  // OC_EN[2:2] 过流保护使能
          r_protect_cfg[3:3] <= bus_wdata[3:3];  // SC_EN[3:3] 短路保护使能
          r_protect_cfg[4:4] <= bus_wdata[4:4];  // OT_EN[4:4] 过温保护使能
        end
        ADDR_OV_THRESH: begin
          r_ov_thresh[15:0] <= bus_wdata[15:0];  // OV_MV[15:0] 过压门限 mV
        end
        ADDR_UV_THRESH: begin
          r_uv_thresh[15:0] <= bus_wdata[15:0];  // UV_MV[15:0] 欠压门限 mV
        end
        ADDR_OC_THRESH: begin
          r_oc_thresh[15:0] <= bus_wdata[15:0];  // OC_MA[15:0] 过流门限 mA
        end
        ADDR_ALERT_MASK: begin
          r_alert_mask[15:0] <= bus_wdata[15:0];  // MASK[15:0] ALERT 屏蔽位
        end
        ADDR_ALERT_STATUS: begin
          if (bus_wdata[0]) r_alert_status[0] <= 1'b0;  // ALERT_OV[0:0] 过压告警
          if (bus_wdata[1]) r_alert_status[1] <= 1'b0;  // ALERT_UV[1:1] 欠压告警
          if (bus_wdata[2]) r_alert_status[2] <= 1'b0;  // ALERT_OC[2:2] 过流告警
          if (bus_wdata[3]) r_alert_status[3] <= 1'b0;  // ALERT_OT[3:3] 过温告警
        end
        ADDR_COMMAND: begin
          r_command[0:0] <= bus_wdata[0:0];  // SEAL[0:0] 加封
          r_command[1:1] <= bus_wdata[1:1];  // RESET[1:1] 软复位
          r_command[2:2] <= bus_wdata[2:2];  // SHIP[2:2] 进入运输模式
        end
        ADDR_TRIM_OFFSET: begin
          r_trim_offset[7:0] <= bus_wdata[7:0];  // OFFSET[7:0] 电流失调微调码
        end
        default: ;
      endcase
    end
  end

  // ------------------------------ 读回多路 --------------------------------
  always @(*) begin
    case (bus_addr)
      ADDR_CONTROL: bus_rdata = r_control;
      ADDR_STATUS: bus_rdata = r_status;
      ADDR_FLAGS: bus_rdata = ro_flags;
      ADDR_VOLTAGE: bus_rdata = ro_voltage;
      ADDR_CURRENT: bus_rdata = ro_current;
      ADDR_TEMPERATURE: bus_rdata = ro_temperature;
      ADDR_SOC: bus_rdata = ro_soc;
      ADDR_REM_CAP: bus_rdata = ro_rem_cap;
      ADDR_FULL_CAP: bus_rdata = ro_full_cap;
      ADDR_CYCLE_CNT: bus_rdata = ro_cycle_cnt;
      ADDR_SOH: bus_rdata = ro_soh;
      ADDR_PROTECT_CFG: bus_rdata = r_protect_cfg;
      ADDR_OV_THRESH: bus_rdata = r_ov_thresh;
      ADDR_UV_THRESH: bus_rdata = r_uv_thresh;
      ADDR_OC_THRESH: bus_rdata = r_oc_thresh;
      ADDR_ALERT_MASK: bus_rdata = r_alert_mask;
      ADDR_ALERT_STATUS: bus_rdata = r_alert_status;
      ADDR_COMMAND: bus_rdata = 16'h0000;  // WO：读回 0
      ADDR_DEVICE_TYPE: bus_rdata = ro_device_type;
      ADDR_FW_VERSION: bus_rdata = ro_fw_version;
      ADDR_HW_VERSION: bus_rdata = ro_hw_version;
      ADDR_TRIM_OFFSET: bus_rdata = {8'h00, r_trim_offset};
      default: bus_rdata = 16'h0000;  // 未映射地址读回 0
    endcase
  end

endmodule
