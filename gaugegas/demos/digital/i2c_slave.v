`timescale 1ns/1ps
// ============================================================================
// i2c_slave.v —— SMBus/I2C 从机（字访问事务的“字节拼装层”）
//
// 分工：
//   - 本模块：把 SCL/SDA 上的字节流翻译成 gauge_regs 能懂的“地址 + 16 位数据”；
//   - gauge_regs.v：真正存寄存器、做 W1C、生成 ALERT。
//
// 支持的访问序列（SMBus 读/写字，7 位地址）：
//   写字：START, ADDR+W, [ACK], CMD, [ACK], DATA_L, [ACK], DATA_H, [ACK], STOP
//   读字：START, ADDR+W, [ACK], CMD, [ACK], Sr, ADDR+R, [ACK], DATA_L, [ACK],
//         DATA_H, [NACK], STOP
//
// 时序约定：
//   - SCL 下降沿换数据、上升沿采样（标准 I2C）；
//   - scl_i/sda_i 视为已经过 IO 单元施密特整形与两级同步，本模块直接用 clk 采样；
//   - 第 9 个时钟（ACK）由本模块在第 8 个 SCL 下降沿拉低 SDA，第 9 个下降沿释放；
//   - 本 demo 不做时钟拉伸（scl_low 恒 0），量产版在 ACK 前拉伸以等 MCU 取数。
//
// 本文件未经本机仿真（无 iverilog/verilator），以代码评审 + 语法审查为主。
// ============================================================================
module i2c_slave #(
    parameter [6:0] SLAVE_ADDR = 7'h0B   // 7 位从机地址（典型值，以产品规格为准）
) (
    input  wire        clk,
    input  wire        rst_n,

    // I2C 引脚（开漏输出，1 表示拉低）
    input  wire        scl_i,
    input  wire        sda_i,
    output reg         sda_low,
    output wire        scl_low,

    // 寄存器文件接口
    output reg  [7:0]  reg_addr,
    output reg         reg_wr,
    output reg  [15:0] reg_wdata,
    output reg         reg_rd,
    input  wire [15:0] reg_rdata
);

    // ---- 字节种类 ----
    localparam [1:0] K_ADDR    = 2'd0;  // 从机地址 + R/W
    localparam [1:0] K_CMD     = 2'd1;  // 命令码（寄存器地址）
    localparam [1:0] K_DATA_LO = 2'd2;  // 数据低字节
    localparam [1:0] K_DATA_HI = 2'd3;  // 数据高字节

    // ---- 状态机 ----
    localparam [2:0] S_IDLE     = 3'd0;  // 空闲，等 START
    localparam [2:0] S_IGNORE   = 3'd1;  // 地址不匹配，等 STOP/START
    localparam [2:0] S_RX       = 3'd2;  // 接收 8 个数据位
    localparam [2:0] S_RX_ACK   = 3'd3;  // 第 9 个时钟：拉低 ACK
    localparam [2:0] S_RX_END   = 3'd4;  // 第 9 个下降沿：释放 ACK 并换相
    localparam [2:0] S_TX       = 3'd5;  // 发送 8 个数据位
    localparam [2:0] S_TX_LAST  = 3'd6;  // 第 8 位之后释放 SDA，交给主机 ACK
    localparam [2:0] S_TX_ACK   = 3'd7;  // 采样主机 ACK/NACK

    reg [2:0]  state;
    reg [2:0]  bit_cnt;
    reg [1:0]  byte_kind;
    reg        rw_bit;
    reg        ack_req;
    reg [7:0]  shreg;
    reg [15:0] wdata_r;
    reg [15:0] tx_hi;      // 读方向第二个字节
    reg        tx_byte;    // 0：低字节，1：高字节

    // ---- 边沿/起止条件检测（clk 采样，要求 clk 远快于 SCL）----
    reg prev_scl, prev_sda;
    always @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            prev_scl <= 1'b1;
            prev_sda <= 1'b1;
        end else begin
            prev_scl <= scl_i;
            prev_sda <= sda_i;
        end
    end

    wire scl_rise = ~prev_scl &  scl_i;
    wire scl_fall =  prev_scl & ~scl_i;
    wire start_ev =  scl_i & prev_scl & prev_sda & ~sda_i;  // SCL 高时 SDA 下跳
    wire stop_ev  =  scl_i & prev_scl & ~prev_sda &  sda_i; // SCL 高时 SDA 上跳

    // 当前时钟沿上移入的完整字节（用组合线做比较，避免对表达式做部分选择）
    wire [7:0] rx_byte = {shreg[6:0], sda_i};

    assign scl_low = 1'b0;   // 本 demo 不做时钟拉伸

    // ------------------------------------------------------------------
    // 主状态机
    // ------------------------------------------------------------------
    always @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            state      <= S_IDLE;
            bit_cnt    <= 3'd0;
            byte_kind  <= K_ADDR;
            rw_bit     <= 1'b0;
            ack_req    <= 1'b0;
            shreg      <= 8'h00;
            wdata_r    <= 16'h0000;
            tx_hi      <= 16'h0000;
            tx_byte    <= 1'b0;
            sda_low    <= 1'b0;
            reg_addr   <= 8'h00;
            reg_wr     <= 1'b0;
            reg_wdata  <= 16'h0000;
            reg_rd     <= 1'b0;
        end else begin
            reg_wr <= 1'b0;      // 默认单拍脉冲
            reg_rd <= 1'b0;

            if (start_ev) begin
                // 起始条件优先级最高：无论是首 START 还是重复 START，都回到地址相位
                state     <= S_RX;
                bit_cnt   <= 3'd0;
                byte_kind <= K_ADDR;
                sda_low   <= 1'b0;
                ack_req   <= 1'b0;
                shreg     <= 8'h00;
            end else if (stop_ev) begin
                state   <= S_IDLE;
                sda_low <= 1'b0;
                bit_cnt <= 3'd0;
            end else if (scl_rise) begin
                case (state)
                    S_RX: begin
                        shreg <= rx_byte;
                        if (bit_cnt == 3'd7) begin
                            // 8 位到齐：判断是否需要 ACK，进入第 9 个时钟
                            bit_cnt   <= 3'd0;
                            state     <= S_RX_ACK;
                            rw_bit    <= rx_byte[0];
                            ack_req   <= (byte_kind == K_ADDR)
                                       ? (rx_byte[7:1] == SLAVE_ADDR) : 1'b1;
                            // 地址不匹配：不应答，等 START/STOP 把总线拉回已知状态
                            if (byte_kind == K_ADDR &&
                                rx_byte[7:1] != SLAVE_ADDR)
                                state <= S_IGNORE;
                        end else begin
                            bit_cnt <= bit_cnt + 3'd1;
                        end
                    end
                    S_RX_ACK: begin
                        // 本时钟沿主机采样 ACK，从机保持 sda_low 不变
                    end
                    S_RX_END: begin
                        // 理论上第 9 个下降沿已在下面处理完，这里保持
                    end
                    S_TX: begin
                        // 发送相位由下降沿推进，上升沿不动数据
                    end
                    S_TX_LAST: begin
                    end
                    S_TX_ACK: begin
                        // 采样主机 ACK：SDA 为低表示 ACK，为高表示 NACK
                        if (sda_i) begin
                            state <= S_IDLE;          // NACK：本次读事务结束
                        end else if (!tx_byte) begin
                            // 主机 ACK 低字节：装高字节，下一个下降沿开始送 bit7
                            tx_byte   <= 1'b1;
                            shreg     <= tx_hi;
                            bit_cnt   <= 3'd0;
                            state     <= S_TX;
                        end else begin
                            state <= S_IDLE;
                        end
                    end
                    default: ;
                endcase
            end else if (scl_fall) begin
                case (state)
                    S_RX_ACK: begin
                        // 第 8 个下降沿之后：拉低 SDA 产生 ACK
                        sda_low <= ack_req;
                        state   <= S_RX_END;
                    end
                    S_RX_END: begin
                        // 第 9 个下降沿：释放 SDA，并按字节种类推进相位
                        sda_low <= 1'b0;
                        case (byte_kind)
                            K_ADDR: begin
                                if (rw_bit) begin
                                    // 读方向：把寄存器数据装进发送移位器，
                                    // 并在同一个下降沿送出最低位（MSB first）
                                    reg_rd   <= 1'b1;
                                    sda_low  <= ~reg_rdata[7];
                                    shreg    <= {reg_rdata[6:0], 1'b0};
                                    tx_hi    <= reg_rdata[15:8];
                                    bit_cnt  <= 3'd1;
                                    tx_byte  <= 1'b0;
                                    state    <= S_TX;
                                end else begin
                                    byte_kind <= K_CMD;
                                    bit_cnt   <= 3'd0;
                                    state     <= S_RX;
                                end
                            end
                            K_CMD: begin
                                reg_addr  <= shreg;
                                byte_kind <= K_DATA_LO;
                                bit_cnt   <= 3'd0;
                                state     <= S_RX;
                            end
                            K_DATA_LO: begin
                                wdata_r[7:0] <= shreg;
                                byte_kind    <= K_DATA_HI;
                                bit_cnt      <= 3'd0;
                                state        <= S_RX;
                            end
                            K_DATA_HI: begin
                                reg_wdata <= {shreg, wdata_r[7:0]};
                                reg_wr    <= 1'b1;   // 一次 16 位写完成
                                state     <= S_IDLE;
                            end
                            default: state <= S_IDLE;
                        endcase
                    end
                    S_TX: begin
                        // 每个下降沿送出下一位；bit_cnt 到 7 后还剩最后一个下降沿释放
                        sda_low <= ~shreg[7];
                        shreg   <= {shreg[6:0], 1'b0};
                        bit_cnt <= bit_cnt + 3'd1;
                        if (bit_cnt == 3'd7)
                            state <= S_TX_LAST;
                    end
                    S_TX_LAST: begin
                        sda_low <= 1'b0;     // 释放 SDA，交给主机拉 ACK
                        state   <= S_TX_ACK;
                    end
                    default: ;
                endcase
            end
        end
    end

endmodule
