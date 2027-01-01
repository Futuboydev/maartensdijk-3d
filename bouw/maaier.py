"""De frontmaaier en de zijmaaier voor je eigen trekker. Eigen ontwerp, zonder merk en kenteken. De maten zijn gewone maten: voor
drie meter tien met zeven schijven, achter drie meter vijftig met acht, en samen ruim zes meter in één keer.

python bouw/maaier.py           maakt public/data/maaier.bin en maaier.json

x = vooruit, y = links, z = omhoog, meters. Bij allebei staan de schijven op x = 0 en is de grond z = 0. De frontmaaier hangt in de
fronthef van de trekker, de zijmaaier in de hef achter: zijn arm draait om een pen naast het midden en gaat voor de weg rechtop.
"""

import numpy as np
from balen import balk, omwenteling_op
from trekker import blok, licht, pijp
from voertuig import *

VOOR = 3.10  # zoveel maait de frontmaaier
ACHTER = 3.50  # en de zijmaaier
BINNEN = -1.30  # hier begint de zijmaaier, rechts van het midden: achter de frontmaaier blijft niets staan
LANG = 1.30  # van de schijven tot de trekhaak
FRONT = 1.42  # van de schijven van de frontmaaier tot de neus van de trekker
PEN = (0.30, -0.62, 0.78)  # hier draait de arm van de zijmaaier om
SCHIJF = 0.215


def schijven(breed, n):
    h = breed / 2 - SCHIJF - 0.02
    return [round(float(y), 3) for y in np.linspace(-h, h, n)]


def plaat(M, deel, P, half, y, mat, spiegel=False, ao=None):
    V, T, N = plat(P, half, "y", y)
    (M.spiegel if spiegel else M.bij)(deel, V, T, N, mat, ao=licht(V, N, 0.1, 1.0) if ao is None else ao)


def zeil(M, D, a, b, x, boven, onder=0.10, langs=None):
    """donker zeil in overlappende banen; langs = (van x, tot x) voor een zijkant op y = a"""
    lang = b - a if langs is None else langs[1] - langs[0]
    n = max(2, round(lang / 0.26))
    for i in range(n):
        p, q = i * lang / n + 0.004, (i + 1) * lang / n + 0.012
        d = 0.010 * (i % 2)
        if langs is None:
            blok(M, D, (x - 0.006 + d, a + p, onder), (x + 0.006 + d, a + min(q, lang), boven), "rubber")
        else:
            blok(M, D, (langs[0] + p, a - 0.006 + d, onder), (langs[0] + min(q, lang), a + 0.006 + d, boven), "rubber")


def streep(M, D, x, y, z, half=0.10, kant=1):
    """rood-wit bord, dwars op de rijrichting"""
    for i in range(4):
        q = z + i * 0.085
        P = [(y - half, q), (y + half, q + 0.05), (y + half, q + 0.135), (y - half, q + 0.085)]
        V, T, N = plat(P, 0.006, "x", x)
        M.bij(D, V, T, N, "wit" if i % 2 else "remklauw", ao=0.95)
    blok(M, D, (x - 0.02, y - half, z - 0.10), (x + 0.02, y + half, z - 0.01), "wit" if kant > 0 else "achterlicht")


def maaibalk(M, D, a, b, n):
    """balk met een glijzool onder elke schijf; geeft waar de schijven staan"""
    m = (a + b) / 2
    V, T, N = plat(
        rond([(-0.20, 0.035), (0.15, 0.035), (0.19, 0.075), (0.06, 0.115), (-0.20, 0.105)], 0.02, 3),
        (b - a) / 2,
        "y",
        m,
    )
    M.bij(D, V, T, N, "metaal", ao=0.8)
    Y = [round(m + y, 3) for y in schijven(b - a, n)]
    for y in Y:
        V, T, N = plat(
            rond([(-0.30, 0.012), (0.10, 0.012), (0.24, 0.05), (0.10, 0.045), (-0.30, 0.04)], 0.01, 3), 0.11, "y", y
        )
        M.bij(D, V, T, N, "kunststof", ao=0.7)
    return Y


