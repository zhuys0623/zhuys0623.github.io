"""TI Impedance Track reference core for BQ40Z50-R5 (教学参考实现, 非 TI 源码).

Data from the user-provided BQ40Z50-R5 v5.05 build 96 BCFGX snapshot:
OCVa/OCVb 40 points, R_b_hi/lo 15 points, Ra cell0 15 points, ChemID 0x1210.
Only tables and public-document rules are claimed; smoothing/filters/thermal
assumptions are marked and must be verified against firmware + bench data.
"""
from dataclasses import dataclass, field
from math import exp

# ---- R5 defaults (BQ40Z50-R5 snapshot, 2024-11-19) -------------------------
DESIGN_CAPACITY_MAH = 4400
DESIGN_VOLTAGE_MV = 14400
QMAX_INIT = 4400
DESIGN_RESISTANCE_MOHM = 96
FLAT_VOLT_MIN_MV = 3760
FLAT_VOLT_MAX_MV = 3812
CELLS = 4
QINC = 0.04                 # Simulation Qinc = 40 x 0.1% = 4.0%
MAX_SIM_ITER = 30
TERM_VOLTAGE_MV = 9000      # snapshot template: 2.25 V/cell for 4S
TERM_MIN_CELL_MV = 2800
LOAD_SELECT = 7
LOAD_MODE = 0               # constant current
RESERVE_CAP_MAH = 0
RA_FILTER = 0.80            # Ra Filter = 800 x 0.1% = 80% new value
RA_MAX_DELTA = 0.15         # per update (Ra Max Delta = 15%)
QMAX_DELTA = 0.05           # of Design Capacity per update
QMAX_UPPER = 1.30           # of Design Capacity
QMAX_FILTER = 0.96          # assumption: 96% new weight when status is not first
TEMP_MIN_C = 10.05          # 2832 x 0.1 K
TEMP_MAX_C = 40.05          # 3132 x 0.1 K
MIN_DELTA_DOD = 0.37
FIRST_MIN_DELTA_DOD = 0.90
INTERCONNECT_MOHM = 0.0

OCV_DOD = [i / 39 for i in range(40)]  # working assumption: 0..1 evenly spaced
OCVA = [
        4286, 4244, 4205, 4175, 4147, 4121, 4096, 4070, 4047, 4025,
        4002, 3980, 3959, 3940, 3920, 3900, 3883, 3865, 3850, 3836,
        3824, 3814, 3805, 3796, 3790, 3785, 3780, 3778, 3772, 3765,
        3759, 3747, 3734, 3718, 3694, 3683, 3665, 3610, 3450, 2938,
]
OCVB = [
        337, 394, 393, 484, 475, 429, 377, 522, 498, 401,
        711, 949, 1236, 1346, 1668, 1831, 1540, 1237, 589, 491,
        306, 314, 309, 427, 364, 267, 310, -74, -686, -1113,
        -1537, -1391, -1291, -1287, -514, -455, 288, -552, -1599, 1437,
]
RB_HI = [-129, -117, -133, -155, -119, -123, -148, -145, -123, -117,
         -106, -128, -157, -125, -179]
RB_LO = [-351, -333, -315, -224, -242, -306, -273, -313, -323, -337,
         -349, -368, -401, -427, -292]
RA_GRID = [0, 11.1, 22.2, 33.3, 44.4, 55.5, 66.6, 77.7,
           81.0, 84.3, 87.6, 90.9, 94.2, 97.5, 100.0]
RA0 = [67, 71, 83, 110, 96, 77, 96, 86, 84, 82, 81, 92, 103, 123, 658]


def interp(x, xs, ys):
    """Piecewise-linear interpolation; clamp outside the table."""
    if x <= xs[0]:
        return ys[0]
    if x >= xs[-1]:
        return ys[-1]
    for i in range(1, len(xs)):
        if x <= xs[i]:
            f = (x - xs[i - 1]) / (xs[i] - xs[i - 1])
            return ys[i - 1] + f * (ys[i] - ys[i - 1])
    return ys[-1]


def _grid_dod():
    return [v / 100.0 for v in RA_GRID]


def ra_at(dod, temp_c, cell=0):
    """R5 Ra(T) in mOhm. Ra table is at 25 C; T<25 uses R_b_lo, else R_b_hi."""
    dod = min(1.0, max(0.0, dod))
    grid = _grid_dod()
    base = interp(dod, grid, RA0)          # all four cells are equal in snapshot
    rb = interp(dod, grid, RB_LO if temp_c < 25 else RB_HI)
    return base * exp((rb / 65536.0 * 10.0) * (temp_c - 25.0))


def ocv_at(dod, temp_c):
    """OCV(DOD,T) in mV; OCVb unit is 2^-15 mV per 0.1 C."""
    dod = min(1.0, max(0.0, dod))
    a = interp(dod, OCV_DOD, OCVA)
    b = interp(dod, OCV_DOD, OCVB)
    return a + (b / 32768.0 * 10.0) * (temp_c - 25.0)


