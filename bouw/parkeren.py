"""Geparkeerde auto's op de parkeervakken buiten het dorp, op dezelfde manier als ding.py het in het dorp doet.

De basiskaart zegt waar geparkeerd wordt, niet hoe de vakken liggen: een smalle strook is langs de weg, een breder vlak heeft
vakken dwars erop, in een of twee rijen. Welke auto er staat is toeval dat bij de plek hoort.
"""

import math

import numpy as np
from shapely.geometry import Point, Polygon

LANG, BREED = 5.6, 2.5  # meter per plek
SMAL = 3.6  # tot zo breed is het een strook langs de weg
VOL = 0.56  # zo vaak staat er iemand
# hatchback, stationwagen, hoge gezinsauto, bus, stadsauto, middenklasser, sedan, kleine bestelwagen: gelijk aan ding.py
SOORT = [0.16, 0.14, 0.18, 0.04, 0.17, 0.18, 0.08, 0.05]
KLEUREN = 12


def plekken(vlak):
    """(midden, richting) van elke plek op een parkeervlak"""
    r = np.array(vlak.minimum_rotated_rectangle.exterior.coords)[:4]
    o, a, b = r[0], r[1] - r[0], r[3] - r[0]
    if np.hypot(*a) < np.hypot(*b):
        a, b = b, a
    la, lb = np.hypot(*a), np.hypot(*b)
    u, w = a / la, b / lb
    if lb < SMAL:
        n = max(1, int(la / LANG))
        return [(o + u * (i + 0.5) * la / n + w * lb / 2, math.atan2(u[1], u[0])) for i in range(n)]
    n = max(1, int(la / BREED))
    rijen = 1 if lb < 8.8 else 2 if lb < 14 else max(2, round(lb / LANG))
    return [
        (o + u * (i + 0.5) * la / n + w * (j + 0.5) * lb / rijen, math.atan2(w[1], w[0]) + (j % 2) * math.pi)
        for j in range(rijen)
        for i in range(n)
    ]


def autos(vlakken, bezet):
    """[x, y, richting, soort + 8 keer kleur]; bezet(x, y) = staat er iets in de weg, zoals een boom of een paal"""
    uit = []
    for g in vlakken:
        if g.area < 8:
            continue
        ruim = g.buffer(0.35)
        for c, ro in plekken(g):
            d = np.array([math.cos(ro), math.sin(ro)])
            if not all(ruim.contains(Point(c + d * k)) for k in (-1.7, 1.7)):
                continue
            r = np.random.default_rng(abs(int(round(c[0] * 10)) * 7919 + int(round(c[1] * 10))))
            if r.random() > VOL:
                continue
            x, y = c + d * r.uniform(-0.25, 0.25)
            ro += (math.pi if r.random() < 0.35 else 0) + r.normal(0, 0.02)
            if any(bezet(x + d[0] * k, y + d[1] * k) for k in (-2.1, -1, 0, 1, 2.1)):
                continue
            uit.append((x, y, ro, int(r.choice(8, p=SOORT)) + 8 * int(r.integers(0, KLEUREN))))
    return uit


def omtrek(ringen):
    """een vlak uit de basiskaart, in centimeters, als vorm in meters"""
    v = Polygon(np.array(ringen[0]) / 100, [np.array(r) / 100 for r in ringen[1:]])
    return v if v.is_valid else v.buffer(0)
