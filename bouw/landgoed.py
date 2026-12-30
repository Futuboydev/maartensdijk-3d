"""De grond rond Eyckenstein en Rustenhoven: oprijlanen, gras, heggen, bomen en waar je kunt lopen, met de hand van de open luchtfoto.

wegsoort.py en buiten.py nemen dit mee; draai na een wijziging die twee en dan landhuis.py. De huizen zelf staan in eyckenstein.py en
rustenhoven.py. De lanen staan niet in de BGT. Ligging en breedte komen van de luchtfoto (Beeldmateriaal Nederland, CC BY 4.0).
"""

import functools
import math

import cv2
import numpy as np
import shapely
from scipy.ndimage import distance_transform_edt
from shapely.geometry import LineString, Point, Polygon


class Stelsel:
    """plekken langs een voorgevel: u naar rechts, v van de weg af"""

    def __init__(s, midden, langs):
        s.o, u = np.array(midden, float), np.array(langs, float)
        s.u = u / np.hypot(*u)
        s.v = np.array([-s.u[1], s.u[0]])

    def __call__(s, *P):
        return [tuple(s.o + s.u * u + s.v * v) for u, v in P]


EYCK = Stelsel((908.77, 231.33), (0.9563, -0.2924))
RUST = Stelsel((737.75, 229.92), (0.9613, -0.2756))
KOETS = Stelsel((711.27, 233.76), (0.9659, -0.2588))
# het midden van de panden die landhuis.py maakt: buiten.py tekent daar geen eenvoudig huis
EIGEN = [tuple(s.o) for s in (EYCK, RUST, KOETS)]

PERK, PERKMAAT = (732.3, 208.2), 3.6  # rozenperk voor Rustenhoven, midden en straal
RONDJE = [(PERK[0] + 5.35 * math.cos(a), PERK[1] + 5.35 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 41)]
BRUG = ((726.7, 190.3), (732.2, 192.2))  # de twee pijlers bij de brug
# (punten van een laan, breedte), of alleen punten voor een vlak
LANEN = dict(
    grind=[
        # Eyckenstein: een lus om het huis, met een voorplein, en de lange laan naar de weg
        (((877, 217), (886, 220), (895, 216.5), (905, 213.5), (918, 211.8), (930, 213.2), (938, 217)), 3.6),
        (((878.5, 217.5), (883.5, 230), (886, 244), (890.5, 257)), 3.0),
        (((888, 257), (905, 254), (920, 252), (935, 252.7), (951, 256)), 5.0),
        (((924.5, 252), (927.5, 240), (930.5, 230), (934.5, 222), (941, 213.5)), 5.0),
        (((934, 219), (941, 213.8), (955, 206.5), (970, 200.8), (985, 195), (1001, 190.5)), 5.6),
        (((1000.6, 192), (1000.2, 184), (1000.0, 178.5)), 5.2),
        (((950, 255.5), (958, 248), (963, 237), (966.5, 222), (970.5, 210), (974, 199.5)), 3.6),
        (((879, 217.5), (866, 211.5), (857, 207.5)), 2.6),
        (((998, 191), (1012, 191.6), (1020, 196), (1026, 205), (1029, 215), (1028.5, 222)), 4.0),
        ((900.5, 221.3), (914.6, 217.2), (916, 211.5), (905, 212.6), (896, 215.5), (893, 218.5)),
        EYCK((-2.1, -12.6), (7.9, -12.6), (7.9, -7.5), (-2.1, -7.5)),
        # Rustenhoven: over de brug, om het perk en langs het huis
        (((729.4, 189), (730.4, 195.5), (731.3, 202.5)), 4.2),
        (RONDJE, 3.5),
        RUST((-6.3, -18.6), (8.3, -18.6), (8.3, -14.0), (-6.3, -14.0)),
        (((726.8, 210), (723.6, 216.5), (720, 223), (716.5, 227.5)), 3.4),
        (RUST((-6.4, -16.4), (-7.4, -12), (-7.3, -6), (-6.9, -1.4)), 2.2),
        (RUST((8.0, -16.4), (9.6, -12), (10.2, -3), (11.4, 6), (10.6, 14), (8.4, 18)), 1.9),
    ],
    klinkers_grijs=[KOETS((-1.75, -7.0), (12.6, -5.0), (14.2, -0.2), (-1.75, -0.2))],
    klinkers_rood=[RUST((-7.2, 15.9), (8.9, 15.9), (8.9, 20.4), (-7.2, 20.4))],
)
# hier ligt gras: de stukjes tegel en aarde die de luchtfoto daar gaf, waren grind of schaduw
GAZON = [
    Polygon(
        [(852, 196), (945, 205), (1001, 180), (1012, 188), (1032, 200), (1033, 224), (975, 240), (962, 262), (880, 264)]
    ),
    Polygon([(716, 192), (762, 206), (766, 252), (728, 262), (704, 228), (706, 210)]),
]
VOORTUIN = Polygon([(721.5, 186), (747, 195.5), (749, 215), (744, 221), (723, 221), (720, 206)])
TINT = dict(grind=(1.12, 1.07, 0.98), klinkers_grijs=(0.95, 0.95, 0.95), klinkers_rood=(0.95, 0.92, 0.9))
# x0, y0, x1, y1, hoogte, dikte: achteraan in de lijst van buitendingen.py
HEGGEN = [
    (*p, *q, h, d)
    for (p, q), h, d in (
        (EYCK((-13.2, -6.4), (-20.0, -5.6)), 2.2, 0.8),
        (RUST((-6.0, -15.0), (-1.5, -15.0)), 0.55, 0.5),
        (RUST((3.0, -15.0), (7.5, -15.0)), 0.55, 0.5),
    )
]
# bomen die er niet staan: waar ze stonden, en tot hoe ver daaromheen
WEG = [
    (924, 236, 3),
    (929.5, 232, 3),
    (736.5, 196.5, 2.5),
    (742.2, 195.8, 2.5),
    (728.5, 193.5, 2.5),
    (726.5, 212.5, 2.5),
    (726.5, 229.5, 2.5),
]
TAXUS = [
    (727.0, 196.6),
    (735.2, 196.6),
    (737.8, 203.4),
    (724.4, 205.6),
    (*RUST((-6.6, -19.2))[0],),
    (*RUST((8.9, -19.2))[0],),
]  # kegels
BOCHT = 2.2  # straal van de bocht waar twee lanen samenkomen
RUIM = 1.6  # zo ver staat een boom op zijn minst naast een laan


