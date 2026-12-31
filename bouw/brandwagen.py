"""Tankautospuit van de brandweer. Eigen ontwerp, zonder merk, wapen, nummer en kenteken.

python bouw/brandwagen.py          maakt public/data/brandwagen.bin en brandwagen.json

x = vooruit, y = links, z = omhoog, meters. x = 0 ligt midden tussen de assen. De maten zijn die van een gewone Nederlandse
tankautospuit: 7,6 m lang, 2,5 m breed en 3,2 m hoog, met een cabine voor zes mensen en rolluiken om de kasten.
Losse vormen komen uit trekker.py, grotetrekker.py en leven.py; de bestuurder zet src/trekker.js op de stoel.
"""

from grotetrekker import ruit, scherm
from leven import stel
from trekker import blok, omwenteling, omwenteling_op, pijp, wiel
from voertuig import *

D = "romp"
AS = 2.10  # voor- en achteras zo ver van het midden
R_, BV, BA = 0.52, 0.16, 0.29  # wiel: straal en halve breedte voor en achter
NEUS, KONT = 3.50, -4.02
ACHTER = 0.56  # achterwand van de cabine
HALF = 1.24
VLOER, RAND, DAK = 0.98, 1.74, 2.68
STOEL = (2.42, 0.56, VLOER + 0.50)
# rolluiken aan de zijkant: van, tot, onder, boven
LUIKEN = [(-1.22, 0.34, 0.78, 2.52), (-2.86, -1.34, 1.36, 2.52), (-3.90, -2.98, 0.78, 2.52)]

# blokletters op een raster van 4 bij 6: lijnen van punt naar punt
LETTERS = dict(
    B=[
        (0, 0, 0, 6),
        (0, 6, 3, 6),
        (3, 6, 3.6, 5.2),
        (3.6, 5.2, 3, 3.2),
        (0, 3.2, 3, 3.2),
        (3, 3.2, 4, 2.2),
        (4, 2.2, 3.2, 0),
        (0, 0, 3.2, 0),
    ],
    R=[(0, 0, 0, 6), (0, 6, 3.2, 6), (3.2, 6, 4, 4.8), (4, 4.8, 3.2, 3), (0, 3, 3.2, 3), (2, 3, 4, 0)],
    A=[(0, 0, 2, 6), (2, 6, 4, 0), (0.8, 2.1, 3.2, 2.1)],
    N=[(0, 0, 0, 6), (0, 6, 4, 0), (4, 0, 4, 6)],
    D=[(0, 0, 0, 6), (0, 6, 2.6, 6), (2.6, 6, 4, 4.4), (4, 4.4, 4, 1.6), (4, 1.6, 2.6, 0), (0, 0, 2.6, 0)],
    W=[(0, 6, 1, 0), (1, 0, 2, 4.4), (2, 4.4, 3, 0), (3, 0, 4, 6)],
    E=[(0, 0, 0, 6), (0, 6, 3.7, 6), (0, 3, 3.1, 3), (0, 0, 3.7, 0)],
)


def tekst(M, woord, hoog, midden, z, y, mat, dik=0.17):
    """tekst op allebei de zijkanten, aan elke kant leesbaar"""
    s, stap = hoog / 6, hoog / 6 * 5.6
    for kant in (1, -1):
        for n, letter in enumerate(woord):
            for x0, z0, x1, z1 in LETTERS[letter]:
                a, b = np.array([x0, z0]) * s, np.array([x1, z1]) * s
                u = (b - a) / np.linalg.norm(b - a)
                w, a, b = np.array([-u[1], u[0]]) * hoog * dik / 2, a - u * hoog * dik / 2, b + u * hoog * dik / 2
                begin = n * stap - (len(woord) * stap - s * 1.6) / 2
                # van links naar rechts lezen: op de linkerkant loopt dat naar achteren
                P = [(midden - kant * (begin + q[0]), z + q[1]) for q in (a - w, b - w, b + w, a + w)]
                V, T, N = plat(P if kant < 0 else P[::-1], 0.003, "y", kant * y)
                M.bij(D, V, T, N, mat)


