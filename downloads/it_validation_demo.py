"""Acceptance test vectors for the R5 IT reference core (runnable, stdlib only)."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
import it_reference as it

passed = 0
failed = 0


def check(name, got, want, tol=0.0):
    global passed, failed
    ok = abs(got - want) <= tol if isinstance(want, (int, float)) else got == want
    print(("PASS" if ok else "FAIL"), name, "| got=", got, "want=", want)
    passed += ok
    failed += (not ok)


# 1. OCV / inverse
check("OCV 50% @25 C (mV)", round(it.ocv_at(0.5, 25), 1), 3830.0, 0.2)
check("OCV 50% @0 C (mV)", round(it.ocv_at(0.5, 0), 2), 3826.96, 0.05)
check("OCV 50% @45 C (mV)", round(it.ocv_at(0.5, 45), 2), 3832.43, 0.05)
check("inverse 4000 mV @25 C DOD %", round(it.dod_from_ocv(4000, 25) * 100, 2), 25.87, 0.05)
check("inverse endpoints clamp", (it.dod_from_ocv(9999, 25), it.dod_from_ocv(0, 25)), (0.0, 1.0))

# 2. Ra temperature model
check("Ra[4] @25 C mOhm", round(it.ra_at(it.RA_GRID[4] / 100, 25), 1), 96.0, 0.1)
check("Ra[4] @0 C mOhm", round(it.ra_at(it.RA_GRID[4] / 100, 0), 1), 241.7, 0.1)
check("Ra[4] @45 C mOhm", round(it.ra_at(it.RA_GRID[4] / 100, 45), 1), 66.8, 0.1)
check("Ra[14] @0 C mOhm", round(it.ra_at(1.0, 0), 1), 2004.4, 0.2)
check("Ra[14] @45 C mOhm", round(it.ra_at(1.0, 45), 1), 381.1, 0.2)

# 3. Qmax gates
d0 = 0.05
d_bad = 0.05 + 1800 / 4100
d_ok = 0.05 + 4000 / 4200
check("first 1800 mAh rejected", it.try_qmax_update(d0, d_bad, 1800, 25, 0x04, old_qmax=4400).accepted, False)
r = it.try_qmax_update(d0, d_ok, 4000, 25, 0x04, old_qmax=4400)
check("first 4000 mAh accepted", r.accepted, True)
check("first measured Qmax", round(r.measured, 1), 4200.0, 0.2)
check("45 C rejected", it.try_qmax_update(d0, d_ok, 4000, 45, 0x04, old_qmax=4400).accepted, False)
check("flat OCV rejected", it.try_qmax_update(d0, 0.60, 4000, 25, 0x04, flat_ocv=True, old_qmax=4400).accepted, False)
check("disabled rejected", it.try_qmax_update(d0, d_ok, 4000, 25, 0x00, old_qmax=4400).accepted, False)

# 4. Ra update / RScale
st = it.ITState()
v = it.ocv_at(it.RA_GRID[4] / 100, 25) + (-2.0) * 120.0
r = it.apply_ra_update(st, 4, (v - it.ocv_at(it.RA_GRID[4] / 100, 25)) / (-2.0), 25)
check("Ra update accepted", r["ok"], True)
check("Ra[4] filtered (mOhm)", round(st.ra0[4], 1), 110.4, 0.1)
check("RScale", round(r["scale"], 3), 1.15, 0.001)
check("Ra[5] scaled", round(st.ra0[5], 2), 88.55, 0.01)
check("Ra[3] untouched", round(st.ra0[3], 1), 110.0, 0.1)

# 5. Voltage simulation
s = it.simulate(0.10, 25, -2.0)
check("2 A DOD_end %", round(s["dod_end"] * 100, 2), 100.0, 0.05)
check("2 A RM mAh", round(s["rm"], 1), 3960.0, 0.2)
s4 = it.simulate(0.10, 25, -4.0)
check("4 A DOD_end %", round(s4["dod_end"] * 100, 2), 98.32, 0.05)
check("4 A FCC mAh", round(s4["fcc"], 1), 4326.0, 0.5)

# 6. UpdateStatus bit meaning
def decode(v):
    upd = {0: "none", 1: "qmax", 2: "qmax+ra", 3: "rsvd"}[v & 3]
    return (bool(v & 8), bool(v & 4), upd)

check("0x04 decode", decode(0x04), (False, True, "none"))
check("0x06 decode", decode(0x06), (False, True, "qmax+ra"))
check("0x0E decode", decode(0x0E), (True, True, "qmax+ra"))
check("Gauging default field fast off", (0xD0FE >> 8) & 1, 0)
check("Gauging field fast enabled", (0xD0FE | 0x0100) & 0xFF00, 0xD100)

print(f"\nSUMMARY: {passed} passed, {failed} failed")
if failed:
    raise SystemExit(1)
