"""Gebouwen met een eigen vorm in Westbroek, Groenekan en Hollandsche Rading: kerken, molens, forten, bunkers en bruggetjes.

Plek, breedte en hoogte komen uit 3D BAG en TOP10NL. Hoe het eruitziet is in woorden genoteerd na een ronde door de dorpen,
zie docs/waarnemingen.md. Maten die daar niet uit volgen, zoals de dikte van een steunbeer, zijn geschat.
Welke vlakken van 3D BAG hier plaats voor maken, staat in kernbron.py (EIGEN).
huis.py roept maak() aan, vlak voordat de vlakken worden weggeschreven.
"""

import functools
import math

import kernbron
from kerk import *
from shapely.strtree import STRtree

BAKSTEEN = ("steen_rood", (0.96, 0.86, 0.80))
ROZE = ("steen_licht", (0.98, 0.78, 0.68))
FORT = ("steen_oud", (0.92, 0.86, 0.78))
BETON = ("beton", (0.80, 0.80, 0.74))
LICHT = (1.05, 1.00, 0.88)  # natuurstenen lijsten
WITPLEISTER = (1.24, 1.23, 1.18)
ZWART = (0.10, 0.10, 0.10)
DONKERGROEN = (0.05, 0.11, 0.07)
RIETGRIJS = (0.62, 0.58, 0.52)
HOUTWIT = (1.15, 1.15, 1.12)
KRAAI = (-4109.7, -1165.5)
GEESINA = (-3010.2, -3505.6)


class Wand:
    """muurvlak van a naar b in meters, van links naar rechts van buiten gezien; werkt met de hulpjes uit gevel.py en kerk.py"""

    def __init__(s, a, b):
        s.a = np.array(a, float)
        e = np.array(b, float) - s.a
        s.L = float(np.hypot(*e))
        s.u = e / s.L
        s.n = np.array([s.u[1], -s.u[0]])
        s.k = BK.key(*(s.a + e / 2))


class Stelsel:
    """coordinaten langs de as van een gebouw: s vooruit, t naar links"""

    def __init__(s, o, naar):
        s.o = np.array(o, float)
        e = np.array(naar, float) - s.o
        s.u = e / np.hypot(*e)
        s.v = np.array([-s.u[1], s.u[0]])

    def p(s, a, t):
        return s.o + s.u * a + s.v * t

    def d(s, a, t, z):
        return (*s.p(a, t), z)

    def wand(s, a, t, b, q):
        return Wand(s.p(a, t), s.p(b, q))


def dakvlak(P, la="lei", t=(1, 1, 1), schaal=1.0):
    """een schuin vlak door de punten P, tegen de klok in van buiten gezien; de banen lopen naar beneden"""
    P = np.array(P, float)
    n = np.cross(P[1] - P[0], P[2] - P[0])
    if n[2] < 0:
        P, n = P[::-1], -n
    n /= np.linalg.norm(n)
    e = np.array([-n[1], n[0], 0.0])
    e = e / np.linalg.norm(e) if np.linalg.norm(e) > 1e-6 else np.array([1.0, 0, 0])
    g = np.cross(n, e)
    UV = np.stack([(P - P[0]) @ e, (P - P[0]) @ g], 1) * schaal
    Q, I = earcut([UV])
    BK.poly(P if len(Q) == len(P) else P, I, n, UV, LI[la], t)


def dakrand(P, dik=0.16, la="hout", t=(0.30, 0.28, 0.26)):
    """de onderrand van een dak: een boord langs de lijn P"""
    for a, b in zip(P[:-1], P[1:]):
        a, b = np.array(a, float), np.array(b, float)
        l = np.linalg.norm(b - a)
        z = np.array([0, 0, dik])
        BK.quad((a - z, b - z, b, a), ((0, 0), (l, 0), (l, dik), (0, dik)), LI[la], t)


def spitsraam(g, c, z0, w, h, naam="kerk", koz=(0.80, 0.78, 0.70), t=BAKSTEEN, diep=0.26, r=0.85):
    """een echt gat met een spitsboog, het glas ligt terug en onderin een schuine stenen dorpel"""
    R = omtrek(c, z0, w, h, r)
    dagkant(g, R, 0.0, -diep, "stuc", LICHT)
    ruit(g, c, z0, w, h, r, naam, koz, d=-diep)
    krans(g, c, z0, w, h, r, t[0], tuple(np.array(t[1]) * 0.92), lagen=1, d=0.012)
    kist(g, c - w / 2 - 0.08, c + w / 2 + 0.08, z0 - 0.14, z0, 0.10, "stuc", LICHT, f="tnew")
    return R


def beer(g, x, b, d, hoog, t=BAKSTEEN):
    """een steunbeer in twee stukken; hoog = tot waar hij tegen de muur aan komt"""
    z1, z2 = hoog * 0.46, hoog - 0.9
    for a, e, z0, z in ((d, d * 0.72, 0.0, z1), (d * 0.72, 0.0, z1, z2)):
        kist(g, x - b / 2, x + b / 2, z0, z, a, *t, f="new")
        y = z + (0.32 if e else 0.9)
        o = 0.05
        V = [
            pt(g, x - b / 2 - o, z, a + o),
            pt(g, x + b / 2 + o, z, a + o),
            pt(g, x + b / 2 + o, y, e),
            pt(g, x - b / 2 - o, y, e),
        ]
        BK.quad(V, ((0, 0), (b, 0), (b, y - z), (0, y - z)), LI["stuc"], LICHT, k=g.k)
        for s, sg in ((x - b / 2, -1), (x + b / 2, 1)):
            W = [pt(g, s, z, e), pt(g, s, z, a), pt(g, s, y, e)]
            I = [[0, 1, 2]] if sg < 0 else [[0, 2, 1]]
            BK.poly(W, I, (*(g.u * sg), 0), [(0, 0), (a, 0), (0, y - z)], LI[t[0]], t[1], k=g.k)
    kist(g, x - b / 2 - 0.06, x + b / 2 + 0.06, 0, 0.6, d + 0.06, "stuc", GRIJS)


