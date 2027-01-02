"""Zware trekker met vier even grote wielen, alle vier gestuurd. Eigen ontwerp, zonder merk en zonder kenteken.

python bouw/vierwieler.py          maakt public/data/vierwieler.bin en vierwieler.json

x = vooruit, y = links, z = omhoog, meters. De achteras staat op x = 0. De maten zijn die van een trekker van 500 pk: 3,6 m tussen
de assen, 3 m breed, 3,75 m hoog en banden van 2,06 m. De cabine staat tussen de assen, met een vlak dek erachter.
Losse vormen komen uit trekker.py en grotetrekker.py, de bestuurder zet src/trekker.js op de stoel.
"""

from grotetrekker import scherm
from leven import stel
from trekker import blok, omwenteling_op, pijp
from trekkerwiel import trekkerwiel
from trekkervormen import Kap, dak, glad, glaswerk, koplamp, lap, omlijst, opschrift, spatbord
from voertuig import *

R_, B_, Y_ = 1.03, 0.355, 1.13  # wiel: straal, halve breedte, plek opzij
AS = 3.60
HAAK = -1.45
VLOER = 1.86
DAK = 3.42
C = 1.62  # midden van de stoel
D = "trekker"


def neus(M):
    """brede kap, naar voren aflopend zodat de bestuurder over de neus heen de grond ziet"""
    k = Kap(
        5.20,
        top=lambda x: 2.475 - 0.10 * (x - 2.55) - 0.016 * (x - 2.55) ** 2 - 0.05 * glad(4.85, 5.20, x),
        wijd=lambda x: 0.56 - 0.03 * glad(2.6, 4.4, x) - 0.03 * glad(4.7, 5.20, x),
        rond=lambda x: 0.10 + 0.03 * glad(4.6, 5.20, x),
        onder=lambda x: 1.60 - 0.42 * glad(3.0, 4.9, x),
        bol=0.085,
        schuin=0.20,
        kroon=0.030,
        x0=2.55,
    )
    lijn = lambda x: 2.06 - 0.07 * (x - 2.55) - 0.40 * glad(3.9, 5.0, x)
    zij = lambda V: np.where(V[:, 1] > 0.35, lijn(V[:, 0]) - V[:, 2], -1)
    rooster = np.array([(-1, 1.0), (0.38, 1.0), (0.40, 1.55), (0.47, 1.72), (0.46, 1.90), (0.30, 1.96), (-1, 1.965)])
    k.maak(M, zij, rooster, lambda V: V[:, 0] - 2.76)
    koplamp(M, k, 0.325, 1.825, 0.115, 0.042, 0.018)
    koplamp(M, k, 0.345, 1.690, 0.065, 0.026, 0.006)
    for z in np.arange(1.28, 1.60, 0.10):
        P = [(float(k.op(y, z, 0.006)), y, z) for y in np.linspace(-0.37, 0.37, 9)]
        pijp(M, D, P, 0.014, "kunststof", 6)
    for i in range(3):
        x = 2.86 + i * 0.44
        f = lap(
            M,
            k,
            [(x, 1.64), (x + 0.36, 1.62), (x + 0.41, 1.93 - i * 0.03), (x + 0.05, 1.96 - i * 0.03)],
            "gaas",
            0.005,
            4,
        )
        omlijst(M, f, 0.010)
    opschrift(M, k, "530", 3.22, 2.19, 0.12, "kunststof")
    # blok en radiateur onder de kap
    blok(M, D, (2.55, -0.44, 1.20), (4.60, 0.44, 1.62), "kunststof")
    blok(M, D, (4.55, -0.42, 1.06), (5.00, 0.42, 1.50), "kunststof")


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
    stel(M, D, R, g, 240, "kunststof")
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
    for x, van, tot in ((0, 28, 156), (AS, 24, 152)):
        if x == 0:
            spatbord(M, (x, R_), R_ + 0.145, van, tot, Y_ - 0.33, Y_ + 0.08, "lak", 0.34, 0.03, 22, 0.35)
        spatbord(
            M,
            (x, R_),
            R_ + 0.125,
            van,
            tot,
            Y_ + 0.0 if x == 0 else Y_ - 0.33,
            Y_ + 0.37,
            "kunststof",
            0.10,
            0.08,
            22,
            0.35,
        )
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
    glaswerk(M, (ONDER, ZIJ, ZIJ2, ACHTER), boven, (1.55, 0, 2.7))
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
    dak(M, (1.58, 3.50), 1.10, 0.95, 7, 0.06, "lak", (0.05, 0.06, 5), (0.14, 0.38, 0.62), 0.19)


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