def glad(P, keer=3):
    """een vloeiende lijn: snijd telkens de hoeken eraf"""
    P = np.array(P, float)
    dicht = np.allclose(P[0], P[-1])
    for _ in range(0 if dicht else keer):
        a, b = P[:-1], P[1:]
        P = np.vstack([P[:1], np.stack([a * 0.75 + b * 0.25, a * 0.25 + b * 0.75], 1).reshape(-1, 2), P[-1:]])
    return P


@functools.cache
def vormen():
    """per materiaal een vlak met alle lanen samen; waar twee lanen op elkaar uitkomen loopt de kant met een bocht door"""
    uit = {}
    for stof, L in LANEN.items():
        vlak = lambda q: LineString(glad(q[0])).buffer(q[1] / 2) if np.ndim(q[1]) == 0 else Polygon(q)
        v = shapely.union_all([vlak(q) for q in L])
        uit[stof] = v.buffer(BOCHT, 12).buffer(-BOCHT, 12) if stof == "grind" else v
    return uit


def erf():
    """het deel van de tuin van Rustenhoven dat hier staat: de lanen met een rand eromheen, en de hele voortuin"""
    bij = [v.intersection(GAZON[1].buffer(12)) for v in vormen().values()]
    return shapely.union_all([*(v.buffer(1.3) for v in bij), VOORTUIN])


def leg(g, leg):
    """tuin.py legt de grond op de rand van het dorp, tot en met Rustenhoven. Dit legt daar gras en lanen precies volgens de kaart
    hierboven en geeft terug wat er van de tuin g overblijft. leg(vlak, materiaal, tint) is van tuin.py"""
    e = erf()
    if not g.intersects(e):
        return g
    lanen = shapely.Polygon()
    for stof, v in vormen().items():
        leg(v.intersection(e).intersection(g), stof, TINT[stof])
        lanen = lanen.union(v)
    leg(e.difference(lanen).intersection(g), "gras", (1, 1, 0.95))
    return g.difference(e)


