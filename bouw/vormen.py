"""Panden waarvan de vorm in de open data niet klopt, bijvoorbeeld door een boom, een half gemeten topgevel of een dakkapel die
daar als gewone muur tot op straat doorloopt.

Sleutel = laatste zes cijfers van het BAG-nummer. Maten in meters ten opzichte van het midden van het pand, zoals
gezien door iemand die voor het huis staat: x naar links, d de diepte in (de voorkant is dus negatief).
  voor     kompasrichting van de voorgevel in graden (bij benadering, de muren van het pand bepalen de echte hoek)
  kap      zadeldaken: elk een dict met
             x, d     breedte en diepte
             langs    1 = nok evenwijdig aan de voorgevel, anders staat de topgevel naar de straat
             goot     hoogte van de goot, of twee hoogtes: voor en achter (langs) of rechts en links
             nok      hoogte van de nok, of (hoogte, plek) als de nok niet in het midden ligt
             knik     mansardekap: (inspringing, hoogte)
             wolf     {"links": (inspringing, hoogte)}: schuin afgesneden topgevel, ook "rechts"
             kapel    dakkapellen op het voorste vlak: (x0, x1, onderkant, bovenkant[, hoogte van het dakje tegen de kap])
             achter   dakkapellen aan de achterkant, gelijk met de achtergevel: (x0, x1, bovenkant)
  bij      platte delen erbij: (x0, x1, d0, d1, hoogte), of met een zesde getal een schuin dakje: hoogte bij d0 en bij d1
"""

import math

import numpy as np
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

