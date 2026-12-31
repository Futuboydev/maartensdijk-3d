"""De wagen uit de wagenbouw in Groenekan: een kaal chassis met cabine, en drie opbouwen die erop passen.

python bouw/bakwagen.py          maakt public/data/bakwagen.bin en bakwagen.json

x = vooruit, y = links, z = omhoog, meters. x = 0 ligt midden tussen de assen. Eigen ontwerp zonder merk en kenteken, met de maten
van een gewone kleine vrachtwagen. De opbouwen (kast, kipper, laadbak) staan in het model op de plek waar ze op het chassis horen;
src/wagenbouwbeeld.js tilt ze met de kraan op. Losse vormen komen uit trekker.py, grotetrekker.py en leven.py.
"""

from grotetrekker import ruit, scherm
from leven import stel
from trekker import blok, omwenteling, omwenteling_op, pijp, wiel
from voertuig import *

AS = 2.05
R_, BV, BA = 0.46, 0.14, 0.27
NEUS, ACHTER, KONT = 3.32, 1.58, -3.98
HALF = 1.13
VLOER, RAND, DAK = 0.92, 1.60, 2.46
STOEL = (2.32, 0.52, VLOER + 0.48)
BAK = (-4.06, 1.42)  # van en tot van een opbouw
OP = 1.04  # zo hoog ligt de onderkant van een opbouw
BREED = 1.22


