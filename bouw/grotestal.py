"""De grote stal waar je met trekker en wagen doorheen rijdt: gevels met schuifpoorten, spanten, boxen, voergang en het licht binnen.

python bouw/grotestal.py        maakt public/data/grotestal.bin, grotestal.json en grotestal_licht.bin

Het gebouw staat al in de wereld, als dichte doos. src/grotestalbeeld.js haalt daar de twee kopgevels en de westwand uit en zet dit
ervoor in de plaats. De wereld hoeft er dus niet opnieuw voor gebouwd te worden. De inrichting is verzonnen.

Hier tellen eigen maten: s = van west naar oost, l = van zuid naar noord, z = omhoog, meters. Van west naar oost: een lage beuk
met koeien, het voerhek op s = 11,6 en daarnaast de hoge beuk met de voergang, waar je doorheen rijdt.
"""

import glob
import gzip
import json
import math
import os
import tempfile

import numpy as np
from bak import Bak, earcut
from paden import *

O = np.array([-356.07, 118.2])
EL = np.array([0.2990, 0.9542])
EL /= np.linalg.norm(EL)
ES = np.array([EL[1], -EL[0]])
W0, B, Z0, L = -0.08, 21.92, -0.10, 40.65  # buitenkant van de muren: west, oost, zuid en noord
SPRONG, NOK = 11.36, 16.13  # waar het lage dak ophoudt, en de nok
POORT = (12.75, 18.75, 4.60)  # van, tot en hoogte
BLAD = 3.04  # breedte van een schuifdeur
HEK = 11.62  # voerhek
VAK = (L - Z0) / 8  # van spant tot spant
GAAS = (1.05, 4.77, 6.09)  # windbreekgaas: onderkant, bovenkant west en oost
DOOR = 0.35  # zoveel zon komt er door het gaas
LICHTPLAAT = [(18.28, 19.83, 2.88), (12.87, 14.50, 3.05)]  # [van s, tot s, eerste l], elke 4,2 m een, 1 m breed

LAG = json.load(open(BRON + "/lagen.json"))
LI = {q["naam"]: i for i, q in enumerate(LAG)}
TM = {q["naam"]: np.array(q["gem"]) for q in LAG if q.get("gem")}
ECHT = lambda laag, *k: tuple(float(x) for x in np.clip(np.array(k) / TM[laag], 0, 2))  # echte kleur -> tint
ZINK, WIT = ("verf", (0.42, 0.44, 0.46)), ("verf", (1.0, 1.0, 0.97))
PLAAT = ("damwand", (2.0, 1.19, 1.87))  # zoals de andere muren van dit gebouw
PLINT = ("beton", (0.95, 0.95, 0.93))
VLOER = ("beton", ECHT("beton", 0.29, 0.270, 0.225))
ROOSTER = ("beton", ECHT("beton", 0.17, 0.155, 0.125))
BINNEN = ("golfplaat", ECHT("golfplaat", 0.30, 0.30, 0.28))
DAKBINNEN = ("golfplaat", ECHT("golfplaat", 0.28, 0.275, 0.255))
STAAL = ("verf", ECHT("verf", 0.25, 0.27, 0.28))
VUREN = ("hout", ECHT("hout", 0.34, 0.27, 0.17))
GROEN = ("hout_schutting", ECHT("hout_schutting", 0.014, 0.064, 0.030))
ZWART = ("verf", ECHT("verf", 0.02, 0.02, 0.022))
# eigen soorten, die tekent src/grotestalbeeld.js zelf
NET, PLAATLICHT, LAMP, HOOI, STRO, SPRIET = range(6)

laag = lambda s: 5.00 + (s - W0) * (6.545 - 5.00) / (SPRONG - W0)
west = lambda s: 7.03 + (s - SPRONG) * (8.655 - 7.03) / (NOK - SPRONG)
oost = lambda s: 8.655 - (s - NOK) * (8.655 - 6.33) / (B - NOK)
dak = lambda s: laag(s) if s < SPRONG else west(s) if s < NOK else oost(s)
wereld = lambda s, l, z=0.0: (O[0] + ES[0] * s + EL[0] * l, O[1] + ES[1] * s + EL[1] * l, z)
richting = lambda s, l, z=0.0: (ES[0] * s + EL[0] * l, ES[1] * s + EL[1] * l, z)


class Stuk:
    """vlakken in eigen maten; elk stuk is een blok met een eigen middelpunt"""

    def __init__(s, bak, k, midden):
        s.b, s.k = bak, k
        bak.C[k] = wereld(*midden)[:2]

    def vlak(s, P, stof, uv=None, ao=1.0, n=None):
        """vier punten (s, l, z), tegen de klok in voor wie ernaar kijkt"""
        P = np.array(P, float)
        if uv is None:
            u, v = np.linalg.norm(P[1] - P[0]), np.linalg.norm(P[3] - P[0])
            uv = ((0, 0), (u, 0), (u, v), (0, v))
        if np.ndim(ao) == 0:
            ao = (ao,) * 4
        lay = LI[stof[0]] if isinstance(stof[0], str) else stof[0]
        s.b.quad([wereld(*p) for p in P], uv, lay, stof[1], n=None if n is None else richting(*n), ao=ao, k=s.k)

    def doos(s, s0, s1, l0, l1, z0, z1, stof, f="tnesw", ao=1.0):
        lay = LI[stof[0]] if isinstance(stof[0], str) else stof[0]
        ax, ay = richting(s1 - s0, 0)[:2], richting(0, l1 - l0)[:2]
        s.b.doos(wereld(s0, l0, z0), ax, ay, z1 - z0, lay, stof[1], faces=f, ao=ao, k=s.k)

    def balk(s, a, b, br, h, stof, op=(0, 0, 1), eind=False, ao=1.0, f="boze"):
        """rechte balk van a naar b, br breed en h hoog; op = kant waar de hoogte heen wijst. f: b oven, o nder, z ijkanten"""
        a, b, op = (np.array(q, float) for q in (a, b, op))
        t = (b - a) / np.linalg.norm(b - a)
        w = np.cross(t, op)
        w /= np.linalg.norm(w)
        op = np.cross(w, t)
        w, op = w * br / 2, op * h / 2
        lg = np.linalg.norm(b - a)
        for c, d, breed, kant in ((op, w, br, "b"), (-op, -w, br, "o"), (w, -op, h, "z"), (-w, op, h, "e")):
            if kant in f:
                s.vlak(
                    (a + c + d, b + c + d, b + c - d, a + c - d),
                    stof,
                    ((0, 0), (lg, 0), (lg, breed), (0, breed)),
                    ao=ao,
                    n=c / np.linalg.norm(c),
                )
        if eind:
            s.vlak((a - w - op, a - w + op, a + w + op, a + w - op), stof, ao=ao, n=-t)
            s.vlak((b + w - op, b + w + op, b - w + op, b - w - op), stof, ao=ao, n=t)

    def ibalk(s, a, b, br, h, stof, op=(0, 0, 1), dik=0.014):
        """stalen profiel: twee flenzen en een lijf"""
        a, b, op = (np.array(q, float) for q in (a, b, op))
        t = (b - a) / np.linalg.norm(b - a)
        op = op - t * (op @ t)
        op /= np.linalg.norm(op)
        for k in (1, -1):
            c = op * k * (h - dik) / 2
            s.balk(a + c, b + c, br, dik, stof, op)
        s.balk(a, b, dik * 0.7, h - 2 * dik, stof, op, f="ze", ao=0.9)

    def buis(s, P, r, stof, n=6, ao=1.0):
        """ronde buis langs punten, met vloeiende randen"""
        P = [np.array(p, float) for p in P]
        lay = LI[stof[0]]
        for a, b in zip(P, P[1:]):
            t = b - a
            lg = np.linalg.norm(t)
            t /= lg
            u = np.cross(t, (0, 0, 1.0) if abs(t[2]) < 0.9 else (1.0, 0, 0))
            u /= np.linalg.norm(u)
            v = np.cross(t, u)
            h = np.arange(n + 1) * 2 * math.pi / n
            N = np.cos(h)[:, None] * u + np.sin(h)[:, None] * v
            V = np.vstack([a + N * r, b + N * r])
            I = [q for i in range(n) for q in ((i, i + 1, n + 2 + i), (i, n + 2 + i, n + 1 + i))]
            UV = np.vstack([np.stack([h * r, np.zeros(n + 1)], 1), np.stack([h * r, np.full(n + 1, lg)], 1)])
            I = np.array(I)
            if np.cross(u, v) @ t < 0:
                I = I[:, ::-1]
            s.b.poly(
                [wereld(*p) for p in V],
                I,
                [richting(*q) for q in np.vstack([N, N])],
                UV,
                lay,
                stof[1],
                ao=[ao] * len(V),
                k=s.k,
            )

    def rond(s, plek, r0, r1, z0, z1, stof, n=20, boven=True, onder=False, ao=1.0):
        """staande cilinder of kegel"""
        h = np.arange(n + 1) * 2 * math.pi / n
        c = np.stack([np.cos(h), np.sin(h)], 1)
        p = np.array(plek, float)
        lay = LI[stof[0]] if isinstance(stof[0], str) else stof[0]
        V = [(*(p + q * r0), z0) for q in c] + [(*(p + q * r1), z1) for q in c]
        N = [(*q, (r0 - r1) / (z1 - z0)) for q in c] * 2
        I = [q for i in range(n) for q in ((i, i + 1, n + 2 + i), (i, n + 2 + i, n + 1 + i))]
        UV = [(a * r0, z) for z in (z0, z1) for a in h]
        s.b.poly([wereld(*q) for q in V], I, [richting(*q) for q in N], UV, lay, stof[1], ao=[ao] * len(V), k=s.k)
        for z, r, op, wel in ((z1, r1, 1, boven), (z0, r0, -1, onder)):
            if wel:
                V = [(*p, z)] + [(*(p + q * r), z) for q in c]
                I = [(0, i + 1, i + 2)[::op] for i in range(n)]
                UV = [(0, 0)] + [tuple(q * r) for q in c]
                s.b.poly([wereld(*q) for q in V], I, [(0, 0, op)] * len(V), UV, lay, stof[1], ao=[ao] * len(V), k=s.k)

    def gevel(s, ring, l, kant, stof, ao=1.0):
        """veelhoek [(s, z)] in een kopgevel op l; kant = -1 kijkt naar het zuiden, 1 naar het noorden"""
        P, I = earcut([np.array(ring, float)])
        I = I if kant < 0 else I[:, ::-1]
        lay = LI[stof[0]]
        V = [wereld(a, l, z) for a, z in P]
        s.b.poly(V, I, [richting(0, kant)] * len(P), P, lay, stof[1], ao=[ao] * len(P), k=s.k)


