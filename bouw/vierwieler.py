"""Zware trekker met vier even grote wielen, alle vier gestuurd. Eigen ontwerp, zonder merk en zonder kenteken.

python bouw/vierwieler.py          maakt public/data/vierwieler.bin en vierwieler.json

x = vooruit, y = links, z = omhoog, meters. De achteras staat op x = 0. De maten zijn die van een trekker van 500 pk: 3,6 m tussen
de assen, 3 m breed, 3,75 m hoog en banden van 2,06 m. De cabine staat tussen de assen, met een vlak dek erachter.
Losse vormen komen uit trekker.py en grotetrekker.py, de bestuurder zet src/trekker.js op de stoel.
"""

from grotetrekker import boog, ruit, scherm
from leven import stel
from trekker import blok, omwenteling_op, pijp
from trekkerwiel import trekkerwiel
from voertuig import *

R_, B_, Y_ = 1.03, 0.355, 1.13  # wiel: straal, halve breedte, plek opzij
AS = 3.60
HAAK = -1.45
VLOER = 1.86
DAK = 3.42
C = 1.62  # midden van de stoel
D = "trekker"


def neus(M):
    # brede kap, naar voren aflopend zodat de bestuurder over de neus heen de grond ziet
    R = Rooster((2.55, 0, 1.36), (5.42, 0.72, 2.66), 0.018)
    kap = doos(R, (3.95, 0, 1.96), (1.38, 0.56, 0.60), 0.10)
    kap = smax(kap, R.z + 0.150 * (R.x - 2.6) + 0.26 * R.y**2 - 2.50, 0.06)
    kap = smax(kap, np.abs(R.y) + 0.36 * (R.z - 2.06) - 0.52, 0.03)
    kap = smax(kap, 1.66 - R.z, 0.03)
    kap = smax(kap, R.x + 0.26 * (R.z - 1.6) + 0.30 * R.y**2 - 5.30, 0.05)
    stel(M, D, R, kap, 950, "lak")
    # zwarte onderkant, iets dieper dan de kap, met lange sleuven opzij
    R = Rooster((2.55, 0, 1.00), (5.40, 0.60, 2.10), 0.02)
    k = doos(R, (3.95, 0, 1.52), (1.36, 0.485, 0.46), 0.06)
    k = smax(k, R.x + 0.24 * (R.z - 1.6) + 0.30 * R.y**2 - 5.25, 0.04)
    stel(M, D, R, k, 320, "kunststof")
    for i in range(8):
        x = 4.55 + i * 0.075
        V, T, N = plat([(x, 1.72), (x + 0.04, 1.72), (x + 0.07, 2.02), (x + 0.03, 2.02)], 0.008, "y", 0.555)
        M.spiegel(D, V, T, N, "pianolak", ao=0.8)
    # neus: liggende lamellen met een lichte lijst eromheen, en led-lampen als twee schuine strepen
    for i in range(9):
        h = 1.16 + i * 0.066
        x = 5.25 - 0.24 * (h - 1.6)
        blok(M, D, (x - 0.06, -0.34, h), (x + 0.012, 0.34, h + 0.024), "kunststof")
    for y0, y1, z in ((0.14, 0.42, 1.80), (0.20, 0.44, 1.87)):
        x = 5.30 - 0.26 * (z - 1.6)
        V, T, N = plat(rond([(y0, z), (y1, z + 0.03), (y1, z + 0.068), (y0, z + 0.038)], 0.012, 3), 0.018, "x", x)
        V[:, 0] -= 0.30 * V[:, 1] ** 2 - 0.004
        M.spiegel(D, V, T, N, "koplamp")


