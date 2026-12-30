"""Landhuis Eyckenstein (rijksmonument 510509), in het stelsel van bouwstenen.py: u langs de voorgevel, v van de weg af.

Plattegrond, goten en nokken komen uit 3D BAG. De indeling van de voorkant en de rechterkant is nagemeten op open foto's van
Wikimedia Commons (2011) en de Rijksdienst voor het Cultureel Erfgoed. Er gaat niets van die foto's mee. Van de achterkant is geen
open foto: die is in dezelfde stijl gemaakt en dus een aanname.
"""

import math

from bouwstenen import Huis, Wand, maal, ring

MIDDEN, LANGS = (908.77, 231.33), (0.9563, -0.2924)
WIT = ("stuc", (1.27, 1.27, 1.34))
CREME = ("verf", (1.02, 0.96, 0.78))
VERF = ("verf", (1.12, 1.12, 1.10))
ROOD = ("verf", (0.20, 0.024, 0.021))  # kozijnen
STEEN = ("beton", (0.78, 0.80, 0.90))  # hardsteen
DONKER = ("beton", (0.42, 0.43, 0.48))
LEI = ("lei", (1.0, 1.03, 1.10))
LOOD = ("verf", (0.33, 0.35, 0.38))
PLAT = ("dakleer", (0.95, 0.97, 1.02))
IJZER = ("verf", (0.035, 0.037, 0.040))
PIJP = ("verf", (0.085, 0.032, 0.028))
LUIK = ("verf", (0.98, 0.95, 0.84))
GOUD = ("verf", (1.25, 0.80, 0.22))
MARMER = ("beton", (1.75, 1.62, 1.45))
AARDEWERK = ("verf", (0.50, 0.20, 0.10))
BLAD = ("verf", (0.10, 0.17, 0.085))
BLOEM = ("verf", (0.95, 0.045, 0.04))

L, R, VOOR, HART = -7.45, 13.25, -7.45, 2.90  # hoeken van het voorhuis, de voorgevel en de middenas
GOOT = 8.65
BORDES = 0.42
ZUIL = -10.85  # hart van de zuilenrij
KROON = [
    (0, 8.12),
    (0.05, 8.12),
    (0.05, 8.27),
    (0.12, 8.32),
    (0.33, 8.38),
    (0.35, 8.5),
    (0.46, 8.6),
    (0.46, GOOT),
    (0, GOOT),
]


def om(w, c, z, b, h, br=0.2, kop=True):
    """witte omlijsting om een raam, met een lijstje erboven en een stenen dorpel"""
    x0, x1 = c - b / 2, c + b / 2
    for a, e in ((x0 - br, x0), (x1, x1 + br)):
        w.kist((a, e), (z, z + h), (0, 0.05), WIT, "o")
    w.kist((x0 - br, x1 + br), (z + h, z + h + br * 0.8), (0, 0.05), WIT, "")
    if kop:
        for u, (z0, z1) in ((0.10, (0.0, 0.05)), (0.18, (0.05, 0.14))):
            w.kist((x0 - br - u * 0.5, x1 + br + u * 0.5), (z + h + br * 0.8 + z0, z + h + br * 0.8 + z1), (0, u), WIT)
    w.kist((x0 - br, x1 + br), (z - 0.13, z), (0, 0.11), STEEN)


def groot(w, c, z, h, b=1.16, t=False, lijst=True, licht=False):
    """een hoog schuifraam: een derde van boven een regel, op de verdieping daaronder ook een stijl"""
    w.raam(c, z, b, h, ROOD, dag=CREME, roeden=[("h", 0.665), *([("v", 0.5, 0, 0.665)] if t else [])], licht=licht)
    if lijst:
        om(w, c, z, b, h)
    if t:  # halve gordijntjes, zoals op de foto
        w.vel(
            [
                (c - b / 2 + 0.05, z + 0.05),
                (c + b / 2 - 0.05, z + 0.05),
                (c + b / 2 - 0.05, z + h * 0.33),
                (c - b / 2 + 0.05, z + h * 0.33),
            ],
            -0.150,
            maal(VERF, 0.55),
        )


def luiken(w, c, z, h, b=1.16, breed=0.70, kanten=(-1, 1), hoek=0.10):
    for k in kanten:
        w.luik(c + k * (b / 2 + 0.03), z - 0.02, breed, h + 0.04, k, LUIK, hoek=hoek, los=0.09, delen=(0.655,))


def zuil(h, u, v):
    """Ionische zuil: basement van hardsteen, witte schacht die naar boven smaller wordt, grijs kapiteel met krullen"""
    z = BORDES
    h.doos((u - 0.63, u + 0.63), (v - 0.63, v + 0.63), (z, z + 0.2), DONKER)
    voet = [
        (0.61, 0.2),
        (0.64, 0.25),
        (0.63, 0.31),
        (0.57, 0.345),
        (0.555, 0.37),
        (0.585, 0.41),
        (0.575, 0.455),
        (0.52, 0.48),
    ]
    h.draai((u, v), [(r, z + q) for r, q in voet], DONKER, 28)
    schacht = [
        (0.505, 0.9),
        (0.50, 1.9),
        (0.488, 3.2),
        (0.465, 4.6),
        (0.437, 5.9),
        (0.42, 6.74),
        (0.45, 6.78),
        (0.45, 6.82),
        (0.42, 6.84),
    ]
    h.draai((u, v), schacht, WIT, 28)
    kapiteel(h, u, v, 0.46, 0.46)


def kapiteel(h, u, v, d0, d1, z=6.84):
    """krullen voor en achter; d0 en d1 = hoever naar voren en naar achteren"""
    h.draai((u, v), [(0.42, z), (0.47, z + 0.05), (0.49, z + 0.11)], STEEN, 24)
    h.doos((u - 0.47, u + 0.47), (v - d0 + 0.04, v + d1 - 0.04), (z + 0.1, z + 0.31), STEEN)
    for k in (-1, 1):
        c = (u + k * 0.47, z + 0.1)
        h.buis((c[0], v - d0, c[1]), (c[0], v + d1, c[1]), 0.2, STEEN, 18)
        for e, om_ in ((v - d0, 1), (v + d1, 0)):
            w = Wand(h, (c[0] - 1, e), (c[0] + 1, e)) if om_ else Wand(h, (c[0] + 1, e), (c[0] - 1, e))
            w.vel([(1 + 0.2 * math.cos(a), c[1] + 0.2 * math.sin(a)) for a in range18(18)], 0.0, maal(STEEN, 0.72))
            # de krul zelf: een band die naar binnen draait
            P = [
                (1 + (0.175 - 0.02 * a) * math.cos(1.2 + a), c[1] + (0.175 - 0.02 * a) * math.sin(1.2 + a))
                for a in [i * 0.35 for i in range(20)]
            ]
            w.lat(P, 0.028, 0.0, STEEN, dik=0.022)
            w.vel([(1 + 0.04 * math.cos(a), c[1] + 0.04 * math.sin(a)) for a in range18(10)], 0.024, STEEN)
    h.doos((u - 0.57, u + 0.57), (v - d0 - 0.05, v + d1 + 0.05), (z + 0.31, z + 0.43), STEEN)