toeval = np.random.default_rng(28)


def stukjes(a, b, maat=2.85):
    """een lengte in gelijke stukken die op een tegel van 3 m passen"""
    q = np.linspace(a, b, math.ceil((b - a) / maat) + 1)
    return list(zip(q, q[1:]))


def plavei(st, s0, s1, l0, l1, z, stof, ss=None, ls=None):
    """vloer van losse platen, elk met een eigen stuk van het beeld"""
    for a, b in ss or stukjes(s0, s1):
        for c, d in ls or stukjes(l0, l1):
            u, v = toeval.uniform(0.05, 2.95 - (b - a)), toeval.uniform(0.05, 2.95 - (d - c))
            uv = [(u, v), (u + b - a, v), (u + b - a, v + d - c), (u, v + d - c)]
            uv = uv[2:] + uv[:2] if toeval.random() < 0.5 else uv
            licht = toeval.uniform(0.94, 1.05)
            st.vlak(
                [(a, c, z), (b, c, z), (b, d, z), (a, d, z)],
                (stof[0], tuple(min(2, q * licht) for q in stof[1])),
                uv,
                n=(0, 0, 1),
            )


def muurtje(st, a, b, plek, z0, z1, n, stof=None):
    """laag muurtje van a naar b; plek(u, z) geeft het punt, en a ligt links voor wie ernaar kijkt"""
    kant = 1 if b > a else -1
    for c, d in stukjes(min(a, b), max(a, b)):
        c, d = (c, d) if kant > 0 else (d, c)
        w = abs(d - c)
        st.vlak(
            [plek(c, z0), plek(d, z0), plek(d, z1), plek(c, z1)],
            stof or PLINT,
            ((0.05, z0 + 0.1), (0.05 + w, z0 + 0.1), (0.05 + w, z1 + 0.1), (0.05, z1 + 0.1)),
            n=n,
        )


BK = Bak()
midden = (B / 2, L / 2)
romp = Stuk(BK, ("romp",), midden)  # de kopgevels, die zie je ook van buiten
binnen = Stuk(BK, ("binnen",), midden)  # vloer, spanten en de binnenkant van muren en dak
erin = Stuk(BK, ("erin",), midden)  # alles wat erin staat
wand = Stuk(BK, ("wand",), (0, L / 2))  # westwand van buiten, zonder schaduw: die maken de latten
lat = Stuk(BK, ("lat",), (0, L / 2))  # alleen schaduw: laat een deel van de zon door, zoals het gaas
eigen = Stuk(BK, ("eigen",), midden)  # gaas, lichtplaten en lampen
stro = Stuk(BK, ("stro",), midden)  # hooi en stro


# ---- buitenkant ----
def kopgevel(l, kant):
    """kant = -1 zuid, 1 noord"""
    p0, p1, ph = POORT
    uit = lambda d: l + kant * d
    romp.gevel(
        [
            (W0, -0.05),
            (p0, -0.05),
            (p0, ph),
            (p1, ph),
            (p1, -0.05),
            (B, -0.05),
            (B, oost(B)),
            (NOK, 8.655),
            (SPRONG, 7.03),
            (SPRONG, 6.545),
            (W0, 5.0),
        ],
        l,
        kant,
        PLAAT,
    )

    def kist(s0, s1, d0, d1, z0, z1, stof, f="tbnesw"):
        a, b = sorted((uit(d0), uit(d1)))
        romp.doos(s0, s1, a, b, z0, z1, stof, f)

    # plint, met de poort eruit
    for a, b in ((W0 - 0.03, p0 - 0.14), (p1 + 0.14, B + 0.03)):
        muurtje(romp, *((a, b) if kant < 0 else (b, a)), lambda s, z: (s, uit(0.03), z), -0.05, 1.05, (0, kant, 0))
    # hoeken
    for a, b, h in ((W0 - 0.08, 0.1, 4.95), (B - 0.1, B + 0.09, 6.25)):
        kist(a, b, -0.12, 0.09, 0, h, ZINK, "nesw")
    # windveren langs de dakranden: hier zweefde eerst een losse balk boven het lage dak
    for a, b, f, h, op in (
        (W0 - 0.09, SPRONG, laag, 0.26, -0.03),
        (SPRONG - 0.36, NOK + 0.05, west, 0.22, -0.02),
        (NOK - 0.05, B + 0.36, oost, 0.22, -0.02),
    ):
        romp.balk((a, uit(0.13), f(a) + op), (b, uit(0.13), f(b) + op), 0.07, h, ZINK, eind=True)
    # kozijn van de poort, met de rail en een afdak erboven
    for a, b in ((p0 - 0.14, p0), (p1, p1 + 0.14)):
        kist(a, b, -0.16, 0.05, 0, ph + 0.12, ZINK, "tnesw")
    kist(p0, p1, -0.16, 0.05, ph, ph + 0.12, ZINK, "tbns")
    kist(p0 - BLAD - 0.05, B - 0.06, 0.05, 0.30, ph + 0.22, ph + 0.36, ZINK)
    romp.balk(
        (p0 - BLAD - 0.1, uit(0.2), ph + 0.41),
        (B - 0.02, uit(0.2), ph + 0.41),
        0.40,
        0.025,
        ZINK,
        (0, kant * 0.18, 1),
        True,
    )
    # loopdeur, waar geen schuifdeur langskomt
    a = 0.98
    P = [(a, uit(0.045), 0.03), (a + 0.96, uit(0.045), 0.03), (a + 0.96, uit(0.045), 2.08), (a, uit(0.045), 2.08)]
    uv = [(0, 0), (0.96, 0), (0.96, 2.05), (0, 2.05)]
    if kant > 0:  # van de andere kant bekeken begint hij bij de andere hoek
        P = [P[1], P[0], P[3], P[2]]
    BK.quad([wereld(*p) for p in P], uv, LI["raam3"], WIT[1], n=richting(0, kant), par=(0.96, 2.05), k=romp.k)
    for c, d, z, h in ((a - 0.11, a, 0, 2.2), (a + 0.96, a + 1.07, 0, 2.2), (a, a + 0.96, 2.08, 2.2)):
        kist(c, d, 0, 0.10, z, h, WIT)
    # lamp boven de poort
    m = (p0 + p1) / 2
    kist(m - 0.16, m + 0.16, 0.02, 0.24, ph + 0.62, ph + 0.72, ZWART)
    a, b = sorted((uit(0.05), uit(0.22)))
    eigen.doos(m - 0.13, m + 0.13, a, b, ph + 0.612, ph + 0.70, (LAMP, (1, 1, 1)), "b")