def muur(g, top, gaten=(), t=BAKSTEEN, z0=-0.05, punt=None, plint=0.6):
    """een muur tot hoogte top, met punt=(s, z) erbij als topgevel"""
    P = [(0, z0), (g.L, z0), (g.L, top)] + ([punt] if punt else []) + [(0, top)]
    vul(g, P, gaten, 0.0, *t)
    if plint:
        vlak(g, 0, g.L, z0, plint, "stuc", GRIJS, 0.03)


def galm(g, c, z0, w, h, t=BAKSTEEN):
    """galmgat met een spitsboog en schuine houten borden erin"""
    R = omtrek(c, z0, w, h, 0.8)
    dagkant(g, R, 0.0, -0.35, "stuc", LICHT)
    vul(g, R, (), -0.42, "verf", (0.05, 0.05, 0.05))
    zr, _ = boog(w, h, 0.8)
    for z in np.arange(z0 + 0.1, z0 + h - 0.35, 0.42):
        b = w / 2 if z < z0 + zr else w / 2 * math.sqrt(max(0, 1 - ((z - z0 - zr) / (h - zr)) ** 2))
        if b > 0.12:
            V = [
                pt(g, c - b, z, -0.06),
                pt(g, c + b, z, -0.06),
                pt(g, c + b, z + 0.30, -0.34),
                pt(g, c - b, z + 0.30, -0.34),
            ]
            BK.quad(V, ((0, 0), (2 * b, 0), (2 * b, 0.4), (0, 0.4)), LI["hout"], (0.42, 0.40, 0.36), k=g.k)
    krans(g, c, z0, w, h, 0.8, t[0], tuple(np.array(t[1]) * 0.92), lagen=1, d=0.012)
    return R


def windvaan(p, z, h=2.2, haan=True):
    """ijzeren kruis met een bol en een haan"""
    k = BK.key(*p)
    bol((*p, z + 0.22), 0.24, "verf", GOUD, k)
    buis((*p, z), (*p, z + h), 0.045, "dakleer", IJZER, k)
    buis((p[0] - 0.45, p[1], z + h * 0.62), (p[0] + 0.45, p[1], z + h * 0.62), 0.035, "dakleer", IJZER, k)
    if haan:
        z += h
        V = [
            (p[0] + x, p[1], z + y)
            for x, y in ((-0.42, 0.05), (0.30, 0.0), (0.36, 0.40), (0.12, 0.22), (-0.20, 0.24), (-0.48, 0.46))
        ]
        plaat(V, (0, 1, 0), "verf", GOUD, k)


# --- de Hervormde kerk van Westbroek ---
ZAND = (0.80, 0.76, 0.66)  # de zandsteen in de hoeken van de toren