def cabine(M):
    # onderkant met open bak: vloer, deuren en neus in een vorm
    R = Rooster((ACHTER - 0.06, 0, 0.48), (NEUS + 0.08, HALF + 0.06, RAND + 0.06), 0.018)
    mx, bx = (NEUS + ACHTER) / 2, (NEUS - ACHTER) / 2
    d = doos(R, (mx, 0, 1.13), (bx, HALF, 0.59), 0.07)
    d = smax(d, R.x + 0.10 * R.y**2 + 0.10 * (R.z - 1.0) - NEUS + 0.02, 0.06)
    d = smax(d, -(np.sqrt((R.x - AS) ** 2 + (R.z - R_) ** 2) - 0.66) - 9 * np.clip(0.72 - R.y, 0, 1), 0.02)
    d = smax(d, -doos(R, (mx - 0.02, 0, 1.55), (bx - 0.12, HALF - 0.10, 1.55 - VLOER), 0.04), 0.02)
    wielkast = lambda v: np.hypot(v[:, 0] - AS, v[:, 2] - R_) < 0.70
    binnen = lambda v, n: np.where(
        (abs(v[:, 1]) < HALF - 0.07)
        & (v[:, 0] + 0.10 * v[:, 1] ** 2 < NEUS - 0.09)
        & (v[:, 0] > ACHTER + 0.06)
        & (v[:, 2] > VLOER - 0.03)
        & ~wielkast(v),
        MAT["stof"],
        MAT["remklauw"],
    )
    q = stel(M, D, R, d, 1100, binnen, mat2="kunststof")
    q["s2"] = q["V"][:, 2] - 0.60
    # dak met een flauwe bolling
    R = Rooster((ACHTER - 0.06, 0, DAK - 0.08), (NEUS, HALF + 0.04, 3.04), 0.018)
    d = doos(R, ((NEUS + ACHTER) / 2 - 0.07, 0, 2.80), (bx - 0.07, HALF - 0.02, 0.145), 0.10)
    d = smax(d, R.z + 0.03 * R.y**2 - 2.94, 0.05)
    d = smax(d, R.x + 0.10 * R.y**2 + 0.35 * (R.z - DAK) - NEUS + 0.15, 0.04)
    stel(M, D, R, d, 420, "remklauw")
    # ruiten: voor, twee per kant; de achterwand is dicht
    voor = [(NEUS - 0.10, 0, RAND), (NEUS - 0.14, 0.6, RAND), (NEUS - 0.235, 1.10, RAND)]
    op = [(x - 0.13, y * 0.985, DAK) for x, y, _ in voor]
    for A, B in ((voor, op),):
        V, T, N = ruit(M, A, B, 4)
        if N[:, 0].mean() < 0:
            N, T = -N, T[:, ::-1]
        M.spiegel("glas", V, T, N, "kunststof")
    zij = [(3.17, 2.02), (1.92, 0.66)]
    for a, b in zij:
        lijn = lambda z: [
            (a - (0.05 if a > 3 and z > 2 else 0), HALF - 0.02 - 0.02 * (z > 2), z),
            (b, HALF - 0.02 - 0.02 * (z > 2), z),
        ]
        V, T, N = ruit(M, lijn(RAND), lijn(DAK), 1)
        if N[:, 1].mean() < 0:
            N, T = -N, T[:, ::-1]
        M.spiegel("glas", V, T, N, "kunststof")
    # stijlen
    pijp(M, D, [(NEUS - 0.245, 1.13, RAND - 0.05), (NEUS - 0.38, 1.12, DAK + 0.04)], 0.055, "pianolak", 8, True)
    blok(M, D, (1.90, HALF - 0.06, RAND - 0.03), (2.04, HALF - 0.012, DAK + 0.03), "pianolak", True)
    blok(M, D, (ACHTER, HALF - 0.10, RAND - 0.03), (ACHTER + 0.13, HALF - 0.012, DAK + 0.03), "remklauw", True)
    blok(M, D, (ACHTER, -HALF + 0.05, RAND - 0.05), (ACHTER + 0.05, HALF - 0.05, DAK + 0.03), "remklauw")
    # rubber rand onder de voorruit, met wissers
    pijp(M, D, [(x + 0.006, y, z) for x, y, z in voor], 0.022, "rubber", 6, True)
    for y in (0.95, -0.12):
        pijp(
            M,
            D,
            [(NEUS - 0.075 - 0.10 * y**2, y, RAND + 0.02), (NEUS - 0.105, y - 0.62, RAND + 0.16)],
            0.009,
            "rubber",
            5,
        )
    # deuren: naden, grepen, treden
    for x in (3.20, 1.97, 0.68):
        blok(
            M,
            D,
            (x - 0.006, HALF - 0.012, 0.72 if x != 1.97 else 1.20),
            (x + 0.006, HALF + 0.002, RAND),
            "kunststof",
            True,
        )
    for x in (2.16, 0.82):
        blok(M, D, (x, HALF, 1.52), (x + 0.20, HALF + 0.028, 1.56), "pianolak", True)
    for x0, x1 in ((0.72, 1.36),):
        for z in (0.40, 0.68):
            blok(M, D, (x0, HALF - 0.22, z), (x1, HALF + 0.01, z + 0.04), "metaal", True)
    # neus: grille, bumper, lampen
    for i in range(6):
        z = 0.98 + i * 0.075
        blok(M, D, (NEUS - 0.10, -0.62, z), (NEUS - 0.012 - 0.10 * (z - 1), 0.62, z + 0.045), "pianolak")
    R = Rooster((NEUS - 0.45, 0, 0.36), (NEUS + 0.18, HALF + 0.05, 0.86), 0.018)
    b = doos(R, (NEUS - 0.14, 0, 0.60), (0.24, HALF, 0.17), 0.06)
    b = smax(b, R.x + 0.10 * R.y**2 - NEUS - 0.08, 0.04)
    b = smax(b, -(np.sqrt((R.x - AS) ** 2 + (R.z - R_) ** 2) - 0.66), 0.02)
    stel(M, D, R, b, 260, "lak2")
    for y0, y1, z0, z1, m in ((0.74, 1.05, 0.98, 1.16, "koplamp"), (1.08, 1.17, 0.99, 1.15, "knipper")):
        x = NEUS - 0.10 * ((y0 + y1) / 2) ** 2
        V, T, N = plat(rond([(y0, z0), (y1, z0), (y1, z1), (y0, z1)], 0.03, 3), 0.02, "x", x - 0.01)
        M.spiegel(D, V, T, N, m)
    # spiegels aan armen
    pijp(M, D, [(3.12, 1.18, 2.62), (3.42, 1.42, 2.62), (3.42, 1.44, 2.46)], 0.018, "pianolak", 6, True)
    for z0, z1 in ((2.02, 2.46), (1.78, 1.98)):
        V, T, N = plat(rond([(1.32, z0), (1.54, z0), (1.54, z1), (1.32, z1)], 0.04, 4), 0.035, "x", 3.42)
        M.spiegel(D, V, T, N, "pianolak")
        V, T, N = plat(
            rond([(1.34, z0 + 0.02), (1.52, z0 + 0.02), (1.52, z1 - 0.02), (1.34, z1 - 0.02)], 0.03, 4),
            0.004,
            "x",
            3.382,
        )
        M.spiegel(D, V, T, N, "spiegel")
    # dashboard, stoelen en stuur
    R = Rooster((3.0, 0, 1.35), (NEUS - 0.06, HALF - 0.08, RAND + 0.10), 0.02)
    stel(M, D, R, doos(R, (3.22, 0, 1.58), (0.15, HALF - 0.12, 0.17), 0.06), 150, "kunststof")
    scherm(M, (3.05, STOEL[1], 1.77), 0.34, 0.15, 0.0, 0)
    scherm(M, (3.05, STOEL[1] - 0.44, 1.74), 0.30, 0.18, 0.35, 1)
    for x, L in ((STOEL[0], (0.56, -0.56)), (1.06, (0.72, 0.0, -0.72))):
        for y in L:
            z = VLOER + 0.42
            blok(M, D, (x - 0.24, y - 0.24, VLOER), (x + 0.20, y + 0.24, z - 0.10), "kunststof")
            blok(M, D, (x - 0.26, y - 0.25, z - 0.10), (x + 0.26, y + 0.25, z), "stof")
            V, T, N = plat(
                rond([(x - 0.34, z + 0.72), (x - 0.24, z - 0.05), (x - 0.12, z - 0.05), (x - 0.24, z + 0.74)], 0.03, 3),
                0.23,
                "y",
                y,
            )
            M.bij(D, V, T, N, "stof")
    pijp(M, D, [(3.10, STOEL[1], VLOER), (3.02, STOEL[1], 1.40), (2.91, STOEL[1], 1.60)], 0.04, "kunststof", 8)
    a = np.linspace(0, 2 * np.pi, 25)
    pijp(M, "stuur", [(0.22 * np.cos(q), 0.22 * np.sin(q), 0) for q in a], 0.015, "leer", 7)
    for q in (0.5, 2.64, 4.71):
        pijp(M, "stuur", [(0, 0, -0.02), (0.215 * np.sin(q), 0.215 * np.cos(q), 0)], 0.013, "kunststof", 6)
    omwenteling_op(M, "stuur", (0, 0, -0.03), [(0.0, 0.06), (0.05, 0.055), (0.06, 0.02), (0.05, 0.0)], "kunststof")


