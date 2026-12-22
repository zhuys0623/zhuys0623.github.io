`timescale 1ns/1ps
// ============================================================================
// sva_gauge.sv —— 电量计寄存器文件的 SVA 断言集（bind 到 RTL，不改 RTL）
//
// 设计原则：
//   - 断言只观察、不驱动（纯 passive），用 bind 挂到 gauge_regs 上；
//   - 每条断言对应一条“人容易写错、仿真又不一定报错”的规则：
//     ACK 语义、读数据未知、命令脉冲宽度、ALERT 与屏蔽位的因果关系；
//   - cover property 用来统计“关键场景真的被跑到过”，不是用来抓 bug 的。
//
// 运行（需 VCS/Xcelium，本机未安装）：
//   vcs -full64 -sverilog -ntb_opts uvm-1.2 ... uvm_env.sv sva_gauge.sv tb_top.sv
//   xrun -64bit -sv -uvm uvm_env.sv sva_gauge.sv tb_top.sv $(RTL)/gauge_regs.v
//
// 说明：本文件未在本机执行（无仿真器），语法按 SystemVerilog-2012 编写。
// ============================================================================
module sva_gauge (
    input logic        clk,
    input logic        rst_n,

    // 主机总线
    input logic        bus_wr,
    input logic        bus_rd,
    input logic [7:0]  bus_addr,
    input logic [15:0] bus_wdata,
    input logic [15:0] bus_rdata,
    input logic        bus_ack,

    // 寄存器内部状态（bind 时按名字连接）
    input logic [15:0] r_control,
    input logic [15:0] r_status,
    input logic [15:0] r_alert_mask,
    input logic [15:0] r_alert_status,
    input logic        alert_n,

    // 命令脉冲
    input logic        cmd_seal_pulse,
    input logic        cmd_reset_pulse,
    input logic        cmd_ship_pulse
);

    // ------------------------------------------------------------------
    // A1：bus_ack 必须是“有读或写”的组合结果，不能自己抖动
    // ------------------------------------------------------------------
    property p_ack_matches;
        @(posedge clk) disable iff (!rst_n)
            bus_ack === (bus_wr | bus_rd);
    endproperty
    a_ack_matches: assert property (p_ack_matches)
        else $error("[SVA-A1] bus_ack=%0b 与 bus_wr=%0b/bus_rd=%0b 不一致",
                    bus_ack, bus_wr, bus_rd);

    // ------------------------------------------------------------------
    // A2：读周期返回的数据不能含 X/Z（寄存器读多路写漏一个地址的典型症状）
    // ------------------------------------------------------------------
    property p_rdata_known;
        @(posedge clk) disable iff (!rst_n)
            bus_rd |-> !$isunknown(bus_rdata);
    endproperty
    a_rdata_known: assert property (p_rdata_known)
        else $error("[SVA-A2] 读地址 0x%02h 返回未知值 0x%04h", bus_addr, bus_rdata);

    // ------------------------------------------------------------------
    // A3：命令脉冲最多一拍；连续两拍只有在主机连续下命令时才允许
    // ------------------------------------------------------------------
    property p_seal_one_shot;
        @(posedge clk) disable iff (!rst_n)
            cmd_seal_pulse |=> (!cmd_seal_pulse) ||
               (bus_wr && bus_addr == 8'h22 && bus_wdata[0]);
    endproperty
    a_seal_one_shot: assert property (p_seal_one_shot)
        else $error("[SVA-A3] SEAL 命令脉冲超过一拍");

    property p_ship_one_shot;
        @(posedge clk) disable iff (!rst_n)
            cmd_ship_pulse |=> (!cmd_ship_pulse) ||
               (bus_wr && bus_addr == 8'h22 && bus_wdata[2]);
    endproperty
    a_ship_one_shot: assert property (p_ship_one_shot)
        else $error("[SVA-A3] SHIP 命令脉冲超过一拍");

    // ------------------------------------------------------------------
    // A4：ALERT 拉低必须有原因——使能了 ALERT 且存在未屏蔽告警
    //     （反向不检查：告警产生到引脚输出有一拍组合延迟，属正常）
    // ------------------------------------------------------------------
    property p_alert_has_cause;
        @(posedge clk) disable iff (!rst_n)
            (!alert_n) |-> (r_control[4] &&
                            (|(r_alert_status[3:0] & ~r_alert_mask[3:0])));
    endproperty
    a_alert_has_cause: assert property (p_alert_has_cause)
        else $error("[SVA-A4] ALERT 无故拉低：ctrl[4]=%0b status=0x%04h mask=0x%04h",
                    r_control[4], r_alert_status, r_alert_mask);

    // ------------------------------------------------------------------
    // A5：W1C 寄存器不会被“写 0”清掉——写 0 必须保持不变
    //     仿真里这条最容易抓出“把 W1C 写成 RW”的复制粘贴错误
    // ------------------------------------------------------------------
    property p_w1c_write_zero_holds;
        @(posedge clk) disable iff (!rst_n)
            (bus_wr && bus_addr == 8'h02 && bus_wdata == 16'h0000)
            |=> $stable(r_status);
    endproperty
    a_w1c_write_zero_holds: assert property (p_w1c_write_zero_holds)
        else $error("[SVA-A5] 写 STATUS=0 却改变了状态：0x%04h -> 0x%04h",
                    $past(r_status), r_status);

    // ------------------------------------------------------------------
    // A6：器件型号只读——对 0x24 写任何值，读回必须仍是 DEVICE_TYPE 参数
    //     这里用“写后读”窗口检查，避免依赖层次化参数
    // ------------------------------------------------------------------
    property p_device_type_sticky;
        @(posedge clk) disable iff (!rst_n)
            (bus_wr && bus_addr == 8'h24) |=> (bus_rd && bus_addr == 8'h24)
            |-> bus_rdata == 16'h5610;
    endproperty
    a_device_type_sticky: assert property (p_device_type_sticky)
        else $error("[SVA-A6] DEVICE_TYPE 写操作影响了只读值：0x%04h", bus_rdata);

    // ------------------------------------------------------------------
    // A7：未映射地址读必须返回 0（回归里新增寄存器但忘了改读译码的典型问题）
    // ------------------------------------------------------------------
    property p_unmapped_read_zero;
        @(posedge clk) disable iff (!rst_n)
            (bus_rd && (bus_addr == 8'h30 || bus_addr == 8'hFE)) |-> bus_rdata == 16'h0000;
    endproperty
    a_unmapped_read_zero: assert property (p_unmapped_read_zero)
        else $error("[SVA-A7] 未映射地址 0x%02h 读回 0x%04h", bus_addr, bus_rdata);

    // ------------------------------------------------------------------
    // 覆盖属性：证明关键场景被跑到（覆盖率收敛时看这里，而不是看代码行覆盖率）
    // ------------------------------------------------------------------
    c_dev_id_read: cover property (@(posedge clk) disable iff (!rst_n)
        bus_rd && bus_addr == 8'h24);
    c_control_write: cover property (@(posedge clk) disable iff (!rst_n)
        bus_wr && bus_addr == 8'h00 && bus_wdata[0]);
    c_status_w1c: cover property (@(posedge clk) disable iff (!rst_n)
        bus_wr && bus_addr == 8'h02 && bus_wdata[1] && r_status[1]);
    c_alert_assert: cover property (@(posedge clk) disable iff (!rst_n)
        $fell(alert_n));
    c_thresh_write: cover property (@(posedge clk) disable iff (!rst_n)
        bus_wr && (bus_addr inside {8'h18, 8'h1A, 8'h1C}));

    // ------------------------------------------------------------------
    // A8：中断极性 —— alert_n 低有效，且严格等于“使能 & 有未屏蔽告警”
    //     这一条把“极性写反 / 屏蔽位用或代替与”两种经典 bug 一次抓全：
    //     任何一位未屏蔽告警存在时引脚必须是低，否则必须是高。
    // ------------------------------------------------------------------
    property p_alert_pin_exact;
        @(posedge clk) disable iff (!rst_n)
            alert_n === ~(r_control[4] && (|(r_alert_status[3:0] & ~r_alert_mask[3:0])));
    endproperty
    a_alert_pin_exact: assert property (p_alert_pin_exact)
        else $error("[SVA-A8] alert_n=%0b 与 CTRL[4]=%0b/ALERT_STATUS=0x%04h/MASK=0x%04h 不一致（中断极性或屏蔽逻辑错）",
                    alert_n, r_control[4], r_alert_status, r_alert_mask);

    // ------------------------------------------------------------------
    // A9：清告警 —— 写 ALERT_STATUS 的 1 清掉未屏蔽告警后，alert_n 必须回高。
    //     只断言“剩余告警为 0 ⇒ 引脚为高”，同拍新事件置位优先时不误报。
    // ------------------------------------------------------------------
    property p_alert_release_after_clear;
        @(posedge clk) disable iff (!rst_n)
            (bus_wr && bus_addr == 8'h20 && (bus_wdata[3:0] != 4'h0)) |=> 
                (((r_alert_status[3:0] & ~r_alert_mask[3:0]) == 4'h0) -> alert_n);
    endproperty
    a_alert_release_after_clear: assert property (p_alert_release_after_clear)
        else $error("[SVA-A9] 清 ALERT_STATUS 后仍有未屏蔽告警为 0，但 alert_n 仍为低（W1C 或极性错误）");

    c_alert_cleared: cover property (@(posedge clk) disable iff (!rst_n)
        bus_wr && bus_addr == 8'h20 && $rose(alert_n));

endmodule

// ============================================================================
// sva_meas —— 计量通路断言（在 tb_top 里实例化，观察 gauge_model 的库仑积分输出）
//
// 这一组断言对应电量计最要命的一类 bug：库仑计 16 位累加器回绕时没有扩展进位，
// SOC 从 0% 直接跳到 100%（或反之）。建模侧把 16 位 raw + 8 位 ext 拼成 32 位连续量，
// 断言直接检查三者的一致性，比“看波形猜”可靠得多。
//
// 说明：本文件未在本机执行（无仿真器），语法按 SystemVerilog-2012 编写。
// ============================================================================
module sva_meas (
    input logic               clk,
    input logic               rst_n,
    input logic               tick,
    input logic signed [15:0] cur_ma,
    input logic [15:0]        soc_pct,
    input logic signed [15:0] cc_raw,
    input logic signed [7:0]  cc_ext,
    input logic signed [31:0] cc_total,
    input logic               cc_ovf
);

    // ------------------------------------------------------------------
    // A10：放电时 SOC 单调不增，单个 tick 降幅不超过 1%（饱和在 0% 也满足）
    // ------------------------------------------------------------------
    property p_soc_monotonic_discharge;
        @(posedge clk) disable iff (!rst_n)
            (tick && (cur_ma < 0)) |=> 
                ((32'(soc_pct) <= 32'($past(soc_pct))) &&
                 (32'(soc_pct) >= 32'($past(soc_pct)) - 32'd1));
    endproperty
    a_soc_monotonic_discharge: assert property (p_soc_monotonic_discharge)
        else $error("[SVA-A10] 放电时 SOC 非单调：%0d%% -> %0d%%（cur=%0dmA）",
                    $past(soc_pct), soc_pct, $past(cur_ma));

    // ------------------------------------------------------------------
    // A11：充电时 SOC 单调不减，单个 tick 升幅不超过 1%
    // ------------------------------------------------------------------
    property p_soc_monotonic_charge;
        @(posedge clk) disable iff (!rst_n)
            (tick && (cur_ma > 0)) |=> 
                ((32'(soc_pct) >= 32'($past(soc_pct))) &&
                 (32'(soc_pct) <= 32'($past(soc_pct)) + 32'd1));
    endproperty
    a_soc_monotonic_charge: assert property (p_soc_monotonic_charge)
        else $error("[SVA-A11] 充电时 SOC 非单调：%0d%% -> %0d%%（cur=%0dmA）",
                    $past(soc_pct), soc_pct, $past(cur_ma));

    // ------------------------------------------------------------------
    // A12：静置时 SOC 必须保持（没有电流就没有库仑变化）
    // ------------------------------------------------------------------
    property p_soc_hold_idle;
        @(posedge clk) disable iff (!rst_n)
            (tick && (cur_ma == 0)) |=> (soc_pct == $past(soc_pct));
    endproperty
    a_soc_hold_idle: assert property (p_soc_hold_idle)
        else $error("[SVA-A12] 静置时 SOC 变化：%0d%% -> %0d%%", $past(soc_pct), soc_pct);

    // ------------------------------------------------------------------
    // A13：库仑回绕一致性 —— 16 位 raw 永远是 32 位连续量的低 16 位，
    //      8 位扩展计数永远是高 16 位。回绕时少加/多加一个进位，这条立刻炸。
    // ------------------------------------------------------------------
    property p_cc_reconstruct;
        @(posedge clk) disable iff (!rst_n)
            tick |=> ((cc_raw == cc_total[15:0]) && (cc_ext == cc_total[31:16]));
    endproperty
    a_cc_reconstruct: assert property (p_cc_reconstruct)
        else $error("[SVA-A13] 回绕重建失败：raw=%0d/ext=%0d 与 total=%0d 不一致（进位丢失）",
                    cc_raw, cc_ext, cc_total);

    // ------------------------------------------------------------------
    // A14：每个 tick 的 32 位增量必须等于 -I（放电为正），一个 LSB 都不许差
    // ------------------------------------------------------------------
    property p_cc_delta_matches_current;
        @(posedge clk) disable iff (!rst_n)
            tick |=> (cc_total - $past(cc_total) == -32'(cur_ma));
    endproperty
    a_cc_delta_matches_current: assert property (p_cc_delta_matches_current)
        else $error("[SVA-A14] 库仑增量错：Δ=%0d，-I=%0d",
                    cc_total - $past(cc_total), -32'(cur_ma));

    // ------------------------------------------------------------------
    // A15：扩展计数溢出粘滞 —— 饱和标志一旦置起必须保持，不能自己清零
    // ------------------------------------------------------------------
    property p_cc_ovf_sticky;
        @(posedge clk) disable iff (!rst_n)
            cc_ovf |=> cc_ovf;
    endproperty
    a_cc_ovf_sticky: assert property (p_cc_ovf_sticky)
        else $error("[SVA-A15] cc_ovf 粘滞标志被清掉（饱和标志必须锁存到复位）");

    // ------------------------------------------------------------------
    // cover：确认关键场景真的被跑到（覆盖率数字来自这些 bins，而不是“仿真跑完就算”）
    // ------------------------------------------------------------------
    c_cc_wrap: cover property (@(posedge clk) disable iff (!rst_n)
        tick ##1 (cc_raw[15] != $past(cc_raw[15])));

    c_soc_step: cover property (@(posedge clk) disable iff (!rst_n)
        tick |=> (soc_pct != $past(soc_pct)));

    c_soc_low: cover property (@(posedge clk) disable iff (!rst_n)
        tick && (soc_pct <= 16'd2));

    c_soc_full: cover property (@(posedge clk) disable iff (!rst_n)
        tick && (soc_pct == 16'd100));

endmodule

// ----------------------------------------------------------------------------
// bind：把断言挂到 RTL 内部信号上，RTL 一行都不用改（也就不用为了断言改设计）
// ----------------------------------------------------------------------------
bind gauge_regs sva_gauge u_sva (
    .clk             (clk),
    .rst_n           (rst_n),
    .bus_wr          (bus_wr),
    .bus_rd          (bus_rd),
    .bus_addr        (bus_addr),
    .bus_wdata       (bus_wdata),
    .bus_rdata       (bus_rdata),
    .bus_ack         (bus_ack),
    .r_control       (r_control),
    .r_status        (r_status),
    .r_alert_mask    (r_alert_mask),
    .r_alert_status  (r_alert_status),
    .alert_n         (alert_n),
    .cmd_seal_pulse  (cmd_seal_pulse),
    .cmd_reset_pulse (cmd_reset_pulse),
    .cmd_ship_pulse  (cmd_ship_pulse)
);