def gotisch():
    S = Stelsel((-4032.4, -755.2), (-4000.7, -746.9))
    t, dak = BAKSTEEN, (0.92, 0.95, 1.0)
    B, G, N = 7.7, 7.3, 19.2  # schip: halve breedte, goot en nok
    k, g_, n_ = 5.5, 13.2, 21.5  # koor
    x0, x1, x2, x3 = -8.6, 21.1, 32.4, 36.9
    # schip: twee lange muren met steunberen, met in elk vak een groot raam
    for kant in (-1, 1):
        g = S.wand(x0, -B, x1, -B) if kant < 0 else S.wand(x1, B, x0, B)
        plek = lambda s: s - x0 if kant < 0 else x1 - s
        muur(g, G, [spitsraam(g, plek(s), 1.7, 2.3, 4.9) for s in (-3.6, 3.4, 10.4, 17.4)], t)
        for s in (x0 + 0.5, -0.1, 6.9, 13.9, x1 - 0.5):
            beer(g, plek(s), 0.85, 1.0, 5.9)
        kist(g, 0, g.L, G - 0.28, G, 0.18, "stuc", LICHT, f="new")
        # het dak steekt een eindje over de goot
        zak = 0.35 * (N - G) / B
        P = [S.d(x0, kant * (B + 0.35), G - zak), S.d(x1, kant * (B + 0.35), G - zak), S.d(x1, 0, N), S.d(x0, 0, N)]
        dakvlak(P if kant < 0 else P[::-1], t=dak)
        dakrand([P[0], P[1]] if kant < 0 else [P[1], P[0]])
        # koor
        g = S.wand(x1, -k, x2, -k) if kant < 0 else S.wand(x2, k, x1, k)
        plek = lambda s: s - x1 if kant < 0 else x2 - s
        muur(g, g_, [spitsraam(g, plek(s), 3.1, 1.7, 8.6) for s in (23.4, 27.2, 30.8)], t)
        for s in (25.3, 29.0):
            beer(g, plek(s), 0.75, 1.05, 10.6)
        kist(g, 0, g.L, g_ - 0.3, g_, 0.18, "stuc", LICHT, f="new")
        zak = 0.35 * (n_ - g_) / k
        P = [S.d(x1, kant * (k + 0.35), g_ - zak), S.d(x2, kant * (k + 0.35), g_ - zak), S.d(x2, 0, n_), S.d(x1, 0, n_)]
        dakvlak(P if kant < 0 else P[::-1], t=dak)
        dakrand([P[0], P[1]] if kant < 0 else [P[1], P[0]])
        # het stuk koormuur dat boven het dak van het schip uitkomt
        a, b = S.wand(x1, 0, x1, -k) if kant < 0 else S.wand(x1, k, x1, 0), kant
        zs = lambda q: N - (N - G) * q / B
        P = [(0, zs(0)), (k, zs(k)), (k, g_), (0, n_)] if kant < 0 else [(0, zs(k)), (k, zs(0)), (k, n_), (0, g_)]
        vul(a, P, (), 0.0, *t)
    # de west- en oostgevel van het schip, naast de toren en het koor
    g = S.wand(x0, B, x0, -B)
    vul(g, [(0, -0.05), (2 * B, -0.05), (2 * B, G), (B, N), (0, G)], (), 0.0, *t)
    vlak(g, 0, g.L, -0.05, 0.6, "stuc", GRIJS, 0.03)
    for a, b in ((-B, -k), (k, B)):
        g = S.wand(x1, a, x1, b)
        z = lambda q: N - (N - G) * abs(q) / B
        vul(g, [(0, -0.05), (g.L, -0.05), (g.L, z(b)), (0, z(a))], (), 0.0, *t)
    # drie zijden om het altaar
    R = [(x2, -k), (x3, -2.35), (x3, 2.35), (x2, k)]
    for (a, b), (c, d) in zip(R[:-1], R[1:]):
        g = S.wand(a, b, c, d)
        muur(g, g_, [spitsraam(g, g.L / 2, 3.1, 1.7, 8.6)], t)
        kist(g, 0, g.L, g_ - 0.3, g_, 0.18, "stuc", LICHT, f="new")
        uit = lambda q: (x2 + (q[0] - x2) * 1.07 + 0.0, q[1] * 1.065)
        P = [S.d(*uit((a, b)), g_ - 0.5), S.d(*uit((c, d)), g_ - 0.5), S.d(x2, 0, n_)]
        dakvlak(P, t=dak)
        dakrand(P[:2])
    for (a, b), r in zip(R, (-90, -30, 30, 90)):
        # schuin op de hoek
        u = S.u * math.cos(math.radians(r)) + S.v * math.sin(math.radians(r))
        w = np.array([-u[1], u[0]])
        p = S.p(a, b)
        g = Wand(p - w * 1.0, p + w * 1.0)
        beer(g, 1.0, 0.75, 1.15, 10.6)
    # sacristie aan de noordkant
    g = S.wand(26.0, 5.5, 26.0, 11.2)
    kap = lambda a: [(0, -0.05), (a, -0.05), (a, 4.6), (0, 4.6)]
    vul(g, kap(g.L), (), 0.0, *t)
    raam(g, "roede", g.L / 2 - 0.55, 1.2, 1.1, 1.9, WIT)
    g = S.wand(20.6, 11.2, 20.6, 5.5)
    vul(g, kap(g.L), (), 0.0, *t)
    raam(g, "deur_groen", g.L / 2 - 0.5, 0.05, 1.0, 2.3, WIT, None)
    g = S.wand(26.0, 11.2, 20.6, 11.2)
    vul(g, [(0, -0.05), (g.L, -0.05), (g.L, 4.6), (g.L / 2, 8.6), (0, 4.6)], (), 0.0, *t)
    raam(g, "roede", g.L / 2 - 0.6, 1.2, 1.2, 1.9, WIT)
    for a in (-1, 1):
        x = 23.3 + a * 3.0
        P = [S.d(x, 11.5, 4.2), S.d(x, 5.0, 4.2), S.d(23.3, 5.0, 8.7), S.d(23.3, 11.5, 8.7)]
        dakvlak(P if a > 0 else P[::-1], t=dak)
    # de toren
    h, T0, T1, zt = 4.15, -8.9, -0.6, 27.6
    hoek = [(T0, h), (T0, -h), (T1, -h), (T1, h)]
    for i in range(4):
        (a, b), (c, d) = hoek[i], hoek[(i + 1) % 4]
        g = S.wand(a, b, c, d)
        m = g.L / 2
        gaten = [galm(g, m + q, 21.0, 1.35, 4.4) for q in (-1.35, 1.35)]
        if i == 0:  # de westkant: de ingang en een groot raam
            R = omtrek(m, 0.0, 2.3, 4.3, 0.8)
            dagkant(g, R, 0.0, -0.6, "stuc", LICHT, sla=(0,))
            zr, _ = boog(2.3, 4.3, 0.8)
            raam(g, "deur_groen", m - 1.15, 0.02, 2.3, zr, WIT, None, -0.55)
            vul(g, [q for q in R if q[1] >= zr - 0.01] + [(m - 1.15, zr)], (), -0.55, "verf", DONKERGROEN)
            krans(g, m, 0.0, 2.3, 4.3, 0.8, *t, lagen=2, d=0.012)
            gaten += [R, spitsraam(g, m, 6.6, 2.0, 5.6)]
        vul(g, [(0, -0.05), (g.L, -0.05), (g.L, zt), (0, zt)], gaten, 0.0, *t)
        vlak(g, 0, g.L, -0.05, 0.7, "stuc", GRIJS, 0.03)
        for z in (12.9, 20.0):
            kist(g, -0.1, g.L + 0.1, z, z + 0.22, 0.14, "stuc", LICHT, f="tnewb")
        kist(g, -0.3, g.L + 0.3, zt - 0.35, zt, 0.30, "stuc", LICHT, f="tnewb")
        # ondiepe nissen halverwege
        for q in (-1.9, 0, 1.9):
            if i or q:
                R = omtrek(m + q, 14.4, 1.05, 4.4, 0.85)
                vul(g, R, (), 0.014, t[0], tuple(np.array(t[1]) * 0.80))
                krans(g, m + q, 14.4, 1.05, 4.4, 0.85, *t, lagen=1, d=0.02)
        for x in (0.45, g.L - 0.45):
            kist(g, x - 0.45, x + 0.45, 0, 12.6, 0.42, *t, f="new")
            kist(g, x - 0.45, x + 0.45, 12.6, 19.8, 0.22, *t, f="new")
            # op de hoeken blokken zandsteen, om en om smal en breed
            for q in range(17):
                z, half = 0.95 + q * 1.13, 0.46 if q % 2 else 0.26
                dik = 0.42 if z < 12.3 else 0.22
                kist(g, x - half, x + half, z, z + 0.34, dik + 0.012, "stuc", ZAND, o0=dik - 0.05, f="tnewb")
            for z, dik in ((12.6, 0.42), (19.8, 0.22)):
                kist(g, x - 0.5, x + 0.5, z, z + 0.12, dik + 0.05, "stuc", LICHT, f="tnew")
        # de spits
        o = 0.35
        W = [
            S.d(a + math.copysign(o, a - (T0 + T1) / 2), b + math.copysign(o, b), zt),
            S.d(c + math.copysign(o, c - (T0 + T1) / 2), d + math.copysign(o, d), zt),
        ]
        dakvlak([*W, S.d((T0 + T1) / 2, 0, zt + 7.6)], t=dak)
        dakrand(W, 0.14)
    windvaan(S.p((T0 + T1) / 2, 0), zt + 7.5, 2.6)