kopgevel(Z0, -1)
kopgevel(L, 1)
# de westwand: van buiten net als eerst
for z0, z1, uit, stof in ((GAAS[0] - 0.05, 5.0, 0.0, PLAAT), (GAAS[0], GAAS[1], 0.012, ("damwand", (2.0, 2.0, 2.0)))):
    P = [(W0 - uit, L - 0.02, z0), (W0 - uit, Z0 + 0.19, z0), (W0 - uit, Z0 + 0.19, z1), (W0 - uit, L - 0.02, z1)]
    wand.vlak(P, stof, ((0, z0), (L, z0), (L, z1), (0, z1)), n=(-1, 0, 0))
stap = 0.2
for l in np.arange(Z0 + 0.1, L - 0.1, stap):
    P = [(W0, l + stap * (1 - DOOR), GAAS[0]), (W0, l, GAAS[0]), (W0, l, GAAS[1]), (W0, l + stap * (1 - DOOR), GAAS[1])]
    lat.vlak(P, ZINK, n=(-1, 0, 0))
lat.vlak([(W0, L, GAAS[1]), (W0, Z0, GAAS[1]), (W0, Z0, 5.02), (W0, L, 5.02)], ZINK, n=(-1, 0, 0))


# ---- schuifdeuren: elk blad is een eigen blok, want het beweegt ----
def blad(k, s0, l, kant, links):
    q = Stuk(BK, ("deur%d" % k,), (s0 + BLAD / 2, l))
    s1, z0, z1, dik = s0 + BLAD, 0.05, POORT[2] + 0.14, 0.045
    m = (z0 + z1) / 2 - 0.12
    for uit in (1, -1):
        y = l + kant * uit * dik / 2
        naar = kant * uit
        P = [(s0, y, z0), (s1, y, z0), (s1, y, z1), (s0, y, z1)]
        uv = [(a, z) for a, _, z in P]
        q.vlak(P if naar < 0 else P[::-1], GROEN, uv if naar < 0 else uv[::-1], n=(0, naar, 0))
        # witte lijst rondom, een regel in het midden en schoren
        y0, y1 = sorted((y, y + naar * 0.028))
        for a, b, c, d in (
            (s0, s0 + 0.17, z0, z1),
            (s1 - 0.17, s1, z0, z1),
            (s0 + 0.17, s1 - 0.17, z0, z0 + 0.2),
            (s0 + 0.17, s1 - 0.17, z1 - 0.2, z1),
            (s0 + 0.17, s1 - 0.17, m - 0.09, m + 0.09),
        ):
            q.doos(a, b, y0, y1, c, d, WIT, "tbew" + ("s" if naar < 0 else "n"))
        a, b = (s0 + 0.2, s1 - 0.2) if links else (s1 - 0.2, s0 + 0.2)
        for za, zb in ((z0 + 0.22, m - 0.1), (z1 - 0.22, m + 0.1)):
            q.balk((a, (y0 + y1) / 2, za), (b, (y0 + y1) / 2, zb), 0.026, 0.15, WIT, (0, 0, 1))
        # greep
        g = s1 - 0.09 if links else s0 + 0.09
        q.doos(g - 0.02, g + 0.02, min(y1, y0) - 0.03, max(y1, y0) + 0.03, 1.05, 1.4, ZWART)
    for a in (s0, s1):
        q.doos(a - 0.004, a + 0.004, l - dik / 2, l + dik / 2, z0, z1, WIT, "ew")
    for a in (s0 + 0.5, s1 - 0.5):  # rollen aan de rail
        q.doos(a - 0.04, a + 0.04, l - 0.03, l + 0.03, z1, z1 + 0.16, ZINK, "nesw")


DEUREN = []
for i, (l, kant) in enumerate(((Z0 - 0.19, -1), (L + 0.19, 1))):
    m = (POORT[0] + POORT[1]) / 2
    for j, s0 in enumerate((m - BLAD + 0.02, m - 0.02)):
        blad(2 * i + j, s0, l, kant, j == 0)
        DEUREN.append([round(s0, 3), round(l, 3), -1 if j == 0 else 1])

# ---- vloer ----
PLATEN = [
    (0, 1.3),
    (1.3, 3.9),
    (3.9, 6.5),
    (6.5, 9.1),
    (9.1, HEK + 0.08),
    (HEK + 0.08, 14.2),
    (14.2, 16.75),
    (16.75, 19.3),
    (19.3, B),
]
RIJEN = [(Z0 + i * VAK / 2, Z0 + (i + 1) * VAK / 2) for i in range(16)]
plavei(binnen, 0, B, Z0, L, 0.035, VLOER, PLATEN, RIJEN)
for i in range(1, 16):  # voegen
    binnen.doos(HEK + 0.1, B - 0.02, Z0 + i * VAK / 2 - 0.006, Z0 + i * VAK / 2 + 0.006, 0.03, 0.0372, ZWART, "t")
for s in (14.2, 16.75, 19.3):
    binnen.doos(s - 0.006, s + 0.006, Z0, L, 0.03, 0.0372, ZWART, "t")
for l0, l1 in ((Z0 - 0.02, Z0 + 0.14), (L - 0.14, L + 0.02)):  # stalen strip in de drempel
    binnen.doos(POORT[0], POORT[1], l0, l1, 0.02, 0.042, STAAL, "tns")

# ---- binnenkant van de muren en het dak ----
for l, kant in ((Z0 + 0.03, 1), (L - 0.03, -1)):
    p0, p1, ph = POORT
    ring = [
        (0, 1.05),
        (p0 - 0.14, 1.05),
        (p0 - 0.14, ph + 0.12),
        (p1 + 0.14, ph + 0.12),
        (p1 + 0.14, 1.05),
        (B - 0.06, 1.05),
    ]
    ring += [(B - 0.06, 6.29), (NOK, 8.61), (SPRONG, 6.98), (SPRONG, 6.5), (0, 4.97)]
    binnen.gevel(ring, l, kant, BINNEN, 0.95)
    for a, b in ((0, p0 - 0.14), (p1 + 0.14, B)):
        muurtje(binnen, *((a, b) if kant < 0 else (b, a)), lambda s, z: (s, l + kant * 0.12, z), 0, 1.05, (0, kant, 0))
        binnen.doos(a, b, *sorted((l, l + kant * 0.12)), 1.0, 1.05, PLINT, "t")
    # regels waar de platen aan hangen
    for z in (1.75, 3.2, 4.85, 6.1, 7.3):
        s0 = 0.1 if z < 5 else next(a for a in np.arange(0, B, 0.05) if dak(a) > z + 0.25)
        s1 = B - 0.1 if z < 6 else next(a for a in np.arange(B, 0, -0.05) if dak(a) > z + 0.25)
        for a, b in ((s0, min(s1, p0 - 0.2)), (max(s0, p1 + 0.2), s1)) if z < ph + 0.2 else ((s0, s1),):
            if b > a:
                binnen.balk((a, l + kant * 0.05, z), (b, l + kant * 0.05, z), 0.09, 0.12, STAAL)
for s, kant in ((0.0, 1), (B - 0.06, -1)):
    van, tot = (Z0, L) if kant > 0 else (L, Z0)  # links en rechts voor wie er binnen naar kijkt
    muurtje(binnen, van, tot, lambda l, z: (s, l, z), 0, 1.05, (kant, 0, 0))
    a, b = sorted((s, s - kant * 0.1))
    binnen.doos(a, b, Z0, L, 1.0, 1.05, PLINT, "t")
    top = GAAS[1] if kant > 0 else GAAS[2]
    # wat er boven het gaas nog dicht is
    binnen.vlak(
        [(s, van, top), (s, tot, top), (s, tot, dak(s) - 0.05), (s, van, dak(s) - 0.05)], BINNEN, n=(kant, 0, 0)
    )
    for z in (GAAS[0] + 0.05, (GAAS[0] + top) / 2, top):
        binnen.balk((s + kant * 0.05, Z0, z), (s + kant * 0.05, L, z), 0.05, 0.07, STAAL)
    # het gaas zelf, net achter de regels
    P = [(s, van, GAAS[0]), (s, tot, GAAS[0]), (s, tot, top), (s, van, top)]
    uv = ((0, GAAS[0]), (L, GAAS[0]), (L, top), (0, top))
    eigen.vlak(P, (NET, (1, 1, 1)), uv, n=(kant, 0, 0))
# de sprong in het dak
binnen.vlak(
    [(SPRONG + 0.04, Z0, 6.5), (SPRONG + 0.04, L, 6.5), (SPRONG + 0.04, L, 7.0), (SPRONG + 0.04, Z0, 7.0)],
    BINNEN,
    n=(1, 0, 0),
)
for a, b, f in ((0, SPRONG, laag), (SPRONG, NOK, west), (NOK, B - 0.02, oost)):
    P = [(b, Z0, f(b) - 0.045), (a, Z0, f(a) - 0.045), (a, L, f(a) - 0.045), (b, L, f(b) - 0.045)]
    h = math.hypot(b - a, f(b) - f(a))
    binnen.vlak(P, DAKBINNEN, ((0, h), (0, 0), (L, 0), (L, h)))