def binnen(x, y):
    """ligt dit punt in dat deel? daar komen geen struiken van de foto"""
    return shapely.contains_xy(erf(), x, y)


def teken(m, vlak, west, noord, fijn, nr):
    """een vlak met gaten op een kaart met fijn beeldpunten per meter"""
    for p in getattr(vlak, "geoms", [vlak]):
        R = [np.array(r.coords) for r in (p.exterior, *p.interiors)]
        cv2.fillPoly(
            m,
            [np.round(((r - (west, noord)) * (fijn, -fijn) - 0.5) * 16).astype(np.int32) for r in R],
            nr,
            cv2.LINE_8,
            4,
        )


def wegen(m, west, noord, fijn, laag):
    """de lanen op de wegenkaart van wegsoort.py; de echte wegen komen er daarna overheen"""
    if west < EIGEN[0][0] < west + m.shape[1] / fijn and noord - m.shape[0] / fijn < EIGEN[0][1] < noord:
        for stof, v in vormen().items():
            teken(m, v, west, noord, fijn, laag[stof])


def grond(m, west, noord, terrein):
    """gazon in plaats van losse stukjes tegel en aarde; m = de soort terrein per meter"""
    g = np.zeros_like(m)
    for v in GAZON:
        teken(g, v, west, noord, 1, 1)
    vol = [
        terrein[n] for n in ("aarde", "tegels", "klinkers_rood", "klinkers_grijs", "grind", "asfalt", "beton", "zand")
    ]
    m = np.where((g > 0) & np.isin(m, vol), terrein["gras"], m)
    p = np.zeros_like(m)
    teken(p, Point(PERK).buffer(PERKMAAT), west, noord, 1, 1)
    return np.where(p > 0, terrein["grind"], m)  # daar staat het perk van landhuis.py, gras hoeft er niet


def bomen(A, weg, west, noord, fijn):
    """bomen die er niet staan gaan weg, en een boom op een laan schuift naar de kant. Nog een keer draaien verandert niets"""
    x, y = A["x"] / 8, A["y"] / 8
    blijft = np.ones(len(A), bool)
    for a, b, r in WEG:
        blijft &= np.hypot(x - a, y - b) > r
    A = A[blijft].copy()
    x, y = A["x"] / 8, A["y"] / 8
    lanen = shapely.union_all(list(vormen().values()))
    shapely.prepare(lanen)
    dicht = np.flatnonzero(shapely.dwithin(lanen, shapely.points(x, y), RUIM - 0.1))
    vrij = cv2.distanceTransform(1 - (weg > 0).astype(np.uint8), cv2.DIST_L2, 5) >= RUIM * fijn
    _, (jj, ii) = distance_transform_edt(~vrij, return_indices=True)
    i, j = ((x[dicht] - west) * fijn).astype(int), ((noord - y[dicht]) * fijn).astype(int)
    A["x"][dicht] = np.round((west + (ii[j, i] + 0.5) / fijn) * 8)
    A["y"][dicht] = np.round((noord - (jj[j, i] + 0.5) / fijn) * 8)
    print("landgoed: bomen weg", int((~blijft).sum()), "naast de laan gezet", len(dicht))
    return A


