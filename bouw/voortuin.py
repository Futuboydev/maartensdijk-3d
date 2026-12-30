"""Tuinen die met de hand zijn ingetekend, naar de open luchtfoto van PDOK en het zicht vanaf de straat.

erffoto.py leest een tuin van bovenaf. Hangen er kronen boven, dan raadt het wat eronder ligt. Hier staat wat er echt is. Per
tuin zijn alle maten (langs, diep): meters langs de erfgrens aan de straat, en meters vanaf die grens het erf op.
Een tuin erbij: maak een Tuin, zet hem in TUINEN, en zet voortuin=1 bij het huis in tabel_dorpsweg.py.
"""

import cv2
import numpy as np
import shapely
from shapely.geometry import Polygon

BESTRATING, GRAS, BORDER = 1, 2, 3  # zoals in bronnen/erf.png


class Tuin:
    """hoek = het nulpunt, langs = richting van de straat, met het erf rechts daarvan"""

    def __init__(self, hoek, langs, rand, steen, kaal=None):
        self.hoek, self.langs = np.array(hoek), np.array(langs)
        self.diep = np.array([langs[1], -langs[0]])
        self.rand = self.vlak(rand)  # alles hierbinnen staat in deze tuin en nergens anders
        self.steen = steen  # (materiaal, tint) van oprit en pad
        self.kaal = self.vlak(kaal or rand)  # hier geen bosgrond onder de kronen
        self.grond = [(GRAS, self.rand)]  # van onder naar boven
        self.struiken, self.bomen = (), ()  # (langs, diep, hoogte, model, tint)
        self.bouw = lambda G: None  # muurtjes en ander vast werk; G = de namen van tuin.py

    def plek(self, s, d):
        return self.hoek + self.langs * s + self.diep * d

    def vlak(self, P):
        return Polygon([self.plek(*q) for q in P])

    def leg(self, soort, *vlakken):
        self.grond += [(soort, self.vlak(P)) for P in vlakken]