# gordingen onder het dak
for a, b, f, n in ((0.55, 10.9, laag, 8), (12.0, 15.75, west, 4), (16.55, 21.4, oost, 5)):
    for s in np.linspace(a, b, n):
        nz = (f(s + 0.1) - f(s - 0.1)) / 0.2
        binnen.balk((s, Z0 + 0.02, f(s) - 0.155), (s, L - 0.02, f(s) - 0.155), 0.075, 0.2, VUREN, (-nz, 0, 1), f="oze")
# spanten
ONDER = 0.27
for i in range(9):
    l = min(max(Z0 + i * VAK, Z0 + 0.24), L - 0.24)
    for a, b, f in ((0.12, SPRONG + 0.08, laag), (SPRONG + 0.08, NOK, west), (NOK, 21.7, oost)):
        binnen.ibalk((a, l, f(a) - ONDER - 0.15), (b, l, f(b) - ONDER - 0.15), 0.14, 0.3, STAAL)
    for s, h in ((0.24, laag(0.2)), (SPRONG + 0.08, 6.98), (21.62, oost(21.6))):
        binnen.ibalk((s, l, 0), (s, l, h - ONDER - 0.05), 0.16, 0.2, STAAL, (1, 0, 0))
        binnen.doos(s - 0.16, s + 0.16, l - 0.14, l + 0.14, 0, 0.05, STAAL, "tnesw")
    # schoren in de hoeken
    for s, k, f in ((0.34, 1, laag), (SPRONG - 0.02, -1, laag), (SPRONG + 0.18, 1, west), (21.52, -1, oost)):
        a, b = (s, l, f(s) - 1.25), (s + k * 0.85, l, f(s + k * 0.85) - 0.62)
        binnen.balk(a, b, 0.10, 0.09, STAAL)
# windverband in de eerste en laatste vakken
for l0, l1 in ((Z0 + 0.3, Z0 + VAK), (L - VAK, L - 0.3)):
    for a, b, f in ((0.4, 11.0, laag), (11.9, NOK - 0.2, west), (NOK + 0.2, 21.4, oost)):
        binnen.buis([(a, l0, f(a) - 0.5), (b, l1, f(b) - 0.5)], 0.012, STAAL, 4)
        binnen.buis([(a, l1, f(a) - 0.5), (b, l0, f(b) - 0.5)], 0.012, STAAL, 4)
# lichtplaten: net onder het dak, op dezelfde plek als van buiten
for a, b, l0 in LICHTPLAAT:
    for i in range(9):
        l = l0 + 4.2 * i
        P = [(b, l, dak(b) - 0.052), (a, l, dak(a) - 0.052), (a, l + 1, dak(a) - 0.052), (b, l + 1, dak(b) - 0.052)]
        eigen.vlak(P, (PLAATLICHT, (1, 1, 1)), ((0, 1.7), (0, 0), (1, 0), (1, 1.7)))
# lampen
for i in range(5):
    l = Z0 + VAK * (0.5 + 1.75 * i)
    erin.rond((15.75, l), 0.21, 0.13, 6.62, 6.80, STAAL, 18)
    erin.buis([(15.75, l, 6.8), (15.75, l, dak(15.75) - 0.3)], 0.008, ZWART, 4)
    eigen.rond((15.75, l), 0.19, 0.19, 6.612, 6.62, (LAMP, (1, 1, 1)), 18, boven=False, onder=True)
for s in (3.75, 10.3):
    for i in range(7):
        l = Z0 + VAK * (1.0 + i) - 0.75
        z = laag(s) - 0.95
        erin.doos(s - 0.05, s + 0.05, l, l + 1.5, z, z + 0.06, WIT)
        eigen.doos(s - 0.035, s + 0.035, l + 0.03, l + 1.47, z - 0.03, z, (LAMP, (0.8, 0.8, 0.8)), "bew")
        for q in (l + 0.2, l + 1.3):
            erin.buis([(s, q, z + 0.05), (s, q, laag(s) - 0.25)], 0.006, ZWART, 4)

# ---- de stal ----
VAST = []  # waar je tegenaan stoot: [s0, s1, l0, l1]
# hier staat buiten in het echt een boompje of een struik; die moeten weg, anders kun je niet bij de poort
KAAL = [[11.5, 20.5, -9.2, 0], [11.5, 20.5, 40.6, 60], [8, 12, 40.6, 45]]
ST0, ST1 = 0.75, L - 0.75
# roosters: gleuven in de loopgangen
for a, b in ((2.5, 4.95), (9.3, HEK - 0.15)):
    plavei(binnen, a, b, ST0 - 0.6, ST1 + 0.6, 0.05, ROOSTER)
    n = 2 if b - a > 2.3 else 1
    w = (b - a - 0.1) / n
    for i in range(n):
        for l in np.arange(ST0, ST1, 0.17):
            binnen.doos(a + 0.1 + i * w, a + i * w + w, l, l + 0.036, 0.04, 0.0515, ZWART, "t")
# ligboxen: een rij langs de muur en een dubbele rij
BED = ("stuc", ECHT("stuc", 0.36, 0.30, 0.20))
BOX = 1.16
for a, b in ((0.02, 2.5), (4.95, 9.3)):
    plavei(binnen, a, b, ST0, ST1, 0.06, BED)
    # een rand langs de loopgang houdt het zaagsel binnen
    for s in (a, b - 0.14) if a > 1 else (b - 0.14,):
        binnen.doos(s, s + 0.14, ST0, ST1, 0.03, 0.2, PLINT, "tnesw")
for kop, staart in ((0.34, 2.36), (7.04, 5.05), (7.21, 9.2)):
    k = 1 if staart > kop else -1
    for l in np.arange(ST0 + 0.06, ST1, BOX):
        P = [(kop, l, 0.05), (kop, l, 1.12), (staart - k * 0.45, l, 1.12), (staart - k * 0.2, l, 0.95)]
        P += [(staart - k * 0.2, l, 0.66), (staart - k * 0.5, l, 0.5), (kop, l, 0.5)]
        erin.buis(P, 0.027, ZINK, 5)
    erin.buis([(kop + k * 0.62, ST0, 1.17), (kop + k * 0.62, ST1, 1.17)], 0.027, ZINK, 6)
    binnen.balk((kop + k * 0.5, ST0 + 0.1, 0.12), (kop + k * 0.5, ST1 - 0.1, 0.12), 0.12, 0.1, VUREN)
erin.buis([(7.12, ST0, 0.9), (7.12, ST1, 0.9)], 0.03, ZINK, 6)
# voerhek: een lage rand, twee buizen en schuine spijlen waar een koe haar kop doorheen steekt
binnen.doos(HEK - 0.08, HEK + 0.08, Z0 + 0.15, L - 0.15, 0, 0.24, PLINT, "tnesw")
for z in (0.52, 1.44):
    erin.buis([(HEK, Z0 + 0.2, z), (HEK, L - 0.2, z)], 0.03, ZINK, 7)
KIER = 0.72  # van opening tot opening; de breedste plek zit op 0,61
for l in np.arange(Z0 + 0.55, L - 0.6, KIER):
    erin.buis([(HEK, l, 0.52), (HEK, l + 0.17, 1.44)], 0.019, ZINK, 5)
    erin.buis([(HEK, l + 0.50, 0.52), (HEK, l + 0.33, 1.44)], 0.019, ZINK, 5)
for i in range(17):
    l = min(max(Z0 + i * VAK / 2, Z0 + 0.2), L - 0.2)
    erin.buis([(HEK, l, 0.2), (HEK, l, 1.5)], 0.038, ZINK, 7)
VAST.append([-0.2, HEK + 0.14, -0.2, L + 0.1])
# drinkbakken
for l in (9.6, 24.8, 34.9):
    erin.doos(9.36, 9.72, l, l + 1.3, 0.05, 0.62, ZINK, "nesw")
    erin.doos(9.39, 9.69, l + 0.03, l + 1.27, 0.5, 0.56, ("verf", ECHT("verf", 0.03, 0.045, 0.05)), "t")
    for a, b, c, d in ((9.36, 9.39, 0, 1.3), (9.69, 9.72, 0, 1.3), (9.39, 9.69, 0, 0.03), (9.39, 9.69, 1.27, 1.3)):
        erin.doos(a, b, l + c, l + d, 0.5, 0.62, ZINK)
# koeborstel
erin.buis([(SPRONG - 0.1, Z0 + 2 * VAK, 2.0), (SPRONG - 0.75, Z0 + 2 * VAK, 1.95)], 0.03, STAAL, 6)
erin.rond(
    (SPRONG - 0.72, Z0 + 2 * VAK), 0.20, 0.23, 1.0, 1.85, ("riet", ECHT("riet", 0.17, 0.13, 0.03)), 18, onder=True
)