def range18(n):
    return [2 * math.pi * i / n for i in range(n)]


def baluster(h, u, v, z, hoog, stof, r=0.075):
    P = [
        (0.9, 0),
        (0.9, 0.08),
        (0.55, 0.12),
        (0.75, 0.22),
        (1.0, 0.36),
        (0.8, 0.52),
        (0.48, 0.70),
        (0.42, 0.80),
        (0.75, 0.85),
        (0.6, 0.90),
        (0.9, 0.94),
        (0.9, 1),
    ]
    h.draai((u, v), [(r * a, z + hoog * b) for a, b in P], stof, 8)


def balkon(h, P, palen, z, hoog, stof=VERF, zuil=None, goot=None):
    """ijzeren balkonhek langs P met witte palen, en erboven dunne ijzeren zuiltjes tot aan het afdak. palen = afstanden per zijde"""
    for (a, b), S in zip(zip(P[:-1], P[1:]), palen):
        w = Wand(h, a, b)
        w.kist((0, w.L), (z + 0.80, z + 0.87), (-0.05, 0.05), stof)
        w.kist((0, w.L), (z + 0.08, z + 0.11), (-0.015, 0.015), IJZER, "lr")
        w.kist((0, w.L), (z + 0.72, z + 0.745), (-0.015, 0.015), IJZER, "lr")
        for s in S:
            c = w.p(s, 0)[:2]
            h.doos((c[0] - 0.08, c[0] + 0.08), (c[1] - 0.08, c[1] + 0.08), (z, z + 0.9), stof)
            h.doos((c[0] - 0.105, c[0] + 0.105), (c[1] - 0.105, c[1] + 0.105), (z + 0.9, z + 0.94), stof)
            if zuil:
                h.draai(
                    c,
                    [
                        (0.06, z + 0.94),
                        (0.06, z + 1.0),
                        (0.042, z + 1.03),
                        (0.036, zuil - 0.24),
                        (0.06, zuil - 0.22),
                        (0.045, zuil - 0.2),
                        (0.075, zuil - 0.06),
                        (0.09, zuil),
                    ],
                    stof,
                    10,
                )
                # sierlijke hoekstukken onder het afdak
                for k in (-1, 1):
                    if 0.2 < s + k * 0.5 < w.L - 0.1:
                        for r in (0.42, 0.27):
                            B = [
                                (s + k * (0.03 + r * (1 - math.cos(q))), zuil - r + r * math.sin(q) + 0.02)
                                for q in [i * math.pi / 12 for i in range(7)]
                            ]
                            for d in (0.012, -0.012):
                                w.lat(B if k > 0 else B[::-1], 0.02, d, maal(stof, 0.8))
        # spijlen met een rij boogjes erboven
        n = max(2, round(w.L / 0.125))
        for i in range(n + 1):
            x = w.L * i / n
            w.kist((x - 0.007, x + 0.007), (z + 0.1, z + 0.62), (-0.007, 0.007), IJZER, "ob")
            w.vel(
                [(x + 0.007, z + 0.1), (x - 0.007, z + 0.1), (x - 0.007, z + 0.62), (x + 0.007, z + 0.62)][::-1],
                -0.007,
                IJZER,
            )
            if i < n - 1:
                e = w.L / n
                for y, t in ((z + 0.60, 1), (z + 0.24, -1)):
                    B = [
                        (x + e - e * math.cos(q), y + t * e * 0.95 * math.sin(q))
                        for q in [j * math.pi / 6 for j in range(7)]
                    ]
                    w.lat(B if t > 0 else B, 0.013, 0.004, IJZER)


def afdak(h, P, achter, z, dak):
    """houten afdak boven een balkon, met een geschulpte rand; P = de voorrand, achter = v waar het de muur raakt"""
    for a, b in zip(P[:-1], P[1:]):
        w = Wand(h, a, b)
        w.kist((0, w.L), (z + 0.12, z + 0.34), (-0.06, 0.06), CREME)
        w.kist((-0.05, w.L + 0.05), (z + 0.34, z + 0.40), (-0.06, 0.12), CREME)
        n = round(w.L / 0.17)
        for i in range(n):
            x, e = w.L * i / n, w.L / n
            S = [
                (x + e * 0.06, z + 0.12),
                (x + e * 0.06, z + 0.03),
                (x + e * 0.28, z - 0.02),
                (x + e * 0.72, z - 0.02),
                (x + e * 0.94, z + 0.03),
                (x + e * 0.94, z + 0.12),
            ]
            w.vel(S, 0.03, CREME)
    u0, u1, v0 = min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P)
    h.vlak(((u0, v0, z + 0.4), (u1, v0, z + 0.4), (u1, achter, dak), (u0, achter, dak)), PLAT)
    h.vlak(((u0, achter, z + 0.13), (u1, achter, z + 0.13), (u1, v0, z + 0.13), (u0, v0, z + 0.13)), WIT)


LETTER = dict(
    E=[[(0.6, 1), (0, 1), (0, 0), (0.6, 0)], [(0, 0.52), (0.5, 0.52)]],
    Y=[[(0, 1), (0.32, 0.5), (0.64, 1)], [(0.32, 0.5), (0.32, 0)]],
    C=[
        [(0.62, 0.82), (0.48, 0.96), (0.3, 1), (0.1, 0.86), (0, 0.5), (0.1, 0.14), (0.3, 0), (0.48, 0.04), (0.62, 0.18)]
    ],
    K=[[(0, 0), (0, 1)], [(0.58, 1), (0.03, 0.45)], [(0.2, 0.62), (0.62, 0)]],
    N=[[(0, 0), (0, 1), (0.6, 0), (0.6, 1)]],
    S=[
        [
            (0.55, 0.85),
            (0.4, 0.98),
            (0.16, 0.96),
            (0.05, 0.78),
            (0.14, 0.6),
            (0.42, 0.44),
            (0.54, 0.24),
            (0.42, 0.04),
            (0.16, 0.01),
            (0, 0.15),
        ]
    ],
    T=[[(0, 1), (0.66, 1)], [(0.33, 1), (0.33, 0)]],
    I=[[(0, 0), (0, 1)]],
)


