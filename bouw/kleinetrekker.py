"""De kleine trekker waar je zelf in rijdt, met dezelfde bouw als de grote. Eigen ontwerp, zonder merk en zonder kenteken.

python bouw/kleinetrekker.py          maakt public/data/kleinetrekker.bin en kleinetrekker.json

x = vooruit, y = links, z = omhoog, meters. De achteras staat op x = 0. Wielen, trekhaak en stoel staan waar ze in
bouw/trekker.py staan, want de werktuigen passen daarop. Die lichtere trekker blijft voor het verkeer en de klussen.
"""

from gladvorm import vlies
from grotetrekker import scherm
from leven import stel
from trekker import AS, BA, BV, HAAK, RA, RV, YA, YV, blok, omwenteling_op, pijp
from trekkervormen import Kap, achterlicht, dak, glad, glaswerk, koplamp, lap, omlijst, opschrift, spatbord, uitlaat
from trekkerwiel import trekkerwiel
from voertuig import *

D = "trekker"
VLOER = 1.10
DAK = 2.50
# omtrek van het glas aan een kant, van voor naar achter
ONDER = [(0.98, 0.0, 1.70), (0.97, 0.22, 1.69), (0.94, 0.42, 1.60), (0.91, 0.56, 1.44), (0.90, 0.61, 1.36)]
ZIJ = [(0.90, 0.61, 1.36), (0.68, 0.625, 1.52), (0.42, 0.64, 1.68), (0.20, 0.645, 1.755), (0.0, 0.645, 1.775)]
ZIJ2 = [(0.0, 0.645, 1.775), (-0.28, 0.63, 1.745), (-0.53, 0.59, 1.62)]
ACHTER = [(-0.53, 0.59, 1.62), (-0.57, 0.48, 1.53), (-0.59, 0.24, 1.52), (-0.60, 0.0, 1.52)]


def neus(M):
    k = Kap(
        2.90,
        top=lambda x: 1.775 - 0.070 * (x - 0.98) - 0.030 * (x - 0.98) ** 2 - 0.04 * glad(2.65, 2.90, x),
        wijd=lambda x: 0.385 - 0.025 * glad(1.0, 2.0, x) - 0.025 * glad(2.5, 2.90, x),
        rond=lambda x: 0.075 + 0.025 * glad(2.4, 2.90, x),
        onder=lambda x: 1.20 - 0.20 * glad(1.4, 2.7, x),
        bol=0.07,
        schuin=0.16,
        kroon=0.022,
        x0=0.98,
    )
    lijn = lambda x: 1.49 - 0.06 * (x - 0.98) - 0.34 * glad(1.95, 2.75, x)
    zij = lambda V: np.where(V[:, 1] > 0.24, lijn(V[:, 0]) - V[:, 2], -1)
    rooster = np.array([(-1, 0.8), (0.24, 0.8), (0.255, 1.26), (0.305, 1.34), (0.30, 1.50), (0.20, 1.535), (-1, 1.54)])
    k.maak(M, zij, rooster, lambda V: V[:, 0] - 1.12)
    koplamp(M, k, 0.195, 1.435, 0.085, 0.037, 0.010)
    for z in (1.08, 1.18, 1.28):
        P = [(float(k.op(y, z, 0.005)), y, z) for y in np.linspace(-0.235, 0.235, 7)]
        pijp(M, D, P, 0.009, "kunststof", 6)
    for i in range(2):
        x = 1.20 + i * 0.34
        f = lap(
            M,
            k,
            [(x, 1.24), (x + 0.27, 1.22), (x + 0.31, 1.43 - i * 0.02), (x + 0.04, 1.45 - i * 0.02)],
            "gaas",
            0.004,
            4,
        )
        omlijst(M, f, 0.008)
    opschrift(M, k, "120", 1.45, 1.545, 0.085)
    # blok, radiateur en leidingen onder de kap
    blok(M, D, (0.90, -0.27, 0.62), (2.62, 0.27, 1.20), "kunststof")
    blok(M, D, (2.50, -0.26, 0.74), (2.86, 0.26, 1.00), "kunststof")
    for x, h, r in ((1.92, 0.96, 0.060), (1.66, 0.92, 0.045)):
        pijp(M, D, [(x, 0.29, h), (x + 0.22, 0.29, h)], r, "metaal", 9, True)
    pijp(
        M, D, [(1.70, 0.28, 1.14), (1.86, 0.31, 1.06), (2.20, 0.30, 1.04), (2.44, 0.27, 1.10)], 0.022, "rubber", 7, True
    )