def onderstel(M):
    # doorlopend frame van voor tot achter: daar hangt alles aan
    blok(M, D, (-0.95, -0.42, 0.86), (5.05, 0.42, 1.26), "kunststof")
    blok(M, D, (-0.70, -0.52, 1.22), (2.7, 0.52, 1.60), "kunststof")
    for x in (0, AS):
        pijp(M, D, [(x, -0.80, R_), (x, 0.80, R_)], 0.20, "kunststof", 14)
        omwenteling_as(M, x)
        # stuurstang en fusees: beide assen sturen
        pijp(M, D, [(x - 0.42, -0.70, 0.86), (x - 0.42, 0.70, 0.86)], 0.035, "chroom", 8)
        for s in (1, -1):
            pijp(M, D, [(x - 0.42, 0.66 * s, 0.86), (x, 0.74 * s, 0.92)], 0.05, "kunststof", 8)
            blok(M, D, (x - 0.13, 0.70 * s - 0.05, 0.72), (x + 0.13, 0.70 * s + 0.05, 1.34), "kunststof")
        pijp(M, D, [(x + 0.22, 0.52, 0.90), (x + 0.10, 0.44, 1.34)], 0.045, "chroom", 8, True)
    # tank links en gereedschapskist rechts, tussen de wielen
    R = Rooster((1.10, 0.40, 0.62), (2.52, 1.24, 1.66), 0.02)
    stel(M, "half", R, doos(R, (1.81, 0.80, 1.14), (0.58, 0.36, 0.42), 0.10), 170, "kunststof")
    # trap naar de cabine, met leuningen
    for i, h in enumerate((0.46, 0.80, 1.14, 1.48)):
        blok(M, D, (1.58, 1.10 - 0.02 * i, h), (2.06, 1.40 - i * 0.04, h + 0.035), "metaal", True)
    for x in (1.56, 2.05):
        blok(M, D, (x, 1.24, 0.44), (x + 0.025, 1.29, 1.84), "kunststof", True)
        pijp(M, D, [(x + 0.012, 1.26, 1.80), (x + 0.012, 1.22, 2.42), (x + 0.012, 1.02, 2.52)], 0.018, "velg", 7, True)
    # plateau langs de deur
    blok(M, D, (1.12, 0.78, 1.80), (2.50, 1.26, 1.85), "metaal", True)
    # gewicht in de voorste hef, rond afgewerkt, met een trekpen
    R = Rooster((5.02, 0, 0.62), (5.92, 0.78, 1.32), 0.018)
    g = doos(R, (5.52, 0, 0.97), (0.32, 0.68, 0.28), 0.10)
    g = smax(g, R.x + 0.40 * R.y**2 - 5.80, 0.05)
    stel(M, D, R, g, 240, "lak")
    blok(M, D, (4.95, 0.24, 0.84), (5.26, 0.36, 1.04), "metaal", True)
    blok(M, D, (5.765, -0.42, 1.00), (5.80, 0.42, 1.03), "remklauw")


def omwenteling_as(M, x):
    """bol huis van het differentieel midden in de as"""
    R = Rooster((x - 0.42, 0, 0.66), (x + 0.42, 0.44, 1.40), 0.022)
    d = np.sqrt((R.x - x) ** 2 + (R.y * 0.95) ** 2 + (R.z - R_) ** 2) - 0.33
    stel(M, D, R, d, 90, "kunststof")