def cabine(M):
    D = "cabine"
    neus = lambda y, z: NEUS - 0.13 * y**2 - 0.05 * (z - 1.0)
    R = Rooster((ACHTER - 0.05, 0, 0.44), (NEUS + 0.08, HALF + 0.06, RAND + 0.06), 0.016)
    mx, bx = (NEUS + ACHTER) / 2, (NEUS - ACHTER) / 2
    d = doos(R, (mx, 0, 1.04), (bx, HALF, 0.54), 0.09)
    d = smax(d, R.x - neus(R.y, R.z), 0.07)
    d = smax(d, -(np.sqrt((R.x - AS) ** 2 + (R.z - R_) ** 2) - 0.60) - 9 * np.clip(0.66 - R.y, 0, 1), 0.02)
    # flauwe knik over de deuren
    d = smax(d, R.y + 0.5 * np.abs(R.z - 1.28) ** 2 - HALF, 0.02)
    d = smax(d, -doos(R, (mx - 0.02, 0, 1.45), (bx - 0.11, HALF - 0.09, 1.45 - VLOER), 0.04), 0.02)
    wielkast = lambda v: np.hypot(v[:, 0] - AS, v[:, 2] - R_) < 0.63
    binnen = lambda v, n: np.where(
        (abs(v[:, 1]) < HALF - 0.075)
        & (v[:, 0] < neus(v[:, 1], v[:, 2]) - 0.085)
        & (v[:, 0] > ACHTER + 0.06)
        & (v[:, 2] > VLOER - 0.03)
        & ~wielkast(v),
        MAT["stof"],
        MAT["lak"],
    )
    q = stel(M, D, R, d, 1100, binnen, mat2="kunststof")
    q["s2"] = q["V"][:, 2] - 0.52
    # het dak loopt naar voren rond af
    R = Rooster((ACHTER - 0.05, 0, DAK - 0.08), (NEUS, HALF + 0.04, 2.86), 0.016)
    d = doos(R, (mx - 0.08, 0, 2.58), (bx - 0.09, HALF - 0.03, 0.16), 0.11)
    d = smax(d, R.z + 0.05 * R.y**2 + 0.10 * np.clip(R.x - 2.3, 0, 9) ** 2 - 2.73, 0.05)
    d = smax(d, R.x + 0.13 * R.y**2 + 0.45 * (R.z - DAK) - NEUS + 0.25, 0.05)
    stel(M, D, R, d, 420, "lak")
    # ruiten
    voor = [(neus(y, RAND) - 0.03, y, RAND) for y in (0, 0.55, 0.99)]
    op = [(x - 0.20, y * 0.975, DAK) for x, y, _ in voor]
    V, T, N = ruit(M, voor, op, 4)
    if N[:, 0].mean() < 0:
        N, T = -N, T[:, ::-1]
    M.spiegel("glas", V, T, N, "kunststof")
    a, b = 3.06, 1.86
    lijn = lambda z: [
        (a - 0.13 * (z > 2), HALF - 0.035 - 0.03 * (z > 2), z),
        (b, HALF - 0.035 - 0.03 * (z > 2), z),
    ]
    V, T, N = ruit(M, lijn(RAND), lijn(DAK), 1)
    if N[:, 1].mean() < 0:
        N, T = -N, T[:, ::-1]
    M.spiegel("glas", V, T, N, "kunststof")
    # stijlen en achterwand met een klein raam
    pijp(M, D, [(3.115, 1.03, RAND - 0.05), (2.92, 1.01, DAK + 0.05)], 0.058, "lak", 8, True)
    blok(M, D, (ACHTER, HALF - 0.12, RAND - 0.04), (1.86, HALF - 0.035, DAK + 0.03), "lak", True)
    blok(M, D, (ACHTER, 0.48, RAND - 0.05), (ACHTER + 0.05, HALF - 0.05, DAK + 0.03), "lak", True)
    blok(M, D, (ACHTER, -0.48, RAND - 0.05), (ACHTER + 0.05, 0.48, RAND + 0.12), "lak")
    blok(M, D, (ACHTER, -0.48, DAK - 0.08), (ACHTER + 0.05, 0.48, DAK + 0.03), "lak")
    V, T, N = plat(
        [(-0.48, RAND + 0.12), (0.48, RAND + 0.12), (0.48, DAK - 0.08), (-0.48, DAK - 0.08)], 0.006, "x", 1.60
    )
    M.bij("glas", V, T, N, "kunststof")
    pijp(M, D, [(x + 0.006, y, z) for x, y, z in voor], 0.022, "rubber", 6, True)
    for y in (0.80, -0.12):
        x = neus(y, RAND)
        pijp(M, D, [(x - 0.02, y, RAND + 0.02), (x - 0.03, y - 0.56, RAND + 0.15)], 0.009, "rubber", 5)
    # deuren
    for x, z0 in ((3.05, 1.08), (1.80, 0.86)):
        blok(M, D, (x - 0.005, HALF - 0.055, z0), (x + 0.005, HALF - 0.0385, RAND), "kunststof", True)
    blok(M, D, (1.90, HALF - 0.03, 1.40), (2.10, HALF + 0.012, 1.44), "pianolak", True)
    blok(M, D, (1.62, HALF - 0.24, 0.36), (2.0 - 0.52, HALF - 0.02, 0.40), "metaal", True)
    # grille, bumper en lampen
    for i in range(5):
        z = 0.94 + i * 0.085
        P = [(neus(y, z) + 0.004, y, z) for y in np.linspace(-0.62, 0.62, 9)]
        pijp(M, D, P, 0.026, "pianolak", 6)
    R = Rooster((NEUS - 0.45, 0, 0.34), (NEUS + 0.14, HALF + 0.05, 0.82), 0.016)
    b = doos(R, (NEUS - 0.14, 0, 0.58), (0.24, HALF, 0.17), 0.06)
    b = smax(b, R.x + 0.13 * R.y**2 - NEUS - 0.05, 0.04)
    b = smax(b, -(np.sqrt((R.x - AS) ** 2 + (R.z - R_) ** 2) - 0.60), 0.02)
    stel(M, D, R, b, 260, "kunststof")
    for y0, y1, m in ((0.70, 0.96, "koplamp"), (0.98, 1.06, "knipper")):
        x = neus((y0 + y1) / 2, 1.0)
        V, T, N = plat(rond([(y0, 0.90), (y1, 0.90), (y1, 1.10), (y0, 1.10)], 0.035, 4), 0.03, "x", x)
        M.spiegel(D, V, T, N, m)
    # spiegels
    pijp(M, D, [(2.98, 1.06, 2.40), (3.20, 1.30, 2.40), (3.20, 1.32, 1.70)], 0.017, "pianolak", 6, True)
    for z0, z1 in ((1.92, 2.32), (1.70, 1.87)):
        V, T, N = plat(rond([(1.22, z0), (1.42, z0), (1.42, z1), (1.22, z1)], 0.04, 4), 0.035, "x", 3.20)
        M.spiegel(D, V, T, N, "pianolak")
        V, T, N = plat(
            rond([(1.24, z0 + 0.02), (1.40, z0 + 0.02), (1.40, z1 - 0.02), (1.24, z1 - 0.02)], 0.03, 4),
            0.004,
            "x",
            3.162,
        )
        M.spiegel(D, V, T, N, "spiegel")
    # binnen
    R = Rooster((2.80, 0, 1.25), (NEUS - 0.05, HALF - 0.07, RAND + 0.10), 0.02)
    stel(M, D, R, doos(R, (3.03, 0, 1.46), (0.15, HALF - 0.12, 0.16), 0.06), 150, "kunststof")
    scherm(M, (2.86, STOEL[1], 1.64), 0.32, 0.14, 0.0, 0)
    M.delen[D] += M.delen.pop("trekker")
    z = VLOER + 0.40
    for y, b in ((STOEL[1], 0.24), (-0.34, 0.46)):
        blok(M, D, (2.08, y - b + 0.02, VLOER), (2.50, y + b - 0.02, z - 0.1), "kunststof")
        blok(M, D, (2.06, y - b, z - 0.10), (2.56, y + b, z), "stof")
        P = rond([(1.92, z + 0.72), (2.06, z - 0.05), (2.18, z - 0.05), (2.04, z + 0.74)], 0.03, 3)
        V, T, N = plat(P, b - 0.01, "y", y)
        M.bij(D, V, T, N, "stof")
    pijp(M, D, [(2.96, STOEL[1], VLOER), (2.88, STOEL[1], 1.30), (2.77, STOEL[1], 1.48)], 0.04, "kunststof", 8)
    a = np.linspace(0, 2 * np.pi, 25)
    pijp(M, "stuur", [(0.21 * np.cos(q), 0.21 * np.sin(q), 0) for q in a], 0.015, "leer", 7)
    for q in (0.5, 2.64, 4.71):
        pijp(M, "stuur", [(0, 0, -0.02), (0.205 * np.sin(q), 0.205 * np.cos(q), 0)], 0.013, "kunststof", 6)
    omwenteling_op(M, "stuur", (0, 0, -0.03), [(0.0, 0.06), (0.05, 0.055), (0.06, 0.02), (0.05, 0.0)], "kunststof")