def onderstel(M):
    blok(M, D, (-0.45, -0.30, 0.58), (0.95, 0.30, 1.02), "kunststof")
    pijp(M, D, [(0, -0.62, RA), (0, 0.62, RA)], 0.17, "kunststof", 12)
    pijp(M, D, [(AS, -0.66, RV), (AS, 0.66, RV)], 0.085, "kunststof", 10)
    pijp(M, D, [(AS, 0.50, RV), (AS, 0.62, RV)], 0.125, "kunststof", 12, True)
    blok(M, D, (AS - 0.16, -0.20, 0.50), (AS + 0.16, 0.20, 0.78), "kunststof")
    # stuurcilinder, spoorstang en aandrijfas
    pijp(M, D, [(AS - 0.16, 0.06, 0.52), (AS - 0.16, 0.38, 0.52)], 0.030, "kunststof", 8, True)
    pijp(M, D, [(AS - 0.16, 0.36, 0.52), (AS - 0.12, 0.54, 0.53)], 0.014, "chroom", 7, True)
    pijp(M, D, [(0.80, 0, 0.58), (AS - 0.16, 0, 0.52)], 0.036, "metaal", 8)
    # losse gewichten voorop
    for i in range(8):
        P = [(2.90, 0.60), (3.05, 0.58), (3.14, 0.66), (3.17, 0.80), (3.14, 0.92), (3.07, 0.96), (2.90, 0.96)]
        V, T, N = plat(rond(P, 0.025, 3), 0.036, "y", -0.287 + i * 0.082)
        M.bij(D, V, T, N, "kunststof", ao=0.9)
    # tank, treden en gereedschapskist
    V, T, N = plat(rond([(0.92, 0.50), (1.70, 0.50), (1.70, 0.98), (0.92, 0.98)], 0.06, 4), 0.30, "y", 0.45)
    M.spiegel(D, V, T, N, "kunststof", ao=0.85)
    for x in (1.10, 1.50):
        pijp(M, D, [(x, 0.30, 0.99), (x, 0.56, 0.99), (x, 0.606, 0.95), (x, 0.606, 0.52)], 0.010, "metaal", 5, True)
    for i, h in enumerate((0.42, 0.68)):
        blok(M, D, (0.98, 0.62, h), (1.34, 0.82 - i * 0.04, h + 0.028), "metaal", True)
    for x in (0.97, 1.33):
        blok(M, D, (x, 0.76, 0.41), (x + 0.02, 0.80, 0.94), "kunststof", True)
    # hefinrichting, topstang, koppelingen en trekhaak
    pijp(M, D, [(-0.25, 0.30, 0.62), (-0.98, 0.40, 0.55)], 0.032, "kunststof", 7, True)
    pijp(M, D, [(-0.50, 0.30, 1.05), (-0.74, 0.36, 0.60)], 0.022, "chroom", 7, True)
    pijp(M, D, [(-0.42, 0, 0.94), (-0.84, 0, 0.88)], 0.025, "metaal", 7)
    blok(M, D, (HAAK - 0.05, -0.07, 0.50), (-0.40, 0.07, 0.58), "metaal")
    blok(M, D, (-0.56, -0.13, 0.44), (-0.44, 0.13, 0.80), "kunststof")
    for i in range(3):
        y = 0.13 + i * 0.05
        pijp(M, D, [(-0.56, y, 1.02), (-0.64, y, 1.02)], 0.017, "remklauw", 7, True)
        pijp(M, D, [(-0.62, y, 1.02), (-0.76, y, 0.97), (-0.80, y * 0.8, 0.74)], 0.010, "rubber", 5)