# --- de kerk van Groenekan: een lage bakstenen zaal met een toren ernaast ---
def groenekan():
    S = Stelsel((-2246.3, -3916.3), (-2246.3 + 0.94, -3916.3 - 0.34))
    t, h, b = ROZE, 2.45, 2.3
    hoek = [(-h, b), (-h, -b), (h, -b), (h, b)]
    k = BK.key(*S.o)
    for i in range(4):
        (a, c), (d, e) = hoek[i], hoek[(i + 1) % 4]
        g = S.wand(a, c, d, e)
        w = g.L - 1.5
        gat = [(0.75, 11.4), (0.75 + w, 11.4), (0.75 + w, 14.2), (0.75, 14.2)]
        vul(g, [(0, -0.05), (g.L, -0.05), (g.L, 14.9), (0, 14.9)], [gat], 0.0, *t)
        dagkant(g, gat, 0.0, -0.4, *t)
        vlak(g, 0, g.L, -0.05, 0.45, "stuc", GRIJS, 0.03)
        kist(g, 0.7, 0.8 + w, 11.28, 11.4, 0.08, "stuc", LICHT, f="tnew")
        for z in (12.1, 12.8, 13.5):  # stenen balken in de klokkenverdieping
            kist(g, 0.75, 0.75 + w, z, z + 0.12, -0.05, "stuc", LICHT, o0=-0.25, f="tnswb")
        for z in (4.2, 7.6):
            raam(g, "klein", g.L / 2 - 0.3, z, 0.6, 0.9, (0.2, 0.2, 0.2))
        W = [S.d(a * 1.12, c * 1.12, 14.9), S.d(d * 1.12, e * 1.12, 14.9)]
        dakvlak([*W, S.d(0, 0, 16.7)], "pan_donker", (1.05, 1.04, 1.02))
        dakrand(W, 0.2, "verf", (0.9, 0.9, 0.88))
    BK.poly(
        [S.d(x, y, 11.4) for x, y in [(-h, -b), (h, -b), (h, b), (-h, b)]],
        [[0, 1, 2], [0, 2, 3]],
        (0, 0, 1),
        [(0, 0), (5, 0), (5, 5), (0, 5)],
        LI["dakleer"],
        (0.6, 0.6, 0.6),
        k=k,
    )
    bol(S.d(0, 0, 12.9), 0.55, "verf", (0.30, 0.42, 0.34), k)
    windvaan(S.o, 16.6, 1.7, False)