def opbouw(M):
    mx, bx = (KONT + 0.46) / 2, (0.46 - KONT) / 2
    R = Rooster((KONT - 0.04, 0, 0.52), (0.52, HALF + 0.05, 3.06), 0.022)
    d = doos(R, (mx, 0, 1.80), (bx, HALF, 1.16), 0.06)
    d = smax(d, -(np.sqrt((R.x + AS) ** 2 + (R.z - R_) ** 2) - 0.68) - 9 * np.clip(0.62 - R.y, 0, 1), 0.02)
    # kasten liggen een paar centimeter dieper dan de rand
    for x0, x1, z0, z1 in LUIKEN:
        d = np.maximum(
            d, -doos(R, ((x0 + x1) / 2, HALF + 0.06, (z0 + z1) / 2), ((x1 - x0) / 2, 0.095, (z1 - z0) / 2), 0.012)
        )
    d = np.maximum(d, -doos(R, (KONT - 0.06, 0, 1.62), (0.095, 0.62, 0.90), 0.012))
    q = stel(M, D, R, d, 1500, "remklauw", mat2="kunststof")
    q["s2"] = q["V"][:, 2] - 0.66
    # rolluiken: smalle aluminium latten met een beugel onderaan
    for x0, x1, z0, z1 in LUIKEN:
        n = int(round((z1 - z0) / 0.072))
        for i in range(n):
            z = z0 + (z1 - z0) * i / n
            h = (z1 - z0) / n
            V, T, N = plat([(x0, z), (x1, z), (x1, z + h - 0.004), (x0, z + h - 0.004)], 0.008, "y", HALF - 0.026)
            M.spiegel(D, V, T, N, "metaal", ao=0.9)
        blok(M, D, (x0 + 0.06, HALF - 0.02, z0 + 0.05), (x1 - 0.06, HALF + 0.012, z0 + 0.085), "chroom", True)
    for i in range(24):
        z = 0.74 + 1.76 * i / 24
        blok(M, D, (KONT + 0.018, -0.61, z + 0.006), (KONT + 0.030, 0.61, z + 1.76 / 24 - 0.006), "metaal")
    blok(M, D, (KONT - 0.006, -0.55, 0.80), (KONT + 0.02, 0.55, 0.835), "chroom")
    # witte band rondom, schuine strepen op de achterkant
    for x0, x1 in ((0.34, 0.45), (-1.34, -1.22), (-2.98, -2.86), (KONT + 0.05, -3.90)):
        blok(M, D, (x0, HALF - 0.004, 1.24), (x1, HALF + 0.004, 1.38), "lak2", True)
    for x0, x1 in ((2.02, 3.16), (0.74, 1.92)):
        blok(
            M,
            D,
            (x0, HALF - 0.004, 1.24),
            (x1, HALF + 0.005, 1.38),
            "lak2",
            True,
        )
    for i in range(9):
        z = 0.74 + i * 0.22
        V, T, N = plat([(0.70, z), (1.18, z + 0.22), (1.18, z + 0.33), (0.70, z + 0.11)], 0.004, "x", KONT)
        M.spiegel(D, V, T, N, "lak2")
    tekst(M, "BRANDWEER", 0.22, -1.78, 2.63, HALF + 0.003, "lak2")
    # lampen achter, bumper en trede
    for z0, z1, m in ((0.80, 0.94, "achterlicht"), (0.95, 1.04, "knipper")):
        blok(M, D, (KONT - 0.03, 0.84, z0), (KONT + 0.01, 1.06, z1), m, True)
    blok(M, D, (KONT - 0.22, -1.16, 0.50), (KONT + 0.05, 1.16, 0.60), "metaal")
    # dak: rand, luifel met zoeklicht, ladder en een kist
    for y in (1.10,):
        blok(M, D, (KONT + 0.06, y, 2.94), (0.40, y + 0.05, 3.08), "metaal", True)
    for y in (0.24, 0.66):
        blok(M, D, (KONT - 0.10, y - 0.025, 3.12), (0.62, y + 0.025, 3.19), "metaal")
    for i in range(16):
        x = KONT + 0.02 + i * 0.295
        pijp(M, D, [(x, 0.24, 3.155), (x, 0.66, 3.155)], 0.017, "metaal", 6)
    for x in (-3.4, -0.4):
        blok(M, D, (x, 0.16, 2.95), (x + 0.08, 0.74, 3.12), "kunststof")
    R = Rooster((-3.7, -1.02, 2.92), (-0.9, -0.12, 3.28), 0.025)
    stel(M, D, R, doos(R, (-2.3, -0.57, 3.08), (1.32, 0.38, 0.17), 0.04), 130, "metaal")
    # pompaansluitingen onder het achterste luik, rood afgedopt
    for y in (0.86, -0.86):
        pijp(M, D, [(KONT + 0.02, y, 0.72), (KONT - 0.10, y, 0.72)], 0.075, "remklauw", 14)
    # blauwe lampen; links en rechts knipperen om en om, zie STOF.blauw in src/voertuig.js
    for x, y, b, l in ((2.92, 0.62, 0.28, 0.12), (KONT + 0.18, 0.90, 0.08, 0.08)):
        R = Rooster((x - l - 0.04, 0, 2.94), (x + l + 0.04, y + b + 0.04, 3.22), 0.018)
        q = stel(M, D, R, doos(R, (x, y, 3.06), (l, b, 0.10), 0.05), 90, "blauw")
        q["s3"] = np.sign(q["V"][:, 1]) * 0.2
    blok(M, D, (2.86, -0.30, 2.98), (2.98, 0.30, 3.08), "wit")
    blok(M, D, (2.78, -0.92, 2.93), (3.06, 0.92, 2.99), "kunststof")
    blok(M, D, (KONT + 0.08, 0.80, 2.94), (KONT + 0.28, 1.00, 3.02), "kunststof", True)
    # zes kleine werklampen langs het dak
    for x in (-3.6, -1.9, -0.2):
        blok(M, D, (x, HALF - 0.01, 2.90), (x + 0.24, HALF + 0.02, 2.945), "wit", True)