def cabine(M):
    boven = lambda P: [(x - 0.17 * np.clip((x - 0.1) / 0.85, 0, 1), y * 1.06, DAK) for x, y, _ in P]
    glaswerk(M, (ONDER, ZIJ, ZIJ2, ACHTER), boven, (0.2, 0, 2.0), 0.022)
    # dichte voorwand, vloer, achterwand en deurpanelen
    P = kromme(ONDER, 4)
    t = np.linspace(0, 1, len(P))
    wand = lambda u, v: (
        np.interp(u, t, P[:, 0]),
        np.interp(u, t, P[:, 1]) * (1 - 0.08 * v),
        np.interp(u, t, P[:, 2]) * (1 - v) + 0.96 * v,
    )
    vlies(M, D, wand, len(P) - 1, 3, "kunststof", (0.2, 0, 1.3), ao=0.7)
    blok(M, D, (0.90, -0.34, 0.95), (1.06, 0.34, 1.68), "kunststof")
    blok(M, D, (-0.55, -0.54, 0.98), (0.92, 0.54, VLOER), "tapijt")
    blok(M, D, (-0.58, -0.56, 1.00), (-0.52, 0.56, 1.54), "kunststof")
    Q = [
        (0.90, 1.00),
        (0.90, 1.36),
        (0.68, 1.52),
        (0.42, 1.68),
        (0.20, 1.755),
        (0.0, 1.775),
        (-0.28, 1.745),
        (-0.53, 1.62),
    ]
    V, T, N = plat(Q + [(-0.55, 1.00)], 0.012, "y", 0.0)
    dicht = N[:, 1] < -0.5
    V[:, 1] += 0.55 + 0.08 * np.clip((V[:, 2] - 1.1) / 0.4, 0, 1)
    M.spiegel(D, V, T, N, np.where(dicht, MAT["stof"], MAT["kunststof"]), ao=0.75)
    blok(M, D, (0.06, 0.655, 1.80), (0.19, 0.69, 1.83), "kunststof", True)
    pijp(
        M,
        D,
        [(0.95, 0.66, 1.50), (0.97, 0.71, 1.58), (0.90, 0.71, 2.00), (0.86, 0.67, 2.07)],
        0.013,
        "kunststof",
        6,
        True,
    )
    dak(M, (0.08, 2.57), 0.84, 0.79, 7, 0.03, "lak", (0.04, 0.05, 6), (0.13, 0.37, 0.58), 0.14)
    # spiegels en ruitenwisser
    pijp(M, D, [(0.80, 0.66, 2.38), (0.95, 0.94, 2.36), (0.95, 0.98, 2.28)], 0.013, "kunststof", 6, True)
    V, T, N = plat(rond([(0.89, 1.96), (1.09, 1.96), (1.09, 2.31), (0.89, 2.31)], 0.04, 4), 0.026, "x", 0.965)
    M.spiegel(D, V, T, N, "pianolak")
    V, T, N = plat(rond([(0.905, 1.975), (1.075, 1.975), (1.075, 2.295), (0.905, 2.295)], 0.03, 4), 0.004, "x", 0.940)
    M.spiegel(D, V, T, N, "spiegel")
    pijp(M, D, [(0.995, 0.02, 1.71), (0.93, -0.28, 2.02)], 0.007, "kunststof", 5)


