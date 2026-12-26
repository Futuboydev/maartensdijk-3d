"""Een voortuin die met de hand is ingetekend: die van de lange bungalow aan de Tolakkerweg.

erffoto.py leest een tuin van bovenaf. Hangen er kronen boven, dan raadt het wat eronder ligt. Hier staat wat er echt is, naar
de open luchtfoto van PDOK en het zicht vanaf de straat. Alle maten zijn (langs, diep): meters langs de erfgrens naar het
noorden, en meters vanaf die grens het erf op.
"""

import cv2
import numpy as np
from shapely.geometry import Point, Polygon

HOEK = np.array([-1278.9, 191.2])  # waar de erfgrens de oprit van de buren raakt
LANGS, DIEP = np.array([0.364, 0.931]), np.array([0.931, -0.364])
plek = lambda s, d: HOEK + LANGS * s + DIEP * d
vlak = lambda P: Polygon([plek(*q) for q in P])

BESTRATING, GRAS, BORDER = 1, 2, 3  # zoals in bronnen/erf.png
RAND = vlak(
    [(-0.9, -0.4), (27.6, -0.4), (27.6, 11.9), (8.4, 11.9), (8.4, 14.4), (3.9, 14.4), (3.9, 24.0), (-0.9, 24.0)]
)
OPRIT = vlak(
    [(1.9, -0.6), (5.3, -0.6), (5.1, 2), (4.7, 7), (4.2, 11), (3.9, 15), (3.9, 25), (0.6, 25), (0.4, 9), (1.5, 4)]
)
PAD = vlak(
    [
        (3.5, 9.7),
        (8.8, 9.6),
        (11.6, 10.6),
        (11.6, 12.3),
        (8.5, 12.3),
        (8.5, 14.6),
        (6.9, 14.6),
        (6.9, 11.1),
        (3.5, 11.1),
    ]
)
GROND = (  # van onder naar boven
    (GRAS, RAND),
    (
        BORDER,
        vlak([(20, 3.2), (22, 8), (22.6, 12), (27.7, 12), (27.7, -0.5), (18, -0.5)]),
    ),  # het hoge groen aan de noordkant
    (BORDER, vlak([(5.0, -0.5), (13.8, -0.5), (13.4, 2.1), (9, 2.6), (5.0, 2.9)])),  # langs het muurtje
    (BORDER, vlak([(4.6, 6.8), (6.6, 6.9), (7.2, 9.7), (4.2, 9.7)])),  # rond de grote boom
    (BORDER, vlak([(3.8, 11), (6.9, 11), (6.9, 14.6), (3.8, 14.6)])),  # onder de gevel
    (BORDER, vlak([(9.2, 7.6), (13.4, 8.0), (13.6, 12), (11.6, 12), (11.6, 10.6), (8.8, 9.6)])),
    (BORDER, vlak([(-1, -0.5), (1.8, -0.5), (1.4, 4), (0.4, 9), (0.6, 25), (-1, 25)])),
    (BESTRATING, OPRIT),
    (BESTRATING, PAD),
)
BORDERS = vlak([(-0.9, 0.5), (27, 0.5), (27, 11), (-0.9, 11)])  # hier geen bosgrond onder de kronen
STEEN = ("klinkers_rood", (1.12, 1.06, 1.06))  # lichtrode klinkers

# het muurtje van donkere blokken, aan het eind gebogen naar de inrit, en het stuk aan de andere kant
MUUR = (
    [(27.4, 0.1), (20, 0.1), (13, 0.1), (7.4, 0.1), (6.4, 0.25), (5.7, 0.65), (5.35, 1.3)],
    [(1.75, 1.3), (1.4, 0.6), (0.7, 0.2), (-0.8, 0.1)],
)
PAAL = ((5.3, 1.45), (1.8, 1.45))  # penanten met een lampje
STRONK = (9.2, 1.9)  # oude stam in het gras
BLOK = ((28.5, -2.55), (-14.0, -5.2), 3.03)  # witte tegels midden op het fietspad: van, tot, om de zoveel meter