def dod_from_ocv(voltage_mv, temp_c):
    """Invert OCV(DOD,T); assumes a monotonic OCVa table (ChemID 0x1210)."""
    vals = [ocv_at(d, temp_c) for d in OCV_DOD]
    if voltage_mv >= vals[0]:
        return 0.0
    if voltage_mv <= vals[-1]:
        return 1.0
    for i in range(1, len(vals)):
        if vals[i] <= voltage_mv <= vals[i - 1]:
            f = (vals[i - 1] - voltage_mv) / (vals[i - 1] - vals[i])
            return OCV_DOD[i - 1] + f * (OCV_DOD[i] - OCV_DOD[i - 1])
    return 1.0


def cell_voltage(dod, temp_c, current_a, interconnect_mohm=INTERCONNECT_MOHM):
    """V_cell in mV with TI current sign (charge +, discharge -).

    V = OCV + I*R: a negative discharge current lowers the terminal voltage.
    """
    r = ra_at(dod, temp_c) + interconnect_mohm
    return ocv_at(dod, temp_c) + current_a * r


@dataclass
class QmaxResult:
    accepted: bool
    reason: str
    measured: float = 0.0
    new_qmax: float = 0.0


def try_qmax_update(dod0, dod1, charge_mah, temp_c, update_status=0x04,
                    flat_ocv=False, design_capacity=DESIGN_CAPACITY_MAH,
                    old_qmax=QMAX_INIT):
    """Apply the R5-style gate sequence for a conventional Qmax update.

    dod0/dod1 are chemical DOD at the two qualified OCV anchors (0..1);
    charge_mah is the absolute charge passed between them. update_status is
    the R5 State.learned.status value (bit2 Enable, bits1..0 update, bit3 field).
    """
    if not (update_status & 0x04):
        return QmaxResult(False, "IT disabled (Enable=0)")
    if temp_c < TEMP_MIN_C or temp_c > TEMP_MAX_C:
        return QmaxResult(False, f"temperature outside {TEMP_MIN_C:.2f}..{TEMP_MAX_C:.2f} C")
    if flat_ocv:
        return QmaxResult(False, "OCV inside FlatVoltMin..FlatVoltMax")
    delta = abs(dod1 - dod0)
    first = (update_status & 0x03) == 0
    need = FIRST_MIN_DELTA_DOD if first else MIN_DELTA_DOD
    # TRM 6.4.2 gates on "capacity change" (|PassedCharge| / DesignCapacity).
    # |delta DOD| is only the denominator of Qmax = |dQ| / |dDOD|; it is not a
    # second percentage gate. Reference adds only a delta > 0 sanity check.
    change_pct = abs(charge_mah) / design_capacity
    if change_pct < need:
        return QmaxResult(False, f"delta capacity {change_pct:.1%} < {'first' if first else 'normal'} gate {need:.0%} of design")
    if delta <= 0:
        return QmaxResult(False, "delta DOD must be > 0")
    measured = abs(charge_mah) / delta
    old = old_qmax
    cap = QMAX_DELTA * design_capacity
    q = min(max(measured, old - cap), old + cap)
    q = min(q, QMAX_UPPER * design_capacity)
    if q <= 0:
        return QmaxResult(False, "Qmax <= 0 after bounds")
    if not first:
        q = old + QMAX_FILTER * (q - old)
    return QmaxResult(True, f"accepted; measured={measured:.1f}; deltaDOD={delta:.1%}", measured, q)


@dataclass
class ITState:
    qmax: float = QMAX_INIT
    qmax_pack: float = QMAX_INIT
    ra0: list = field(default_factory=lambda: list(RA0))
    update_status: int = 0x04
    rscale: float = 1.0
    mode: str = "RELAX"
    dod0: float = 0.0
    passed_charge_mah: float = 0.0


def apply_ra_update(state, grid_index, r_measured_mohm, temp_c,
                    filter_alpha=RA_FILTER, propagate_rscale=True):
    """Update one Ra grid point from R=(OCV-V)/I, normalized to 25 C.

    r_measured_mohm is the un-normalized resistance at temp_c. Returns a dict
    with old/new/filtered/RScale; does not mutate if rejected.
    """
    if grid_index < 0 or grid_index > 14:
        raise ValueError("grid_index 0..14")
    if r_measured_mohm <= 0:
        return {"ok": False, "reason": "negative/nonpositive Ra"}
    grid = _grid_dod()
    dod = grid[grid_index]
    rb = interp(dod, grid, RB_LO if temp_c < 25 else RB_HI)
    ra25 = r_measured_mohm / exp((rb / 65536.0 * 10.0) * (temp_c - 25.0))
    old = state.ra0[grid_index]
    blended = old + filter_alpha * (ra25 - old)
    # R5 Ra Max Delta=15%; a single update may not move outside this band.
    blended = min(max(blended, old * (1 - RA_MAX_DELTA)), old * (1 + RA_MAX_DELTA))
    scale = blended / old
    state.ra0[grid_index] = blended
    if propagate_rscale:
        for j in range(grid_index + 1, 15):
            state.ra0[j] = min(32767.0, state.ra0[j] * scale)
    state.rscale = scale
    return {"ok": True, "old": old, "ra25": ra25, "new": blended, "scale": scale}