def binnen(M):
    R = Rooster((-0.45, 0, 1.08), (0.30, 0.32, 2.14), 0.018)
    s = smin(
        doos(R, (0.02, 0, 1.36), (0.24, 0.24, 0.06), 0.05), doos(R, (-0.27, 0, 1.70), (0.055, 0.22, 0.32), 0.05), 0.05
    )
    s = np.minimum(s, doos(R, (0.0, 0, 1.18), (0.16, 0.16, 0.14), 0.03))
    s = np.minimum(s, doos(R, (-0.28, 0, 2.06), (0.04, 0.12, 0.05), 0.035))
    stel(M, D, R, s, 200, lambda v, n: np.where(v[:, 2] < 1.28, MAT["kunststof"], MAT["stof"]))
    # armleuning met hendels, stuurkolom, meters en pedalen
    blok(M, D, (-0.06, -0.38, 1.52), (0.34, -0.29, 1.58), "kunststof")
    blok(M, D, (-0.04, -0.37, 1.12), (0.06, -0.30, 1.52), "kunststof")
    for i, m in enumerate(("remklauw", "kunststof", "knipper")):
        x = 0.16 + i * 0.07
        pijp(M, D, [(x, -0.335, 1.57), (x + 0.02, -0.335, 1.66)], [0.007, 0.016], m, 7)
    pijp(M, D, [(0.84, 0, VLOER), (0.70, 0, 1.42), (0.55, 0, 1.60)], 0.036, "kunststof", 8)
    blok(M, D, (0.76, -0.24, 1.40), (0.92, 0.24, 1.58), "kunststof")
    scherm(M, (0.755, 0, 1.655), 0.21, 0.105, 0.0, 0)
    for y in (-0.14, -0.24, 0.16):
        blok(M, D, (0.74, y - 0.035, VLOER + 0.02), (0.765, y + 0.035, VLOER + 0.15), "metaal")
    a = np.linspace(0, 2 * np.pi, 23)
    pijp(M, "stuur", [(0.19 * np.cos(q), 0.19 * np.sin(q), 0) for q in a], 0.014, "rubber", 7)
    for q in (0.5, 2.64, 4.71):
        pijp(M, "stuur", [(0, 0, -0.02), (0.185 * np.sin(q), 0.185 * np.cos(q), 0)], 0.011, "metaal", 6)
    pijp(M, "stuur", [(0, 0, -0.04), (0, 0, 0.012)], 0.045, "kunststof", 12)


if __name__ == "__main__":
    M = Model()
    neus(M)
    onderstel(M)
    spatbord(M, (0, RA), RA + 0.115, 16, 158, 0.60, 0.89, "lak", 0.32, 0.03, 22, 0.25)
    spatbord(M, (0, RA), RA + 0.098, 18, 156, 0.79, 1.07, "kunststof", 0.05, 0.08, 20, 0.25)
    spatbord(M, (AS, RV), RV + 0.085, 36, 150, 0.60, 0.985, "kunststof", 0.08, 0.05, 14, 0.2)
    pijp(M, D, [(AS - 0.04, 0.50, RV + 0.04), (AS - 0.04, 0.62, RV * 2 + 0.06)], 0.018, "kunststof", 6, True)
    achterlicht(M, -0.945, 0.90, 1.05)
    cabine(M)
    binnen(M)
    uitlaat(M, 1.14, -0.47, 1.46, 2.06, 0.062, [(1.13, -0.47, 2.46), (1.07, -0.47, 2.55)])
    trekkerwiel(M, "achterwiel", RA, BA, 0.46, 17, "diep", 0.045)
    trekkerwiel(M, "voorwiel", RV, BV, 0.29, 14, "vlak", 0.036)
    M.schrijf(
        "kleinetrekker",
        dict(
            wielen=dict(achter=[0, YA, RA], voor=[AS, YV, RV]),
            haak=HAAK,
            voor=3.18,
            stoel=[0.02, 1.45],
            stuur=[0.55, 0, 1.64],
            stuurhoek=0.68,
        ),
    )