def portiek(h):
    """bordes, vier zuilen, balken met de naam erop en het driehoekige fronton"""
    h.doos((HART - 4.85, HART + 4.85), (-11.75, VOOR), (0, BORDES), STEEN, "oa")
    for i, d in enumerate((0.36, 0.72)):
        z = BORDES * (2 - i) / 3
        h.doos((HART - 2.05, HART + 2.05), (-11.75 - d, -11.75 - d + 0.37), (0, z), STEEN, "oa")
    for x in (-4.05, -1.35, 1.35, 4.05):
        zuil(h, HART + x, ZUIL)
    voor = Wand(h, (L, VOOR), (R, VOOR))
    for x in (-4.05, 4.05):  # tegen de gevel staan er twee half
        s = HART + x - L
        voor.kist((s - 0.44, s + 0.44), (BORDES, 6.84), (0, 0.14), WIT, "ob")
        voor.kist((s - 0.5, s + 0.5), (BORDES, 0.85), (0, 0.2), DONKER, "o")
        kapiteel(h, HART + x, VOOR + 0.1, 0.32, 0.0)
        # balustrade tussen zuil en gevel
        u, v0, v1 = HART + x, ZUIL + 0.66, VOOR - 0.2
        h.doos((u - 0.13, u + 0.13), (v0, v1), (BORDES, BORDES + 0.12), MARMER)
        h.doos((u - 0.14, u + 0.14), (v0, v1), (BORDES + 0.72, BORDES + 0.86), MARMER)
        for i in range(8):
            baluster(h, u, v0 + (v1 - v0) * (i + 0.5) / 8, BORDES + 0.12, 0.6, MARMER, 0.10)
    # architraaf, fries en kroonlijst
    a, b, v = HART - 4.4, HART + 4.4, -11.3
    P = [(a, VOOR), (a, v), (b, v), (b, VOOR)]
    h.lijst(
        P,
        [(0, 7.27), (0, 7.42), (0.03, 7.42), (0.03, 7.56), (0.07, 7.58), (0.08, 7.63), (0, 7.63), (0, 8.16)],
        CREME,
        kop=False,
    )
    h.lijst(
        P,
        [
            (0, 8.16),
            (0.05, 8.17),
            (0.05, 8.29),
            (0.12, 8.32),
            (0.30, 8.35),
            (0.31, 8.46),
            (0.41, 8.56),
            (0.41, GOOT),
            (0, GOOT),
        ],
        CREME,
        kop=False,
    )
    for p, q in zip(P[:-1], P[1:]):  # tandlijst
        w = Wand(h, p, q)
        n = round(w.L / 0.21)
        for i in range(n):
            x = w.L * (i + 0.5) / n
            w.kist((x - 0.055, x + 0.055), (8.18, 8.28), (0.05, 0.12), CREME, "b")
    for u0, u1, v0, v1 in ((a, b, v, v + 0.9), (a, a + 0.9, v + 0.9, VOOR), (b - 0.9, b, v + 0.9, VOOR)):
        h.vlak(((u0, v1, 7.27), (u1, v1, 7.27), (u1, v0, 7.27), (u0, v0, 7.27)), CREME)
    # binnenkant van de balken en het plafond
    h.lijst(
        [(b - 0.9, VOOR), (b - 0.9, v + 0.9), (a + 0.9, v + 0.9), (a + 0.9, VOOR)],
        [(0, 7.27), (0, 7.7)],
        CREME,
        kop=False,
    )
    h.vlak(((a, VOOR, 7.7), (b, VOOR, 7.7), (b, v, 7.7), (a, v, 7.7)), WIT)
    fries = Wand(h, (a, v), (b, v))
    naam, stap, hg = "EYCKENSTEIN", 0.63, 0.34
    for i, l in enumerate(naam):
        x = fries.L / 2 + (i - (len(naam) - 1) / 2) * stap - 0.31 * hg
        for lijn in LETTER[l]:
            fries.lat([(x + p * hg, 7.72 + q * hg) for p, q in lijn], 0.05, 0.0, maal(CREME, 0.62), dik=0.018)
    fronton(h, a, b, v)


def fronton(h, a, b, v):
    """het driehoekige veld met de klok, en het dak van het portiek tot in het grote dak"""
    top, half = 10.98, HART - a + 0.42
    z0 = GOOT
    veld = Wand(h, (a, v + 0.06), (b, v + 0.06))
    m = veld.L / 2
    k = (top - z0) / half
    hg = lambda s: z0 + (half - abs(s - m)) * k - 0.42
    x = half - 0.42 / k
    klok = ring(m, 9.02, 0.92, 0.92, "oog")
    oren = [[(m + q * 0.72, 9.32), (m + q * 1.38, 9.32), (m + q * 0.72, 9.66)][:: 1 if q > 0 else -1] for q in (-1, 1)]
    veld.gaten = [klok, *oren]
    veld.vul(WIT, [(m - x, z0), (m + x, z0), (m, hg(m))])
    for g in veld.gaten:
        veld.dag(g, 0, -0.1, CREME)
        veld.vel(g, -0.1, DONKER)
    # wijzerplaat met ring en twaalf streepjes
    veld.lat(klok, 0.07, -0.02, CREME, dicht=True, dik=0.05)
    c = (m, 9.48)
    for i in range(12):
        q = i * math.pi / 6
        r0, r1, d = 0.27, 0.35, 0.012
        e, f = (math.sin(q), math.cos(q)), (math.cos(q), -math.sin(q))
        veld.vel(
            [
                (c[0] + e[0] * r + f[0] * t, c[1] + e[1] * r + f[1] * t)
                for r, t in ((r0, -d), (r0, d), (r1, d), (r1, -d))
            ],
            -0.09,
            GOUD,
        )
    for q, l in ((1.05, 0.19), (-0.9, 0.27)):  # tien over twee
        e, f = (math.sin(q), math.cos(q)), (math.cos(q), -math.sin(q))
        veld.vel(
            [
                (c[0] + e[0] * r + f[0] * t, c[1] + e[1] * r + f[1] * t)
                for r, t in ((-0.04, -0.016), (-0.04, 0.016), (l, 0.007), (l, -0.007))
            ],
            -0.08,
            GOUD,
        )
    # de schuine lijsten: drie treden naar voren, met een rij tandjes
    for q in (-1, 1):
        for d0, d1, o0, o1 in ((-0.06, 0.12, 0.46, 0.30), (-0.06, 0.33, 0.31, 0.12), (-0.06, 0.44, 0.13, 0.0)):
            P = [(m + q * (half - o0 / k), z0), (m, top - o0), (m, top - o1), (m + q * (half - o1 / k), z0)]
            veld.plaat(P if q < 0 else P[::-1], d0, d1, CREME)
        n = 22
        for i in range(1, n):
            s = m + q * (half - 0.9) * i / n
            z = hg(s) + 0.42 - 0.40
            veld.kist((s - 0.05, s + 0.05), (z, z + 0.1), (0.12, 0.2), CREME, "b")
    u0, u1, e = HART - half, HART + half, v - 0.44
    goot = VOOR - 0.46  # tot aan de kilgoten in het grote dak
    h.vlak(((u0, goot, z0), (u0, e, z0), (HART, e, top), (HART, -3.2, top)), LEI)
    h.vlak(((u1, e, z0), (u1, goot, z0), (HART, -3.2, top), (HART, e, top)), LEI)
    h.nok((HART, e, top), (HART, -3.4, top), LOOD)