def onderstel(M):
    for y in (0.40,):
        blok(M, D, (KONT + 0.1, y - 0.05, 0.58), (NEUS - 0.3, y + 0.05, 0.84), "kunststof", True)
    blok(M, D, (-1.2, -0.36, 0.50), (1.3, 0.36, 0.95), "kunststof")
    for x in (AS, -AS):
        pijp(M, D, [(x, -1.0, R_), (x, 1.0, R_)], 0.10, "kunststof", 12)
    # tank en accubak tussen de assen
    R = Rooster((-1.15, 0.5, 0.34), (0.50, HALF, 0.80), 0.022)
    stel(M, "half", R, doos(R, (-0.30, 0.84, 0.57), (0.74, 0.30, 0.20), 0.07), 120, "kunststof")
    # binnenkant van de wielkasten
    for x in (AS, -AS):
        a = np.linspace(-0.12, np.pi + 0.12, 15)
        for q0, q1 in zip(a, a[1:]):
            P = [(x + 0.67 * np.cos(q), R_ + 0.67 * np.sin(q)) for q in (q0, q1)]
            V = np.array(
                [
                    (P[0][0], 0.6, P[0][1]),
                    (P[1][0], 0.6, P[1][1]),
                    (P[1][0], HALF - 0.03, P[1][1]),
                    (P[0][0], HALF - 0.03, P[0][1]),
                ]
            )
            n = np.array([-(np.cos(q0) + np.cos(q1)), 0, -(np.sin(q0) + np.sin(q1))])
            n /= np.linalg.norm(n)
            T = np.array([(0, 1, 2), (0, 2, 3)])
            if np.cross(V[1] - V[0], V[2] - V[0]) @ n < 0:
                T = T[:, ::-1]
            M.spiegel(D, V, T, np.tile(n, (4, 1)), "kunststof", ao=0.45)