def kap(M, D, a, b):
    """de kap boven de schijven: voor omlaag gebogen, met naden, een klapbaar deel en zeil rondom"""
    m, h = (a + b) / 2, (b - a) / 2
    dek = [(0.74, 0.50), (0.76, 0.62), (0.58, 0.84), (0.20, 0.93), (-0.30, 0.90), (-0.56, 0.76), (-0.60, 0.52)]
    binnen = [(-0.56, 0.52), (-0.52, 0.73), (-0.28, 0.86), (0.20, 0.89), (0.55, 0.80), (0.71, 0.61), (0.70, 0.50)]
    plaat(M, D, [*rond(dek, 0.0, 2), *binnen], h, m, "lak")
    for y in (a + 0.012, b - 0.012):
        plaat(
            M,
            D,
            rond(
                [(0.75, 0.46), (0.76, 0.62), (0.58, 0.85), (0.20, 0.945), (-0.30, 0.915), (-0.57, 0.77), (-0.61, 0.46)],
                0.03,
                3,
            ),
            0.014,
            y,
            "lak",
        )
    n = max(2, round((b - a) / 0.9))
    for i in range(1, n):
        y = a + (b - a) * i / n
        for (x0, z0), (x1, z1) in zip(dek[1:5], dek[2:6]):
            balk(M, D, (x0, y, z0 + 0.004), (x1, y, z1 + 0.004), 0.018, 0.012, "kunststof")
    # klemmen en een lichte streep op de voorkant
    for i in range(n):
        y = a + (b - a) * (i + 0.5) / n
        blok(M, D, (0.735, y - 0.05, 0.55), (0.775, y + 0.05, 0.60), "metaal")
        pijp(
            M,
            D,
            [(0.62, y - 0.09, 0.80), (0.66, y - 0.09, 0.84), (0.66, y + 0.09, 0.84), (0.62, y + 0.09, 0.80)],
            0.011,
            "metaal",
            6,
        )
    balk(M, D, (0.765, a + 0.03, 0.645), (0.765, b - 0.03, 0.645), 0.012, 0.035, "lak2")
    zeil(M, D, a, b, 0.755, 0.56)
    zeil(M, D, a, b, -0.60, 0.56, 0.14)
    for y in (a, b - 0.01):
        zeil(M, D, y, y, 0, 0.52, langs=(-0.58, 0.74))


def zwadbord(M, D, y, s):
    """schuine plaat achter de schijven die het gras van de kant af legt"""
    balk(M, D, (-0.50, y, 0.34), (-1.08, y - 0.26 * s, 0.30), 0.02, 0.40, "lak")
    blok(M, D, (-0.62, y - 0.02, 0.50), (-0.48, y + 0.02, 0.62), "metaal")