# ---- de lange bungalow aan de Tolakkerweg ----
BUNGALOW = Tuin(
    (-1278.9, 191.2),
    (0.364, 0.931),
    [(-0.9, -0.4), (27.6, -0.4), (27.6, 11.9), (8.4, 11.9), (8.4, 14.4), (3.9, 14.4), (3.9, 24.0), (-0.9, 24.0)],
    ("klinkers_rood", (1.12, 1.06, 1.06)),
    [(-0.9, 0.5), (27, 0.5), (27, 11), (-0.9, 11)],
)
BUNGALOW.leg(
    BORDER,
    [(20, 3.2), (22, 8), (22.6, 12), (27.7, 12), (27.7, -0.5), (18, -0.5)],  # het hoge groen aan de noordkant
    [(5.0, -0.5), (13.8, -0.5), (13.4, 2.1), (9, 2.6), (5.0, 2.9)],  # langs het muurtje
    [(4.6, 6.8), (6.6, 6.9), (7.2, 9.7), (4.2, 9.7)],  # rond de grote boom
    [(3.8, 11), (6.9, 11), (6.9, 14.6), (3.8, 14.6)],  # onder de gevel
    [(9.2, 7.6), (13.4, 8.0), (13.6, 12), (11.6, 12), (11.6, 10.6), (8.8, 9.6)],
    [(-1, -0.5), (1.8, -0.5), (1.4, 4), (0.4, 9), (0.6, 25), (-1, 25)],
)
BUNGALOW.leg(
    BESTRATING,
    [(1.9, -0.6), (5.3, -0.6), (5.1, 2), (4.7, 7), (4.2, 11), (3.9, 15), (3.9, 25), (0.6, 25), (0.4, 9), (1.5, 4)],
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
    ],
)
BUNGALOW.struiken = (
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
# model 4 is een berk
BUNGALOW.bomen = ((5.6, 8.3, 12.3, 10, 90), (20.2, 1.5, 13.4, 4, 120), (17.4, 7.3, 12.0, 4, 130))
# het muurtje van donkere blokken, aan het eind gebogen naar de inrit, en het stuk aan de andere kant
MUUR = (
    [(27.4, 0.1), (20, 0.1), (13, 0.1), (7.4, 0.1), (6.4, 0.25), (5.7, 0.65), (5.35, 1.3)],
    [(1.75, 1.3), (1.4, 0.6), (0.7, 0.2), (-0.8, 0.1)],
)
PAAL = ((5.3, 1.45), (1.8, 1.45))  # penanten met een lampje
STRONK = (9.2, 1.9)  # oude stam in het gras
BLOK = ((28.5, -2.55), (-14.0, -5.2), 3.03)  # witte tegels midden op het fietspad: van, tot, om de zoveel meter


def muurwerk(G):
    """muurtje, penanten, stronk en de witte blokken op het fietspad"""
    BK, LI = G["BK"], G["LI"]
    plek, LANGS, DIEP = BUNGALOW.plek, BUNGALOW.langs, BUNGALOW.diep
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


BUNGALOW.bouw = muurwerk

# ---- het blauwe houten huis tegenover het Maertensplein ----
HOUTHUIS = Tuin(
    (-571.9, -334.55),
    (0.950, -0.313),
    [(-7.0, -0.3), (14.3, -1.0), (14.3, 20.9), (-7.4, 20.9)],
    ("grind", (1.12, 1.08, 1.0)),
)
HOUTHUIS.leg(
    BORDER,
    [(-7.5, -0.5), (11.3, -1.0), (11.3, 6.3), (-0.6, 6.3), (-2.2, 9), (-2.2, 17), (-0.6, 21), (-7.5, 21)],
)
HOUTHUIS.leg(
    BESTRATING,
    [(11.3, -1.2), (14.3, -1.2), (14.3, 21), (11.0, 21)],  # de oprit
    [(-0.5, 18.2), (12, 14.3), (12, 21), (-0.5, 21)],  # achter het huis
    [(5.6, 14.3), (12, 14.3), (12, 19), (5.6, 19)],
    [(-0.4, 6.4), (12, 6.4), (12, 8), (1, 8), (1, 21), (-0.4, 21)],  # een strook om het huis heen
    [(5.6, 2.8), (7.1, 2.8), (7.1, 7), (5.6, 7)],  # het pad naar de deur
    [(4.9, 2.7), (7.9, 2.7), (7.9, 3.7), (4.9, 3.7)],
    [(6.3, -1), (7.8, -1), (7.8, 3), (6.3, 3)],
)
HOUTHUIS.struiken = (
    (8.7, 4.8, 1.2, 0, 110),
    (4.4, 4.9, 1.2, 1, 130),
    (4.6, 1.7, 1.55, 0, 150),
    (9.3, 2.4, 1.3, 1, 120),
    (8.9, 0.7, 0.95, 3, 120),
    (10.4, 4.0, 0.8, 2, 130),
    (2.9, 3.2, 0.9, 1, 90),
    (1.4, 4.4, 0.9, 0, 110),
    (1.9, 1.6, 0.8, 5, 120),
    (-0.4, 2.8, 1.1, 4, 120),
    (-4.6, 1.6, 0.9, 0, 253),
    (-2.4, 4.4, 1.2, 1, 120),
    (-1.9, 7.7, 1.1, 0, 170),
    (-4.8, 8.1, 1.3, 1, 253),
    (-3.2, 8.8, 0.8, 6, 120),
    (-2.5, 10.1, 1.6, 2, 80),
    (-2.6, 11.8, 1.2, 0, 253),
    (-4.9, 12.2, 1.0, 1, 120),
    (-2.6, 14.3, 1.2, 0, 140),
    (-1.4, 14.8, 0.6, 0, 253),
    (-3.7, 15.4, 1.3, 2, 100),
    (-1.2, 16.9, 1.1, 0, 253),
    (-5.0, 16.6, 2.2, 1, 90),
    (-4.6, 19.3, 2.6, 2, 80),
)
HOUTHUIS.bomen = ((-3.2, -0.1, 14.5, 10, 120),)


def houtwerk(G):
    """treden van donker hout, het gazen hek langs de stoep en de haag langs de zijstraat"""
    BK, LI, t = G["BK"], G["LI"], HOUTHUIS

    def balk(s0, s1, d0, d1, h):
        a = t.plek(s0, d0)
        BK.doos((*a, 0.0), t.diep * (d1 - d0), t.langs * (s1 - s0), h, LI["rabat"], (0.10, 0.08, 0.07), faces="tnsew")

    balk(5.5, 7.4, 7.0, 7.75, 0.12)  # de stoep voor de deur
    for s0, s1, d in ((5.4, 7.3, 6.3), (5.4, 7.3, 4.6), (4.9, 7.9, 3.65), (4.9, 7.9, 2.7), (6.2, 7.9, 1.2)):
        balk(s0, s1, d, d + 0.1, 0.09)
    for d0, d1 in ((3.7, 6.3),):  # planken langs het pad
        balk(5.45, 5.53, d0, d1, 0.12)
        balk(7.17, 7.25, d0, d1, 0.12)
    groen = (0.05, 0.09, 0.07)
    for s0, s1 in ((-6.2, 6.2), (7.9, 11.1)):
        n = max(1, round((s1 - s0) / 2.2))
        for i in range(n + 1):
            s = s0 + (s1 - s0) * i / n
            BK.doos((*t.plek(s, 0.05), 0), t.diep * 0.05, t.langs * 0.05, 0.85, LI["verf"], groen, faces="tnsew")
        a, b = t.plek(s0, 0.07), t.plek(s1, 0.07)
        for z in (0.08, 0.44, 0.78):
            BK.doos((*a, z), t.diep * 0.015, b - a, 0.015, LI["verf"], groen, faces="tnsew")
        for s in np.arange(s0, s1 - 0.7, 0.14):  # het gaas: schuine draden, heen en terug
            for van, tot in ((s, s + 0.7), (s + 0.7, s)):
                p, q, r = t.plek(van, 0.075), t.plek(tot, 0.075), t.langs * 0.004
                hoeken = ((*(p - r), 0.08), (*(p + r), 0.08), (*(q + r), 0.78), (*(q - r), 0.78))
                for c, kant in ((hoeken, -1), (hoeken[::-1], 1)):
                    BK.quad(c, ((0, 0), (1, 0), (1, 1), (0, 1)), LI["verf"], groen, n=(*(t.diep * kant), 0))
        G["lijn"](G["COL"], a, b, 0.25)
    G["haag"](t.plek(-6.6, 0.8), t.plek(-6.9, 20.5), 1.6, 0.8, (0.95, 0.92, 0.80))


HOUTHUIS.bouw = houtwerk

# ---- het stenen huis daarnaast; hetzelfde nulpunt, dus deze tuin ligt op langs 14 tot 29 ----
STEENHUIS = Tuin(
    (-571.9, -334.55),
    (0.950, -0.313),
    [(14.35, 0.1), (28.6, 0.1), (28.6, 22.6), (14.35, 22.6)],
    ("grind", (1.12, 1.08, 1.0)),
)
STEENHUIS.leg(
    BORDER,
    [(17.6, 5.6), (24.6, 5.6), (24.6, 8.4), (17.6, 8.4)],  # onder de erker
    [(23.9, 7), (25.4, 7), (25.4, 16.4), (23.9, 16.4)],
    [(26.4, 4), (28.9, 4), (28.9, 23), (26.4, 23)],
    [(20.7, 20.3), (28.9, 20.3), (28.9, 23), (20.7, 23)],
    [(22.5, -0.2), (28.9, -0.2), (28.9, 5), (25, 4.4)],
)
STEENHUIS.leg(
    BESTRATING,
    [(14, -1.3), (16.6, -1.3), (17.3, 7), (17.3, 14), (14, 14)],  # de oprit en de grond onder de carport
    [(20.8, 16.5), (26.4, 16.5), (26.4, 20.2), (20.8, 20.2)],  # het terras
)
STEENHUIS.struiken = (
    (18.4, 6.0, 0.7, 0, 120),
    (22.9, 6.2, 0.8, 1, 110),
    (24.8, 8.3, 0.9, 0, 170),
    (25.0, 10.9, 1.1, 0, 253),
    (25.0, 13.4, 1.4, 1, 90),
    (27.0, 10.5, 1.2, 0, 140),
    (26.9, 13.3, 1.0, 1, 120),
    (26.9, 16.2, 1.4, 2, 110),
    (26.8, 19.0, 1.0, 0, 130),
    (25.9, 21.4, 1.4, 5, 120),
    (22.4, 21.6, 1.1, 1, 110),
    (24.8, 1.6, 1.2, 1, 100),
    (26.6, 2.6, 1.5, 0, 110),
)
STEENHUIS.bomen = ((26.8, 5.5, 8.3, 10, 110),)


def carport(G):
    """plat dak met een brede witte rand op een zwarte paal, een laag muurtje met bloembakken en de beukenhaag achter de tuin"""
    BK, LI, t = G["BK"], G["LI"], STEENHUIS
    wit, zwart, steen = (1.0, 1.0, 0.97), (0.03, 0.03, 0.03), (0.72, 0.80, 0.98)

    def blok(s0, s1, d0, d1, z0, z1, stof, tint, zijden="tnsew"):
        a = t.plek(s0, d0)
        BK.doos((*a, z0), t.diep * (d1 - d0), t.langs * (s1 - s0), z1 - z0, LI[stof], tint, faces=zijden)

    blok(14.0, 17.15, 8.2, 13.6, 2.68, 3.0, "verf", wit, "nsewb")
    blok(14.0, 17.15, 8.2, 13.6, 2.95, 3.01, "dakleer", (1.0, 1.0, 1.0), "t")
    blok(14.08, 14.18, 8.4, 8.5, 0, 2.7, "verf", zwart)
    blok(14.05, 14.25, 9.2, 13.5, 0, 0.55, "steen_geel", steen)
    for d in np.arange(9.5, 13.2, 0.75):
        blok(14.03, 14.27, d, d + 0.55, 0.55, 0.73, "verf", (0.62, 0.20, 0.07))
        blok(14.06, 14.24, d + 0.03, d + 0.52, 0.72, 0.90, "haag", (1.0, 1.0, 0.9))
    G["lijn"](G["COL"], t.plek(14.15, 8.4), t.plek(14.15, 8.5), 0.15)
    G["lijn"](G["COL"], t.plek(14.15, 9.2), t.plek(14.15, 13.6), 0.25)
    G["haag"](t.plek(28.35, 6.2), t.plek(28.2, 22), 1.8, 0.7, (1.25, 0.72, 0.62))


STEENHUIS.bouw = carport

TUINEN = (BUNGALOW, HOUTHUIS, STEENHUIS)
RAND = shapely.union_all([t.rand for t in TUINEN])
KAAL = shapely.union_all([t.kaal for t in TUINEN])


def binnen(x, y):
    """ligt dit punt in een van deze tuinen? werkt ook voor hele rijen"""
    return shapely.contains_xy(RAND, x, y)


def teken(K, x0, y0, fijn):
    """de grond over de kaart van erffoto.py heen"""
    for t in TUINEN:
        for soort, g in t.grond:
            P = np.array(g.exterior.coords)
            cv2.fillPoly(K, [np.round((P - (x0, y0)) / fijn - 0.5).astype(np.int32)], soort)


def steen(g):
    """(materiaal, tint) als dit stuk bestrating bij een van deze tuinen hoort, anders None"""
    for t in TUINEN:
        if any(soort == BESTRATING and g.intersection(v).area > 5 for soort, v in t.grond):
            return t.steen


def losse():
    """struiken en bomen: soort, x, y, draaiing, hoogte, model, tint"""
    for t in TUINEN:
        for soort, lijst in (("struik", t.struiken), ("boom", t.bomen)):
            for s, d, h, model, tint in lijst:
                yield soort, *t.plek(s, d), s * 2.4, h, model, tint


def leg(G):
    for t in TUINEN:
        t.bouw(G)
