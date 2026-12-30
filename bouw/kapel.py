"""Zet dakkapellen recht. In de open data is het platte dakje van een dakkapel vaak een scheve veelhoek, soms zelfs een
driehoek, omdat de laser maar een paar punten raakt. Hier wordt daar weer een rechthoek van, evenwijdig aan het huis en met
dezelfde oppervlakte, en loopt het schuine dak er netjes omheen."""

import math

import numpy as np
import shapely
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

PLAT = 14.0  # tot deze helling in graden telt een vlak als dakje van een dakkapel
SCHUIN = (22, 64)
# panden met een met de hand gemaakt dak: de Dorpskerk, de kazerne, drie rieten daken en twee grote boerderijen
NIET = ("660351", "660355", "658708", "660380", "674856", "682229", "662316")
HOOG = (1.15, 1.75)  # zo hoog is de voorkant van een dakkapel boven de pannen, minstens en hoogstens


def netjes(g):
    """alleen de vlakken, zonder losse lijntjes en punten"""
    g = g if g.is_valid else shapely.make_valid(g)
    if g.geom_type == "Polygon":
        return g
    return unary_union(
        [q for q in getattr(g, "geoms", [g]) if q.geom_type in ("Polygon", "MultiPolygon")] or [Polygon()]
    )


def glad(g):
    """naden en splinters weg die bij het samenvoegen en uitsnijden ontstaan"""
    return netjes(g.buffer(0.04, join_style=2).buffer(-0.08, join_style=2).buffer(0.04, join_style=2))


class Vlak:
    """dakvlak in eigen maten: x langs de helling, y langs de nok, en de hoogte als z = k0 x + k1 y + k2"""

    def __init__(s, ringen, assen, c):
        P = [np.c_[(r[:, :2] - c) @ assen.T, r[:, 2]] for r in ringen]
        s.g = netjes(Polygon(P[0][:, :2], [q[:, :2] for q in P[1:]]))
        s.k = np.linalg.lstsq(np.c_[P[0][:, :2], np.ones(len(P[0]))], P[0][:, 2], rcond=None)[0]
        s.helling = math.degrees(math.atan(math.hypot(*s.k[:2])))

    def z(s, x, y):
        return s.k[0] * x + s.k[1] * y + s.k[2]


def richting(p):
    """de as omlaag langs het grootste schuine dakvlak, gelijk met de muren van het huis"""
    best = (4.0, None)
    for f in p.F:
        o = f[0] - f[0].mean(0)
        n = np.cross(o, np.roll(o, -1, 0)).sum(0)
        l = np.linalg.norm(n) + 1e-9
        n = n / l * (1 if n[2] >= 0 else -1)
        if SCHUIN[0] < math.degrees(math.acos(min(1.0, n[2]))) < SCHUIN[1]:
            best = max(best, (l / 2 * n[2], (n[0], n[1])), key=lambda q: q[0])
    if best[1] is None:
        return None
    a = np.array(best[1]) / np.hypot(*best[1])
    r = np.array(p.fp.minimum_rotated_rectangle.exterior.coords)
    v = [(r[i + 1] - r[i]) / np.linalg.norm(r[i + 1] - r[i]) for i in (0, 1)]
    v = max((x * s for x in v for s in (1, -1)), key=lambda x: x @ a)
    a = v if v @ a > 0.96 else a
    return np.array([a, [-a[1], a[0]]])


def kapel(P, H, d, s, nok, fp, oud):
    """een kant van een plat vlak: P = de veelhoek, H = hoogte, d = het schuine vlak eronder, s = welke kant dat op zakt.
    Geeft (rechthoek, hoogte), of "blijft" als het geen dakkapel is, of "dak" als het een restje van het schuine dak is.
    oud = huis van voor 1970: daar staat een dakkapel altijd op de pannen, later loopt hij soms echt door tot de gevel
    """
    my = P.centroid.y
    dak = lambda q: float(d.z(s * q, my))  # hoogte van de pannen, q meter omlaag langs de helling
    q0, q1 = sorted((s * P.bounds[0], s * P.bounds[2]))
    zakt = -s * d.k[0]
    y0, y1 = P.bounds[1], P.bounds[3]
    strook = lambda a, b: box(min(s * a, s * b), y0 - 1, max(s * a, s * b), y1 + 1)
    dwars = lambda q: P.intersection(LineString([(s * q, y0 - 1), (s * q, y1 + 1)])).length
    goot = max(s * d.g.bounds[0], s * d.g.bounds[2])
    if q1 > goot + 0.35 or H < dak(goot) + 0.8:  # ligt voorbij de goot of te laag: een aanbouw met een plat dak
        return "blijft"
    if H - dak(q1) < 0.45:  # steekt nergens boven de pannen uit
        return "dak" if P.area < 1.2 and H > dak((q0 + q1) / 2) - 0.6 else "blijft"
    # hier raakt het dakje de pannen. Loopt het vlak over de nok heen, dan is die er in het echt ook niet meer te zien
    boven = q0 if nok is None else s * nok
    if q0 > boven + 0.12:
        boven = max(boven, (dak(0) - H) / zakt)
    stap = np.linspace(boven, q1, 40)
    w = np.array([dwars(q) for q in stap])
    if q1 - boven < 0.4 or w.max() < 0.8:
        return "blijft"
    onder = float(stap[np.nonzero(w > 0.35 * w.max())[0].max()])  # een smalle punt telt niet mee
    rand = LineString([(s * goot, d.g.bounds[1]), (s * goot, d.g.bounds[3])])
    if fp.exterior.distance(rand) < 0.3 and q1 > goot - 0.28:  # loopt door tot de gevel
        raakt = dwars(min(q1, goot) - 0.14)
        lang = max(d.g.bounds[3], y1) - min(d.g.bounds[1], y0)
        top = dak(min(s * d.g.bounds[0], s * d.g.bounds[2]))
        if raakt > 0.9 and not (oud and raakt < 0.62 * lang and raakt < 6.4 and H < top - 0.25 and dak(goot) < 4.5):
            return "blijft"  # een stuk muur of een aanbouw
        onder = min(onder, goot - 0.5)
    deel = netjes(P.intersection(strook(boven, q1 + 1)))
    if onder - boven < 0.35 or deel.area < 0.9:
        return "blijft"
    b, my = min(deel.area / (onder - boven), float(w.max())), deel.centroid.y
    h = H - dak(onder)
    if h < HOOG[0]:
        onder = max(onder, min(goot - 0.35, onder + (HOOG[0] - h) / zakt))
        h = H - dak(onder)
        H += min(0.45, max(0.0, 1.05 - h))
    elif h > HOOG[1]:
        onder = max(boven + 0.6, onder - (h - HOOG[1]) / zakt)
    # hoe breed is het dak hier? Een dakkapel tegen de muur met de buren blijft daar tegenaan
    m = s * (boven + onder) / 2
    lijn = unary_union([d.g.buffer(0.03), P.buffer(0.03)]).intersection(LineString([(m, y0 - 30), (m, y1 + 30)]))
    stuk = [x for x in getattr(lijn, "geoms", [lijn]) if x.length > 0.5 and x.distance(Point(m, my)) < 0.3]
    if not stuk:
        return "blijft"
    l0, l1 = min(x.bounds[1] for x in stuk) + 0.03, max(x.bounds[3] for x in stuk) - 0.03
    b = min(max(b, 1.15), l1 - l0)
    c0 = min(max(my - b / 2, l0), l1 - b)
    links, rechts = y0 - l0 < 0.3, l1 - y1 < 0.3
    if links and not rechts:
        c0 = l0
    elif rechts and not links:
        c0 = l1 - b
    c1 = c0 + b
    c0 = l0 if links and rechts or c0 - l0 < 0.35 else c0
    c1 = l1 if links and rechts or l1 - c1 < 0.35 else c1
    return box(min(s * boven, s * onder), c0, max(s * boven, s * onder), c1), H


