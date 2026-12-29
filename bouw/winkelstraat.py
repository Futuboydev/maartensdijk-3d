"""De twee winkelstraten. De wegas en de gevels volgen NWB en 3D BAG.
Puien, luifels, parkeervakken en straatmeubilair zijn een vrije invulling.
"""

import math
import struct
import numpy as np
from shapely import Point, get_parts
from shapely.geometry.polygon import orient

import buiten
from gemeentebron import CENTRA

# Extra materialen voor de vakken van buiten.js.
GLAS, STOEP, KLINKER, ASFALT = 10, 11, 12, 13
WIT = (220, 214, 195)
KOZIJN = (44, 53, 56)


def vlak(vakken, punten, kleur, soort=9):
    p = np.asarray(punten)
    c = p.mean(0)
    k = (int((c[0] - buiten.WEST) // 512), int((buiten.NOORD - c[1]) // 512))
    V, I = vakken.setdefault(k, ([], []))
    n = np.cross(p[1] - p[0], p[2] - p[0])
    n = n / max(0.0001, np.linalg.norm(n))
    if n[2] < -0.9:
        p = p[::-1]
        n = -n
    i = len(V)
    for x, y, z in p:
        V.append(
            struct.pack(
                "<4h4b4B4H",
                round((x - buiten.MIDDEN[0]) * 15.9),
                round(z * 100),
                round((buiten.MIDDEN[1] - y) * 15.9),
                soort,
                round(127 * n[0]),
                round(127 * n[2]),
                round(-127 * n[1]),
                0,
                *kleur,
                0,
                0,
                0,
                0,
                0
            )
        )
    I.extend([i, i + 1, i + 2, i, i + 2, i + 3])


def pui(vakken, a, b, nr):
    lengte = np.linalg.norm(b - a)
    u = (b - a) / lengte
    v = np.array([u[1], -u[0]])

    def punt(x, z, d):
        return [*(a + x * u + d * v), z]

    def strook(x, l, z, h, k, d, soort=9):
        vlak(vakken, [punt(x, z, d), punt(x + l, z, d), punt(x + l, z + h, d), punt(x, z + h, d)], k, soort)

    tint = [(24, 62, 54), (127, 61, 44), (40, 47, 65), (189, 170, 132), (85, 78, 68)][nr % 5]
    strook(0.1, lengte - 0.2, 0.05, 2.95, KOZIJN, 0.095)
    aantal = max(2, round(lengte / 1.65))
    stap = (lengte - 0.4) / aantal
    for i in range(aantal):
        x = 0.2 + i * stap
        laag = 0.1 if i == 0 else 0.44
        strook(x, stap - 0.1, laag, 2.56 - laag, (60, 78, 88), 0.17, GLAS)
        strook(x, stap - 0.1, 2.06, 0.07, WIT, 0.235)
        if i == 0:
            strook(x + 0.12, 0.07, 0.87, 0.55, WIT, 0.23)
        else:
            strook(x, stap - 0.1, 0.22, 0.19, tint, 0.16)
    strook(0.05, lengte - 0.1, 2.62, 0.45, tint, 0.21)
    strook(0.05, lengte - 0.1, 3.05, 0.08, WIT, 0.23)
    if nr % 3 != 0:
        d = 1.25 if nr % 2 else 0.85
        vlak(
            vakken,
            [
                punt(0.12, 2.65, d),
                punt(lengte - 0.12, 2.65, d),
                punt(lengte - 0.12, 3.06, 0.22),
                punt(0.12, 3.06, 0.22),
            ],
            tint,
        )
        strook(0.12, lengte - 0.24, 2.47, 0.18, tint, d)
        strook(0.12, lengte - 0.24, 2.47, 0.04, WIT, d + 0.06)


def richt(vakken, x, y, panden, wegen, grond, bomen):
    """Een vak heeft hoogstens één van de twee winkelstraten."""
    dingen = {"auto": [], "lamp": [], "heg": []}
    for cx, cy in CENTRA:
        if not (x <= cx < x + 2048 and y - 2048 < cy <= y):
            continue
        centrum = Point(cx, cy)
        laan = cx > 0
        naam = "Julianalaan" if laan else "Hessenweg"
        lijnen = [l for n, g in wegen if n == naam for l in get_parts(g) if l.distance(centrum) < 125 and l.length > 20]
        rng = np.random.default_rng(42)
        for nr, (g, _, hoog) in enumerate(panden):
            if hoog < 4 or g.distance(centrum) > 132:
                continue
            for deel in get_parts(g):
                if deel.geom_type != "Polygon":
                    continue
                q = np.array(orient(deel).simplify(0.25).exterior.coords)
                for a, b in zip(q, q[1:]):
                    lengte = np.linalg.norm(b - a)
                    if lengte < 3.6:
                        continue
                    m = (a + b) / 2
                    p = Point(m)
                    l = min(lijnen, key=lambda w: w.distance(p))
                    v = np.array(l.interpolate(l.project(p)).coords[0]) - m
                    d = np.linalg.norm(v)
                    if 5 < d < 19 and (b[1] - a[1]) * v[0] - (b[0] - a[0]) * v[1] > 0.8 * lengte * d:
                        pui(vakken, a, b, nr)
        for l in lijnen:
            # Doorlopende randen loodrecht op de lokale wegas.
            def aslijn(s):
                u = np.array(l.interpolate(min(l.length, s + 0.6)).coords[0]) - np.array(
                    l.interpolate(max(0, s - 0.6)).coords[0]
                )
                u /= np.linalg.norm(u)
                return np.array(l.interpolate(s).coords[0]), u, np.array([-u[1], u[0]])

            def strook(s, t, a, b, z, soort, k):
                p, _, v = aslijn(s)
                q, _, w = aslijn(t)
                vlak(vakken, [[*(p + a * v), z], [*(q + a * w), z], [*(q + b * w), z], [*(p + b * v), z]], k, soort)

            breed = 7.6 if laan else 5.3
            afstanden = np.linspace(0, l.length, math.ceil(l.length / 3) + 1)
            for s, t in zip(afstanden, afstanden[1:]):
                strook(s, t, -3.15, 3.15, 0.04, KLINKER if laan else ASFALT, WIT)
                for kant in (-1, 1):
                    strook(s, t, kant * 3.15, kant * breed, 0.04, KLINKER if laan else STOEP, WIT)
                    strook(s, t, kant * breed, kant * (breed + 3), 0.07, STOEP if laan else KLINKER, WIT)
                    strook(s, t, kant * (breed - 0.1), kant * (breed + 0.1), 0.09, 9, (175, 168, 158))
            if not laan:
                for s in np.arange(4, l.length - 5, 10):
                    strook(s, s + 3, -0.08, 0.08, 0.08, 9, WIT)
            # Laat bij de aansluitingen ruimte voor de zijstraten en voor de doorsteek.
            for kant in (-1, 1):
                for i, s in enumerate(np.arange(8 + (kant + 1) * 1.5, l.length - 7, 5.8)):
                    p, u, v = aslijn(s)
                    v *= kant
                    hoek = math.atan2(u[1], u[0])
                    boom = i % 5 == 1
                    lamp = i % 5 == 3 and kant == 1
                    a = p + v * ((breed - 0.45) if boom or lamp else (5.45 if laan else 4.25))

                    def cel(p):
                        return math.floor(y - p[1]), math.floor(p[0] - x)

                    j, k = cel(a)
                    if np.any(
                        (grond[j - 1 : j + 2, k - 1 : k + 2] >= 52) & (grond[j - 1 : j + 2, k - 1 : k + 2] < 160)
                    ):
                        continue
                    if boom:
                        bomen += struct.pack(
                            "<hhBBBB",
                            round(a[0] * 4),
                            round(a[1] * 4),
                            int(rng.integers(87, 132)),
                            1,
                            64,
                            int(rng.integers(256)),
                        )
                        grond[j, k] = 52
                        if laan:
                            r, t = a - 1.6 * u, a + 1.6 * u
                            dingen["heg"] += [round(f * 10) for f in [*r, *t]] + [74, 62]
                            for f in np.arange(-1.5, 1.6, 0.5):
                                grond[cel(a + u * f)] = 52
                    elif lamp:
                        dingen["lamp"].append([*np.round(a * [1, -1], 2), round(hoek, 3), 1, 1, 0])
                        grond[j, k] = 52
                    elif rng.random() < 0.77:
                        lang, dwars = (v, u) if laan else (u, v)
                        r = hoek + (math.pi / 2 if laan else 0) + int(rng.integers(2)) * math.pi
                        cellen = {
                            cel(a + lang * b + dwars * c) for b in np.arange(-1.75, 1.8, 0.4) for c in (-0.68, 0, 0.68)
                        }
                        if any(grond[e] < 160 for e in cellen):
                            continue
                        dingen["auto"].append(
                            [*np.round(a * [1, -1], 2), round(r, 3), 0.9, int(rng.integers(3)), int(rng.integers(12))]
                        )
                        for e in cellen:
                            grond[e] = 52
        return dingen