# ---- hooi en stro ----
def ruis(n, k, zaad):
    """vloeiende golven tussen -1 en 1"""
    r = np.random.default_rng(zaad)
    x = np.arange(n)
    return sum(np.sin(x * f * r.uniform(0.7, 1.3) + r.uniform(0, 6)) for f in (0.11, 0.23, 0.47, 0.9)[:k]) / k


# het voer voor het hek, als een lange bult
nl, D_ = 170, [(0.10, 0.0), (0.16, 0.6), (0.38, 1.0), (0.62, 0.72), (0.86, 0.32), (1.12, 0.0)]
ls = np.linspace(Z0 + 0.9, L - 0.9, nl)
hoog = 0.23 + 0.10 * ruis(nl, 4, 3)
rand = 1 + 0.18 * ruis(nl, 4, 9)
for j in range(4):  # aan de kanten loopt hij uit
    hoog[j] *= j / 4
    hoog[-1 - j] *= j / 4
V, N, UV, I = [], [], [], []
m = len(D_)
for i, l in enumerate(ls):
    for j, (d, h) in enumerate(D_):
        V.append(
            (
                HEK + (d if j == 0 else d * rand[i]),
                l + toeval.normal(0, 0.03),
                0.03 + max(0, h * hoog[i] * toeval.uniform(0.85, 1.15)),
            )
        )
        UV.append((l * 0.62, d * 0.9 + 0.04))
        if i + 1 < nl and j + 1 < m:
            a = i * m + j
            I += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m)]
V = np.array(V)
T_ = np.array(I)
fn = np.cross(V[T_[:, 1]] - V[T_[:, 0]], V[T_[:, 2]] - V[T_[:, 0]])
N = np.zeros_like(V)
for k in range(3):
    np.add.at(N, T_[:, k], fn)
N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
BK.poly(
    [wereld(*v) for v in V],
    T_,
    [richting(*q) for q in N],
    UV,
    HOOI,
    (1, 1, 1),
    ao=np.clip(0.55 + V[:, 2] * 2, 0, 1),
    k=stro.k,
)


def pakje(s, l, z, draai=0.0, lang=0.94, br=0.46, h=0.35):
    """klein pak stro met twee touwen; draai om de staande as"""
    c, q = math.cos(draai), math.sin(draai)
    punt = lambda a, b, z_: (s + a * c - b * q, l + a * q + b * c, z + z_)
    a, b, r = br / 2, lang / 2, 0.025
    u = toeval.uniform(0, 2)
    tint = tuple(np.array((1.0, 1.08, 1.35)) * toeval.uniform(1.12, 1.4))
    for P, w, hoogte in (
        ([punt(a, -b, 0), punt(a, b, 0), punt(a, b, h), punt(a, -b, h)], lang, h),
        ([punt(-a, b, 0), punt(-a, -b, 0), punt(-a, -b, h), punt(-a, b, h)], lang, h),
        ([punt(-a, -b, 0), punt(a, -b, 0), punt(a, -b, h), punt(-a, -b, h)], br, h),
        ([punt(a, b, 0), punt(-a, b, 0), punt(-a, b, h), punt(a, b, h)], br, h),
        ([punt(a, -b, h), punt(a, b, h), punt(-a, b, h), punt(-a, -b, h)], lang, br),
    ):
        # kort geperst stro: het beeld iets fijner dan bij een ronde baal
        uv = ((u, 0.1), (u + w * 1.15, 0.1), (u + w * 1.15, 0.1 + hoogte * 1.6), (u, 0.1 + hoogte * 1.6))
        stro.vlak(P, (STRO, tint), uv, ao=(0.6, 0.6, 1, 1) if P[2][2] > z + 0.1 and P[0][2] < z + 0.1 else 1.0)
    for y in (-0.21, 0.21):  # touwen
        d = 0.006
        for P in (
            [
                punt(a + d, y - 0.008, 0),
                punt(a + d, y + 0.008, 0),
                punt(a + d, y + 0.008, h + d),
                punt(a + d, y - 0.008, h + d),
            ],
            [
                punt(-a - d, y + 0.008, 0),
                punt(-a - d, y - 0.008, 0),
                punt(-a - d, y - 0.008, h + d),
                punt(-a - d, y + 0.008, h + d),
            ],
            [
                punt(a + d, y - 0.008, h + d),
                punt(a + d, y + 0.008, h + d),
                punt(-a - d, y + 0.008, h + d),
                punt(-a - d, y - 0.008, h + d),
            ],
        ):
            erin.vlak(P, ("verf", ECHT("verf", 0.45, 0.12, 0.03)))


# stapel tegen de oostmuur, met een trap erin
STAPEL = (19.98, 25.6, 35.2)
for laagje in range(6):
    n = 10 - (laagje > 1) - (laagje > 2) * 2 - (laagje > 4)
    for rij in range(3 if laagje < 5 else 2):
        for i in range(n):
            if laagje < 5 and rij > 0 and 0 < i < n - 1 and laagje < 4:
                continue  # die zie je niet
            s = 21.38 - rij * 0.475 + toeval.normal(0, 0.012)
            l = STAPEL[1] + 0.5 + (10 - n) * 0.0 + i * 0.955 + (laagje % 2) * 0.03 + toeval.normal(0, 0.012)
            pakje(s, l, 0.035 + laagje * 0.352, toeval.normal(0, 0.02))
for s, l, d in ((19.35, 26.9, 0.5), (19.55, 33.6, -1.2), (19.2, 34.5, 1.35)):  # losse ernaast
    pakje(s, l, 0.035, d)
VAST += [[19.95, 21.9, 25.5, 35.4]]


def sprieten(n, plek, lang=(0.06, 0.24)):
    """losse halmen op de vloer"""
    for _ in range(n):
        s, l = plek()
        a, w = toeval.uniform(0, 2 * math.pi), toeval.uniform(*lang)
        d = toeval.uniform(0.0025, 0.0055)
        c, q = math.cos(a), math.sin(a)
        z, z2 = 0.041 + toeval.uniform(0, 0.012), 0.042 + toeval.uniform(0, 0.035)
        P = [(s - q * d, l + c * d, z), (s + q * d, l - c * d, z), (s + c * w, l + q * w, z2)]
        BK.poly(
            [wereld(*p) for p in P],
            [(0, 1, 2)],
            [(0, 0, 1)] * 3,
            [(toeval.uniform(0, 2), toeval.uniform(0.1, 0.9))] * 3,
            SPRIET,
            (toeval.uniform(0.8, 1.35),) * 3,
            ao=[0.95] * 3,
            k=stro.k,
            fijn=True,
        )


sprieten(1500, lambda: (HEK + 0.3 + abs(toeval.normal(0, 0.95)), toeval.uniform(0.8, L - 0.8)))
sprieten(800, lambda: (20.0 - abs(toeval.normal(0, 0.75)), toeval.uniform(25.2, 35.8)))
sprieten(900, lambda: (toeval.uniform(12.6, 20.6), toeval.uniform(0.3, L - 0.3)))
sprieten(260, lambda: (toeval.uniform(2.6, 11.3), toeval.uniform(1, L - 1)))

# ---- spullen langs de oostmuur ----
HOUTB = ("hout", ECHT("hout", 0.24, 0.17, 0.10))
ROOD, BLAUW = ("verf", ECHT("verf", 0.38, 0.03, 0.02)), ("verf", ECHT("verf", 0.02, 0.09, 0.30))
# werkbank met bankschroef en gereedschapsbord
b0, b1 = 3.9, 6.5
erin.doos(20.82, 21.62, b0, b1, 0.86, 0.93, HOUTB, "tbnesw")
erin.doos(20.9, 21.55, b0 + 0.1, b1 - 0.1, 0.28, 0.32, HOUTB, "tbnesw")
for s in (20.88, 21.5):
    for l in (b0 + 0.06, b1 - 0.14):
        erin.doos(s, s + 0.08, l, l + 0.08, 0, 0.86, HOUTB, "nesw")