# fmt: off
VORM = {
    # ---- Molenweg 2003: topgevel naar de straat, met opzij een lager dak en op de kap een witte dakkapel ----
    # ---- losse huizen met een dakkapel die in de open data tot op straat doorloopt ----
    "676603": dict(voor=18, kap=[dict(x=(-5.6, 3.1), d=(-5.7, 6.9), goot=(3.5, 3.1), nok=(7.2, 0.2), langs=1, kapel=[(-5.55, -1.6, 4.05, 5.55)])], bij=[(3.1, 7.1, -4.0, 3.5, 2.7)]),
    "676604": dict(voor=18, kap=[dict(x=(-2.9, 5.9), d=(-5.6, 7.0), goot=(3.5, 3.1), nok=(7.15, 0.3), langs=1, kapel=[(-1.3, 5.85, 4.05, 5.55)])], bij=[(-7.4, -2.9, -3.9, 3.6, 2.7)]),
    "672866": dict(voor=198, kap=[dict(x=(-2.2, 2.55), d=(-4.7, 3.5), goot=(3.7, 3.0), nok=(7.65, -0.6), langs=1, kapel=[(-1.2, 1.7, 4.0, 5.5)])], bij=[(-2.4, 0.0, 3.5, 5.7, 2.7)]),
    "660310": dict(voor=18, kap=[dict(x=(-2.0, 5.05), d=(-7.3, 1.6), goot=(5.8, 6.2), nok=(9.1, 1.7))], bij=[(-5.0, -2.0, -1.4, 7.9, 3.0), (-2.0, 1.8, 1.6, 7.9, 3.0)]),
    "671276": dict(voor=109, kap=[dict(x=(-2.4, 4.6), d=(-7.4, 3.9), goot=(5.2, 4.9), nok=(8.2, 1.15)), dict(x=(-5.3, -2.3), d=(-3.0, 6.5), goot=(2.9, 5.1), nok=(5.2, -2.42))], bij=[(-2.3, 4.6, 3.9, 6.5, 2.8)]),
    "677710": dict(voor=290, kap=[dict(x=(-4.35, 2.2), d=(-7.7, 3.1), goot=(5.7, 5.6), nok=(8.6, -1.2)), dict(x=(-0.4, 5.1), d=(-0.7, 7.5), goot=(3.0, 3.0), nok=(5.4, 2.4))], bij=[(-4.4, -0.4, 3.1, 5.5, 3.0)]),
    "677709": dict(voor=290, kap=[dict(x=(-2.5, 4.4), d=(-7.7, 3.0), goot=(5.6, 5.7), nok=(8.6, 0.95), kapel=[(-6.5, 2.2, 6.3, 8.1)]), dict(x=(-5.3, 0.0), d=(-0.7, 7.5), goot=(3.1, 3.0), nok=(5.4, -2.7))], bij=[(0.0, 4.4, 3.0, 6.4, 3.0)]),
    "677708": dict(voor=290, kap=[dict(x=(-4.3, 2.2), d=(-7.8, 2.9), goot=(5.9, 5.6), nok=(8.7, -1.2)), dict(x=(-0.5, 5.2), d=(-0.7, 7.5), goot=(3.0, 3.1), nok=(5.4, 2.2))], bij=[(-4.4, -0.5, 2.9, 5.6, 3.1)]),
    "662326": dict(voor=289, kap=[dict(x=(-4.5, 4.0), d=(-5.5, 1.7), goot=4.9, nok=7.8, langs=1)], bij=[(-4.5, 5.0, 1.7, 5.5, 3.0)]),
    "660161": dict(voor=8, bij=[(-8.9, 9.6, -16.0, -4.5, 6.2), (-8.9, 9.6, -4.5, 3.5, 3.6), (-8.9, 8.8, 3.5, 17.0, 7.3)]),
    # ---- Tuinlaan: smalle huizen met een mansardekap, en twee dubbele huizen met een breed dak ----
    "659487": dict(voor=287, kap=[dict(x=(-3.8, 3.1), d=(-6.1, 3.0), goot=3.0, knik=(0.95, 5.3), nok=8.2)], bij=[(-1.1, 3.5, 3.0, 7.2, 3.2)]),
    "659488": dict(voor=287, kap=[dict(x=(-2.4, 4.4), d=(-6.1, 3.1), goot=3.0, knik=(0.95, 5.2), nok=7.9)], bij=[(-5.2, -2.4, -2.3, 5.7, 3.3), (1.4, 4.4, 3.1, 5.8, 3.1)]),
    "659490": dict(voor=287, kap=[dict(x=(-3.5, 3.1), d=(-4.7, 3.2), goot=2.95, knik=(0.95, 5.2), nok=7.8)], bij=[(-0.5, 2.9, 3.2, 5.9, 2.8)]),
    "659501": dict(voor=287, kap=[dict(x=(-5.0, 1.6), d=(-8.7, -0.4), goot=2.95, knik=(0.95, 5.2), nok=7.9)], bij=[(-5.0, 1.5, -0.4, 1.8, 2.7), (0.7, 4.3, 1.8, 8.2, 3.2)]),
    "682122": dict(voor=106, kap=[
        dict(x=(-0.9, 4.1), d=(-9.0, -1.75), goot=(2.95, 3.3), nok=(8.4, -5.3), langs=1, kapel=[(0.7, 3.95, 4.05, 5.62)], achter=[(-0.1, 4.05, 5.95)]),
        dict(x=(-4.0, -0.6), d=(2.0, 10.5), goot=2.0, nok=4.1)], bij=[(-0.9, 4.35, -1.75, 3.0, 3.25), (-4.0, -0.9, -2.4, 2.0, 2.4)]),
    "659520": dict(voor=104, kap=[dict(x=(-3.4, 3.55), d=(-4.5, 2.65), goot=(2.9, 3.2), nok=(8.4, -0.85), langs=1, kapel=[(-3.25, 2.55, 4.05, 5.62)], achter=[(-3.3, 2.5, 5.85)])],
                   bij=[(-3.35, 2.45, 2.65, 4.6, 3.15)]),
    "729486": dict(voor=105, kap=[dict(x=(-5.0, 1.5), d=(-7.6, 4.3), goot=(3.3, 3.6), nok=(9.2, -1.7), langs=1, wolf=dict(links=(1.9, 6.0)), kapel=[(-4.9, -1.0, 4.35, 5.95, 7.9)])],
                   bij=[(1.5, 5.4, -2.8, 8.1, 3.4), (0.5, 1.5, 4.3, 8.1, 3.4)]),
    "729487": dict(voor=105, kap=[dict(x=(-1.4, 4.9), d=(-6.9, 5.0), goot=(3.3, 3.6), nok=(9.2, -1.1), langs=1, wolf=dict(rechts=(1.9, 6.0)), kapel=[(0.9, 4.8, 4.35, 5.95, 7.9)])],
                   bij=[(-5.8, -1.4, -2.4, 6.0, 3.4), (-1.4, -0.8, 5.0, 6.0, 3.4)]),
    # ---- Otto Doornenbalweg 1939: twee onder een kap, een groot dak met een dakkapel op de scheiding ----
    "678020": dict(voor=288, kap=[dict(x=(-3.3, 2.0), d=(-6.25, 2.2), goot=(3.97, 2.95), nok=(9.3, -2.4), langs=1, kapel=[(-3.25, -1.55, 4.45, 5.85)])],
                   bij=[(2.0, 5.05, -3.2, 2.1, 3.0), (-3.25, -0.2, 2.2, 5.45, 2.9), (-3.3, 0.45, 5.45, 7.85, 2.9)]),
    "661310": dict(voor=287, kap=[dict(x=(-0.8, 4.4), d=(-5.65, 2.9), goot=(3.97, 2.8), nok=(9.25, -1.8), langs=1, kapel=[(2.7, 4.35, 4.45, 5.85)]),
                                  dict(x=(-5.7, -0.8), d=(-3.6, 3.5), goot=(2.4, 2.15), nok=(7.2, -0.2), langs=1)], bij=[(0.4, 4.4, 2.9, 6.2, 2.75)]),
    "661305": dict(voor=287, kap=[dict(x=(-3.8, 1.5), d=(-11.7, -3.4), goot=(4.3, 3.35), nok=(9.55, -7.9), langs=1, kapel=[(-3.75, -2.05, 4.75, 6.1)]),
                                  dict(x=(-3.8, 6.35), d=(2.9, 8.6), goot=(3.3, 2.4), nok=(6.0, 5.35), langs=1)], bij=[(-3.8, 1.5, -3.4, 2.9, 3.3)]),
    "661304": dict(voor=287, kap=[dict(x=(-2.4, 2.8), d=(-10.4, -1.9), goot=(4.3, 3.1), nok=(9.55, -6.55), langs=1, kapel=[(1.05, 2.75, 4.75, 6.1)]),
                                  dict(x=(-3.8, 2.8), d=(4.0, 9.5), goot=(3.2, 2.75), nok=(6.1, 6.75), langs=1)], bij=[(-2.4, 2.8, -1.9, 4.0, 3.05)]),
    # ---- Molenweg 1936: laag huis met een oranje dak, de dakkapel hoort bij beide huizen ----
    "682524": dict(voor=110, kap=[dict(x=(-5.4, 2.2), d=(-6.8, 0.4), goot=(3.75, 3.1), nok=(8.05, -3.45), langs=1, kapel=[(-5.35, -2.2, 4.35, 5.95)], achter=[(-5.35, -1.2, 6.05)]),
                                  dict(x=(2.2, 6.05), d=(-0.1, 8.3), goot=2.4, nok=4.4)], bij=[(-5.4, -1.5, 0.4, 4.0, 6.05), (-1.5, 2.2, 0.4, 1.1, 3.0)]),
    "660169": dict(voor=111, kap=[dict(x=(-0.55, 4.1), d=(-9.9, -2.7), goot=(3.95, 3.1), nok=(8.1, -6.6), langs=1, kapel=[(1.6, 4.05, 4.45, 5.95)], achter=[(-0.5, 4.05, 6.1)]),
                                  dict(x=(-5.1, -1.2), d=(-1.0, 8.6), goot=2.8, nok=5.15)], bij=[(-0.55, 4.1, -2.7, 0.5, 6.1), (-1.2, 4.1, 0.5, 5.5, 2.85)]),
    # ---- Dorpsweg 1913: wit dubbel huis met brede dakkapellen naast de scheiding ----
    "659471": dict(voor=188, kap=[dict(x=(-3.1, 2.0), d=(-7.1, 0.1), goot=(3.7, 5.8), nok=(7.3, -2.9), langs=1, kapel=[(-3.05, -0.95, 4.35, 5.95)])],
                   bij=[(-3.1, 2.0, 0.1, 4.6, 5.7), (-3.1, 3.85, 4.6, 6.1, 2.85), (2.0, 3.0, -7.0, -3.0, 2.8)]),
    "659472": dict(voor=188, kap=[dict(x=(-2.55, 2.5), d=(-5.9, 2.6), goot=(3.65, 5.1), nok=(7.2, -1.65), langs=1, kapel=[(0.35, 2.45, 4.3, 5.9)])],
                   bij=[(-2.3, 2.5, 2.6, 6.2, 4.05, 2.85)]),
    # ---- Dorpsweg 1890, ten westen van het spoor: breed huis met een lange schuur erachter; de puntige dakkapel staat bij kp ----
    "660348": dict(voor=22, kap=[dict(x=(-6.4, 6.6), d=(-12.8, -0.9), goot=(4.1, 3.9), nok=(8.2, -7.05), langs=1), dict(x=(-6.3, 4.8), d=(-0.9, 13.7), goot=(2.6, 2.3), nok=(7.0, -0.9)),
                                 dict(x=(6.6, 9.4), d=(-3.7, 1.5), goot=3.2, nok=5.6, langs=1)]),
    # ---- twee huizen met een geknikt dak dat in de open data recht is ----
    "681790": dict(voor=289, kap=[dict(x=(-2.7, 1.9), d=(-7.4, 2.5), goot=2.95, knik=(0.75, 5.0), nok=6.5), dict(x=(1.9, 4.9), d=(-2.0, 3.1), goot=2.9, knik=(0.7, 4.9), nok=6.2, langs=1)],
                   bij=[(-4.6, 2.3, 2.5, 7.0, 2.9)]),
    "661303": dict(voor=292, kap=[dict(x=(-4.2, 4.2), d=(-5.3, 5.3), goot=2.8, knik=(0.95, 5.2), nok=7.9)]),
}
# fmt: on