# langs, diep, hoogte, model van de struik, tint
STRUIKEN = (
    (6.5, 2.0, 1.25, 1, 90),
    (8.2, 2.3, 1.15, 0, 95),
    (11.0, 1.7, 1.9, 0, 253),  # de gele
    (13.2, 1.8, 1.4, 1, 130),
    (10.2, 8.6, 1.6, 3, 120),
    (12.2, 8.9, 1.0, 0, 110),
    (12.6, 10.8, 0.9, 1, 120),
    (4.7, 11.9, 1.2, 4, 120),
    (5.6, 12.9, 1.3, 4, 140),
    (19.6, 1.7, 1.5, 1, 110),
    (21.9, 2.0, 2.2, 0, 120),
    (24.2, 2.1, 2.5, 1, 100),
    (26.4, 2.6, 2.5, 2, 120),
    (23.7, 5.6, 2.4, 1, 90),
    (26.0, 6.2, 2.2, 0, 130),
    (24.6, 9.3, 1.9, 2, 110),
    (0.2, 3.2, 1.3, 0, 100),
    (0.3, 7.4, 1.2, 1, 120),
    (-0.2, 12.4, 2.3, 0, 110),
    (-0.2, 15.6, 2.4, 1, 100),
)
# langs, diep, hoogte, model van de boom (4 = berk), tint
BOMEN = ((5.6, 8.3, 12.3, 10, 90), (20.2, 1.5, 13.4, 4, 120), (17.4, 7.3, 12.0, 4, 130))

binnen = lambda x, y: RAND.contains(Point(x, y))


def teken(K, x0, y0, fijn):
    """de grond over de kaart van erffoto.py heen"""
    for soort, g in GROND:
        P = np.array(g.exterior.coords)
        cv2.fillPoly(K, [np.round((P - (x0, y0)) / fijn - 0.5).astype(np.int32)], soort)


def leg(G):
    """muurtje, penanten, stronk en de witte blokken op het fietspad; G = de namen van tuin.py"""
    BK, LI = G["BK"], G["LI"]
    kei, donker = LI["steen_oud"], np.array((0.20, 0.36, 0.56))

    def blokken(a, u, n, l, h):
        """stuk muur van 26 centimeter dik, met de steentextuur opgerekt tot blokken van 30 bij 20"""
        h0 = -0.02
        P = lambda s, o, z: (*(a + u * s + n * o), z)
        for A, B, n_, b in (
            (P(0, 0.13, 0), P(l, 0.13, 0), n, l),
            (P(l, -0.13, 0), P(0, -0.13, 0), -n, l),
            (P(l, 0.13, 0), P(l, -0.13, 0), u, 0.26),
            (P(0, -0.13, 0), P(0, 0.13, 0), -u, 0.26),
        ):
            uv = ((0, 0), (b * 0.7, 0), (b * 0.7, h * 0.31), (0, h * 0.31))
            BK.quad(((*A[:2], h0), (*B[:2], h0), (*B[:2], h), (*A[:2], h)), uv, kei, tuple(donker), n=(*n_, 0))
        uv = ((0, 0), (l * 0.7, 0), (l * 0.7, 0.08), (0, 0.08))
        P_ = P(0, 0.13, h), P(l, 0.13, h), P(l, -0.13, h), P(0, -0.13, h)
        BK.quad(P_, uv, kei, tuple(donker * 1.15), n=(0, 0, 1))

    def paal(s, d, b, z0, z1, la, t):
        a = plek(s, d) - LANGS * b / 2 - DIEP * b / 2
        BK.doos((*a, z0), DIEP * b, LANGS * b, z1 - z0, la, t, faces="tnsew")

    for lijn in MUUR:
        P = [plek(*q) for q in lijn]
        for a, b in zip(P[:-1], P[1:]):
            l = np.hypot(*(b - a))
            u = (b - a) / l
            n = np.array([u[1], -u[0]])
            blokken(a - u * 0.05, u, n, l + 0.1, 0.45)
            G["lijn"](G["COL"], a, b, 0.25)
    for s, d in PAAL:
        for o in (-0.09, 0.09):
            blokken(plek(s + o, d) - DIEP * 0.2, DIEP, -LANGS, 0.4, 0.72)
        paal(s, d, 0.07, 0.72, 0.92, LI["verf"], (0.9, 0.9, 0.88))
        paal(s, d, 0.17, 0.92, 1.12, LI["verf"], (1.25, 1.2, 1.1))
    paal(*STRONK, 0.24, 0.0, 1.35, LI["schors"], (0.95, 0.72, 0.58))
    a, b, stap = BLOK
    a, b = plek(*a), plek(*b)
    l = np.hypot(*(b - a))
    u = (b - a) / l
    n = np.array([u[1], -u[0]])
    for s in np.arange(0, l, stap):
        o = a + u * s
        P = [(*(o + u * i * 0.15 + n * j * 0.15), 0.014) for i, j in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        BK.quad(P, ((0, 0), (0.3, 0), (0.3, 0.3), (0, 0.3)), LI["stuc"], (0.95, 0.95, 0.93), n=(0, 0, 1))