erin.doos(20.86, 21.02, b0 + 0.4, b0 + 0.58, 0.93, 1.02, STAAL)
erin.doos(20.80, 20.86, b0 + 0.38, b0 + 0.60, 0.95, 1.12, BLAUW)
erin.doos(20.92, 20.98, b0 + 0.38, b0 + 0.60, 0.95, 1.12, BLAUW)
erin.buis([(20.70, b0 + 0.49, 1.03), (20.88, b0 + 0.49, 1.03)], 0.012, ZINK, 6)
erin.doos(21.1, 21.5, b1 - 0.95, b1 - 0.35, 0.93, 1.17, ROOD)  # gereedschapskist
erin.buis(
    [(21.3, b1 - 0.85, 1.17), (21.3, b1 - 0.85, 1.25), (21.3, b1 - 0.45, 1.25), (21.3, b1 - 0.45, 1.17)],
    0.012,
    ZWART,
    5,
)
for i, (kleur, r) in enumerate(((ZINK, 0.05), (ROOD, 0.045), (BLAUW, 0.05))):
    erin.rond((21.3, b0 + 0.95 + i * 0.16), r, r, 0.93, 1.05 + i * 0.03, kleur, 10)
    erin.rond((21.25, b0 + 0.6 + i * 0.3), 0.1, 0.1, 0.32, 0.55, kleur, 12)
erin.doos(21.52, 21.56, b0 + 0.05, b1 - 0.05, 1.2, 2.25, HOUTB, "tbnesw")
for i, (l, w, h) in enumerate(
    (
        (0.2, 0.05, 0.55),
        (0.38, 0.06, 0.42),
        (0.6, 0.22, 0.12),
        (1.0, 0.05, 0.6),
        (1.2, 0.05, 0.5),
        (1.4, 0.05, 0.4),
        (1.65, 0.34, 0.13),
        (2.15, 0.05, 0.62),
    )
):
    erin.doos(21.49, 21.52, b0 + 0.1 + l, b0 + 0.1 + l + w, 2.12 - h, 2.12, (ZINK, ROOD, STAAL)[i % 3], "tbnesw")
    if w < 0.1:
        erin.doos(21.485, 21.52, b0 + 0.07 + l, b0 + 0.13 + l + w, 2.05, 2.13, ZWART, "tbnesw")
VAST.append([20.65, 21.9, b0 - 0.05, b1 + 0.05])
# olievaten
for l, kleur in ((7.35, BLAUW), (8.0, ("verf", ECHT("verf", 0.03, 0.12, 0.06)))):
    erin.rond((21.2, l), 0.29, 0.29, 0.035, 0.92, kleur, 22)
    for z in (0.33, 0.62):
        erin.rond((21.2, l), 0.3, 0.3, z, z + 0.03, kleur, 22, onder=True)
    erin.rond((21.2, l), 0.29, 0.29, 0.92, 0.935, ZWART, 22)
VAST.append([20.85, 21.9, 7.0, 8.35])


# banden, plat op elkaar
def band(s, l, z, r, w):
    D = [(0.60, 0.0), (0.93, 0.0), (1.0, 0.16), (1.0, 0.84), (0.93, 1.0), (0.60, 1.0), (0.55, 0.5)]
    n = 26
    h = np.arange(n + 1) * 2 * math.pi / n
    V, N, UV, I = [], [], [], []
    for j, (a, b) in enumerate(D):
        (a0, b0), (a1, b1) = D[j - 1], D[(j + 1) % len(D)]
        nr, nz = (b1 - b0) * w, -(a1 - a0) * r
        lg = math.hypot(nr, nz)
        for q in h:
            V.append((s + math.cos(q) * r * a, l + math.sin(q) * r * a, z + b * w))
            N.append((math.cos(q) * nr / lg, math.sin(q) * nr / lg, nz / lg))
            UV.append((q * r, b * w))
    for j in range(len(D)):
        a, b = j * (n + 1), ((j + 1) % len(D)) * (n + 1)
        for i in range(n):
            I += [(a + i, a + i + 1, b + i + 1), (a + i, b + i + 1, b + i)]
    BK.poly(
        [wereld(*v) for v in V],
        I,
        [richting(*q) for q in N],
        UV,
        LI["asfalt"],
        ECHT("asfalt", 0.028, 0.027, 0.027),
        k=erin.k,
    )


for i in range(4):
    band(21.05 + toeval.normal(0, 0.03), 10.05 + toeval.normal(0, 0.03), 0.035 + i * 0.235, 0.56, 0.23)
VAST.append([20.45, 21.9, 9.45, 10.65])
# zakken voer op een pallet
for l in (11.6, 12.1, 12.6):
    erin.doos(20.55, 21.6, l, l + 0.1, 0.035, 0.13, HOUTB)
for i in range(6):
    s = 20.55 + i * 0.185
    erin.doos(s, s + 0.13, 11.6, 12.7, 0.13, 0.155, HOUTB)
for laagje in range(4):
    for i in range(2 if laagje < 3 else 1):
        l, z = 11.66 + i * 0.52, 0.155 + laagje * 0.14
        erin.doos(20.66 + laagje * 0.02, 21.5, l, l + 0.48, z, z + 0.13, ("stuc", ECHT("stuc", 0.55, 0.52, 0.42)))
        erin.doos(
            20.655 + laagje * 0.02,
            20.66 + laagje * 0.02,
            l + 0.1,
            l + 0.38,
            z + 0.03,
            z + 0.10,
            (ROOD, BLAUW)[laagje % 2],
            "w",
        )
VAST.append([20.5, 21.9, 11.5, 12.8])
# ladder, bezem en schop tegen de muur
for l in (15.2, 15.62):
    erin.buis([(20.85, l, 0.04), (21.52, l, 4.1)], 0.028, ZINK, 6)
for i in range(13):
    f = 0.06 + i * 0.075
    erin.buis([(20.85 + 0.67 * f, 15.2, 0.04 + 4.06 * f), (20.85 + 0.67 * f, 15.62, 0.04 + 4.06 * f)], 0.014, ZINK, 5)
erin.buis([(21.25, 16.6, 0.12), (21.5, 16.7, 1.55)], 0.014, HOUTB, 6)
erin.doos(21.12, 21.32, 16.38, 16.82, 0.04, 0.13, ("riet", ECHT("riet", 0.10, 0.05, 0.03)))
erin.buis([(21.28, 17.3, 0.3), (21.5, 17.25, 1.45)], 0.015, HOUTB, 6)
erin.balk((21.2, 17.31, 0.04), (21.27, 17.3, 0.34), 0.24, 0.015, STAAL, (1, 0, 0.2), True)
VAST.append([20.8, 21.9, 15.0, 17.5])
VAST.append([21.3, 22.1, -0.2, L + 0.1])
# waterslang aan de muur, op een haspel
for r in (0.17, 0.2, 0.23, 0.26):
    P = [(21.45, 20.1 + math.cos(h) * r, 1.45 + math.sin(h) * r) for h in np.linspace(0, 2 * math.pi, 19)]
    erin.buis(P, 0.014, ("verf", ECHT("verf", 0.45, 0.30, 0.02)), 5)
erin.rond((21.42, 20.1), 0.02, 0.02, 1.42, 1.48, ZWART, 8)

# ---- koeien: [s, l, kijkt naar (graden vanaf het oosten, tegen de klok in), uitvoering] ----
KOEIEN = []
eerste = Z0 + 0.55 + 0.61
for l, soort in (
    (2.2, 0),
    (4.1, 3),
    (6.9, 2),
    (8.3, 0),
    (12.4, 3),
    (14.6, 2),
    (16.2, 0),
    (20.9, 2),
    (22.6, 3),
    (27.6, 0),
    (30.5, 2),
    (32.3, 3),
    (37.4, 0),
):
    # met de kop midden in een opening van het voerhek
    l = eerste + round((l - eerste) / KIER) * KIER
    KOEIEN.append([round(10.32 + toeval.normal(0, 0.05), 2), round(l, 2), round(toeval.normal(0, 1.5), 1), soort])
for s, l, g in (
    (1.35, 7.1, 180),
    (1.35, 18.7, 180),
    (6.0, 11.8, 0),
    (6.05, 26.9, 0),
    (8.2, 16.5, 180),
    (8.2, 21.1, 180),
    (6.0, 33.8, 0),
    (8.2, 36.2, 180),
):
    # midden in een box
    i = round((l - ST0 - 0.06) / BOX - 0.5)
    KOEIEN.append([s, round(ST0 + 0.06 + (i + 0.5) * BOX, 2), g, 5])
for s, l, g, soort in ((3.7, 13.5, 80, 1), (3.6, 29.4, -95, 4), (10.2, 25.6, 95, 1)):
    KOEIEN.append([s, l, g, soort])

