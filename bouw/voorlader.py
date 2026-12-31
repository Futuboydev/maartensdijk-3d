"""De voorlader voorop je eigen trekker, met een balenklem. Eigen ontwerp, zonder merk.

python bouw/voorlader.py        maakt public/data/voorlader.bin en voorlader.json

x = vooruit, y = links, z = omhoog, meters. Er zijn twee maten, 0 voor de kleine en 1 voor de grote trekker. Het raam hoort bij
de trekker en heeft zijn nul op de grond onder de achteras. De arm heeft zijn draaipunt op nul en zijn punt recht vooruit. De
klem heeft zijn nul op de punt van de arm: daar zit ook het midden van een baal, wat verder naar voren.
"""

import numpy as np
from balen import balk
from trekker import blok, licht, pijp
from voertuig import *

LAAG = 0.625  # zo hoog zit de punt van de arm als de tanden midden in een baal op de grond wijzen
PLAAT = 0.20  # het bord zit zo ver voor de punt
TAND = 1.08  # en zo ver steken de tanden daar weer voor uit
# draaipunt, knik en punt van de arm als hij laag staat, hoe ver opzij, en de cilinder: voet op het raam en oog onder de arm
MATEN = [
    dict(as_=(1.25, 1.55), knik=(3.06, 1.52), punt=(3.85, LAAG), opzij=0.66, voet=(1.33, 1.02), oog=(2.45, 1.44)),
    dict(as_=(1.66, 1.92), knik=(3.80, 1.90), punt=(4.78, LAAG), opzij=0.82, voet=(1.76, 1.36), oog=(3.05, 1.80)),
]


def plaat(M, deel, P, half, y, mat):
    V, T, N = plat(P, half, "y", y)
    M.spiegel(deel, V, T, N, mat, ao=licht(V, N, 0.2, 1.4))


def lengte(m):
    return float(np.hypot(m["punt"][0] - m["as_"][0], m["punt"][1] - m["as_"][1]))


def naar_arm(m, p):
    """punt op de trekker, met de arm laag, naar de maten van de arm zelf"""
    (ax, az), (tx, tz) = m["as_"], m["punt"]
    c, s = (tx - ax) / lengte(m), (tz - az) / lengte(m)
    dx, dz = p[0] - ax, p[1] - az
    return dx * c + dz * s, -dx * s + dz * c


def raam(M, i, m):
    D = f"raam{i}"
    (ax, az), y, (vx, vz) = m["as_"], m["opzij"], m["voet"]
    # aan elke kant een toren van twee platen, met de arm ertussen
    P = [(ax - 0.16, vz - 0.12), (vx + 0.13, vz - 0.12), (vx + 0.11, vz + 0.10), (ax + 0.09, az + 0.05)]
    P = rond(P + [(ax - 0.02, az + 0.10), (ax - 0.12, az + 0.03)], 0.03, 3)
    for dy in (-0.085, 0.085):
        plaat(M, D, P, 0.011, y + dy, "lak2")
    pijp(M, D, [(ax, y - 0.12, az), (ax, y + 0.12, az)], 0.042, "metaal", 12, True)
    pijp(M, D, [(vx, y - 0.11, vz), (vx, y + 0.11, vz)], 0.032, "metaal", 10, True)
    # steun naar het blok van de trekker, en een balk eronderdoor
    balk(M, D, (ax - 0.02, y - 0.09, vz - 0.05), (ax + 0.02, 0.27, vz - 0.20), 0.16, 0.13, "lak2", True)
    blok(M, D, (ax - 0.08, -0.28, vz - 0.29), (ax + 0.12, 0.28, vz - 0.19), "lak2")
    # olieslangen van de cabine naar de toren
    for d in (0.0, 0.035):
        K = [
            (ax - 0.30, y - 0.24, az - 0.42),
            (ax - 0.18, y - 0.16, az - 0.20 + d),
            (ax - 0.03, y - 0.10, az + 0.02 + d),
        ]
        pijp(M, D, kromme(K, 5), 0.011, "rubber", 5, True)
    # twee poten voor als hij los op het erf staat
    D = f"poot{i}"
    balk(M, D, (ax, y, vz - 0.10), (ax - 0.12, y, 0.02), 0.06, 0.06, "metaal", True)
    blok(M, D, (ax - 0.24, y - 0.10, 0.0), (ax, y + 0.10, 0.025), "metaal", True)