def achterkant(M):
    # vlak dek achter de cabine met een rand, een kist en de radiateur van de hydrauliek
    blok(M, D, (-0.92, -0.80, 1.60), (0.62, 0.80, 1.68), "metaal")
    R = Rooster((-0.98, 0, 1.52), (0.62, 0.90, 1.80), 0.02)
    stel(
        M,
        D,
        R,
        smax(
            doos(R, (-0.17, 0, 1.64), (0.76, 0.83, 0.10), 0.05),
            -doos(R, (-0.17, 0, 1.76), (0.70, 0.77, 0.08), 0.02),
            0.01,
        ),
        170,
        "lak",
    )
    R = Rooster((-0.72, 0, 1.66), (0.06, 0.66, 2.14), 0.02)
    stel(M, D, R, doos(R, (-0.34, 0, 1.88), (0.31, 0.58, 0.20), 0.06), 130, "lak")
    for y in (-0.30, 0.30):
        blok(M, D, (-0.665, y - 0.05, 1.92), (-0.648, y + 0.05, 1.99), "chroom")
    for x in (0.16, 0.30, 0.44):
        blok(M, D, (x, -0.62, 1.68), (x + 0.045, 0.62, 2.22), "kunststof")
    blok(M, D, (0.13, -0.66, 2.20), (0.52, 0.66, 2.25), "kunststof")
    # leuning om het dek
    for y in (0.78,):
        pijp(M, D, [(-0.86, y, 1.66), (-0.86, y, 2.12), (0.02, y, 2.12), (0.02, y, 1.66)], 0.018, "velg", 7, True)
    # hefinrichting: onderarmen, hefstangen en topstang
    pijp(M, D, [(-0.55, 0.40, 0.88), (-1.60, 0.50, 0.74)], 0.055, "kunststof", 9, True)
    pijp(M, D, [(-0.95, 0.42, 1.52), (-1.22, 0.47, 0.80)], 0.038, "chroom", 8, True)
    pijp(M, D, [(-0.80, 0.42, 1.46), (-1.02, 0.42, 1.54)], 0.060, "kunststof", 8, True)
    pijp(M, D, [(-0.90, 0, 1.30), (-1.42, 0, 1.22)], 0.042, "metaal", 8)
    omwenteling_op(M, D, (-1.60, 0.50, 0.68), [(0.0, 0.07), (0.12, 0.07), (0.13, 0.03), (0.13, 0.0)], "metaal")
    omwenteling_op(M, D, (-1.60, -0.50, 0.68), [(0.0, 0.07), (0.12, 0.07), (0.13, 0.03), (0.13, 0.0)], "metaal")
    # trekhaak en aftakas
    blok(M, D, (HAAK - 0.05, -0.10, 0.50), (-0.60, 0.10, 0.60), "metaal")
    blok(M, D, (-0.98, -0.20, 0.50), (-0.78, 0.20, 1.10), "kunststof")
    pijp(M, D, [(-0.90, 0, 0.86), (-1.10, 0, 0.86)], 0.032, "chroom", 8)
    # snelkoppelingen in twee rijen
    for i in range(5):
        for h, m in ((1.36, "remklauw"), (1.46, "metaal")):
            pijp(M, D, [(-0.92, 0.10 + i * 0.06, h), (-1.03, 0.10 + i * 0.06, h)], 0.021, m, 7, True)
    # achterlichten op de spatborden
    for y0, y1, m in ((1.16, 1.23, "achterlicht"), (1.26, 1.32, "knipper")):
        blok(M, D, (-1.115, y0, 1.42), (-1.06, y1, 1.66), m, True)
    blok(M, D, (-1.09, 1.12, 1.39), (-0.96, 1.36, 1.69), "kunststof", True)
    pijp(M, D, [(-1.02, 0.80, 1.52), (-1.02, 1.14, 1.52)], 0.025, "kunststof", 7, True)


def spatborden(M):
    for x, van, tot in ((0, 30, 156), (AS, 24, 150)):
        boog(M, (x, Y_ + 0.02, R_), R_ + 0.12, 0.35, van, tot, "lak" if x == 0 else "kunststof", 0.028, 16)
        boog(M, (x, Y_ + 0.375, R_), R_ + 0.105, 0.022, van - 2, tot + 2, "kunststof", 0.050, 16)
        pijp(M, D, [(x, 0.50, 1.50), (x, 0.80, R_ + 1.13)], 0.035, "kunststof", 8, True)


# omtrek van het glas aan een kant, van voor naar achter
ONDER = [(2.52, 0.0, 2.46), (2.505, 0.28, 2.43), (2.46, 0.52, 2.32), (2.38, 0.68, 2.12), (2.33, 0.73, 1.98)]
ZIJ = [(2.33, 0.73, 1.98), (2.05, 0.765, 1.96), (1.70, 0.78, 1.96), (1.40, 0.78, 1.98)]
ZIJ2 = [(1.40, 0.78, 1.98), (1.12, 0.77, 2.10), (0.80, 0.73, 2.22)]
ACHTER = [(0.80, 0.73, 2.22), (0.72, 0.58, 2.24), (0.68, 0.30, 2.24), (0.67, 0.0, 2.24)]


def boven(P):
    """dezelfde lijn aan de dakrand: de voorruit staat iets achterover en de cabine wordt naar boven breder"""
    return [(x - 0.17 * np.clip((x - 1.4) / 1.1, 0, 1) - 0.01, y * 1.05, DAK) for x, y, _ in P]