def chassis(M):
    D = "chassis"
    # twee balken in U-vorm met dwarsbalken en gaatjes voor de bouten
    for lo, hi in (
        ((KONT, 0.36, 0.72), (NEUS - 0.5, 0.375, 0.95)),
        ((KONT, 0.36, 0.935), (NEUS - 0.5, 0.44, 0.95)),
        ((KONT, 0.36, 0.72), (NEUS - 0.5, 0.44, 0.735)),
    ):
        blok(M, D, lo, hi, "kunststof", True)
    for x in (-3.86, -2.75, -1.35, -0.1, 1.2):
        blok(M, D, (x - 0.05, -0.36, 0.75), (x + 0.05, 0.36, 0.92), "kunststof")
    for i in range(16):
        x = KONT + 0.16 + i * 0.32
        pijp(M, D, [(x, 0.374, 0.84), (x, 0.382, 0.84)], 0.016, "metaal", 7, True)
    # vier consoles waar de opbouw op vastzit, met een bout
    for x in (-3.4, 0.9):
        blok(M, D, (x - 0.09, 0.375, 0.80), (x + 0.09, 0.60, 0.94), "metaal", True)
        pijp(M, D, [(x, 0.52, 0.93), (x, 0.52, 0.985)], 0.032, "chroom", 6, True)
    # motor en versnellingsbak onder de cabine, uitlaat, cardanas
    R = Rooster((1.0, 0, 0.42), (3.0, 0.42, 0.98), 0.025)
    stel(M, D, R, doos(R, (2.0, 0, 0.70), (0.85, 0.30, 0.22), 0.09), 160, "metaal")
    pijp(M, D, [(1.2, 0, 0.66), (-AS, 0, 0.52)], 0.055, "kunststof", 10)
    pijp(M, D, [(1.4, -0.55, 0.62), (0.6, -0.62, 0.60)], 0.05, "metaal", 8)
    pijp(M, D, [(0.6, -0.70, 0.60), (-0.15, -0.70, 0.60)], 0.15, "metaal", 14)
    for x in (AS, -AS):
        pijp(M, D, [(x, -0.95, R_), (x, 0.95, R_)], 0.08, "kunststof", 12)
        # bladveren
        for i in range(3):
            l = 0.62 - i * 0.14
            pijp(
                M,
                D,
                [(x - l, 0.41, 0.66 - i * 0.02), (x, 0.41, 0.56 - i * 0.02), (x + l, 0.41, 0.66 - i * 0.02)],
                0.018,
                "metaal",
                6,
                True,
            )
    omwenteling_op(
        M, D, (-AS, 0, R_ - 0.16), [(0.0, 0.34), (0.12, 0.32), (0.20, 0.22), (0.20, 0.10), (0.10, 0)], "kunststof"
    )
    # tank links, accubak rechts, luchtketels
    R = Rooster((-0.35, 0.48, 0.36), (1.05, HALF, 0.90), 0.02)
    q = doos(R, (0.35, 0.80, 0.64), (0.60, 0.27, 0.22), 0.10)
    stel(M, D, R, q, 200, "velg")
    for x in (0.0, 0.7):
        blok(M, D, (x, 0.50, 0.40), (x + 0.05, 1.085, 0.42), "kunststof")
    pijp(M, D, [(0.75, 0.92, 0.84), (0.75, 0.92, 0.90)], 0.05, "kunststof", 12)
    blok(M, D, (0.55, -1.05, 0.44), (1.10, -0.52, 0.84), "kunststof")
    for z in (0.60, 0.78):
        pijp(M, D, [(-0.5, -0.62, z), (-1.15, -0.62, z)], 0.085, "kunststof", 12)
    # spatborden achter, bumper en lampen
    a = np.linspace(0.25, np.pi - 0.25, 13)
    for q0, q1 in zip(a, a[1:]):
        P = [(-AS + 0.56 * np.cos(q), R_ + 0.52 * np.sin(q)) for q in (q0, q1)]
        for r, s in ((0.0, 1), (0.012, -1)):
            V = np.array(
                [
                    (P[0][0], 0.60, P[0][1] - r),
                    (P[1][0], 0.60, P[1][1] - r),
                    (P[1][0], 1.14, P[1][1] - r),
                    (P[0][0], 1.14, P[0][1] - r),
                ]
            )
            n = np.array([np.cos((q0 + q1) / 2), 0, np.sin((q0 + q1) / 2)]) * s
            T = np.array([(0, 1, 2), (0, 2, 3)])
            if np.cross(V[1] - V[0], V[2] - V[0]) @ n < 0:
                T = T[:, ::-1]
            M.spiegel(D, V, T, np.tile(n, (4, 1)), "kunststof", ao=0.8)
    blok(M, D, (KONT - 0.03, -1.12, 0.48), (KONT + 0.05, 1.12, 0.62), "metaal")
    blok(M, D, (KONT, 0.36, 0.55), (KONT + 0.08, 0.42, 0.80), "kunststof", True)
    for y0, y1, m in ((0.72, 0.92, "achterlicht"), (0.93, 1.02, "knipper"), (1.03, 1.08, "wit")):
        blok(M, D, (KONT - 0.05, y0, 0.64), (KONT + 0.01, y1, 0.76), m, True)
    blok(M, D, (KONT - 0.01, 0.42, 0.62), (KONT + 0.03, 1.10, 0.78), "kunststof", True)
    for x in (-3.2, -0.6):
        blok(M, D, (x, 1.06, 0.80), (x + 0.10, 1.115, 0.85), "knipper", True)