def deur(w, s):
    """de glazen middendeur in een omlijsting van natuursteen"""
    b, z0, hg = 1.42, BORDES, 2.95
    w.raam(s, z0, b, hg, ROOD, dag=STEEN, diep=0.2, roeden=[("h", 0.79), ("h", 0.13), ("v", 0.5, 0, 0.79)], licht=True)
    for x0, x1 in ((s - b / 2 - 0.34, s - b / 2), (s + b / 2, s + b / 2 + 0.34)):
        w.kist((x0, x1), (z0, z0 + hg + 0.05), (0, 0.10), STEEN, "ob")
        w.kist((x0 + 0.07, x1 - 0.07), (z0 + 0.3, z0 + hg - 0.15), (0.10, 0.125), maal(STEEN, 1.15))
    w.kist((s - 1.05, s + 1.05), (z0 + hg + 0.05, z0 + hg + 0.36), (0, 0.10), STEEN)
    for i, (d, q) in enumerate(((0.16, 0.06), (0.24, 0.12), (0.30, 0.08))):
        z = z0 + hg + 0.36 + (0, 0.06, 0.18)[i]
        w.kist((s - 1.05 - d * 0.6, s + 1.05 + d * 0.6), (z, z + q), (0, d), STEEN)


def voorhuis(h):
    w = Wand(h, (L, VOOR), (R, VOOR), (0, 8.4))
    s = lambda x: HART + x - L
    for x in (-8.18, -5.57, 5.57, 8.18):
        groot(w, s(x), 1.05, 2.67, licht=x == -8.18)
        groot(w, s(x), 4.65, 2.16, t=True, licht=x == 5.57)
        luiken(w, s(x), 1.05, 2.67)
        luiken(w, s(x), 4.65, 2.16)
        w.raam(s(x), 7.78, 1.24, 0.5, ROOD, dag=CREME, roeden=[("v", 0.5, 0, 1)], breed=0.05)
    for x in (-2.5, 2.5):
        groot(w, s(x), 0.78, 2.94, licht=x > 0)
        groot(w, s(x), 4.65, 2.16, t=True)
    groot(w, s(0), 4.65, 2.16, t=True)
    deur(w, s(0))
    w.vul(WIT)
    for a, b in ((0, s(-4.85)), (s(4.85), w.L)):
        w.kist((a, b), (0, 0.4), (0, 0.045), maal(STEEN, 1.25), "o")
    rechts = Wand(h, (R, VOOR), (R, 1.2), (0, 8.4))
    rechts.vul(WIT)
    links = Wand(h, (L, 1.8), (L, VOOR), (0, 8.4))
    links.vul(WIT)
    achter = Wand(h, (R, 1.2), (9.6, 1.2), (0, 8.4))
    achter.raam(1.9, 5.0, 1.1, 1.9, ROOD, dag=CREME, roeden=[("h", 0.665), ("v", 0.5, 0, 0.665)])
    om(achter, 1.9, 5.0, 1.1, 1.9)
    achter.vul(WIT)
    P = [(L, 1.8), (L, VOOR), (R, VOOR), (R, 1.2), (9.6, 1.2)]
    h.lijst(P, [(0, 7.54), (0.05, 7.56), (0.09, 7.64), (0.09, 7.68), (0, 7.71)], WIT)
    h.lijst(P, KROON, CREME)
    h.schild((L - 0.46, R + 0.46), (VOOR - 0.46, 1.66), GOOT, (-4.2, 10.0, 11.0), LEI, LOOD)
    # regenpijpen op de hoeken
    for u in (L + 0.12, R - 0.1):
        h.buis((u, VOOR - 0.12, 0), (u, VOOR - 0.12, 8.2), 0.055, PIJP if u < 0 else WIT, 10)