def voorbak(M):
    """de frontmaaier, met het driehoeksframe waar de trekker in komt"""
    D = "voorbak"
    h = VOOR / 2
    kap(M, D, -h, h)
    Y = maaibalk(M, D, -h + 0.02, h - 0.02, 7)
    for s in (1, -1):
        zwadbord(M, D, (h - 0.10) * s, s)
    # draagframe: dwarsbalk over de kap, twee schuine armen en een bok tegen de trekker
    balk(M, D, (-0.18, -1.05, 1.01), (-0.18, 1.05, 1.01), 0.12, 0.12, "lak2")
    for s in (1, -1):
        for y in (0.45, 0.98):
            blok(M, D, (-0.24, min(y * s, (y + 0.05) * s), 0.88), (-0.12, max(y * s, (y + 0.05) * s), 0.98), "lak2")
        balk(M, D, (-0.18, 0.62 * s, 1.00), (-FRONT + 0.36, 0.42 * s, 0.62), 0.08, 0.13, "lak2")
        # hefarmen van de trekker
        balk(M, D, (-FRONT + 0.36, 0.42 * s, 0.56), (-FRONT - 0.22, 0.36 * s, 0.66), 0.05, 0.10, "kunststof")
        # veren die het gewicht van de maaier dragen
        pijp(M, D, [(-0.30, 0.34 * s, 1.02), (-FRONT + 0.34, 0.20 * s, 1.16)], 0.045, "knipper", 10)
        balk(M, D, (-FRONT + 0.36, 0.42 * s, 0.60), (-FRONT + 0.36, 0.12 * s, 1.18), 0.07, 0.10, "lak2")
        streep(M, D, 0.60, (h - 0.13) * s, 0.98)
        pijp(M, D, [(0.58, (h - 0.13) * s, 0.84), (0.58, (h - 0.13) * s, 1.0)], 0.014, "metaal", 6)
    balk(M, D, (-FRONT + 0.36, -0.42, 0.58), (-FRONT + 0.36, 0.42, 0.58), 0.08, 0.10, "lak2")
    balk(M, D, (-FRONT + 0.36, -0.14, 1.18), (-FRONT + 0.36, 0.14, 1.18), 0.10, 0.12, "lak2")
    pijp(M, D, [(-FRONT + 0.36, 0, 1.18), (-FRONT - 0.20, 0, 1.08)], 0.034, "chroom", 9)
    # tandwielkast en aftakas in een gele koker
    blok(M, D, (-0.34, -0.17, 0.90), (0.06, 0.17, 1.12), "kunststof")
    omwenteling_op(M, D, (-0.06, 0, 1.12), [(0.12, 0), (0.12, 0.03), (0.05, 0.06), (0, 0.06)], "metaal", 12)
    pijp(M, D, [(-0.34, 0, 0.99), (-FRONT - 0.12, 0, 0.80)], 0.055, "knipper", 10)
    for y in (0.07, 0.12):
        P = [(-0.20, y, 1.10), (-0.60, y + 0.02, 1.28), (-FRONT + 0.3, y, 1.22), (-FRONT - 0.15, y, 0.98)]
        pijp(M, D, kromme(P, 6), 0.012, "rubber", 5)
    return Y


def bok(M):
    """wat achter de trekker in de hef hangt: driepunts, een dwarsbalk en de pen waar de arm om draait"""
    D = "bok"
    x = LANG - 0.50
    px, py, pz = PEN
    for s in (1, -1):
        balk(M, D, (x, 0.42 * s, 0.46), (x, 0.10 * s, 1.16), 0.07, 0.10, "lak2")
        balk(M, D, (x, 0.42 * s, 0.50), (x + 0.80, 0.30 * s, 0.56), 0.035, 0.09, "kunststof")
        pijp(M, D, [(x + 0.38, 0.37 * s, 0.55), (x + 0.62, 0.35 * s, 1.02)], 0.022, "metaal", 8)
    balk(M, D, (x, -0.42, 0.50), (x, 0.42, 0.50), 0.08, 0.10, "lak2")
    balk(M, D, (x, -0.13, 1.16), (x, 0.13, 1.16), 0.09, 0.12, "lak2")
    pijp(M, D, [(x + 0.02, 0, 1.16), (x + 0.82, 0, 1.08)], 0.030, "chroom", 8)
    # kop en dwarsbalk
    balk(M, D, (x - 0.06, 0.30, 0.80), (px, py + 0.12, pz), 0.16, 0.18, "lak2")
    blok(M, D, (px - 0.16, py - 0.04, pz - 0.13), (px - 0.11, py + 0.16, pz + 0.16), "lak2")
    blok(M, D, (px + 0.11, py - 0.04, pz - 0.13), (px + 0.16, py + 0.16, pz + 0.16), "lak2")
    pijp(M, D, [(px - 0.20, py, pz), (px + 0.20, py, pz)], 0.045, "metaal", 12)
    # tandwielkast met de aftakas naar de trekker
    blok(M, D, (x - 0.34, 0.02, 0.62), (x - 0.04, 0.30, 0.98), "kunststof")
    pijp(M, D, [(x - 0.04, 0.14, 0.76), (x + 0.72, 0.03, 0.72)], 0.055, "knipper", 10)
    # steunpoot
    pijp(M, D, [(x - 0.12, 0.34, 0.03), (x - 0.12, 0.34, 0.80)], 0.028, "metaal", 8)
    blok(M, D, (x - 0.21, 0.25, 0.02), (x - 0.03, 0.43, 0.04), "metaal")
    for y in (0.03, 0.08, 0.13):
        P = [(x - 0.15, y, 1.02), (x + 0.1, y * 1.5, 1.34), (x + 0.5, y, 1.20), (x + 0.82, y, 1.0)]
        pijp(M, D, kromme(P, 6), 0.011, "rubber", 5)
    blok(M, D, (x - 0.36, 0.44, 0.86), (x - 0.32, 0.64, 0.98), "achterlicht")