def ondervloer(M, D):
    """balken onder elke opbouw, die op het chassis rusten"""
    x0, x1 = BAK
    blok(M, D, (x0 + 0.05, 0.36, OP - 0.09), (x1 - 0.05, 0.46, OP), "metaal", True)
    for x in np.linspace(x0 + 0.2, x1 - 0.2, 9):
        blok(M, D, (x - 0.03, -BREED + 0.05, OP - 0.02), (x + 0.03, BREED - 0.05, OP + 0.05), "metaal")


def kast(M):
    """gesloten bak met aluminium randen en twee deuren achterin"""
    D = "kast"
    ondervloer(M, D)
    x0, x1 = BAK
    z0, z1 = OP + 0.05, 3.42
    R = Rooster((x0 - 0.03, 0, z0 - 0.03), (x1 + 0.04, BREED + 0.04, z1 + 0.04), 0.022)
    d = doos(R, ((x0 + x1) / 2, 0, (z0 + z1) / 2), ((x1 - x0) / 2, BREED, (z1 - z0) / 2), 0.035)
    stel(M, D, R, d, 420, "lak2")
    e = 0.012
    for z in (z0, z1 - 0.11):
        blok(M, D, (x0 - e, BREED - 0.05, z), (x1 + e, BREED + e, z + 0.11), "velg", True)
        for x in (x0, x1):
            blok(
                M,
                D,
                (x - e if x == x0 else x - 0.05, -BREED - e, z),
                (x + 0.05 if x == x0 else x + e, BREED + e, z + 0.11),
                "velg",
            )
    for x in (x0, x1 - 0.08):
        blok(M, D, (x - e, BREED - 0.05, z0), (x + 0.08 + e, BREED + e, z1), "velg", True)
    blok(M, D, (x0 - e, -BREED, z1 - 0.02), (x1 + e, BREED, z1 + e), "wit")
    # naden tussen de platen
    for x in np.linspace(x0, x1, 5)[1:-1]:
        blok(M, D, (x - 0.02, BREED, z0 + 0.1), (x + 0.02, BREED + 0.006, z1 - 0.1), "velg", True)
    # deuren met stangen, scharnieren en hendels
    blok(M, D, (x0 - e - 0.004, -0.008, z0 + 0.1), (x0 - e + 0.02, 0.008, z1 - 0.1), "kunststof")
    for y in (0.18, 0.72):
        pijp(M, D, [(x0 - 0.045, y, z0 + 0.03), (x0 - 0.045, y, z1 - 0.03)], 0.016, "chroom", 7, True)
        for z in (z0 + 0.10, 2.1, z1 - 0.16):
            blok(M, D, (x0 - 0.06, y - 0.04, z), (x0 - 0.01, y + 0.04, z + 0.05), "metaal", True)
        blok(M, D, (x0 - 0.07, y - 0.02, 1.62), (x0 - 0.05, y + 0.26, 1.66), "metaal", True)
    for z in (1.35, 2.2, 3.05):
        blok(M, D, (x0 - 0.04, BREED - 0.10, z), (x0, BREED + 0.02, z + 0.12), "metaal", True)
    for y in (0.95, 1.08):
        blok(M, D, (x0 - 0.02, y, z1 - 0.08), (x0 - 0.008, y + 0.09, z1 - 0.04), "achterlicht", True)
    # spoiler boven de cabine
    R = Rooster((x1 - 0.02, 0, 2.70), (2.60, 1.10, 3.42), 0.022)
    d = doos(R, (1.9, 0, 2.98), (0.52, 1.02, 0.42), 0.08)
    d = smax(d, (R.x - x1 - 0.12) * 0.62 + (R.z - 3.34) * 0.78, 0.07)
    d = smax(d, 2.80 - R.z, 0.03)
    stel(M, D, R, d, 260, "lak")