def arm(M, i, m):
    D = f"arm{i}"
    y, l = m["opzij"], lengte(m)
    kx, kz = naar_arm(m, m["knik"])
    ox, oz = naar_arm(m, m["oog"])
    # koker van het draaipunt naar de knik, en dunner omlaag naar de punt
    balk(M, D, (0.0, y, 0.0), (kx * 0.55, y, kz * 0.62), 0.10, 0.15, "lak2", True, 0.10, 0.19)
    balk(M, D, (kx * 0.54, y, kz * 0.61), (kx, y, kz), 0.10, 0.19, "lak2", True, 0.10, 0.18)
    balk(M, D, (kx - 0.03, y, kz + 0.03), (l, y, 0.0), 0.10, 0.18, "lak2", True, 0.09, 0.11)
    # versterking om de knik
    P = [
        (kx - 0.24, kz - 0.16),
        (kx + 0.10, kz - 0.18),
        (kx + 0.16, kz - 0.03),
        (kx + 0.02, kz + 0.12),
        (kx - 0.22, kz + 0.05),
    ]
    for dy in (-0.056, 0.056):
        plaat(M, D, rond(P, 0.04, 3), 0.006, y + dy, "lak")
    # dwarsbalk tussen de armen, vlak voor de neus van de trekker
    tx, tz = kx + (l - kx) * 0.62, kz * 0.38
    pijp(M, D, [(tx, -y, tz), (tx, y, tz)], 0.062, "lak2", 14)
    # oog van de hefcilinder, onder de arm
    blok(M, D, (ox - 0.06, y - 0.035, oz - 0.05), (ox + 0.06, y + 0.035, oz + 0.12), "lak2", True)
    pijp(M, D, [(ox, y - 0.07, oz), (ox, y + 0.07, oz)], 0.028, "metaal", 10, True)
    pijp(M, D, [(0, y - 0.065, 0), (0, y + 0.065, 0)], 0.085, "lak2", 14, True)
    # stang die de klem recht houdt, met zijn cilinder
    balk(M, D, (0.02, y, 0.15), (kx - 0.05, y, kz + 0.21), 0.035, 0.035, "metaal", True)
    blok(M, D, (kx - 0.09, y - 0.03, kz + 0.02), (kx - 0.01, y + 0.03, kz + 0.25), "lak2", True)
    a, b = np.array((kx - 0.05, y, kz + 0.21)), np.array((l + 0.06, y, 0.33))
    pijp(M, D, [a, a + (b - a) * 0.62], 0.036, "kunststof", 10, True)
    pijp(M, D, [a + (b - a) * 0.6, a + (b - a) * 0.97], 0.020, "chroom", 8, True)
    # olieleidingen op de arm
    for d in (0.02, 0.045):
        K = [
            (0.10, y - 0.045 + d, 0.10),
            (kx * 0.55, y - 0.045 + d, kz * 0.62 + 0.115),
            (kx - 0.10, y - 0.045 + d, kz + 0.10),
        ]
        pijp(M, D, K, 0.009, "metaal", 5, True)


def klem(M):
    """bord met drie lange tanden, die je in een baal steekt"""
    D = "klem"
    x = PLAAT
    # raamwerk van kokers
    for z in (-0.40, 0.02, 0.52):
        balk(M, D, (x - 0.05, -0.60, z), (x - 0.05, 0.60, z), 0.08, 0.08, "lak")
    for y in (0.0, 0.30, 0.57):
        balk(M, D, (x - 0.05, y, -0.43), (x - 0.05, y, 0.55), 0.06, 0.06, "lak", y > 0)
    # ogen naar de armen, breed genoeg voor allebei de maten
    for m in MATEN:
        y = m["opzij"]
        blok(M, D, (-0.05, y - 0.085, -0.09), (x, y - 0.055, 0.40), "lak", True)
    y = max(m["opzij"] for m in MATEN) + 0.03
    balk(M, D, (x - 0.07, -y, 0.02), (x - 0.07, y, 0.02), 0.07, 0.10, "lak")
    balk(M, D, (x - 0.07, -y, 0.34), (x - 0.07, y, 0.34), 0.05, 0.06, "lak")
    pijp(M, D, [(0, -y - 0.02, 0), (0, y + 0.02, 0)], 0.030, "metaal", 10)
    # de tanden lopen spits toe
    for y, z in ((-0.36, -0.14), (0.36, -0.14), (0.0, 0.20)):
        P = [(x - 0.09, y, z), (x + 0.10, y, z), (x + TAND * 0.7, y, z), (x + TAND, y, z + 0.02)]
        for a, b, r in zip(P[:-1], P[1:], (0.040, 0.024, 0.020)):
            pijp(M, D, [a, b], r, "metaal" if r < 0.03 else "kunststof", 9)
        pijp(M, D, [P[-1], (x + TAND + 0.07, y, z + 0.025)], 0.010, "metaal", 6)


def cilinder(M):
    """allebei een meter lang; src/voorlader.js rekt ze op maat"""
    pijp(M, "koker", [(0, 0, 0), (1, 0, 0)], 0.052, "kunststof", 14)
    pijp(M, "koker", [(0.94, 0, 0), (1, 0, 0)], 0.060, "metaal", 14)
    pijp(M, "stang", [(0, 0, 0), (-1, 0, 0)], 0.030, "chroom", 12)


if __name__ == "__main__":
    M = Model()
    maten = []
    for i, m in enumerate(MATEN):
        raam(M, i, m)
        arm(M, i, m)
        maten.append(
            {
                "as": list(m["as_"]),
                "lang": round(lengte(m), 4),
                "opzij": m["opzij"],
                "voet": list(m["voet"]),
                "oog": [round(v, 4) for v in naar_arm(m, m["oog"])],
            }
        )
    klem(M)
    cilinder(M)
    M.schrijf("voorlader", dict(maten=maten, laag=LAAG, plaat=PLAAT, tand=TAND))