def recht(p):
    """zet de dakkapellen van een pand recht en geeft terug hoeveel het er waren"""
    assen = richting(p) if 28 < p.opp < 420 and p.F else None
    if assen is None:
        return 0
    V = [Vlak(f, assen, p.c) for f in p.F]
    fp = netjes(affine_transform(p.fp, [*assen[0], *assen[1], *(-assen @ p.c)]))
    daken = {
        s: [q for q in V if SCHUIN[0] < q.helling < SCHUIN[1] and -s * q.k[0] > 0.9 * abs(q.k[1]) and -s * q.k[0] > 0.3]
        for s in (1, -1)
    }
    aantal, nieuw = 0, []
    for q in V:
        if q.helling > PLAT or not 1.4 < q.g.area < 45:
            continue
        m = q.g.centroid
        H = float(q.z(m.x, m.y))
        rand = q.g.buffer(0.09)
        S = {}
        for s in (1, -1):
            bij = [(rand.intersection(d.g).area, i, d) for i, d in enumerate(daken[s])]
            bij = [x for x in bij if x[0] > 0.05]
            if bij:
                S[s] = max(bij)[2]
        if not S:
            continue
        nok = None
        if len(S) == 2:  # waar het voorste en het achterste dakvlak even hoog zijn
            v, w = S[1].k, S[-1].k
            nok = float(((w[1] - v[1]) * m.y + w[2] - v[2]) / (v[0] - w[0]))
        uit = []
        for s, d in S.items():
            P = q.g
            if nok is not None:
                P = netjes(P.intersection(box(nok, -99, 99, 99) if s > 0 else box(-99, -99, nok, 99)))
            if P.area > 0.05:
                uit.append((P, d, kapel(P, H, d, s, nok, fp, p.jaar < 1970)))
        if not any(isinstance(k, tuple) for _, _, k in uit):
            continue
        for P, d, k in uit:
            if k == "blijft":
                nieuw.append((P, np.array([0.0, 0.0, H])))
                continue
            d.g = unary_union([d.g, P.buffer(0.02, join_style=2)])
            if k != "dak":
                d.g = d.g.difference(k[0])
                nieuw.append((k[0], np.array([0.0, 0.0, k[1]])))
                aantal += 1
            d.g = glad(d.g)
        q.g = Polygon()
        if len(nieuw) > 1 and nieuw[-1][1][2] == nieuw[-2][1][2] and nieuw[-1][0].distance(nieuw[-2][0]) < 0.05:
            (a, k), (b, _) = nieuw.pop(), nieuw.pop()  # twee kanten van hetzelfde dakje, over de nok heen
            nieuw.append(
                (
                    glad(unary_union([a.buffer(0.03, join_style=2), b.buffer(0.03, join_style=2)])).buffer(
                        -0.03, join_style=2
                    ),
                    k,
                )
            )
    if not aantal:
        return 0

    def ring(r, k):
        c = np.array(r.coords)[:-1]
        return np.c_[p.c + c @ assen, c @ k[:2] + k[2]]

    p.F, p.ps = [], []
    for g, k in [(q.g, q.k) for q in V] + nieuw:
        for x in getattr(g, "geoms", [g]):
            if x.is_empty or x.geom_type != "Polygon" or x.area < 0.06:
                continue
            p.F.append([ring(x.exterior, k)] + [ring(h, k) for h in x.interiors])
            p.ps.append(Polygon(p.F[-1][0][:, :2], [h[:, :2] for h in p.F[-1][1:]]))
    return aantal