def kipper(M):
    """kiepbak voor zand: schuine wanden met ribben, en een berg zand erin"""
    D = "kipper"
    ondervloer(M, D)
    x0, x1 = BAK
    z0, z1 = OP + 0.05, 1.98
    dik = 0.05
    blok(M, D, (x0, -BREED, z0), (x1, BREED, z0 + 0.06), "lak")
    blok(M, D, (x0 + 0.02, BREED - dik, z0), (x1, BREED, z1), "lak", True)
    blok(M, D, (x1 - dik, -BREED, z0), (x1, BREED, z1 + 0.30), "lak")
    blok(M, D, (x0, -BREED, z0), (x0 + dik, BREED, z1), "lak")
    # dikke bovenrand en ribben
    blok(M, D, (x0, BREED - 0.08, z1 - 0.02), (x1, BREED + 0.035, z1 + 0.06), "lak", True)
    blok(M, D, (x0 - 0.02, -BREED, z1 - 0.02), (x0 + 0.08, BREED, z1 + 0.06), "lak")
    for x in np.linspace(x0 + 0.05, x1 - 0.13, 8):
        P = [(BREED, z0 + 0.02), (BREED + 0.045, z0 + 0.06), (BREED + 0.045, z1 - 0.05), (BREED, z1)]
        V, T, N = plat(P, 0.04, "x", x + 0.04)
        M.spiegel(D, V, T, N, "lak")
    for y in (-0.6, 0, 0.6):
        blok(M, D, (x0 - 0.045, y - 0.04, z0 + 0.03), (x0, y + 0.04, z1), "lak")
        blok(M, D, (x1, y - 0.04, z0 + 0.03), (x1 + 0.045, y + 0.04, z1 + 0.26), "lak")
    # luifel over de cabine
    blok(M, D, (x1 - 0.02, -1.04, 2.90), (x1 + 0.62, 1.04, 2.94), "lak")
    blok(M, D, (x1 - dik, -1.04, z1 + 0.28), (x1, 1.04, 2.94), "lak")
    blok(M, D, (x1 + 0.58, -1.04, 2.88), (x1 + 0.62, 1.04, 3.00), "lak")
    # scharnieren, haken en de cilinder
    pijp(M, D, [(x0 - 0.05, -BREED - 0.05, z1 + 0.02), (x0 - 0.05, BREED + 0.05, z1 + 0.02)], 0.03, "chroom", 8)
    pijp(M, D, [(x0 + 0.12, -0.5, OP - 0.05), (x0 + 0.12, 0.5, OP - 0.05)], 0.05, "metaal", 10)
    blok(M, D, (x0 - 0.06, BREED - 0.12, z0 + 0.02), (x0 + 0.02, BREED - 0.05, z0 + 0.16), "metaal", True)
    # zand: ruwe berg
    nx, ny = 34, 15
    X, Y = np.meshgrid(np.linspace(x0 + dik, x1 - dik, nx), np.linspace(-BREED + dik, BREED - dik, ny), indexing="ij")
    f = lambda x, y: (
        1.62
        + 0.42 * np.exp(-(((x + 0.9) / 1.0) ** 2) - (y / 0.75) ** 2)
        + 0.36 * np.exp(-(((x + 2.6) / 0.9) ** 2) - ((y - 0.1) / 0.8) ** 2)
        + 0.02 * np.sin(5 * x + 3 * y)
        + 0.012 * np.sin(11 * x - 7 * y)
    )
    Z = f(X, Y)
    e = 0.02
    N = np.stack([(f(X - e, Y) - f(X + e, Y)) / (2 * e), (f(X, Y - e) - f(X, Y + e)) / (2 * e), np.ones_like(X)], -1)
    N /= np.linalg.norm(N, axis=-1, keepdims=True)
    k = lambda i, j: i * ny + j
    T = [
        t
        for i in range(nx - 1)
        for j in range(ny - 1)
        for t in ((k(i, j), k(i + 1, j), k(i + 1, j + 1)), (k(i, j), k(i + 1, j + 1), k(i, j + 1)))
    ]
    M.bij("zand", np.stack([X, Y, Z], -1).reshape(-1, 3), np.array(T), N.reshape(-1, 3), "bruin")