# ---- licht binnen ----
# De zon draait, dus het licht valt uiteen in delen die los van elkaar sterker en zwakker worden: de hemel, de zon van drie kanten
# en op het dak, en de lampen. src/grotestalbeeld.js telt ze op. De zon die ergens recht op schijnt zit er niet bij, die tekent de
# site zelf. Hier telt x = oost en y = noord.
naar_wereld = lambda d: np.stack(
    [ES[0] * d[..., 0] + EL[0] * d[..., 1], ES[1] * d[..., 0] + EL[1] * d[..., 1], d[..., 2]], -1
)
# [naam, waar de zon dan staat in eigen maten]; de site rekent met hoeveel ze meer of minder van die kant schijnt
ZONNEN = {
    "west": (-0.693, -0.611, 0.383),
    "oost": (0.918, -0.106, 0.383),
    "zuid": (-0.274, -0.744, 0.61),
    "dak": (0, 0, 1),
}
OW, OZ = B - 0.06, L  # binnenmaat
# vlakken: 0 vloer, 1 west, 2 oost, 3 zuid, 4 noord, 5 laag dak, 6 hoog dak west, 7 hoog dak oost, 8 de sprong in het dak
CEL = [(44, 82), (41, 10), (41, 14), (22, 18), (22, 18), (11, 41), (5, 41), (6, 41), (41, 1)]
VAN = np.cumsum([0] + [a * b for a, b in CEL])
KLEUR = np.array(
    [(0.24, 0.23, 0.20)] + [(0.22, 0.215, 0.18)] * 2 + [(0.29, 0.29, 0.27)] * 2 + [(0.27, 0.265, 0.245)] * 4
)
GAASKLEUR = np.array([0.16, 0.25, 0.19])
vf_ = lambda f, a, b: ((f(b) - f(a)) / (b - a), f(a) - a * (f(b) - f(a)) / (b - a))
DAKEN = [
    (5, 0, SPRONG, *vf_(laag, 0, SPRONG)),
    (6, SPRONG, NOK, *vf_(west, SPRONG, NOK)),
    (7, NOK, OW, *vf_(oost, NOK, OW)),
]


def omgeving(d):
    """het strooilicht van buiten in elke richting, zoals omgeving() in src/glsl.js"""
    q = d * d
    return (
        q[..., :1] * np.where(d[..., :1] > 0, [1.18, 1.35, 1.50], [2.30, 2.30, 2.20])
        + q[..., 1:2] * np.where(d[..., 1:2] > 0, [1.15, 1.32, 1.50], [1.68, 1.81, 1.80])
        + q[..., 2:] * np.where(d[..., 2:] > 0, [1.92, 2.17, 2.70], [1.12, 1.12, 0.72])
    )


def raak(P, d):
    """waar komt een straal uit? geeft het vlak en de plek"""
    best = np.full(P.shape[:-1], 1e9)
    vlak = np.full(P.shape[:-1], -1)

    def kies(t, i, goed):
        k = (t > 1e-4) & (t < best) & goed
        best[k], vlak[k] = np.broadcast_to(t, best.shape)[k], i

    with np.errstate(divide="ignore", invalid="ignore"):
        for as_, w, i in ((2, 0.0, 0), (0, 0.0, 1), (0, OW, 2), (1, 0.0, 3), (1, OZ, 4)):
            kies((w - P[..., as_]) / d[..., as_], i, np.ones(best.shape, bool))
        t = (SPRONG - P[..., 0]) / d[..., 0]
        kies(t, 8, P[..., 2] + d[..., 2] * t > 6.545)
        for i, a, b, h, n in DAKEN:
            t = (h * P[..., 0] + n - P[..., 2]) / (d[..., 2] - h * d[..., 0])
            q = P[..., 0] + d[..., 0] * t
            kies(t, i, (q >= a - 1e-6) & (q <= b + 1e-6))
    return vlak, P + d * best[..., None]


def cel(vlak, H):
    """nummer van het vakje waar een straal terechtkomt"""
    s, l, z = H[..., 0], H[..., 1], H[..., 2]
    uv = [(s / OW, l / OZ), (l / OZ, z / 5), (l / OZ, z / 7), (s / OW, z / 9), (s / OW, z / 9)]
    uv += [
        (s / SPRONG, l / OZ),
        ((s - SPRONG) / (NOK - SPRONG), l / OZ),
        ((s - NOK) / (OW - NOK), l / OZ),
        (l / OZ, 0 * z),
    ]
    uit = np.zeros(vlak.shape, int)
    for i, (u, v) in enumerate(uv):
        k = vlak == i
        a, b = CEL[i]
        uit[k] = VAN[i] + np.clip((u[k] * a).astype(int), 0, a - 1) * b + np.clip((v[k] * b).astype(int), 0, b - 1)
    return uit


def openingen(vlak, H):
    """per opening welke stralen er uitkomen: poort, gaas west, gaas oost, lichtplaten"""
    s, l, z = H[..., 0], H[..., 1], H[..., 2]
    poort = ((vlak == 3) | (vlak == 4)) & (s > POORT[0]) & (s < POORT[1]) & (z < POORT[2])
    gaas = [(vlak == i) & (z > GAAS[0]) & (z < top) for i, top in ((1, GAAS[1]), (2, GAAS[2]))]
    plaat = np.zeros(vlak.shape, bool)
    for i, (a, b, l0) in ((7, LICHTPLAAT[0]), (6, LICHTPLAAT[1])):
        plaat |= (vlak == i) & (s > a) & (s < b) & ((l - l0) % 4.2 < 1) & (l > l0) & (l < l0 + 34.7)
    return poort, *gaas, plaat


def dichtheid(gaten):
    """hoeveel een vlak zelf nog teruggeeft waar een opening zit"""
    poort, gw, go, plaat = gaten
    return np.where(poort, 0.0, np.where(gw | go, 0.3, np.where(plaat, 0.4, 1.0)))


def vanbuiten(bron, gaten, d):
    """licht dat door de openingen naar binnen komt; de zon heeft hier sterkte 1"""
    poort, gw, go, plaat = gaten
    licht = np.zeros((*poort.shape, 3))
    if bron == "hemel":
        om = omgeving(naar_wereld(d)) / math.pi
        licht[poort] = om[poort]
        # gaas: de helft kijk je erdoor, de draden lichten op
        for k, n in ((gw, (-1.0, 0, 0)), (go, (1.0, 0, 0))):
            licht[k] = 0.5 * om[k] + 0.5 * GAASKLEUR * omgeving(naar_wereld(np.array(n))) / math.pi
        licht[plaat] = 0.45 * omgeving(np.array([0, 0, 1.0])) / math.pi
    elif bron in ("west", "oost"):
        licht[gw if bron == "west" else go] = 0.5 * GAASKLEUR * abs(ZONNEN[bron][0]) / math.pi
    elif bron == "dak":
        licht[plaat] = 0.45 * 0.94 / math.pi
    return licht


def zonop(P, n, bron):
    """hoeveel zon valt er op een plek binnen: door de zuidpoort helemaal, door het gaas een deel"""
    if bron not in ("west", "oost", "zuid"):
        return np.zeros(P.shape[:-1])
    d = np.array(ZONNEN[bron])
    with np.errstate(divide="ignore", invalid="ignore"):
        ts, tw = P[..., 1] / -d[1], (P[..., 0] if d[0] < 0 else P[..., 0] - OW) / -d[0]
    zs, zw = P[..., 2] + d[2] * ts, P[..., 2] + d[2] * tw
    a = P[..., 0] + d[0] * ts
    if bron == "zuid":
        door = 1.0 * ((ts < tw) & (a > POORT[0]) & (a < POORT[1]) & (zs < POORT[2]))
    else:
        door = DOOR * ((tw <= ts) & (zw > GAAS[0]) & (zw < GAAS[1 if bron == "west" else 2]))
    return door * max(0, d @ np.array(n, float))


# de lampen als punten: [plek, sterkte, recht omlaag of ook opzij]
LAMPEN = [((15.75, Z0 + VAK * (0.5 + 1.75 * i), 6.6), 1.0, 0.0) for i in range(5)]
for s in (3.75, 10.3):
    for i in range(7):
        LAMPEN += [((s, Z0 + VAK * (1.0 + i) - 0.75 + q, laag(s) - 0.98), 0.14, 0.35) for q in (0.25, 0.75, 1.25)]


def lampop(P, kant):
    """rechtstreeks lamplicht op punten P, op vlakjes die kant op kijken"""
    uit = np.zeros(np.broadcast_shapes(P.shape[:-1], kant.shape[:-1]))
    for q, sterk, zij in LAMPEN:
        d = np.array(q) - P
        r = np.linalg.norm(d, axis=-1)
        d /= r[..., None]
        uit += (
            sterk
            * (zij + (1 - zij) * np.maximum(d[..., 2], 0))
            * np.maximum((d * kant).sum(-1), 0)
            / np.maximum(r, 0.35) ** 2
        )
    return uit


def bol(n):
    """gelijk verdeelde richtingen"""
    i = np.arange(n) + 0.5
    z = 1 - 2 * i / n
    h = i * math.pi * (3 - 5**0.5)
    r = np.sqrt(1 - z * z)
    return np.stack([r * np.cos(h), r * np.sin(h), z], 1)