def cabine(M):
    for P, n in ((ONDER, 6), (ZIJ, 1), (ZIJ2, 1), (ACHTER, 1)):
        P = kromme(P, 4)
        V, T, N = ruit(M, P, boven([tuple(p) for p in P]), n)
        # ruit() kijkt vanaf x = 0,3 naar buiten; deze cabine staat verder naar voren
        uit = (N * (V * [1, 1, 0] - [1.55, 0, 0])).sum(1).mean()
        if uit < 0:
            N, T = -N, T[:, ::-1]
        M.spiegel("glas", V, T, N, "kunststof")
        pijp(M, D, [tuple(p) for p in P], 0.020, "pianolak", 6, True)
    for p, r in ((ONDER[-1], 0.038), (ZIJ[-1], 0.034), (ZIJ2[-1], 0.040)):
        pijp(M, D, [p, *boven([p])], r, "pianolak", 8, True)
    pijp(M, D, [(2.33, 0.73, 1.98), (2.30, 0.70, VLOER - 0.06)], 0.04, "pianolak", 8, True)
    blok(M, D, (1.48, 0.79, 2.28), (1.66, 0.815, 2.31), "chroom", True)  # deurgreep
    # vloer en wanden onder het glas
    blok(M, D, (0.70, -0.60, VLOER - 0.22), (2.34, 0.60, VLOER), "tapijt")
    blok(M, D, (0.66, -0.64, VLOER - 0.20), (0.71, 0.64, 2.25), "kunststof")
    P = [
        (2.33, VLOER - 0.2),
        (2.33, 1.98),
        (2.05, 1.96),
        (1.70, 1.96),
        (1.40, 1.98),
        (1.12, 2.10),
        (0.80, 2.22),
        (0.70, 2.23),
    ]
    V, T, N = plat(P + [(0.70, VLOER - 0.2)], 0.012, "y", 0.0)
    binnen = N[:, 1] < -0.5
    V[:, 1] += 0.60 + 0.15 * np.clip((V[:, 2] - 1.7) / 0.28, 0, 1)
    M.spiegel(D, V, T, N, np.where(binnen, MAT["stof"], MAT["kunststof"]), ao=0.75)
    blok(M, D, (2.30, -0.58, 1.60), (2.42, 0.58, 2.10), "kunststof")
    # dak met een ruime luifel, zwarte onderrand
    R = Rooster((0.44, 0, 3.32), (2.78, 1.04, 3.80), 0.018)
    dak = doos(R, (1.58, 0, 3.53), (1.04, 0.90, 0.17), 0.12)
    dak = smax(dak, R.z + 0.09 * R.y**2 + 0.05 * (R.x - 1.5) ** 2 - 3.685, 0.05)
    dak = smax(dak, R.x + 0.26 * R.y**2 - 2.60, 0.05)
    stel(M, D, R, dak, 520, lambda v, n: np.where(v[:, 2] < 3.475, MAT["pianolak"], MAT["lak"]))
    # werklampen rondom
    for y in (0.12, 0.36, 0.60):
        x = 2.60 - 0.26 * (y + 0.07) ** 2
        blok(M, D, (x - 0.03, y, 3.44), (x + 0.010, y + 0.15, 3.495), "wit", True)
        blok(M, D, (0.535, y, 3.44), (0.57, y + 0.13, 3.50), "wit", True)
    omwenteling_op(M, D, (0.86, 0.62, 3.62), [(0.0, 0.19), (0.05, 0.17), (0.062, 0.04), (0.066, 0.0)], "knipper")
    omwenteling_op(M, D, (2.25, 0, 3.63), [(0.0, 0.10), (0.10, 0.08), (0.14, 0.02), (0.14, 0.0)], "velg")