def laadbak(M):
    """open laadbak met aluminium schotten en een houten vloer"""
    D = "laadbak"
    ondervloer(M, D)
    x0, x1 = BAK
    z0, z1 = OP + 0.05, 1.60
    n = 14
    for i in range(n):
        y = -BREED + 0.05 + i * (2 * BREED - 0.1) / n
        blok(M, D, (x0 + 0.04, y + 0.004, z0), (x1 - 0.05, y + (2 * BREED - 0.1) / n - 0.004, z0 + 0.05), "hout")
    blok(M, D, (x0, BREED - 0.03, z0 - 0.06), (x1, BREED + 0.02, z0 + 0.06), "metaal", True)
    for i in range(4):
        a, h = z0 + 0.07 + i * 0.107, 0.10
        for p, q in ((x0 + 0.03, -1.36), (-1.28, x1 - 0.04)):
            blok(M, D, (p, BREED - 0.03, a), (q, BREED + 0.004, a + h), "velg", True)
        blok(M, D, (x0, -BREED + 0.05, a), (x0 + 0.03, BREED - 0.05, a + h), "velg")
    for x in (x0, -1.36, x1 - 0.08):
        blok(M, D, (x, BREED - 0.05, z0), (x + 0.08, BREED + 0.02, z1 + 0.02), "metaal", True)
    for x in (-3.6, -1.7, -0.9, 0.9):
        blok(M, D, (x, BREED, z1 - 0.12), (x + 0.10, BREED + 0.03, z1 - 0.06), "chroom", True)
    # kopschot met rek
    blok(M, D, (x1 - 0.05, -BREED, z0), (x1, BREED, 2.36), "velg")
    for y in (0.0, 0.58, 1.18):
        blok(M, D, (x1 - 0.09, y - 0.03, z0), (x1 + 0.02, y + 0.03, 2.62), "metaal", y > 0)
    blok(M, D, (x1 - 0.09, -BREED, 2.58), (x1 + 0.02, BREED, 2.66), "metaal")


if __name__ == "__main__":
    M = Model()
    cabine(M)
    chassis(M)
    kast(M)
    kipper(M)
    laadbak(M)
    for deel, b in (("voorwiel", BV), ("achterwiel", BA)):
        wiel(M, deel, R_ + 0.02, b, 0, 0.27)
        for i in range(4):
            m, h = b * (i - 1.5) * 0.46, b * 0.19
            omwenteling(
                M, deel, [(R_ - 0.03, m - h), (R_, m - h * 0.9), (R_, m + h * 0.9), (R_ - 0.03, m + h)], 28, "rubber"
            )
    M.schrijf(
        "bakwagen",
        dict(
            wielen=dict(achter=[-AS, 0.88, R_], voor=[AS, 0.96, R_]),
            stoel=[STOEL[0], STOEL[2]],
            opzij=STOEL[1],
            stuur=[2.73, STOEL[1], 1.52],
            stuurhoek=0.62,
            # waar de bouten zitten: x, y, z
            bouten=[[-3.4, 0.52, 0.96], [0.9, 0.52, 0.96], [0.9, -0.52, 0.96], [-3.4, -0.52, 0.96]],
        ),
    )