def assen(p, voor):
    """richting van de voorgevel: de zijde van de omsluitende rechthoek die het dichtst bij de opgegeven hoek ligt"""
    c = np.array(p.fp.minimum_rotated_rectangle.exterior.coords)
    v = np.array([math.sin(math.radians(voor)), math.cos(math.radians(voor))])
    r = [(b - a) / np.linalg.norm(b - a) for a, b in zip(c[:4], c[1:5])]
    return max((t * s for t in r for s in (1, -1)), key=lambda t: t @ v)


def vlak(punten):
    """dakvlak: veelhoek in het platte vlak met de hoogte als rechte functie van de plek"""
    P = np.array(punten, float)
    A = np.c_[P[:, :2], np.ones(len(P))]
    k, *_ = np.linalg.lstsq(A, P[:, 2], rcond=None)
    return Polygon(P[:, :2]), k


def zadel(k):
    """een zadeldak als lijst van vlakken, in eigen maten (x, d, z)"""
    (x0, x1), (d0, d1) = k["x"], k["d"]
    langs = k.get("langs")
    # a loopt over de helling, b langs de nok
    a0, a1, b0, b1 = (d0, d1, x0, x1) if langs else (x0, x1, d0, d1)
    punt = (lambda a, b, z: (b, a, z)) if langs else (lambda a, b, z: (a, b, z))
    g0, g1 = k["goot"] if isinstance(k["goot"], tuple) else (k["goot"], k["goot"])
    n, m = k["nok"] if isinstance(k["nok"], tuple) else (k["nok"], (a0 + a1) / 2)
    if k.get("knik"):
        s, h = k["knik"]
        lijn = [(a0, g0), (a0 + s, h), (m, n), (a1 - s, h), (a1, g1)]
        return [
            vlak([punt(p0, b0, z0), punt(p1, b0, z1), punt(p1, b1, z1), punt(p0, b1, z0)])
            for (p0, z0), (p1, z1) in zip(lijn[:-1], lijn[1:])
        ]
    w = k.get("wolf", {})
    voor, achter, einden = [], [], []
    for b, naam, sg in ((b0, "rechts", 1), (b1, "links", -1)):
        if naam not in w:
            voor.append([(a0, b, g0), (m, b, n)])
            achter.append([(a1, b, g1), (m, b, n)])
            continue
        s, h = w[naam]
        va = a0 + (m - a0) * max(
            0.0, (h - g0) / (n - g0)
        )  # hier begint het schuine stuk, aan de voor- en de achterkant
        ac = a1 + (m - a1) * max(0.0, (h - g1) / (n - g1))
        top = (m, b + sg * s, n)
        voor.append([(a0, b, g0), (va, b, h), top] if h > g0 else [(a0, b, g0), top])
        achter.append([(a1, b, g1), (ac, b, h), top] if h > g1 else [(a1, b, g1), top])
        einden.append([(va, b, h), (ac, b, h), top])
    uit = [vlak([punt(*q) for q in e[0] + e[1][::-1]]) for e in (voor, achter)]
    v, c = uit[0]
    for x, y, laag, hoog, *dak in k.get("kapel", ()):  # dakkapel: het dakje loopt door tot waar de kap even hoog is
        plek = lambda z: a0 + (m - a0) * (z - g0) / (n - g0)
        d_, e = plek(laag), plek(dak[0] if dak else hoog)
        r = [(x, d_, hoog), (y, d_, hoog), (y, e, dak[0] if dak else hoog), (x, e, dak[0] if dak else hoog)]
        v = v.difference(box(x, d_, y, e))
        einden.append([(q[1], q[0], q[2]) for q in r])
    uit[0] = (v, c)
    v, c = uit[1]
    for x, y, hoog in k.get("achter", ()):
        e = a1 + (m - a1) * (hoog - g1) / (n - g1)
        v = v.difference(box(x, e, y, a1 + 0.01))
        einden.append([(e, x, hoog), (e, y, hoog), (a1, y, hoog), (a1, x, hoog)])
    uit[1] = (v, c)
    return uit + [vlak([punt(*q) for q in e]) for e in einden]