def licht():
    # middelpunt en richting van alle vakjes
    P, N, K = [], [], []
    for i, (a, b) in enumerate(CEL):
        u, v = [q.ravel() for q in np.meshgrid((np.arange(a) + 0.5) / a, (np.arange(b) + 0.5) / b, indexing="ij")]
        o = np.zeros_like(u)
        if i == 0:
            p, n = (u * OW, v * OZ, o + 0.01), (0, 0, 1)
        elif i in (1, 2):
            p, n = (o + (0.01 if i == 1 else OW - 0.01), u * OZ, v * (5 if i == 1 else 7)), (1 if i == 1 else -1, 0, 0)
        elif i in (3, 4):
            p, n = (u * OW, o + (0.01 if i == 3 else OZ - 0.01), v * 9), (0, 1 if i == 3 else -1, 0)
        elif i == 8:
            p, n = (o + SPRONG + 0.01, u * OZ, o + 6.8), (1, 0, 0)
        else:
            _, a_, b_, h, m_ = DAKEN[i - 5]
            s = a_ + u * (b_ - a_)
            p, n = (s, v * OZ, h * s + m_ - 0.01), np.array([h, 0, -1]) / math.hypot(h, 1)
        P.append(np.stack(p, 1))
        N.append(np.broadcast_to(np.array(n, float), P[-1].shape))
        K.append(np.full(a * b, i))
    P, N, K = np.concatenate(P), np.concatenate(N), np.concatenate(K)
    # stralen vanaf elk vakje, verdeeld naar de hoek
    n = 384
    i = np.arange(n) + 0.5
    r, h = np.sqrt(i / n), i * math.pi * (3 - 5**0.5)
    los = np.random.default_rng(1).uniform(0, 2 * math.pi, (len(P), 1))
    u = np.cross(N, np.where(np.abs(N[:, 2:]) < 0.9, [[0, 0, 1.0]], [[1.0, 0, 0]]))
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    v = np.cross(N, u)
    d = (r * np.cos(h + los))[..., None] * u[:, None] + (r * np.sin(h + los))[..., None] * v[:, None]
    d += np.sqrt(1 - r * r)[None, :, None] * N[:, None]
    wie, waar = raak(np.repeat(P[:, None], n, 1), d)
    naar, gaten = cel(wie, waar), openingen(wie, waar)
    dicht = dichtheid(gaten)[..., None]
    S_ = {}
    for bron in ("hemel", *ZONNEN, "lamp"):
        op = np.zeros((len(P), 1))  # wat er rechtstreeks op valt: zon of lamplicht
        for i, n_ in ((0, (0, 0, 1)), (1, (1, 0, 0)), (2, (-1, 0, 0)), (4, (0, -1, 0))):
            op[K == i, 0] = zonop(P[K == i], n_, bron)
        if bron == "lamp":
            op[:, 0] = lampop(P, N)
        uit, E = vanbuiten(bron, gaten, d), np.zeros((len(P), 3))
        for _ in range(6):
            E = math.pi * (uit + dicht * (KLEUR[K] * (E + op) / math.pi)[naar]).mean(1)
        S_[bron] = KLEUR[K] * (E + op) / math.pi  # wat elk vakje teruggeeft
        print(f"  {bron:6} op de vloer {(E + op)[: VAN[1], 1].mean():.3f}")

    # het volume: vakken van 1 x 1 x 0,5 m, iets ruimer dan het gebouw
    ns, nz, nl_ = 24, 18, 44
    g = np.stack(np.meshgrid(np.arange(nl_) - 1.5, np.arange(nz) * 0.5 + 0.25, np.arange(ns) - 0.5, indexing="ij"), -1)
    lg, zg, sg = g[..., 0], g[..., 1], g[..., 2]
    top = np.vectorize(dak)(np.clip(sg, 0, OW))
    masker = ((sg > 0) & (sg < OW) & (lg > 0) & (lg < OZ) & (zg < top + 0.25)).astype(float)
    inpoort = (sg > POORT[0] - 0.6) & (sg < POORT[1] + 0.6) & (zg < POORT[2] + 0.4)
    diep = np.minimum(lg, OZ - lg)
    masker = np.where(inpoort, np.clip((diep + 0.6) / 2, 0, 1), masker)
    s = np.clip(sg, 0.15, OW - 0.15)
    Q = np.stack(
        [s, np.clip(lg, 0.15, OZ - 0.15), np.minimum(np.maximum(zg, 0.1), np.vectorize(dak)(s) - 0.15)], -1
    ).reshape(-1, 3)
    d = bol(640)
    dw = naar_wereld(d)
    kant = np.array([(1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], float)
    w = np.maximum(dw @ kant.T, 0) * 4 * math.pi / len(d)  # per straal, per richting
    veld = np.einsum("rk,rc->kc", w, omgeving(dw) / math.pi)  # wat er buiten in het open veld op valt
    V = {b: [] for b in S_}
    for a in range(0, len(Q), 1500):
        q = np.repeat(Q[a : a + 1500, None], len(d), 1)
        r = np.broadcast_to(d, q.shape)
        wie, waar = raak(q, r)
        naar, gaten = cel(wie, waar), openingen(wie, waar)
        dicht = dichtheid(gaten)[..., None]
        for b in S_:
            V[b].append(np.einsum("rk,prc->pkc", w, vanbuiten(b, gaten, r) + dicht * S_[b][naar]))
    V = {b: np.concatenate(v) for b, v in V.items()}
    # de kant op in eigen maten, want daar staan de lampen in
    eigen_ = np.stack([kant @ np.array([*ES, 0]), kant @ np.array([*EL, 0]), kant[:, 2]], 1)
    V["lamp"] += lampop(Q[:, None], eigen_[None])[..., None]

    # daglicht telt als deel van het open veld, met de zon op volle sterkte (7,7); lamplicht telt gewoon
    ZACHT = 1.8  # je ogen wennen aan het donker, de belichting van de site maar een klein stukje
    data, warm = b"", {}
    for b, v in V.items():
        if b == "lamp":
            v = v[..., 1] * 1.15 / v[..., 4, 1][(np.abs(Q[:, 0] - 15.75) < 1.6) & (Q[:, 2] < 0.5)].mean()
            byte = np.clip(np.round(v / 4 * 255), 0, 255)
        else:
            deel = v / veld * (1 if b == "hemel" else 7.7)
            warm[b] = round(float(deel[..., 0].mean() / deel[..., 2].mean()), 3)
            byte = np.clip(np.round(deel[..., 1] * ZACHT * 127.5), 0, 255)
        print(
            f"  {b:6} hoogste {byte.max():.0f}, midden op de voergang {byte.reshape(nl_, nz, ns, 6)[22, 3, 16].astype(int).tolist()}"
        )
        # per richting achter elkaar, dat pakt beter in
        data += byte.astype(np.uint8).T.tobytes()
    data += np.round(masker.ravel() * 255).astype(np.uint8).tobytes()
    open(SITE + "/grotestal_licht.bin", "wb").write(gzip.compress(data, 9, mtime=0))
    return dict(maat=[ns, nz, nl_], hoek=[-1, -2], cel=[1, 0.5, 1], delen=list(V), zon=ZONNEN, warm=warm)


def pak():
    """alle stukken achter elkaar in een bestand; geeft per stuk [plek, lengte, 3 x aantal grove driehoeken]"""
    namen = sorted(BK.C)
    # bak.py noemt een bestand naar het nummer van het blok
    for i, k in enumerate(namen):
        for lijst in (BK.Q, BK.P, BK.C):
            if k in lijst:
                lijst[(i, 0)] = lijst.pop(k)
    with tempfile.TemporaryDirectory() as map_:
        info = BK.schrijf(map_)
        data, uit = b"", {}
        for (naam, _, _, _, nv, nt, n, ng), k in zip(info, namen):
            uit[k[0]] = [len(data), n, ng]
            data += open(os.path.join(map_, naam), "rb").read()
            print(f"  {k[0]:6} {nv:6} punten {nt:6} driehoeken")
    open(SITE + "/grotestal.bin", "wb").write(data)
    return uit


if __name__ == "__main__":
    J = dict(
        hoek=O.round(3).tolist(),
        langs=EL.round(6).tolist(),
        maat=[W0, B, Z0, L],
        dak=[[W0, 5.00], [SPRONG, 6.545], [SPRONG, 7.03], [NOK, 8.655], [B, 6.33]],
        poort=[*POORT],
        deuren=DEUREN,
        blad=BLAD,
        vast=[[round(float(q), 2) for q in r] for r in VAST],
        kaal=KAAL,
        koeien=KOEIEN,
        stukken=pak(),
        licht=licht(),
    )
    json.dump(J, open(SITE + "/grotestal.json", "w"), separators=(",", ":"))
    for f in sorted(glob.glob(SITE + "/grotestal*")):
        print(os.path.basename(f), os.path.getsize(f) // 1000, "kB")