def opbouw(h):
    """de verhoogde nok met een schoorsteen aan elk eind, en het koepeltje in het midden"""
    a, b, v0, v1, z0, z1 = HART - 3.25, HART + 3.25, -3.45, -1.15, 10.2, 12.0
    P = [(a, v0), (b, v0), (b, v1), (a, v1)]
    for p, q in zip(P, [*P[1:], P[0]]):
        w = Wand(h, p, q, (z0, z1))
        w.vul(CREME)
        n = 3 if w.L > 4 else 1
        for i in range(n):  # platte velden in de zijkant
            x0, x1 = w.L * i / n + 0.16, w.L * (i + 1) / n - 0.16
            w.lat([(x0, 11.12), (x1, 11.12), (x1, 11.74), (x0, 11.74)], 0.05, 0, CREME, dicht=True, dik=0.03)
    h.lijst(P, [(0, 11.82), (0.06, 11.86), (0.08, 11.94), (0.12, 12.0), (0, 12.03)], CREME, rond=True)
    h.vlak([(*p, z1 + 0.02) for p in P], LOOD)
    for u in (a - 0.6, b + 0.6):
        c = -2.65
        h.doos((u - 0.6, u + 0.6), (c - 0.46, c + 0.46), (10.0, 12.05), WIT)
        h.doos((u - 0.66, u + 0.66), (c - 0.52, c + 0.52), (10.0, 11.35), WIT)
        for d, z, q in ((0.05, 12.05, 0.05), (0.11, 12.10, 0.06), (0.06, 12.16, 0.05)):
            h.doos((u - 0.6 - d, u + 0.6 + d), (c - 0.46 - d, c + 0.46 + d), (z, z + q), WIT, "")
        for i in (-1, 0, 1):
            for j in (-1, 1):
                h.doos(
                    (u + i * 0.5 - 0.08, u + i * 0.5 + 0.08),
                    (c + j * 0.36 - 0.08, c + j * 0.36 + 0.08),
                    (12.21, 12.39),
                    WIT,
                    "ob",
                )
        h.doos((u - 0.42, u + 0.42), (c - 0.28, c + 0.28), (12.2, 12.39), IJZER, "ob")
        h.doos((u - 0.76, u + 0.76), (c - 0.62, c + 0.62), (12.39, 12.45), STEEN, "")
    for u in (10.0, -4.2):  # luchtkokertjes op de hoeken van de nok
        h.doos((u - 0.15, u + 0.15), (-3.05, -2.75), (10.8, 11.42), LOOD)
        h.schild((u - 0.24, u + 0.24), (-3.14, -2.66), 11.42, (u - 0.01, u + 0.01, 11.56), LOOD)
    koepel(h, (HART, -2.3), 12.0)


def koepel(h, c, z):
    """achtkant met open bogen, een loden kap met ribben en een vergulde windwijzer"""
    r, hoek = 1.13, math.pi / 8
    A = [hoek + i * math.pi / 4 for i in range(8)]
    P = [(c[0] + r * math.cos(a), c[1] + r * math.sin(a)) for a in A]
    B = [(c[0] + (r - 0.15) * math.cos(a), c[1] + (r - 0.15) * math.sin(a)) for a in A]
    z0, z1 = z + 0.02, z + 1.62
    for i in range(8):
        w = Wand(h, P[i], P[(i + 1) % 8], (z0, z1))
        w.gaten = [ring(w.L / 2, z0 + 0.16, 0.5, 1.24, "rond", 10)]
        w.vul(CREME)
        w.dag(w.gaten[0], 0, -0.14, CREME)
        w.lat(ring(w.L / 2, z0 + 1.02, 0.5, 0.38, "rond", 10)[1:], -0.05, 0, CREME, dik=0.025)
        for x in (0.0, w.L - 0.13):  # pilaster met een kapiteeltje op elke hoek
            w.kist((x, x + 0.13), (z0, z0 + 1.15), (0, 0.03), CREME, "o")
            w.kist((x - 0.01, x + 0.145), (z0 + 1.07, z0 + 1.15), (0, 0.055), CREME)
        n = Wand(h, B[(i + 1) % 8], B[i], (z0, z1))
        n.gaten = [ring(n.L / 2, z0 + 0.16, 0.5, 1.24, "rond", 10)]
        n.vul(CREME)
    h.vlak([(*p, z0 + 0.03) for p in B], LOOD)
    h.vlak([(*p, z1 - 0.02) for p in B[::-1]], CREME)
    h.lijst(
        P,
        [(0, z1 - 0.12), (0.05, z1 - 0.08), (0.05, z1 - 0.01), (0.16, z1 + 0.05), (0.18, z1 + 0.13), (0, z1 + 0.15)],
        CREME,
        rond=True,
    )
    q = z1 + 0.14
    kap = [
        (1.3, q),
        (1.29, q + 0.2),
        (1.2, q + 0.42),
        (1.02, q + 0.64),
        (0.75, q + 0.81),
        (0.42, q + 0.92),
        (0.13, q + 0.97),
    ]
    h.draai(c, kap, LOOD, 8, hoek, hoek + 2 * math.pi, glad=False)
    for a in A:
        for (r0, y0), (r1, y1) in zip(kap[:-1], kap[1:]):
            h.balk(
                (c[0] + r0 * math.cos(a), c[1] + r0 * math.sin(a), y0 + 0.01),
                (c[0] + r1 * math.cos(a), c[1] + r1 * math.sin(a), y1 + 0.01),
                0.06,
                0.05,
                maal(LOOD, 1.25),
                eind=False,
            )
    t = q + 0.95
    h.draai(
        c,
        [
            (0.13, t),
            (0.12, t + 0.1),
            (0.17, t + 0.13),
            (0.17, t + 0.18),
            (0.06, t + 0.24),
            (0.018, t + 0.3),
            (0.018, t + 0.56),
        ],
        LOOD,
        12,
    )
    h.bol((*c, t + 0.6), 0.055, IJZER, 10, 6)
    h.buis((*c, t + 0.6), (*c, t + 1.35), 0.014, IJZER, 6)
    # een vergulde ster met een pijl
    w = Wand(h, (c[0] - 1, c[1] - 0.4), (c[0] + 1, c[1] + 0.4))
    ster = [
        (
            (0.27 if i % 2 == 0 else 0.10) * math.sin(i * math.pi / 8),
            (0.27 if i % 2 == 0 else 0.10) * math.cos(i * math.pi / 8),
        )
        for i in range(16)
    ]
    S = [(w.L / 2 + x, t + 1.12 + y) for x, y in ster[::-1]]
    w.vel(S, 0.012, GOUD)
    Wand(h, (c[0] + 1, c[1] + 0.4), (c[0] - 1, c[1] - 0.4)).vel(S, 0.012, GOUD)
    # de klok in het koepeltje
    h.draai(
        c,
        [(0.24, z + 0.95), (0.22, z + 1.0), (0.17, z + 1.12), (0.14, z + 1.3), (0.05, z + 1.36)],
        ("verf", (0.16, 0.13, 0.08)),
        14,
    )
    h.buis((*c, z + 1.3), (*c, z + 1.6), 0.02, IJZER, 6)