def hervorm(p):
    v = VORM[str(p.id)[-6:]]
    f = assen(p, v["voor"])
    l = np.array([f[1], -f[0]])  # naar links als je voor het huis staat
    delen = [q for k in v.get("kap", ()) for q in zadel(k)]
    for x0, x1, d0, d1, z, *z1 in v.get("bij", ()):
        z1 = z1[0] if z1 else z
        delen.append(vlak([(x0, d0, z), (x1, d0, z), (x1, d1, z1), (x0, d1, z1)]))

    def ring(r, k):
        q = np.array(r.coords)[:-1]
        return np.c_[p.c + np.outer(q[:, 0], l) - np.outer(q[:, 1], f), q @ k[:2] + k[2]]

    p.F, p.ps = [], []
    for g, k in delen:
        for q in getattr(g, "geoms", [g]):
            if q.geom_type != "Polygon" or q.area < 0.05:
                continue
            p.F.append([ring(q.exterior, k)] + [ring(h, k) for h in q.interiors])
            p.ps.append(Polygon(p.F[-1][0][:, :2], [h[:, :2] for h in p.F[-1][1:]]))
    p.fp = unary_union([q.buffer(0.02, join_style=2) for q in p.ps])
    p.opp = p.fp.area
    p.h = max(q[0][:, 2].max() for q in p.F)