if __name__ == "__main__":
    M = Model()
    cabine(M)
    opbouw(M)
    onderstel(M)
    for q in M.delen.pop("half"):
        M.spiegel(D, q["V"], q["T"], q["N"], q["m1"], ao=q["ao"], binnen=q["bin"])
    for deel, b in (("voorwiel", BV), ("achterwiel", BA)):
        wiel(M, deel, R_ + 0.02, b, 0, 0.30)
        # vier ribben rondom, met groeven ertussen
        for i in range(4):
            m, h = b * (i - 1.5) * 0.46, b * 0.19
            omwenteling(
                M, deel, [(R_ - 0.03, m - h), (R_, m - h * 0.9), (R_, m + h * 0.9), (R_ - 0.03, m + h)], 28, "rubber"
            )
    M.delen[D] += M.delen.pop("trekker")  # de schermen
    M.schrijf(
        "brandwagen",
        dict(
            wielen=dict(achter=[-AS, 0.95, R_], voor=[AS, 1.06, R_]),
            stoel=[STOEL[0], STOEL[2]],
            opzij=STOEL[1],
            stuur=[2.87, STOEL[1], 1.64],
            stuurhoek=0.62,
            # blauwe lampen: [x, y, z, halve breedte]
            lampen=[
                [2.92, 0.62, 3.05, 0.26],
                [2.92, -0.62, 3.05, 0.26],
                [KONT + 0.18, 0.90, 3.08, 0.08],
                [KONT + 0.18, -0.90, 3.08, 0.08],
            ],
            pomp=[KONT - 0.12, 0.86, 0.72],
        ),
    )