def simulate(dod_start, temp_c, load_current_a, cells=CELLS,
             qmax=QMAX_INIT, qinc=QINC, max_iter=MAX_SIM_ITER,
             term_voltage_mv=TERM_VOLTAGE_MV, term_min_cell_mv=TERM_MIN_CELL_MV,
             cell_term=False):
    """Constant-current voltage simulation to termination (mAh, mV)."""
    dod = dod_start
    points = []
    for k in range(max_iter + 1):
        v_cell = cell_voltage(dod, temp_c, load_current_a)
        v_term = term_min_cell_mv if cell_term else term_voltage_mv / cells
        points.append((dod, v_cell * cells, v_cell))
        if v_cell <= v_term:
            break
        dod = dod + qinc
        if dod > 1.0 and v_cell > v_term:
            # keep iterating beyond 100% only to expose a broken model/load
            pass
    # interpolate the crossing between last two points (if crossed)
    fin = points[-1][0]
    if len(points) >= 2:
        d0, _, v0 = points[-2]
        d1, _, v1 = points[-1]
        vterm = term_min_cell_mv if cell_term else term_voltage_mv / cells
        if v1 <= vterm < v0:
            fin = d0 + (v0 - vterm) / (v0 - v1) * (d1 - d0)
        elif points[-1][2] <= vterm:
            fin = points[-1][0]
    fin = min(fin, 1.0)
    rm = max(0.0, (fin - dod_start) * qmax - RESERVE_CAP_MAH)
    fcc = max(0.0, fin * qmax - RESERVE_CAP_MAH)
    rsoc = 100.0 * rm / fcc if fcc else 0.0
    return dict(dod_start=dod_start, dod_end=fin, rm=rm, fcc=fcc, rsoc=rsoc,
                iterations=len(points) - 1, points=points)


if __name__ == "__main__":
    print("== R5 default tables ==")
    print("OCV@25C DOD 10/50/90%:", [round(ocv_at(d, 25), 1) for d in (0.10, 0.50, 0.90)])
    print("OCV@0C / 45C at DOD 50%:", round(ocv_at(0.5, 0), 2), round(ocv_at(0.5, 45), 2))
    print("Ra@25C grid 4/11/14:", [round(ra_at(RA_GRID[i] / 100, 25), 1) for i in (4, 11, 14)])
    print("Ra@0C,45C at DOD 44.4%:", round(ra_at(0.444, 0), 1), round(ra_at(0.444, 45), 1))
    print("inverse OCV 4000 mV @25C -> DOD", round(dod_from_ocv(4000, 25) * 100, 2), "%")

    print("\n== Qmax gate examples (true Qmax 4200, old 4400) ==")
    d1 = dod_from_ocv(ocv_at(0.05, 25), 25)
    d2 = 0.05 + 1800.0 / 4200.0
    r = try_qmax_update(d1, d2, 1800, 25, update_status=0x04)
    print("first cycle, 1800 mAh:", r.accepted, r.reason)
    d3 = 0.05 + 4000.0 / 4200.0
    r = try_qmax_update(d1, d3, 4000, 25, update_status=0x04)
    print("first cycle, 4000 mAh:", r.accepted, r.reason, "-> Qmax", round(r.new_qmax, 1))
    d4 = 0.05 + 1800.0 / 4100.0
    r = try_qmax_update(d1, d4, 1800, 25, update_status=0x05, old_qmax=4200)
    print("field cycle, 1800 mAh:", r.accepted, r.reason, "-> Qmax", round(r.new_qmax, 1))
    r = try_qmax_update(d1, d2, 1800, 45, update_status=0x05, old_qmax=4200)
    print("field cycle at 45 C:", r.accepted, r.reason)

    print("\n== Ra update + RScale (grid 4; measured true R=120 mOhm at 25 C) ==")
    st = ITState()
    dod = RA_GRID[4] / 100
    true_r = 120.0
    v_meas = ocv_at(dod, 25) + (-2.0) * true_r
    r_meas = (v_meas - ocv_at(dod, 25)) / (-2.0)
    res = apply_ra_update(st, 4, r_meas, 25)
    print("R_meas", round(r_meas, 2), "-> Ra25", round(res["ra25"], 2),
          "filtered", round(res["new"], 2), "scale", round(res["scale"], 3))
    print("Ra[4..6] after RScale:", [round(st.ra0[i], 2) for i in (4, 5, 6)])

    print("\n== Voltage simulation: 4S / 25C / Qmax 4400 ==")
    for load in (-2.0, -4.0):
        s = simulate(0.10, 25, load)
        print(f"load {load:.1f} A: DOD_end {s['dod_end']*100:.2f}%  RM {s['rm']:.0f} mAh  "
              f"FCC {s['fcc']:.0f} mAh  RSOC {s['rsoc']:.1f}%  iter {s['iterations']}")
