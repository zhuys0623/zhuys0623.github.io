#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""regmap_gen.py —— 从 regmap.csv 生成寄存器译码 RTL 与 C 头文件。

用途
  1. 校验寄存器映射表：地址对齐、位域重叠、复位值越界、访问类型拼写；
  2. 生成 Verilog 写译码 + 读回多路骨架（out/gauge_regs_dec.v）；
  3. 生成 C 驱动用的地址 / 字段掩码头文件（out/gauge_regmap.h）；
  4. stdout 打印摘要，方便在 CI 里做"映射表变更即失败"的守门。

运行（仓库根目录）
  python demos/digital/regmap_gen.py              # 校验 + 生成
  python demos/digital/regmap_gen.py --check      # 只校验，不写文件

设计约束
  - 只用 Python 标准库；输出幂等（不写时间戳），可直接进 git 做 diff 评审；
  - CSV 每行描述一个字段，同一寄存器的多行必须 width / access / reset 一致；
  - 生成物是"骨架"：RO 测量寄存器由输入端口驱动，W1C 的置位路径由手写
    事件逻辑完成（见同目录 gauge_regs.v），生成器只负责主机可写部分的译码。
"""
from __future__ import annotations

import argparse
import csv
import sys
from dataclasses import dataclass, field
from pathlib import Path

# Windows 控制台与重定向默认 GBK，中文输出会变成乱码或被 Windows 日志系统截断；
# 统一成 UTF-8 + LF，保证 stdout 可以原样贴进文档、也能被 CI 的 UTF-8 日志采集。
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", newline="\n")

HERE = Path(__file__).resolve().parent
VALID_ACCESS = ("ro", "rw", "wo", "w1c")
ACCESS_NAME = {
    "ro": "GAUGE_ACC_RO",
    "rw": "GAUGE_ACC_RW",
    "wo": "GAUGE_ACC_WO",
    "w1c": "GAUGE_ACC_W1C",
}
REQUIRED_COLUMNS = ("addr", "reg", "width", "access", "reset", "field", "msb", "lsb", "desc")


class RegmapError(Exception):
    """映射表或参数错误：main 捕获后打印原因并以非零码退出。"""


@dataclass
class Field:
    name: str
    msb: int
    lsb: int
    desc: str
    line: int

    @property
    def width(self) -> int:
        return self.msb - self.lsb + 1

    @property
    def mask(self) -> int:
        return ((1 << self.width) - 1) << self.lsb


@dataclass
class Register:
    addr: int
    name: str
    width: int
    access: str
    reset: int
    desc: str
    line: int
    fields: list[Field] = field(default_factory=list)

    @property
    def mask(self) -> int:
        return (1 << self.width) - 1

    @property
    def writable(self) -> bool:
        return self.access in ("rw", "wo", "w1c")

    @property
    def pure_rw(self) -> bool:
        return self.access in ("rw", "wo")


def parse_csv(path: Path) -> dict[int, Register]:
    """读取映射表；所有格式问题汇总后一次性抛出，避免改一行跑一次。"""
    try:
        handle = path.open("r", encoding="utf-8-sig", newline="")
    except FileNotFoundError:
        raise RegmapError(f"找不到寄存器映射表：{path}")

    errors: list[str] = []
    regs: dict[int, Register] = {}
    with handle:
        reader = csv.DictReader(handle)
        missing = [c for c in REQUIRED_COLUMNS if c not in (reader.fieldnames or [])]
        if missing:
            raise RegmapError(f"CSV 表头缺列：{', '.join(missing)}（应为 {','.join(REQUIRED_COLUMNS)}）")

        for lineno, row in enumerate(reader, start=2):
            if not any((v or "").strip() for v in row.values() if isinstance(v, str)):
                continue  # 跳过空行
            try:
                addr = int(row["addr"].strip(), 0)
                width = int(row["width"].strip(), 0)
                reset = int(row["reset"].strip(), 0)
                msb = int(row["msb"].strip(), 0)
                lsb = int(row["lsb"].strip(), 0)
            except (AttributeError, TypeError, ValueError):
                errors.append(f"第 {lineno} 行：addr/width/reset/msb/lsb 必须是整数（0x 前缀或十进制）")
                continue

            reg_name = (row["reg"] or "").strip()
            access = (row["access"] or "").strip().lower()
            fld_name = (row["field"] or "").strip()
            desc = (row["desc"] or "").strip()

            if not reg_name.isidentifier() or reg_name != reg_name.upper():
                errors.append(f"第 {lineno} 行：寄存器名 {reg_name!r} 必须是大写标识符（如 CONTROL）")
            if not fld_name.isidentifier() or fld_name != fld_name.upper():
                errors.append(f"第 {lineno} 行：字段名 {fld_name!r} 必须是大写标识符（如 GAUGE_EN）")
            if access not in VALID_ACCESS:
                errors.append(f"第 {lineno} 行：access={access!r} 非法，只允许 {'/'.join(VALID_ACCESS)}")
                continue
            if width not in (8, 16):
                errors.append(f"第 {lineno} 行：width={width} 不被 16 位 SMBus 字访问支持（只允许 8/16）")
                continue
            if not 0 <= lsb <= msb < width:
                errors.append(f"第 {lineno} 行：位域 [{msb}:{lsb}] 超出 {width} 位寄存器范围")
                continue
            if addr < 0 or addr > 0xFF:
                errors.append(f"第 {lineno} 行：地址 0x{addr:02X} 超出 8 位命令码空间")
                continue
            if addr % (width // 8) != 0:
                errors.append(f"第 {lineno} 行：地址 0x{addr:02X} 未按 {width // 8} 字节对齐")
            if reset & ~((1 << width) - 1):
                errors.append(f"第 {lineno} 行：复位值 0x{reset:X} 超出 {width} 位范围")

            reg = regs.get(addr)
            if reg is None:
                reg = Register(addr=addr, name=reg_name, width=width, access=access,
                               reset=reset, desc=desc, line=lineno)
                regs[addr] = reg
            else:
                for attr, got in (("name", reg_name), ("width", width),
                                  ("access", access), ("reset", reset)):
                    want = getattr(reg, attr)
                    if want != got:
                        errors.append(
                            f"第 {lineno} 行：寄存器 0x{addr:02X} 的 {attr} 与第 {reg.line} 行冲突"
                            f"（{want!r} vs {got!r}）"
                        )
            reg.fields.append(Field(name=fld_name, msb=msb, lsb=lsb, desc=desc, line=lineno))

    if errors:
        raise RegmapError("映射表校验失败：\n  - " + "\n  - ".join(errors))
    if not regs:
        raise RegmapError(f"映射表为空：{path}")

    check_registers(regs)
    return regs


def check_registers(regs: dict[int, Register]) -> None:
    """跨行检查：位域重叠、字段重名、寄存器名重名。"""
    errors: list[str] = []
    used_names: dict[str, int] = {}
    for reg in regs.values():
        if reg.name in used_names:
            errors.append(f"寄存器名 {reg.name} 重复（0x{used_names[reg.name]:02X} 与 0x{reg.addr:02X}）")
        used_names[reg.name] = reg.addr

        occupied = 0
        seen_fields: set[str] = set()
        for fld in sorted(reg.fields, key=lambda f: f.lsb):
            if fld.name in seen_fields:
                errors.append(f"0x{reg.addr:02X} {reg.name}：字段 {fld.name} 重复定义")
            seen_fields.add(fld.name)
            if occupied & fld.mask:
                errors.append(
                    f"0x{reg.addr:02X} {reg.name}：字段 {fld.name}[{fld.msb}:{fld.lsb}] "
                    f"与已占位域重叠"
                )
            occupied |= fld.mask

        # 复位值的每个置位必须落在某个字段里，否则说明字段表漏写
        orphan = reg.reset & ~occupied
        if orphan:
            errors.append(
                f"0x{reg.addr:02X} {reg.name}：复位值 0x{reg.reset:04X} 的置位 0x{orphan:04X} 没有对应字段"
            )
    if errors:
        raise RegmapError("字段级校验失败：\n  - " + "\n  - ".join(errors))


def _hdl_reg(reg: Register) -> str:
    return f"r_{reg.name.lower()}"


def gen_verilog(regs: dict[int, Register]) -> str:
    """生成只读字段接端口、可写字段进寄存器的译码骨架。"""
    ordered = [regs[a] for a in sorted(regs)]
    ro_regs = [r for r in ordered if r.access == "ro"]
    lines: list[str] = []
    add = lines.append

    add("// ----------------------------------------------------------------------------")
    add("// gauge_regs_dec.v —— 由 demos/digital/regmap_gen.py 从 regmap.csv 自动生成")
    add("// 请勿手工编辑；改映射表后重新运行：python demos/digital/regmap_gen.py")
    add("//")
    add("// 约定：")
    add("//   - bus_addr 为 8 位 SMBus 命令码，bus_wdata/bus_rdata 为 16 位小端字；")
    add("//   - rw/wo/w1c 寄存器在本模块内实现；ro 寄存器直接由输入端口驱动；")
    add("//   - W1C 的“置位”路径由事件逻辑在上层完成，本文件只生成“写 1 清零”。")
    add("// ----------------------------------------------------------------------------")
    add("`timescale 1ns/1ps")
    add("")
    add("module gauge_regs_dec (")
    add("  input  wire        clk,")
    add("  input  wire        rst_n,")
    add("  input  wire        bus_wr,")
    add("  input  wire        bus_rd,")
    add("  input  wire [7:0]  bus_addr,")
    add("  input  wire [15:0] bus_wdata,")
    add("  output reg  [15:0] bus_rdata,")
    add("  output wire        bus_ack,")
    for i, reg in enumerate(ro_regs):
        add(f"  input  wire [{reg.width - 1}:0] ro_{reg.name.lower()}{'' if i == len(ro_regs) - 1 else ','}"
            f"  // 0x{reg.addr:02X} {reg.name}：{reg.desc}")
    add(");")
    add("")
    add("  // ------------------------------ 地址常量 ------------------------------")
    for reg in ordered:
        add(f"  localparam [7:0] ADDR_{reg.name:<14} = 8'h{reg.addr:02X};")
    add("")
    add("  // ------------------------------ 寄存器 --------------------------------")
    for reg in ordered:
        if reg.access == "ro":
            continue
        decl = f"reg [{reg.width - 1}:0] {_hdl_reg(reg)};"
        add(f"  {decl:<34} // 0x{reg.addr:02X} {reg.access.upper()}，{len(reg.fields)} 个字段")
    add("")
    add("  assign bus_ack = bus_wr | bus_rd;")
    add("")
    add("  // ------------------------------ 写译码 --------------------------------")
    add("  always @(posedge clk or negedge rst_n) begin")
    add("    if (!rst_n) begin")
    for reg in ordered:
        if reg.access == "ro":
            continue
        add(f"      {_hdl_reg(reg):<20} <= {reg.width}'h{reg.reset:0{reg.width // 4}X};")
    add("    end else if (bus_wr) begin")
    add("      case (bus_addr)")
    for reg in ordered:
        if not reg.writable:
            continue
        add(f"        ADDR_{reg.name}: begin")
        for fld in sorted(reg.fields, key=lambda f: f.lsb):
            tag = f"// {fld.name}[{fld.msb}:{fld.lsb}] {fld.desc}"
            if reg.access == "w1c":
                for bit in range(fld.lsb, fld.msb + 1):
                    add(f"          if (bus_wdata[{bit}]) {_hdl_reg(reg)}[{bit}] <= 1'b0;  {tag if bit == fld.lsb else ''}".rstrip())
            else:
                add(f"          {_hdl_reg(reg)}[{fld.msb}:{fld.lsb}] <= bus_wdata[{fld.msb}:{fld.lsb}];  {tag}")
        add("        end")
    add("        default: ;")
    add("      endcase")
    add("    end")
    add("  end")
    add("")
    add("  // ------------------------------ 读回多路 --------------------------------")
    add("  always @(*) begin")
    add("    case (bus_addr)")
    for reg in ordered:
        if reg.access == "wo":
            add(f"      ADDR_{reg.name}: bus_rdata = 16'h0000;  // WO：读回 0")
            continue
        src = f"ro_{reg.name.lower()}" if reg.access == "ro" else _hdl_reg(reg)
        if reg.width == 16:
            expr = src
        else:
            pad = 16 - reg.width
            expr = f"{{{pad}'h00, {src}}}"  # 8 位寄存器零扩展到 16 位读回
        add(f"      ADDR_{reg.name}: bus_rdata = {expr};")
    add("      default: bus_rdata = 16'h0000;  // 未映射地址读回 0")
    add("    endcase")
    add("  end")
    add("")
    add("endmodule")
    return "\n".join(lines) + "\n"


def gen_header(regs: dict[int, Register]) -> str:
    """生成 C 驱动头文件：地址、字段掩码、寄存器描述表。"""
    ordered = [regs[a] for a in sorted(regs)]
    field_count = sum(len(r.fields) for r in ordered)
    lines: list[str] = []
    add = lines.append

    add("/* --------------------------------------------------------------------------")
    add(" * gauge_regmap.h —— 由 demos/digital/regmap_gen.py 从 regmap.csv 自动生成")
    add(" * 请勿手工编辑；改映射表后重新运行：python demos/digital/regmap_gen.py")
    add(" * -------------------------------------------------------------------------- */")
    add("#ifndef GAUGE_REGMAP_H")
    add("#define GAUGE_REGMAP_H")
    add("")
    add("#include <stdint.h>")
    add("")
    add("/* 寄存器地址（8 位 SMBus 命令码） */")
    for reg in ordered:
        add(f"#define GAUGE_REG_{reg.name:<14} 0x{reg.addr:02X}u  /* {reg.width} 位 {reg.access.upper()}，{reg.desc} */")
    add("")
    add(f"#define GAUGE_REG_COUNT   {len(ordered)}u")
    add(f"#define GAUGE_FIELD_COUNT {field_count}u")
    add("")
    add("/* 访问类型：ro=只读，rw=读写，wo=只写，w1c=写 1 清零 */")
    add("typedef enum {")
    add("    GAUGE_ACC_RO  = 0,")
    add("    GAUGE_ACC_RW  = 1,")
    add("    GAUGE_ACC_WO  = 2,")
    add("    GAUGE_ACC_W1C = 3")
    add("} gauge_acc_t;")
    add("")
    add("/* 字段移位与掩码；写入前先用 & 清位，再 | 入新值 */")
    for reg in ordered:
        for fld in sorted(reg.fields, key=lambda f: f.lsb):
            prefix = f"GAUGE_{reg.name}_{fld.name}"
            add(f"#define {prefix}_SHIFT {fld.lsb}u")
            add(f"#define {prefix}_MASK  0x{fld.mask:04X}u  /* [{fld.msb}:{fld.lsb}] {fld.desc} */")
            add(f"#define {prefix}_PREP(cur, val) \\")
            add(f"    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~{prefix}_MASK) | \\")
            add(f"     (((uint16_t)(val) << {prefix}_SHIFT) & {prefix}_MASK)))")
    add("")
    add("/* 寄存器描述表：日志、自检、上位机枚举用；正式驱动请拷进 .c 文件 */")
    add("typedef struct {")
    add("    uint8_t  addr;")
    add("    uint8_t  width;")
    add("    uint8_t  access;")
    add("    uint16_t reset;")
    add("    const char *name;")
    add("} gauge_reg_desc_t;")
    add("")
    add("static const gauge_reg_desc_t gauge_reg_desc[] = {")
    for reg in ordered:
        add(f"    {{0x{reg.addr:02X}u, {reg.width:2d}u, {ACCESS_NAME[reg.access]}, "
            f"0x{reg.reset:0{reg.width // 4}X}u, \"{reg.name}\"}},")
    add("};")
    add("")
    add("#define GAUGE_REG_DESC_COUNT (sizeof(gauge_reg_desc) / sizeof(gauge_reg_desc[0]))")
    add("")
    add("/* 把 val 写进 cur 的某个字段：返回新的字，供 RMW（读-改-写）流程使用 */")
    add("static inline uint16_t gauge_field_insert(uint16_t cur, uint16_t mask,")
    add("                                           uint8_t shift, uint16_t val)")
    add("{")
    add("    return (uint16_t)((cur & (uint16_t)~mask) | ((val << shift) & mask));")
    add("}")
    add("")
    add("#endif /* GAUGE_REGMAP_H */")
    return "\n".join(lines) + "\n"


def main(argv: list[str] | None = None) -> int:
    # stdout 编码已在模块导入时统一为 UTF-8 + LF（见文件开头的 reconfigure）。
    parser = argparse.ArgumentParser(description="regmap.csv -> Verilog 译码 + C 头文件")
    parser.add_argument("--csv", type=Path, default=HERE / "regmap.csv",
                        help="寄存器映射表路径（默认 demos/digital/regmap.csv）")
    parser.add_argument("--outdir", type=Path, default=HERE / "out",
                        help="生成物输出目录（默认 demos/digital/out）")
    parser.add_argument("--check", action="store_true", help="只校验映射表，不写文件")
    args = parser.parse_args(argv)

    try:
        regs = parse_csv(args.csv)
    except RegmapError as exc:
        print(f"[regmap_gen] 错误：{exc}", file=sys.stderr)
        return 2

    ordered = [regs[a] for a in sorted(regs)]
    field_total = sum(len(r.fields) for r in ordered)
    access_count = {k: sum(1 for r in ordered if r.access == k) for k in VALID_ACCESS}
    field_access = {k: sum(len(r.fields) for r in ordered if r.access == k) for k in VALID_ACCESS}
    width_count = {w: sum(1 for r in ordered if r.width == w) for w in (8, 16)}

    rel_csv = _rel(args.csv)
    print(f"[regmap_gen] 读取 {rel_csv}：{field_total} 行字段定义，{len(ordered)} 个唯一地址")
    print(f"[regmap_gen] 校验通过：位域无重叠、复位值落在字段内、地址按位宽对齐")
    print(f"[regmap_gen] 访问类型（寄存器/字段）：rw={access_count['rw']}/{field_access['rw']} "
          f"ro={access_count['ro']}/{field_access['ro']} "
          f"wo={access_count['wo']}/{field_access['wo']} "
          f"w1c={access_count['w1c']}/{field_access['w1c']}")
    print(f"[regmap_gen] 位宽分布：8-bit={width_count[8]} 16-bit={width_count[16]}")
    print(f"[regmap_gen] 地址范围：0x{ordered[0].addr:02X} ~ 0x{ordered[-1].addr:02X}")

    if args.check:
        print("[regmap_gen] --check 模式：只校验，未写文件")
        return 0

    verilog = gen_verilog(regs)
    header = gen_header(regs)
    args.outdir.mkdir(parents=True, exist_ok=True)
    v_path = args.outdir / "gauge_regs_dec.v"
    h_path = args.outdir / "gauge_regmap.h"
    v_path.write_text(verilog, encoding="utf-8")
    h_path.write_text(header, encoding="utf-8")

    for path, text in ((v_path, verilog), (h_path, header)):
        size = len(text.encode("utf-8"))
        print(f"[regmap_gen] 写出 {_rel(path)}（{text.count(chr(10))} 行，{size / 1024:.1f} KB）")
    print(f"[regmap_gen] 完成：{len(ordered)} 个寄存器 / {field_total} 个字段，"
          f"2 个文件已同步，可直接进入 RTL 与驱动工程")
    return 0


def _rel(path: Path) -> str:
    """输出相对仓库根的 POSIX 路径，Windows 上也保持可复制。"""
    try:
        rel = path.resolve().relative_to(HERE.parent.parent)
        return rel.as_posix()
    except ValueError:
        return path.as_posix()


if __name__ == "__main__":
    sys.exit(main())