def rechtervleugel(h):
    """kamer met drie boogramen, daarboven het balkon onder een afdak, en erachter het hogere deel"""
    a, b, v0, v1 = R, 18.95, -7.35, -3.55
    w, z = Wand(h, (a, v0), (b, v0), (0, 4.0)), Wand(h, (b, v0), (b, v1), (0, 4.0))
    m = w.L / 2 + 0.08
    for x, br, hg in ((-1.6, 0.92, 2.28), (0, 1.44, 2.6), (1.6, 0.92, 2.28)):
        w.raam(m + x, 1.08, br, hg, ROOD, "rond", 0.22, CREME, [("h", 1 - br / 2 / hg)] if x else [], licht=x <= 0)
        w.lat(
            [
                (m + x - br / 2 - 0.16, 0.36),
                (m + x + br / 2 + 0.16, 0.36),
                (m + x + br / 2 + 0.16, 0.9),
                (m + x - br / 2 - 0.16, 0.9),
            ],
            0.05,
            0,
            WIT,
            dicht=True,
            dik=0.03,
        )
    z.raam(2.2, 0.36, 1.06, 3.08, ROOD, "rond", 0.22, CREME, [("h", 0.83), ("h", 0.22)])
    z.kist((1.55, 2.85), (0, 0.34), (0, 0.55), STEEN, "o")
    for q, gat in ((w, ()), (z, ((1.67, 2.73),))):
        q.vul(WIT)
        L_ = [0, *(x for g in gat for x in g), q.L]
        for x0, x1 in zip(L_[::2], L_[1::2]):
            q.kist((x0, x1), (0.98, 1.08), (0, 0.06), STEEN)
            q.kist((x0, x1), (0, 0.3), (0, 0.04), maal(STEEN, 1.25), "o")
    P = [(a, v0), (b, v0), (b, v1)]
    h.lijst(P, [(0, 3.8), (0.05, 3.82), (0.05, 3.94), (0.11, 3.98), (0.13, 4.08), (0.13, 4.12), (0, 4.14)], WIT)
    h.vlak(((a, v0, 4.12), (b, v0, 4.12), (b, v1, 4.12), (a, v1, 4.12)), LOOD)
    balkon(
        h,
        [(a + 0.1, v0 + 0.1), (b - 0.1, v0 + 0.1), (b - 0.1, v1)],
        [(0.08, 1.92, 3.72), (0, 1.6, 3.1)],
        4.13,
        0.9,
        zuil=7.32,
    )
    afdak(h, [(a, v0 - 0.2), (b + 0.2, v0 - 0.2), (b + 0.2, v1)], v1, 7.2, 8.0)
    n = Wand(h, (a, v1), (b, v1), (4.12, 8.0))
    n.raam(m + 0.1, 4.2, 1.42, 2.75, ROOD, dag=CREME, roeden=[("h", 0.72), ("v", 0.5, 0, 0.72), ("h", 0.2)])
    om(n, m + 0.1, 4.2, 1.42, 2.75, 0.16, False)
    n.vul(WIT)
    # glazen windscherm aan de zijkant van het balkon
    g = Wand(h, (b - 0.1, v1 - 1.0), (b - 0.1, v1))
    for x in (0.03, 0.5, 0.97):
        g.kist((x - 0.025, x + 0.025), (5.06, 7.3), (-0.025, 0.025), VERF)
    for y in (5.6, 6.2, 6.75):
        g.kist((0, 1), (y - 0.015, y + 0.015), (-0.02, 0.02), VERF, "lr")
    # het achterste deel
    r, t = Wand(h, (b, v1), (b, 1.6), (0, 7.9)), Wand(h, (b, 1.6), (a, 1.6), (0, 7.9))
    for z0, hg in ((0.93, 2.95), (4.68, 2.5)):
        r.raam(2.75, z0, 0.98, hg, ROOD, "toog", 0.18, CREME, [("h", 0.665), ("v", 0.5, 0, 0.665)])
        om(r, 2.75, z0, 0.98, hg, 0.14, False)
        luiken(r, 2.75, z0, hg - 0.12, 0.98, 0.56, hoek=0.5 if z0 > 3 else 0.12)
        for x in (1.5, 4.2):
            t.raam(x, z0, 1.0, hg - 0.2, ROOD, dag=CREME, roeden=[("h", 0.665), ("v", 0.5, 0, 0.665)])
            om(t, x, z0, 1.0, hg - 0.2)
    for q in (r, t):
        q.vul(WIT)
        q.kist((0, q.L), (0, 0.4), (0, 0.05), maal(STEEN, 1.25), "o")
    Q = [(a, v1), (b, v1), (b, 1.6), (a, 1.6)]
    h.lijst(Q, [(d * 0.85, y - 0.55) for d, y in KROON], CREME)
    h.schild((a - 0.3, b + 0.39), (v1 - 0.39, 1.99), GOOT - 0.55, (15.3, 16.0, 9.55), LEI, LOOD)
    h.doos((15.4, 15.9), (-1.1, -0.6), (9.3, 9.85), LOOD, "o")
    h.buis((b + 0.1, v1 - 0.1, 0), (b + 0.1, v1 - 0.1, 7.6), 0.06, PIJP, 10)
    for y in (1.2, 3.4, 5.6):
        h.draai((b + 0.1, v1 - 0.1), [(0.06, y), (0.085, y + 0.01), (0.085, y + 0.07), (0.06, y + 0.08)], PIJP, 10)