def lopen(vast, west, noord, fijn):
    """het bordes en de veranda liggen onder een dak maar daar kun je staan; zuilen, hekken en bakken houden je tegen"""
    vlak = lambda P, nr: teken(vast, Polygon(P), west, noord, fijn, nr)
    rond = lambda p, r: teken(vast, Point(p).buffer(r), west, noord, fijn, 1)
    lijn = lambda p, q, d=0.25: teken(vast, LineString((p, q)).buffer(d), west, noord, fijn, 1)
    vlak(EYCK((-1.9, -12.6), (7.7, -12.6), (7.7, -7.7), (-1.9, -7.7)), 0)
    for u in (-4.05, -1.35, 1.35, 4.05):
        rond(EYCK((2.9 + u, -10.85))[0], 0.55)
    for k in (-1, 1):
        lijn(*EYCK((2.9 + k * 4.05, -10.5), (2.9 + k * 4.05, -7.5)))
        lijn(*EYCK((2.9 + k * 4.85, -11.7), (2.9 + k * 4.85, -7.5)))
        vlak(EYCK((2.9 + k * 2.3, -12.5), (2.9 + k * 4.8, -12.5), (2.9 + k * 4.8, -11.8), (2.9 + k * 2.3, -11.8)), 1)
        rond(EYCK((2.9 + k * 2.4, -12.95))[0], 0.3)
        vlak(
            RUST((0.72 + k * 1.2, -15.5), (0.72 + k * 1.7, -15.5), (0.72 + k * 1.7, -14.2), (0.72 + k * 1.2, -14.2)), 1
        )
    vlak(RUST((-6.7, 11.8), (8.3, 11.8), (8.3, 16.3), (-6.7, 16.3)), 0)
    for i in range(7):
        rond(RUST((-6.55 + 14.7 * i / 6, 15.75))[0], 0.28)
    for u in (-6.6, 8.2):
        lijn(*RUST((u, 11.5), (u, 13.6)))
    rond(PERK, PERKMAAT + 0.15)
    for p in TAXUS:
        rond(p, 0.75)
    for p in BRUG:
        rond(p, 0.45)
    for p, q in HEK:
        lijn(p, q, 0.2)


def langs_de_sloot(p, k, l):
    """een punt l meter naast een pijler, evenwijdig aan de weg"""
    d = np.array([0.933, 0.36]) * k * l
    return (p[0] + d[0], p[1] + d[1])


# het ijzeren hek aan weerszijden van de brug, en de twee open vleugels van de poort
HEK = [(BRUG[0], langs_de_sloot(BRUG[0], -1, 9)), (BRUG[1], langs_de_sloot(BRUG[1], 1, 12))]
VLEUGELS = [(BRUG[0], (725.6, 192.9)), (BRUG[1], (731.6, 194.9))]


def treden():
    """waar je hoger staat dan de grond, voor src/landhuis.js: x, y van het begin, richting omhoog, halve breedte, lengte, hoogte
    aan het begin en aan het eind"""
    uit = []

    def vlak(s, a, b, c, h0, h1):  # van punt a naar punt b (u, v), c = halve breedte
        p, q = (np.array(r) for r in s(a, b))
        l = np.hypot(*(q - p))
        d = (q - p) / l
        uit.append([*np.round(p, 2).tolist(), *np.round(d, 4).tolist(), c, round(float(l), 2), h0, h1])

    vlak(EYCK, (2.9, -12.47), (2.9, -11.75), 2.05, 0, 0.42)
    vlak(EYCK, (2.9, -11.75), (2.9, -7.3), 4.85, 0.42, 0.42)
    vlak(RUST, (0.72, -15.6), (0.72, -15.15), 1.15, 0, 0.33)
    vlak(RUST, (0.72, -15.15), (0.72, -14.1), 1.15, 0.33, 0.33)
    vlak(RUST, (0.8, 16.85), (0.8, 16.15), 2.6, 0, 0.3)
    vlak(RUST, (0.8, 16.15), (0.8, 11.4), 7.7, 0.3, 0.3)
    # langs de rest van de veranda is het een hoge stap: ook daar ga je niet met een sprong omhoog
    vlak(RUST, (0.8, 16.55), (0.8, 16.15), 7.7, 0, 0.3)
    vlak(RUST, (8.9, 13.8), (8.5, 13.8), 2.4, 0, 0.3)
    vlak(RUST, (-7.3, 13.8), (-6.9, 13.8), 2.4, 0, 0.3)
    vlak(RUST, (-6.8, -1.4), (-6.35, -1.4), 1.2, 0, 0.3)
    vlak(RUST, (-6.35, -1.4), (-5.4, -1.4), 1.0, 0.3, 0.3)
    return uit


def eigen_pand(F):
    """is dit pand (dakvlakken uit 3D BAG, in cm) er een van landhuis.py"""
    for f in F:
        r = np.reshape(f[0], (-1, 3))[:, :2] / 100
        if len(r) > 2 and any(Polygon(r).buffer(0.3).contains(Point(e)) for e in EIGEN):
            return True
    return False
