"""Numeric walkthrough: factory first learning -> field Fast Qmax (reference model)."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
import it_reference as it

print("== 0. Factory start: UpdateStatus=0x04 (Enable), Qmax=4400, Ra=default ==")
d1 = 0.05
q_factory = 3960.0
true_qmax = 4200.0
d2 = d1 + q_factory / true_qmax
v1 = it.ocv_at(d1, 25)
v2 = it.ocv_at(d2, 25)
d2_meas = it.dod_from_ocv(v2, 25)
q_meas = q_factory / (d2_meas - d1)
gate = it.try_qmax_update(d1, d2_meas, q_factory, 25, update_status=0x04)
print(f"  OCV1={v1:.1f} mV @ DOD {d1:.1%}; OCV2={v2:.1f} mV @ DOD {d2:.2%}")
print(f"  recon DOD2={d2_meas:.4%}; Qmax_meas={q_meas:.1f} mAh; gate={gate.accepted} ({gate.reason})")
print(f"  capacity change={q_factory/4400:.1%} of design; deltaDOD={(d2-d1):.2%}; flat={it.FLAT_VOLT_MIN_MV <= v2 <= it.FLAT_VOLT_MAX_MV}")

# During the factory discharge, at the 44.4% grid point the true 25 C Ra is 120 mOhm.
state = it.ITState()
i4 = 4
dod4 = it.RA_GRID[i4] / 100
r_true = 120.0
v_meas = it.ocv_at(dod4, 25) + (-2.0) * r_true
r_meas = (v_meas - it.ocv_at(dod4, 25)) / (-2.0)
ra_res = it.apply_ra_update(state, i4, r_meas, 25)
print(f"  Ra update at DOD {dod4:.1%}: R_meas={r_meas:.1f} mOhm -> Ra[4]={state.ra0[4]:.1f}; RScale={ra_res['scale']:.3f}")
print(f"  Ra[4..6]={[round(state.ra0[j],1) for j in (4,5,6)]}")
print("  after Qmax + Ra updates: UpdateStatus=0x06 (factory learning, not field)")

print("\n== 1. Field Fast Qmax: requires FAST_QMAX_FLD=1 and UpdateStatus>=6 ==")
print("  default Gauging=0xD0FE: bit8 FAST_QMAX_FLD=%d, bit7 FAST_QMAX_LRN=%d" % ((0xD0FE >> 8) & 1, (0xD0FE >> 7) & 1))
print("  with field enabled: 0xD0FE | 0x0100 = 0x%04X" % (0xD0FE | 0x0100))
d3 = 0.10
q_field = 3485.0
true_qmax2 = 4100.0
d4 = d3 + q_field / true_qmax2
v3 = it.ocv_at(d3, 25)
v4 = it.ocv_at(d4, 25)
d4_meas = it.dod_from_ocv(v4, 25)
q_meas2 = q_field / (d4_meas - d3)
gate2 = it.try_qmax_update(d3, d4_meas, q_field, 25, update_status=0x06, old_qmax=4200)
print(f"  OCV1={v3:.1f} mV @ DOD {d3:.1%}; discharge {q_field:.0f} mAh -> OCV2={v4:.1f} mV @ DOD {d4:.2%}")
print(f"  recon DOD2={d4_meas:.4%}; Qmax_meas={q_meas2:.1f} mAh; gate={gate2.accepted} ({gate2.reason})")
print(f"  capacity change={q_field/4400:.1%}; deltaDOD={(d4-d3):.2%}; OCV2 flat={it.FLAT_VOLT_MIN_MV <= v4 <= it.FLAT_VOLT_MAX_MV}")
print(f"  Qmax 4200 -> {gate2.new_qmax:.1f} (with 96% smoothing); UpdateStatus=0x0E")

print("\n== 2. Gates that stop a field learning attempt ==")
g = it.try_qmax_update(d3, d3 + 1200.0 / 4100.0, 1200.0, 25, update_status=0x0E, old_qmax=4104)
print(f"  only 1200 mAh (27.3% design): accepted={g.accepted} reason={g.reason}")
g = it.try_qmax_update(d3, d4_meas, q_field, 45, update_status=0x0E, old_qmax=4104)
print(f"  same 3485 mAh at 45 C: accepted={g.accepted} reason={g.reason}")
print("  Fast Qmax also requires discharge below 10% RSOC; a stop at DOD 53.9% cannot use it.")
print("  default 0xD0FE disables field Fast Qmax; only production learning (status=6) is enabled.")