def arm(M):
    """de zijmaaier met zijn draagarm, vanaf de pen; aan het werk wijst hij recht naar rechts"""
    D = "arm"
    px, py, pz = PEN
    a, b = BINNEN - ACHTER, BINNEN
    m = (a + b) / 2
    kap(M, D, a, b)
    Y = maaibalk(M, D, a + 0.02, b - 0.02, 8)
    zwadbord(M, D, a + 0.10, -1)
    zwadbord(M, D, b - 0.10, 1)
    # arm in een bocht over de kap naar het midden van de maaier, daar hangt de maaier aan
    P = [(px, py, pz), (px, py - 0.34, pz + 0.16), (0.12, BINNEN - 0.25, 1.12), (0.0, m, 1.12)]
    for p, q, d in zip(P[:-1], P[1:], (0.17, 0.17, 0.15)):
        balk(M, D, p, q, d, d, "lak2")
    pijp(M, D, [(px - 0.10, py, pz), (px + 0.10, py, pz)], 0.085, "metaal", 12)
    blok(M, D, (-0.12, m - 0.16, 0.90), (0.12, m + 0.16, 1.12), "metaal")
    pijp(M, D, [(-0.16, m, 1.10), (0.16, m, 1.10)], 0.06, "metaal", 10)
    balk(M, D, (-0.05, m - 1.15, 0.98), (-0.05, m + 1.15, 0.98), 0.10, 0.09, "lak2")
    for y in (m - 1.1, m + 1.1):
        blok(M, D, (-0.10, y - 0.05, 0.88), (0.0, y + 0.05, 0.96), "lak2")
    # twee cilinders: een tilt hem op, de ander drukt niet te hard op de zode
    pijp(M, D, [(px, py - 0.10, pz + 0.22), (0.20, BINNEN - 0.30, 1.28)], 0.050, "kunststof", 10)
    pijp(M, D, [(0.20, BINNEN - 0.30, 1.28), (0.06, m + 0.55, 1.24)], 0.030, "chroom", 9)
    blok(M, D, (0.02, m + 0.48, 1.16), (0.10, m + 0.60, 1.28), "lak2")
    # aandrijving aan de binnenkant, met een kap
    plaat(M, D, rond([(0.34, 0.60), (0.34, 1.08), (-0.34, 1.08), (-0.34, 0.60)], 0.10, 4), 0.10, b - 0.14, "kunststof")
    pijp(M, D, [(0.0, py - 0.06, 0.84), (0.0, b - 0.10, 0.86)], 0.055, "knipper", 10)
    # bord aan het eind, met een lamp; rechtop wijst dat naar achteren
    streep(M, D, -0.62, a + 0.13, 0.60, kant=-1)
    for q in M.delen[D]:
        q["V"] = q["V"] - [px, py, pz]
    return Y


def schijf(M):
    """een schijf met twee mesjes, om zijn eigen as"""
    D = "schijf"
    omwenteling_op(M, D, (0, 0, 0.115), [(SCHIJF, 0), (SCHIJF * 0.92, 0.022), (0.09, 0.05), (0, 0.055)], "metaal", 14)
    for s in (1, -1):
        blok(M, D, (min(0.17 * s, 0.26 * s), -0.022, 0.108), (max(0.17 * s, 0.26 * s), 0.022, 0.114), "schijf")


if __name__ == "__main__":
    M = Model()
    voor = voorbak(M)
    bok(M)
    achter = arm(M)
    schijf(M)
    M.schrijf(
        "maaier",
        dict(
            voor=dict(breed=VOOR, lang=FRONT, schijven=voor),
            breed=ACHTER,
            binnen=BINNEN,
            lang=LANG,
            pen=list(PEN),
            schijven=achter,
        ),
    )
