"""IT troubleshooting helper: decode R5 status/Gauging bits and print gate reasons."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
import it_reference as it

GAUGING_BITS = {
    15: "DOD_RSCALE_EN", 14: "RELAX_SMOOTH_OK", 13: "TDELTAV", 12: "SMOOTH",
    11: "RELAX_JUMP_OK", 10: "DELAY_DROP_TO_0", 9: "CELL_TERM", 8: "FAST_QMAX_FLD",
    7: "FAST_QMAX_LRN", 6: "RSOC_CONV", 5: "LFP_RELAX", 4: "DOD0EW", 3: "OCVFR",
    2: "RFACTSTEP", 1: "CSYNC", 0: "CCT",
}
STATUS_BITS = {3: "QMax_Field_Updated", 2: "Enable", 1: "Update1", 0: "Update0"}


def bits(value, names):
    return [name for b, name in names.items() if (value >> b) & 1]


def status_meaning(v):
    upd = v & 0x03
    upd_txt = {0: "no update", 1: "Qmax updated", 2: "Qmax+Ra updated", 3: "reserved"}[upd]
    return f"field={bool(v & 8)} enable={bool(v & 4)} update={upd_txt}"


print("== UpdateStatus decode (R5 TRM 17.14.8.2) ==")
for v in (0x00, 0x04, 0x05, 0x06, 0x0E):
    print(f"  0x{v:02X}: {status_meaning(v)}")

print("\n== Gauging bits: default 0xD0FE vs field-fast enabled 0xD1FE ==")
for v in (0xD0FE, 0xD1FE):
    print(f"  0x{v:04X}: {', '.join(bits(v, GAUGING_BITS))}")
    print(f"    FAST_QMAX_LRN={(v >> 7) & 1}  FAST_QMAX_FLD={(v >> 8) & 1}  OCVFR={(v >> 3) & 1}  LFP_RELAX={(v >> 5) & 1}")

print("\n== Qmax gate outcomes from the reference core ==")
d_lo = 0.05
d_full = 0.05 + 4000 / 4200
d_field = 0.05 + 1800 / 4100
d_short = 0.05 + 800 / 4100
d_flat = 0.60
trials = [
    ("first, 1800 mAh", d_lo, d_full, 1800, 25, 0x04, False, 4400),
    ("first, 4000 mAh", d_lo, d_full, 4000, 25, 0x04, False, 4400),
    ("first, 4000 mAh, 45 C", d_lo, d_full, 4000, 45, 0x04, False, 4400),
    ("first, flat OCV", d_lo, d_flat, 4000, 25, 0x04, True, 4400),
    ("field, 1800 mAh", d_lo, d_field, 1800, 25, 0x05, False, 4200),
    ("field, 800 mAh", d_lo, d_short, 800, 25, 0x05, False, 4200),
]
for label, a, b, q, t, st, flat, old in trials:
    r = it.try_qmax_update(a, b, q, t, update_status=st, flat_ocv=flat, old_qmax=old)
    print(f"  {label:<27} accepted={str(r.accepted):<5} {r.reason}")

print("\n== Ra flags from the R5 snapshot (active block1 vs spare block2) ==")
for raw in (0xFF55, 0xFFFF):
    print(f"  0x{raw:04X}: low=0x{raw & 0xFF:02X}, high=0x{raw >> 8:02X}  -> active/flag semantics per TRM 17.15")