# --- de andere kerken en de brandweer ---
def zaalkerk(p):
    """hoge smalle ramen in de muren en drie naast elkaar in een topgevel; de deur zit midden in de voorgevel"""
    G = [g for g in p.G if g.L > 2.6]
    dwars = np.array([-p.front[1], p.front[0]])
    voor = min((g for g in G if g.n @ p.front > 0.7), key=lambda g: abs((g.m - p.c) @ dwars), default=None)
    for g in G:
        c = g.L / 2
        if g is voor and p.opp > 200:
            w = min(1.7, g.L - 1)
            raam(g, "deur_hout", c - w / 2, 0.12, w, min(2.5, g.zmin - 0.2), WIT, None)
            kist(g, c - w / 2 - 0.3, c + w / 2 + 0.3, 0, 0.12, 1.1, "tegels", (0.9, 0.9, 0.9))
            plek = [x for x in (c - 2.6, c + 2.6, c - 5.2, c + 5.2) if 1 < x < g.L - 1]
        elif g.zmax - g.zmin > 1.8 and g.L > 6:
            plek = [c - 1.9, c, c + 1.9]
        else:
            n = max(1, int(g.L // 2.7))
            plek = [(i + 0.5) * g.L / n for i in range(n)]
        for x in plek:
            h = min(ztop(g, x - 0.5, x + 0.5) - 2.1, 4.4)
            if h > 0.8:
                raam(g, "kerk", x - 0.42, 1.3, 0.84, h, (0.86, 0.85, 0.82))


def uitruk(p, kleur):
    """een brandweerkazerne: brede roldeuren naar de straat, en een deur met een raam ernaast"""
    G = [g for g in p.G if g.L > 3.4]
    voor = max((g for g in G if g.n @ p.front > 0.7), key=lambda g: g.L, default=None)
    for g in G:
        if g is not voor:
            for i in range(int(g.L // 4)):
                raam(g, "klein", (i + 0.5) * g.L / (g.L // 4) - 0.6, 1.9, 1.2, 0.7, (0.3, 0.3, 0.3))
            continue
        n = max(1, min(3, int((g.L - 2.4) // 4.4)))
        h = min(3.7, ztop(g, 0.5, g.L - 0.5) - 0.5)
        for i in range(n):
            a = 0.6 + i * 4.4
            b = min(a + 3.8, g.L - 0.4)
            for k, z in enumerate(np.arange(0.06, h - 0.3, h / 7)):  # de panelen van de deur
                kist(g, a, b, z, z + h / 7 - 0.03, 0.04, "verf", kleur, f="tnswe")
            kist(g, a - 0.14, a, 0, h + 0.14, 0.07, "verf", (0.88, 0.88, 0.86), f="tnew")
            kist(g, b, b + 0.14, 0, h + 0.14, 0.07, "verf", (0.88, 0.88, 0.86), f="tnew")
            kist(g, a - 0.14, b + 0.14, h, h + 0.16, 0.07, "verf", (0.88, 0.88, 0.86), f="tnewb")
        over = 0.6 + n * 4.4
        if g.L - over > 1.2:
            raam(g, "deur70", over, 0.1, 1.0, 2.2, WIT, None)
        for x in np.arange(over + 2.4, g.L - 1.9, 3.1):
            raam(g, "een2", x, 0.95, 1.7, 1.5, WIT)


# --- molens ---
def ring(c, r, z, n=8, draai=0.0):
    return [(c[0] + r * math.cos(a), c[1] + r * math.sin(a), z) for a in np.arange(n) * 2 * math.pi / n + draai]


def romp(c, r0, z0, r1, z1, la, t, n=8, draai=0.0, schaal=1.0, glad=False):
    """een rond of achtkantig stuk dat naar boven smaller wordt"""
    A, B_ = ring(c, r0, z0, n, draai), ring(c, r1, z1, n, draai)
    k = BK.key(*c)
    h = math.hypot(z1 - z0, r0 - r1)
    l = 2 * r0 * math.sin(math.pi / n)
    for i in range(n):
        j = (i + 1) % n
        P = [np.array(q) for q in (A[i], A[j], B_[j], B_[i])]
        m = l * r1 / r0
        UV = [
            (i * l * schaal, 0),
            ((i + 1) * l * schaal, 0),
            (((i + 0.5) * l + m / 2) * schaal, h * schaal),
            (((i + 0.5) * l - m / 2) * schaal, h * schaal),
        ]
        if glad:
            N = [(*(np.array(q[:2]) - c) / np.hypot(*(np.array(q[:2]) - c)), (r0 - r1) / max(h, 0.1)) for q in P]
            BK.poly(P, [[0, 1, 2], [0, 2, 3]], N, UV, LI[la], t, k=k)
        else:
            BK.quad(P, UV, LI[la], t, k=k)


def wieken(c, z, kijk, lang, uit, stand=0.0):
    """vier wieken met hekwerk; kijk = de kant waar de kap naartoe staat, uit = zo ver steekt de as naar voren"""
    d = np.array([math.cos(kijk), math.sin(kijk), 0.0])
    e = np.array([-d[1], d[0], 0.0])
    op = np.array([0, 0, 1.0])
    M = np.array([*c, z]) + d * uit
    k = BK.key(*c)
    buis(np.array([*c, z + 0.1]), M + d * 0.5, 0.26, "verf", (0.16, 0.10, 0.07), k)
    hout, wit = ("hout", (0.62, 0.60, 0.56)), ("verf", (0.92, 0.92, 0.88))
    for i in range(4):
        a = stand + i * math.pi / 2
        r = e * math.cos(a) + op * math.sin(a)
        s = -e * math.sin(a) + op * math.cos(a)

        def balk(r0, r1, s0, s1, dik, mat, diep=0.0):
            # een lat in het vlak van de wiek
            H = [M + r * x + s * y + d * diep for x, y in ((r0, s0), (r1, s0), (r1, s1), (r0, s1))]
            W = d * dik
            f = lambda *q: BK.quad([tuple(v) for v in q], ((0, 0), (1, 0), (1, 1), (0, 1)), LI[mat[0]], mat[1], k=k)
            f(*(h + W for h in H))
            f(*(h for h in H[::-1]))
            for q, w in zip(H, H[1:] + H[:1]):
                f(q, w, w + W, q + W)

        balk(0.0, lang, -0.13, 0.13, 0.26, wit, -0.13)
        balk(1.9, lang - 0.1, -0.42, -0.13, 0.04, wit, 0.05)  # het windbord
        for x in np.arange(2.0, lang, 0.46):
            balk(x, x + 0.05, 0.13, 1.72, 0.045, hout)
        for y in (0.62, 1.16, 1.68):
            balk(1.95, lang - 0.1, y, y + 0.05, 0.05, hout, 0.04)


def kap(c, z, kijk, r, hoog, mat, rand):
    """de kap van een molen: een liggende halve ton, van voren hoger dan van achteren"""
    d = np.array([math.cos(kijk), math.sin(kijk), 0.0])
    e = np.array([-d[1], d[0], 0.0])
    k = BK.key(*c)
    N = 9
    S_ = []
    for x, b, h in ((1.18, 0.80, 0.96), (0.9, 0.98, 1.0), (0.1, 1.08, 0.97), (-0.75, 0.86, 0.80), (-1.25, 0.42, 0.52)):
        S_.append(
            [
                np.array([*c, z])
                + d * r * x
                + e * r * b * math.cos(q)
                + np.array([0, 0, hoog * h * math.sin(q) ** 0.8])
                for q in np.linspace(0, math.pi, N)
            ]
        )
    V = np.array(S_)
    for i in range(len(S_) - 1):
        l = 0.0
        for j in range(N - 1):
            P = [V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]]
            m = np.cross(P[1] - P[0], P[3] - P[0])
            if m @ ((sum(P) / 4) - np.array([*c, z])) < 0:
                P = P[::-1]
            w = np.linalg.norm(V[i][j + 1] - V[i][j])
            UV = [(l, 0), (l + w, 0), (l + w, 1.5), (l, 1.5)]
            BK.quad([tuple(q) for q in P], UV, LI[mat[0]], mat[1], k=k)
            l += w
    # het voorschild waar de as doorheen komt, en de achterkant
    for q, s in ((V[0], 1), (V[-1], -1)):
        plaat([tuple(v) for v in q], d * s, *rand, k)


def staart(c, z, kijk, r, laag):
    """de staart waarmee de molenaar de kap naar de wind draait: twee schoren en een balk naar beneden"""
    d = -np.array([math.cos(kijk), math.sin(kijk), 0.0])
    e = np.array([-d[1], d[0], 0.0])
    M = np.array([*c, 0.0])
    voet = M + d * (r * 2.05) + np.array([0, 0, laag])
    k = BK.key(*c)
    t = ("verf", (0.95, 0.95, 0.92))
    buis(M + d * r * 1.1 + (0, 0, z + 0.8), voet, 0.15, *t, k)
    for s in (-1, 1):
        buis(M + e * s * r * 1.5 + (0, 0, z + 0.4), voet, 0.09, *t, k)
    buis(M - e * r * 1.5 + (0, 0, z + 0.4), M + e * r * 1.5 + (0, 0, z + 0.4), 0.10, *t, k)


def stelling(c, r0, r1, z, n=16, dek=(0.62, 0.60, 0.55), hek=HOUTWIT):
    """houten omloop met schoren en een leuning"""
    k = BK.key(*c)
    A, B_ = ring(c, r0, z, n), ring(c, r1, z, n)
    for i in range(n):
        j = (i + 1) % n
        BK.quad((B_[i], B_[j], A[j], A[i]), ((0, 0), (2, 0), (2, 2), (0, 2)), LI["hout"], dek, k=k)
        o = np.array([0, 0, -0.18])
        BK.quad(
            [tuple(np.array(q) + o) for q in (A[i], A[j], B_[j], B_[i])],
            ((0, 0), (2, 0), (2, 2), (0, 2)),
            LI["hout"],
            (0.35, 0.34, 0.31),
            k=k,
        )
        BK.quad(
            [tuple(q) for q in (np.array(B_[i]) + o, np.array(B_[j]) + o, B_[j], B_[i])],
            ((0, 0), (2, 0), (2, 0.2), (0, 0.2)),
            LI["verf"],
            hek,
            k=k,
        )
        voet = np.array(
            [
                c[0] + (r0 + 0.05) * math.cos(2 * math.pi * i / n),
                c[1] + (r0 + 0.05) * math.sin(2 * math.pi * i / n),
                z - 2.9,
            ]
        )
        buis(voet, np.array(B_[i]) + (0, 0, -0.2), 0.08, "verf", DONKERGROEN, k)
        for h in (0.5, 1.05):
            buis(np.array(B_[i]) + (0, 0, h), np.array(B_[j]) + (0, 0, h), 0.035, "verf", hek, k, n=4)
        buis(B_[i], np.array(B_[i]) + (0, 0, 1.1), 0.05, "verf", hek, k, n=4)


def stellingmolen():
    """De Kraai in Westbroek: witte stenen onderbouw, rieten achtkant met witte lijsten, zwarte kap"""
    c, wind = np.array(KRAAI), math.radians(215)
    k = BK.key(*c)
    dr = math.pi / 8
    romp(c, 5.35, -0.05, 5.0, 0.9, "stuc", ZWART, draai=dr)
    romp(c, 5.0, 0.9, 4.55, 8.0, "stuc", WITPLEISTER, draai=dr)
    romp(c, 4.55, 8.0, 2.75, 19.4, "riet", RIETGRIJS, draai=dr, schaal=0.8)
    for z, r in ((7.95, 4.62), (19.3, 2.85)):
        romp(c, r + 0.08, z, r + 0.05, z + 0.32, "verf", HOUTWIT, draai=dr)
    for a in np.arange(8) * math.pi / 4 + dr:  # witte lijst op elke hoek
        u = np.array([math.cos(a), math.sin(a)])
        buis((*(c + u * 4.58), 8.1), (*(c + u * 2.78), 19.3), 0.075, "verf", HOUTWIT, k, n=4)
    # deur en ramen in de onderbouw, elk in het midden van een kant
    for i in range(8):
        a = math.pi / 4 * (i + 1) + 0.0
        u, w = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
        for z0, z1, naam, b in ((0.05, 2.5, "deur_groen", 1.5), (3.3, 4.5, "roede", 0.85), (5.7, 6.8, "roede", 0.85)):
            if naam == "deur_groen" and i % 4:
                continue
            r = (5.35 - 0.095 * z0) * math.cos(math.pi / 8) + 0.10
            g = Wand(c + u * r - w * b / 2, c + u * r + w * b / 2)
            raam(g, naam, 0, z0, b, z1 - z0, WIT, None)
    stelling(c, 4.6, 7.0, 8.0)
    kap(c, 19.6, wind, 2.9, 3.3, ("riet", (0.34, 0.31, 0.28)), ("verf", (0.12, 0.20, 0.13)))
    wieken(c, 21.3, wind, 11.6, 4.1, math.radians(24))
    staart(c, 19.8, wind, 3.2, 8.9)


def beltmolen():
    """Geesina in Groenekan: ronde witte stenen molen op een belt, met een roodbruine kap"""
    c, wind = np.array(GEESINA), math.radians(235)
    k = BK.key(*c)
    romp(c, 7.7, -0.05, 7.4, 1.0, *BAKSTEEN, n=24, glad=True)
    romp(c, 7.4, 1.0, 4.6, 3.6, "weide", (0.92, 0.95, 0.85), n=24, glad=True)
    romp(c, 4.7, 3.3, 4.55, 4.1, "stuc", ZWART, n=24, glad=True)
    romp(c, 4.55, 4.1, 2.75, 14.3, "stuc", WITPLEISTER, n=24, glad=True)
    romp(c, 2.92, 14.2, 2.90, 14.6, "verf", (0.24, 0.10, 0.07), n=24, glad=True)
    for a, z0, h, naam, b in (
        (0.6, 4.0, 2.2, "deur_groen", 1.1),
        (3.7, 4.0, 2.2, "deur_groen", 1.1),
        (2.1, 5.2, 1.1, "roede", 0.75),
        (5.2, 5.2, 1.1, "roede", 0.75),
        (0.6, 7.6, 1.0, "roede", 0.7),
        (3.7, 7.6, 1.0, "roede", 0.7),
        (2.1, 9.9, 0.95, "roede", 0.65),
        (5.2, 9.9, 0.95, "roede", 0.65),
    ):
        u, w = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
        r = 4.55 - (z0 - 4.1) * 0.1765 + 0.06
        g = Wand(c + u * r - w * b / 2, c + u * r + w * b / 2)
        raam(g, naam, 0, z0, b, h, WIT, None)
    kap(c, 14.6, wind, 2.85, 2.9, ("hout", (0.40, 0.16, 0.10)), ("verf", (0.24, 0.10, 0.07)))
    wieken(c, 16.0, wind, 11.3, 3.9, math.radians(52))
    staart(c, 14.7, wind, 3.0, 4.3)


# --- forten en bunkers ---
def kazerne(v, kleur, ramen):
    """een lage bakstenen kazerne met boograampjes, onder een dak van aarde en gras"""
    P = np.array(v.exterior.coords)[:-1]
    lang = max(np.hypot(*(b - a)) for a, b in zip(P, np.roll(P, -1, 0)))
    H = 4.3
    for a, b in zip(P, np.roll(P, -1, 0)):
        g = Wand(a, b)
        gaten = []
        n = int((g.L - 1.0) // 3.3) if g.L > 0.45 * lang else 0
        for i in range(n):
            c = g.L / 2 + (i - (n - 1) / 2) * 3.3
            deur_ = i % 4 == 1
            z0, w, h = (0.05, 1.25, 2.6) if deur_ else (1.0, 1.05, 1.65)
            R = omtrek(c, z0, w, h, 0.5)
            gaten.append(R)
            dagkant(g, R, 0.0, -0.3, *FORT)
            if deur_:
                vul(g, R, (), -0.3, "hout", kleur)
            else:
                ruit(g, c, z0, w, h, 0.5, "roede", (0.9, 0.9, 0.86), d=-0.28)
                if ramen:  # luiken ernaast
                    for s in (c - w / 2 - 0.52, c + w / 2 + 0.06):
                        vlak(g, s, s + 0.46, z0, z0 + h * 0.86, "hout", kleur, 0.05)
            krans(g, c, z0, w, h, 0.5, FORT[0], tuple(np.array(FORT[1]) * 0.86), lagen=2, d=0.012)
        vul(g, [(0, -0.05), (g.L, -0.05), (g.L, H), (0, H)], gaten, 0.0, *FORT)
        kist(g, -0.05, g.L + 0.05, H - 0.35, H, 0.14, "stuc", (0.86, 0.80, 0.70), f="tnewb")
    # aarde en gras bovenop, met een schuine kant
    B_ = v.buffer(-2.2, join_style=2)
    if B_.is_empty or B_.geom_type != "Polygon":
        B_ = v.buffer(-0.8, join_style=2)
    k = BK.key(*v.centroid.coords[0])
    Q, I = earcut([np.array(B_.exterior.coords)[:-1]])
    BK.poly([(*q, H + 1.25) for q in Q], I, (0, 0, 1), Q * 0.5, LI["weide"], (0.95, 1.0, 0.85), k=k)
    R = np.array(B_.exterior.coords)[:-1]
    for a, b in zip(P, np.roll(P, -1, 0)):
        # bij elke hoek van de muur hoort de dichtstbijzijnde hoek van het gras
        q = [R[np.hypot(*(R - x).T).argmin()] for x in (a, b)]
        BK.poly(
            [(*a, H), (*b, H), (*q[1], H + 1.25), (*q[0], H + 1.25)],
            [[0, 1, 2], [0, 2, 3]],
            np.array([*(np.array([(b - a)[1], -(b - a)[0]]) / np.hypot(*(b - a)) * 0.5), 0.86]),
            [(0, 0), (np.hypot(*(b - a)), 0), (np.hypot(*(b - a)), 2.4), (0, 2.4)],
            LI["weide"],
            (0.92, 0.98, 0.82),
            k=k,
        )


def bunker(v):
    """een betonnen schuilplaats: dikke muren, een plat dak dat iets uitsteekt en een lage ingang"""
    P = np.array(v.exterior.coords)[:-1]
    k = BK.key(*P[0])
    H = 2.5
    lang = max(range(len(P)), key=lambda i: np.hypot(*(P[(i + 1) % len(P)] - P[i])))
    for i, (a, b) in enumerate(zip(P, np.roll(P, -1, 0))):
        g = Wand(a, b)
        vlak(g, 0, g.L, -0.05, H, *BETON, o=0.0, ao=(0.7, 0.7, 1, 1))
        kist(g, -0.08, g.L + 0.08, H - 0.35, H, 0.10, "beton", (0.86, 0.86, 0.80), f="tnewb")
        if i == lang and g.L > 2.4:
            vlak(g, g.L / 2 - 0.45, g.L / 2 + 0.45, 0, 1.75, "verf", (0.06, 0.07, 0.06), 0.02)
    Q, I = earcut([P])
    BK.poly([(*q, H) for q in Q], I, (0, 0, 1), Q * 0.45, LI["beton"], (0.62, 0.66, 0.52), k=k)


# --- bruggetjes over de sloten ---
def bruggen(vak):
    """een leuning aan weerszijden van de smalle bruggen; naar een erf meestal wit hout"""
    n = 0
    for f in kernbron.lees()["kaart"]["bgt_overbruggingsdeel"]:
        t, c = kernbron.vorm(f[-2], f[-1])
        if f[0] != "dek" or t != "Polygon":
            continue
        v = Polygon(np.array(c[0]) / 100)
        q = np.array(v.minimum_rotated_rectangle.exterior.coords)[:4]
        l = [np.hypot(*(q[(i + 1) % 4] - q[i])) for i in range(4)]
        m = v.centroid
        if not vak.contains(m) or not (1.0 < min(l) < 7.5 and max(l) < 22) or v.area < 0.55 * l[0] * l[1]:
            continue
        # over welke kant ga je: de zijden waar water naast ligt, krijgen een leuning
        nat = [
            _nat(
                (q[i] + q[(i + 1) % 4]) / 2
                + (((q[i] + q[(i + 1) % 4]) / 2) - q.mean(0)) / max(l[(i + 1) % 4], 0.5) * 1.0
            )
            for i in range(4)
        ]
        a = 0 if nat[0] + nat[2] >= nat[1] + nat[3] else 1
        if nat[a] + nat[a + 2] < 1:
            continue
        r = np.random.default_rng(int(abs(m.x * 7 + m.y * 13)))
        breed = l[(a + 1) % 4]
        kl = HOUTWIT if r.random() < 0.62 else (0.10, 0.17, 0.12) if r.random() < 0.5 else (0.42, 0.36, 0.28)
        for i in (a, a + 2):
            g = Wand(q[i], q[(i + 1) % 4])
            leuning(g, kl, 0.95 if breed < 5 else 1.05)
            # de rand van het dek boven het water
            kist(
                g,
                0,
                g.L,
                -0.30,
                0.05,
                0.10,
                "beton" if breed > 3.4 else "hout",
                (0.80, 0.79, 0.75) if breed > 3.4 else (0.5, 0.46, 0.40),
                o0=-0.12,
            )
        n += 1
    return n


@functools.cache
def _water():
    L = [
        kernbron.vorm(f[-2], f[-1]) for f in kernbron.lees()["kaart"]["bgt_waterdeel"] if f[0] != "greppel, droge sloot"
    ]
    V = [
        shapely.make_valid(Polygon(np.array(c[0]) / 100, [np.array(h) / 100 for h in c[1:]]))
        for t, c in L
        if t == "Polygon"
    ]
    return STRtree(V)


def _nat(p):
    return int(len(_water().query(shapely.Point(p), "dwithin", 0.6)) > 0)


def leuning(g, kl, h=0.95):
    """twee liggers en palen, 12 cm binnen de rand"""
    n = max(2, round(g.L / 1.7) + 1)
    for s in np.linspace(0.06, g.L - 0.06, n):
        kist(g, s - 0.05, s + 0.05, 0, h, -0.07, "verf", kl, o0=-0.17, f="tnesw")
    for z, d in ((h - 0.09, 0.09), (h * 0.5, 0.07)):
        kist(g, 0, g.L, z, z + d, -0.09, "verf", kl, o0=-0.15, f="tnswb")


def voordeur():
    """leilinden en een vlaggenmast voor het huis, zie linde en mast in tabel_kernen.py

    De bomen zelf tekent leilinden.js. Hier komt uit waar ze staan: [x, y, richting van het scherm, breedte, geknot]"""
    L = []
    for p in PN:
        o = getattr(p, "o", None) or {}
        if p.s != "huis" or not (o.get("linde") or o.get("mast")):
            continue
        g = max((g for g in p.G if g.n @ p.front > 0.9 and g.L > 3), key=lambda g: g.m @ p.front, default=None)
        if g is None:
            continue
        u, ruim = np.array([-g.n[1], g.n[0]]), getattr(p, "fd", 99)
        n = min(o.get("linde") or 0, int(g.L / 1.7))
        d = min(4.6, g.L / max(n, 1))
        for i in range(n):
            x, y = g.m + u * (i - (n - 1) / 2) * d + g.n * (2.3 if ruim > 5 else 1.3)
            L.append(
                [round(x, 2), round(y, 2), round(math.atan2(u[1], u[0]), 3), round(min(d * 0.92, 4.2), 2), int(d > 3)]
            )
        if o.get("mast") and ruim > 8:
            x, y = g.m + u * (g.L / 2 + 1.2) + g.n * 4.5
            k = BK.key(x, y)
            buis((x, y, 0), (x, y, 7.4), 0.045, "verf", HOUTWIT, k)
            bol((x, y, 7.46), 0.09, "verf", GOUD, k)
    return L


def maak():
    vak = box(*kernbron.KERNEN[KERN])
    if KERN == "westbroek":
        gotisch()
        stellingmolen()
    if KERN == "groenekan":
        groenekan()
        beltmolen()
    hier = (
        lambda v: vak.contains(v.centroid)
        and kernbron.kern(*v.centroid.coords[0]) == KERN
        and kernbron.land().buffer(5).contains(v.centroid)
    )
    for p in PN:
        if p.s == "kerk":
            zaalkerk(p)
        elif p.s == "brandweer":
            uitruk(p, (0.62, 0.035, 0.025) if KERN == "groenekan" else (0.92, 0.92, 0.90))
    n = [0, 0]
    for v in kernbron.omtrekken("fort"):
        if hier(v):
            rood_ = v.centroid.y < -5000
            kazerne(v, (0.62, 0.07, 0.05) if rood_ else (0.16, 0.24, 0.17), rood_)
            n[0] += 1
    al = STRtree([p.fp for p in PN])
    for v in kernbron.omtrekken("bunker"):
        if hier(v) and not len(al.query(v.centroid, "dwithin", 1)) and 4 < v.area < 400:
            bunker(v)
            n[1] += 1
    print(
        "forten",
        n[0],
        "bunkers",
        n[1],
        "bruggen met leuning",
        bruggen(vak.intersection(kernbron.land().buffer(5))) if KERN != "rading" else 0,
    )