def linkervleugel(h):
    """houten serre met veel glas, daarboven ook een balkon, en erachter een hoger deel met lage aanbouwen"""
    a, b, v0, v1 = -12.7, L, -7.0, -3.9
    w, z = Wand(h, (a, v0), (b, v0), (0.0, 4.1)), Wand(h, (a, v1), (a, v0), (0.0, 4.1))
    vak = lambda q, n: [(q.L * i / n, q.L * (i + 1) / n) for i in range(n)]
    for q, n in ((w, 3), (z, 2)):
        for i, (x0, x1) in enumerate(vak(q, n)):
            c, br = (x0 + x1) / 2, x1 - x0 - 0.3
            dicht = n == 3 and i == 1
            q.raam(
                c,
                0.24 if dicht else 1.0,
                br,
                2.84 if dicht else 2.08,
                VERF,
                diep=0.09,
                dag=VERF,
                breed=0.06,
                roeden=[
                    ("v", 0.5, 0, 1),
                    ("h", 0.36 if not dicht else 0.52),
                    ("h", 0.68 if not dicht else 0.76),
                    *([("h", 0.26)] if dicht else []),
                ],
            )
            q.raam(c, 3.16, br, 0.56, VERF, diep=0.09, dag=VERF, breed=0.05, roeden=[("v", 0.5, 0, 1)])
            if not dicht:
                for x in (c - br / 4, c + br / 4):
                    q.lat(
                        [(x - br / 5, 0.26), (x + br / 5, 0.26), (x + br / 5, 0.86), (x - br / 5, 0.86)],
                        0.04,
                        0,
                        VERF,
                        dicht=True,
                        dik=0.025,
                    )
            # kruiswerk boven de ramen
            q.vel([(x0 + 0.15, 3.80), (x1 - 0.15, 3.80), (x1 - 0.15, 4.04), (x0 + 0.15, 4.04)], 0.004, IJZER)
            m = round(br / 0.24)
            for j in range(m):
                e = br / m
                for p, r in (
                    ((c - br / 2 + j * e, 3.8), (c - br / 2 + (j + 1) * e, 4.04)),
                    ((c - br / 2 + (j + 1) * e, 3.8), (c - br / 2 + j * e, 4.04)),
                ):
                    q.lat([p, r], 0.022, 0.012, VERF)
            q.kist((x0 + 0.1, x1 - 0.1), (0.92, 0.98), (0, 0.06), VERF) if not dicht else None
        for x in [x0 for x0, _ in vak(q, n)] + [q.L]:
            q.kist((max(0, x - 0.11), min(q.L, x + 0.11)), (0, 3.78), (0, 0.07), VERF, "o")
            q.kist((max(-0.07, x - 0.15), min(q.L + 0.07, x + 0.15)), (3.78, 3.9), (0, 0.12), VERF)
            q.kist((max(0, x - 0.11), min(q.L, x + 0.11)), (3.9, 4.1), (0, 0.07), VERF, "o")
        q.vul(VERF)
        q.kist((0, q.L), (0, 0.2), (0, 0.10), STEEN, "o")
    w.kist((w.L / 3 + 0.1, w.L * 2 / 3 - 0.1), (0, 0.12), (0, 0.6), STEEN, "o")
    P = [(a, v1), (a, v0), (b, v0)]
    h.lijst(P, [(0, 4.05), (0.06, 4.08), (0.06, 4.16), (0.14, 4.22), (0.16, 4.32), (0, 4.34)], VERF)
    h.vlak(((a, v0, 4.32), (b, v0, 4.32), (b, v1, 4.32), (a, v1, 4.32)), LOOD)
    balkon(
        h, [(a + 0.1, v1), (a + 0.1, v0 + 0.1), (b, v0 + 0.1)], [(0, 1.5, 3.0), (0, 1.72, 3.42)], 4.32, 0.9, zuil=7.32
    )
    afdak(h, [(a - 0.2, v1), (a - 0.2, v0 - 0.2), (b, v0 - 0.2)], v1, 7.2, 8.0)
    # het deel erachter
    c, d = -12.95, 1.8
    n, l, t = (
        Wand(h, (c, v1), (b, v1), (4.32, 8.0)),
        Wand(h, (c, d), (c, v1), (0, 8.0)),
        Wand(h, (b, d), (c, d), (0, 8.0)),
    )
    n.raam(2.9, 4.4, 1.3, 2.6, ROOD, dag=CREME, roeden=[("h", 0.72), ("v", 0.5, 0, 0.72), ("h", 0.2)])
    om(n, 2.9, 4.4, 1.3, 2.6, 0.16, False)
    for z0, hg in ((1.05, 2.5), (4.75, 2.2)):
        l.raam(3.1, z0, 1.05, hg, ROOD, dag=CREME, roeden=[("h", 0.665), ("v", 0.5, 0, 0.665)])
        om(l, 3.1, z0, 1.05, hg)
        luiken(l, 3.1, z0, hg, 1.05, 0.6)
    for q in (n, l, t):
        q.vul(WIT)
    h.lijst([(b, d), (c, d), (c, v1), (b, v1)], [(q * 0.85, y - 0.5) for q, y in KROON], CREME)
    h.schild((c - 0.39, b + 0.4), (v1 - 0.39, d + 0.39), GOOT - 0.5, (-10.9, -9.9, 9.62), LEI, LOOD)