def binnen(M):
    lo, hi = C - 0.62, C + 0.32
    R = Rooster((lo, 0, VLOER), (hi, 0.40, VLOER + 1.30), 0.018)
    z = VLOER + 0.30
    s = doos(R, (C, 0, z - 0.02), (0.26, 0.26, 0.065), 0.055)
    s = smin(s, doos(R, (C, 0.235, z + 0.015), (0.24, 0.045, 0.07), 0.04), 0.05)
    rug = R.x - C + 0.15 + 0.16 * (R.z - z)
    s = smin(s, smax(np.abs(rug + 0.14) - 0.055, doos(R, (C - 0.33, 0, z + 0.31), (0.3, 0.25, 0.34), 0.10), 0.05), 0.04)
    s = np.minimum(s, doos(R, (C - 0.385, 0, z + 0.80), (0.05, 0.14, 0.10), 0.045))
    s = np.minimum(s, doos(R, (C - 0.02, 0, z - 0.18), (0.17, 0.17, 0.12), 0.03))
    leer = lambda v, n: np.where(
        v[:, 2] < z - 0.10, MAT["kunststof"], np.where(abs(v[:, 1]) > 0.19, MAT["leer"], MAT["stof"])
    )
    stel(M, D, R, s, 250, leer)
    # armleuning rechts met rijhendel en scherm
    blok(M, D, (C - 0.13, -0.43, z + 0.16), (C + 0.37, -0.31, z + 0.23), "kunststof")
    blok(M, D, (C - 0.10, -0.41, z - 0.06), (C, -0.33, z + 0.16), "kunststof")
    pijp(M, D, [(C + 0.29, -0.37, z + 0.23), (C + 0.32, -0.37, z + 0.34)], [0.018, 0.034], "remklauw", 9)
    pijp(M, D, [(C + 0.37, -0.40, z + 0.21), (C + 0.51, -0.46, z + 0.34)], 0.014, "kunststof", 6)
    scherm(M, (C + 0.53, -0.47, z + 0.44), 0.30, 0.17, 0.45, 1)
    # stuurkolom, meters en pedalen
    pijp(M, D, [(C + 0.80, 0, VLOER), (C + 0.68, 0, z + 0.06), (C + 0.53, 0, z + 0.24)], 0.045, "kunststof", 9)
    scherm(M, (C + 0.74, 0, z + 0.27), 0.25, 0.125, 0.0, 0)
    for y in (-0.16, -0.27):
        blok(M, D, (C + 0.60, y - 0.04, VLOER + 0.03), (C + 0.63, y + 0.04, VLOER + 0.20), "metaal")
    a = np.linspace(0, 2 * np.pi, 25)
    pijp(M, "stuur", [(0.20 * np.cos(q), 0.20 * np.sin(q), 0) for q in a], 0.015, "leer", 7)
    for q in (0.5, 2.64, 4.71):
        pijp(M, "stuur", [(0, 0, -0.02), (0.195 * np.sin(q), 0.195 * np.cos(q), 0)], 0.012, "metaal", 6)
    omwenteling_op(M, "stuur", (0, 0, -0.03), [(0.0, 0.05), (0.05, 0.045), (0.06, 0.02), (0.05, 0.0)], "kunststof")


def rest(M):
    # dikke uitlaat rechts naast de cabine, luchtinlaat links
    pijp(M, D, [(2.62, -0.62, 1.60), (2.62, -0.72, 1.95), (2.62, -0.74, 2.95)], 0.115, "pianolak", 14)
    pijp(M, D, [(2.62, -0.74, 2.93), (2.62, -0.74, 3.42), (2.52, -0.74, 3.64)], 0.066, "chroom", 12)
    pijp(M, D, [(2.62, 0.60, 1.60), (2.62, 0.70, 1.95), (2.62, 0.72, 2.46)], 0.090, "pianolak", 12)
    omwenteling_op(M, D, (2.62, 0.72, 2.46), [(0.0, 0.13), (0.10, 0.13), (0.15, 0.06), (0.15, 0.0)], "pianolak")
    # spiegels
    pijp(M, D, [(2.22, 0.80, 3.28), (2.40, 1.24, 3.26), (2.40, 1.30, 3.10)], 0.018, "pianolak", 6, True)
    V, T, N = plat(rond([(1.18, 2.62), (1.44, 2.62), (1.44, 3.14), (1.18, 3.14)], 0.05, 4), 0.03, "x", 2.42)
    M.spiegel(D, V, T, N, "pianolak")
    V, T, N = plat(rond([(1.20, 2.64), (1.42, 2.64), (1.42, 3.12), (1.20, 3.12)], 0.04, 4), 0.004, "x", 2.387)
    M.spiegel(D, V, T, N, "spiegel")
    pijp(M, D, [(2.54, 0.02, 2.48), (2.47, -0.36, 2.84)], 0.008, "kunststof", 5)


if __name__ == "__main__":
    M = Model()
    neus(M)
    onderstel(M)
    achterkant(M)
    spatborden(M)
    cabine(M)
    binnen(M)
    rest(M)
    for q in M.delen.pop("half"):
        M.spiegel(D, q["V"], q["T"], q["N"], q["m1"], ao=q["ao"], binnen=q["bin"])
    trekkerwiel(M, "achterwiel", R_, B_, 0.56, 20, "diep")
    trekkerwiel(M, "voorwiel", R_, B_, 0.56, 20, "vlak")
    M.schrijf(
        "vierwieler",
        dict(
            wielen=dict(achter=[0, Y_, R_], voor=[AS, Y_, R_]),
            haak=HAAK,
            voor=5.80,
            stoel=[C, VLOER + 0.38],
            stuur=[C + 0.51, 0, VLOER + 0.56],
            stuurhoek=0.68,
        ),
    )