def achterhuis(h):
    """smaller achterhuis met een schilddak, en de aanbouwen; hoe deze kant er precies uitziet is een aanname"""
    a, b, v0, v1 = -3.4, 9.6, 1.2, 10.75
    r, t = Wand(h, (b, v0), (b, v1), (0, 8.1)), Wand(h, (b, v1), (a, v1), (0, 8.1))
    for q, S in ((r, (6.0, 8.2)), (t, (1.9, 4.2, 8.8, 11.1))):
        for x in S:
            groot(q, x, 1.05, 2.6, 1.1, licht=x in (4.2, 6.0))
            groot(q, x, 4.65, 2.1, 1.1, t=True, licht=x in (8.2, 11.1))
            luiken(q, x, 1.05, 2.6, 1.1, 0.55)
            luiken(q, x, 4.65, 2.1, 1.1, 0.55)
    # deuren naar de tuin, met een stoep
    t.raam(6.5, 0.36, 1.5, 3.1, ROOD, dag=CREME, roeden=[("h", 0.76), ("v", 0.5, 0, 0.76), ("h", 0.2)], licht=True)
    om(t, 6.5, 0.36, 1.5, 3.1)
    groot(t, 6.5, 4.65, 2.1, 1.3, t=True)
    t.kist((5.2, 7.8), (0, 0.34), (0, 1.3), STEEN, "o")
    t.kist((4.9, 8.1), (0, 0.17), (0, 1.65), STEEN, "o")
    l = Wand(h, (a, v1), (a, 7.8), (0, 8.1))
    for q in (r, t, l):
        q.vul(WIT)
        q.kist((0, q.L), (0, 0.4), (0, 0.05), maal(STEEN, 1.25), "o")
    P = [(b, v0), (b, v1), (a, v1), (a, 7.8)]
    h.lijst(P, [(q, y - 0.25) for q, y in KROON], CREME)
    z, top, n0, n1 = GOOT - 0.25, 11.95, -2.0, 5.3
    A, B, C, D = (a - 0.45, n0, z), (b + 0.45, n0, z), (b + 0.45, v1 + 0.45, z), (a - 0.45, v1 + 0.45, z)
    M, N = (HART + 0.2, n0, top), (HART + 0.2, n1, top)
    for V in ((B, C, N, M), (D, A, M, N), (C, D, N)):
        h.vlak(V, LEI)
    for p, q in ((M, N), (C, N), (D, N)):
        h.nok(p, q, LOOD)
    for u, v in ((7.4, 6.2), (-1.2, 6.6)):  # schoorstenen
        h.doos((u - 0.4, u + 0.4), (v - 0.4, v + 0.4), (9.0, 12.1), WIT)
        h.doos((u - 0.48, u + 0.48), (v - 0.48, v + 0.48), (12.1, 12.2), WIT, "")
        h.doos((u - 0.3, u + 0.3), (v - 0.3, v + 0.3), (12.2, 12.32), IJZER, "o")
    # links achter: steil dak met een plat deel
    c, e = -10.4, 7.8
    t, l = Wand(h, (a, e), (c, e), (0, 7.45)), Wand(h, (c, e), (c, 1.2), (0, 7.45))
    for x in (1.7, 4.6):
        groot(t, x, 1.05, 2.5, 1.05)
        groot(t, x, 4.45, 2.0, 1.05, t=True)
    for q in (t, l):
        q.vul(WIT)
    h.lijst([(a, e), (c, e), (c, 1.2)], [(q * 0.8, y - 1.05) for q, y in KROON], CREME)
    z, y = GOOT - 1.05, 10.72
    E = [(c - 0.36, 1.2, z), (c - 0.36, e + 0.36, z), (a, e + 0.36, z)]
    T = [(-8.5, 1.2, y), (-8.5, 6.3, y), (a, 6.3, y)]
    h.vlak((E[1], E[0], T[0], T[1]), LEI)
    h.vlak((E[2], E[1], T[1], T[2]), LEI)
    h.vlak(((-8.5, -2.4, y), (1.0, -2.4, y), (1.0, 6.3, y), (-8.5, 6.3, y)), PLAT)
    h.vlak(((-8.5, 1.2, 8.0), (-8.5, -2.4, 8.0), (-8.5, -2.4, y), (-8.5, 1.2, y)), LEI)
    h.vlak(((-8.5, -2.4, 8.0), (-4.0, -2.4, 8.0), (-4.0, -2.4, y), (-8.5, -2.4, y)), LEI)
    h.nok(E[1], T[1], LOOD)
    # aanbouwen met een plat dak
    for u0, u1, w0, w1, hg, S in (
        (-13.4, c, 1.8, 7.05, 6.85, 2),
        (-17.1, -13.4, 1.75, 7.3, 3.75, 1),
        (b, 13.75, v0, 5.8, 4.3, 1),
    ):
        M_ = [(u1, w0), (u1, w1), (u0, w1), (u0, w0)] if u0 > 0 else [(u1, w1), (u0, w1), (u0, w0), (u1, w0)]
        M_ = [(u1, 1.65), *M_[1:3]] if u0 > 0 else M_
        for p, q in zip(M_[:-1], M_[1:]):
            m = Wand(h, p, q, (0, hg))
            if m.L > 2.4:
                for i in range(S):
                    z0 = 1.05 + 3.4 * i
                    k = max(1, round(m.L / 2.6))
                    for j in range(k):
                        groot(m, m.L * (j + 0.5) / k, z0, 2.0 if i == 0 else 1.7, 0.95, lijst=True)
            m.vul(WIT)
        h.lijst(
            M_,
            [(0, hg - 0.3), (0.05, hg - 0.28), (0.05, hg - 0.14), (0.2, hg - 0.06), (0.22, hg + 0.04), (0, hg + 0.05)],
            CREME,
        )
        h.vlak(((u0, w0, hg + 0.03), (u1, w0, hg + 0.03), (u1, w1, hg + 0.03), (u0, w1, hg + 0.03)), PLAT)


def bloembakken(h):
    """rode geraniums naast de trap en twee agaves in een pot"""
    r = __import__("random").Random(4)
    for k in (-1, 1):
        a, b = sorted((HART + k * 2.25, HART + k * 4.7))
        h.doos((a, b), (-12.5, -11.78), (0, 0.2), DONKER, "o")
        h.vlak(((a, -12.5, 0.2), (b, -12.5, 0.2), (b, -11.78, 0.2), (a, -11.78, 0.2)), ("aarde", (1, 1, 1)))
        n = 11
        for i in range(n):  # bollen blad, met de bloemen als pompons erbovenop
            c, v = a + 0.16 + (b - a - 0.32) * i / (n - 1), -12.13 + r.uniform(-0.05, 0.05)
            h.bol((c, v, 0.33), (0.2, 0.27, 0.16), ("haag", (1.05, 1.1, 0.95)), 9, 6, r.uniform(0, 3))
            for _ in range(6):
                q, d = r.uniform(0, 6.28), r.uniform(0.02, 0.21)
                x, y = c + math.cos(q) * d * 0.9, v + math.sin(q) * d
                t = r.uniform(0.03, 0.05)
                z = 0.34 + 0.17 * math.sqrt(max(0, 1 - (d / 0.27) ** 2)) + r.uniform(0.0, 0.05)
                h.bol((x, y, z), (t, t, t * 0.75), maal(BLOEM, r.uniform(0.7, 1.35)), 6, 4)
        p = (HART + k * 2.4, -12.95)
        h.draai(
            p,
            [(0.16, 0), (0.25, 0.36), (0.28, 0.38), (0.28, 0.44), (0.24, 0.44), (0.23, 0.40), (0.0, 0.40)],
            AARDEWERK,
            16,
        )
        for i in range(17):
            e, l = i * 2.4, 0.62 - 0.018 * i
            op = 0.35 + 0.055 * i
            d = (math.cos(e), math.sin(e))
            n = (-d[1], d[0])
            B = [(p[0] + d[0] * 0.04 + n[0] * t, p[1] + d[1] * 0.04 + n[1] * t, 0.42) for t in (-0.045, 0.045)]
            M_ = [
                (
                    p[0] + d[0] * l * 0.5 * math.cos(op) + n[0] * t,
                    p[1] + d[1] * l * 0.5 * math.cos(op) + n[1] * t,
                    0.42 + l * 0.62 * math.sin(op),
                )
                for t in (0.05, -0.05)
            ]
            T = (p[0] + d[0] * l * math.cos(op), p[1] + d[1] * l * math.cos(op), 0.42 + l * math.sin(op) * 1.05)
            for V in ((*B, *M_), (M_[1], M_[0], T)):
                h.vlak(V, BLAD)
                h.vlak(V[::-1], BLAD)


def bouw(nr=0):
    h = Huis(nr, MIDDEN, LANGS)
    voorhuis(h)
    portiek(h)
    opbouw(h)
    rechtervleugel(h)
    linkervleugel(h)
    achterhuis(h)
    bloembakken(h)
    return h
