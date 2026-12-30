"""De landhuizen Eyckenstein en Rustenhoven, met het koetshuis en wat er in de tuin staat.

python bouw/landhuis.py            maakt public/data/landhuis.bin en landhuis.json, een minuut werk

De vormen van de huizen staan in eyckenstein.py en rustenhoven.py, het gereedschap in bouwstenen.py. De lanen, heggen en bomen eromheen
staan in landgoed.py. src/landhuis.js laadt de blokken; de eenvoudige versies van deze panden slaat buiten.py over.
"""

import math
import random

import eyckenstein
import landgoed
import rustenhoven
from bouwstenen import Huis, Wand, maal, schrijf
from paden import SITE

HAAG = ("haag", (0.92, 1.0, 0.86))
BUXUS = ("haag", (0.66, 0.82, 0.62))
STEEN = ("steen_oud", (0.92, 0.76, 0.70))
NATUUR = ("beton", (1.45, 1.38, 1.24))
IJZER = ("verf", (0.028, 0.034, 0.030))


def pol(h, r, u, v, breed, hoog, blad, bloem, n, maat, spits=False):
    """een bolle plant met n bloemen erop: pompons, of aren zoals bij lavendel"""
    h.bol((u, v, hoog * 0.45), (breed, breed, hoog * 0.55), maal(blad, r.uniform(0.85, 1.15)), 9, 6, r.uniform(0, 3))
    for _ in range(n):
        q, d = r.uniform(0, 2 * math.pi), breed * math.sqrt(r.random()) * 0.92
        x, y = u + math.cos(q) * d, v + math.sin(q) * d
        z = hoog * (0.45 + 0.55 * math.sqrt(max(0, 1 - (d / breed) ** 2)))
        kleur = maal(bloem, r.uniform(0.7, 1.3))
        if spits:
            l = r.uniform(0.13, 0.21)
            k = (x + (x - u) * 0.45 + r.uniform(-0.02, 0.02), y + (y - v) * 0.45 + r.uniform(-0.02, 0.02), z + l)
            h.buis((x, y, z - 0.03), k, maat * 0.45, kleur, 4, maat)
        else:
            t = maat * r.uniform(0.75, 1.25)
            h.bol((x, y, z + t * 0.5), (t, t, t * 0.8), kleur, 6, 4)


def kegel(h, r, u, v, breed, hoog):
    """geknipte taxus"""
    P = [(0.72, 0), (0.95, 0.07), (1.0, 0.16), (0.9, 0.34), (0.72, 0.54), (0.5, 0.74), (0.26, 0.90), (0.0, 1.0)]
    h.draai((u, v), [(breed * a * r.uniform(0.96, 1.04), hoog * b) for a, b in P], BUXUS, 14, r.uniform(0, 1))


def perk(h, r):
    """rond rozenperk met een lage buxusheg eromheen"""
    (x, y), m = (0, 0), landgoed.PERKMAAT
    h.draai(
        (x, y),
        [(m + 0.16, 0), (m + 0.17, 0.26), (m + 0.12, 0.37), (m - 0.12, 0.38), (m - 0.17, 0.27), (m - 0.16, 0.05)],
        BUXUS,
        44,
    )
    h.vlak(
        [
            (x + (m - 0.1) * math.cos(a), y + (m - 0.1) * math.sin(a), 0.06)
            for a in [i * math.pi / 12 for i in range(24)]
        ],
        ("aarde", (0.85, 0.8, 0.78)),
    )
    rood, roze = ("verf", (0.72, 0.03, 0.05)), ("verf", (1.05, 0.42, 0.45))
    for straal, n in ((2.95, 20), (2.05, 13), (1.15, 7), (0.0, 1)):
        for i in range(n):
            a = 2 * math.pi * (i + r.uniform(-0.15, 0.15)) / n
            p = (x + straal * math.cos(a), y + straal * math.sin(a))
            pol(h, r, *p, r.uniform(0.3, 0.42), r.uniform(0.45, 0.68), HAAG, rood if (i + n) % 3 else roze, 13, 0.036)


def pijler(h, p):
    """gemetselde pijler met een natuurstenen dekplaat en een bol"""
    x, y = p
    for d, z0, z1, s in (
        (0.36, 0, 0.3, NATUUR),
        (0.3, 0.3, 1.95, STEEN),
        (0.38, 1.95, 2.03, NATUUR),
        (0.42, 2.03, 2.12, NATUUR),
    ):
        h.doos((x - d, x + d), (y - d, y + d), (z0, z1), s, "o" if z0 == 0 else "")
    h.draai(p, [(0.42 * 1.35, 2.12), (0.12, 2.3), (0.1, 2.36)], NATUUR, 4, math.pi / 4, math.pi * 2.25, glad=False)
    h.bol((x, y, 2.52), 0.2, NATUUR, 14, 9)


def spijlen(h, a, b, hoog, punt=True, boog=0.0):
    """ijzeren hek met ronde spijlen en punten; boog = zoveel hoger bij het begin, voor een vleugel van de poort"""
    w = Wand(h, a, b)
    n = max(3, round(w.L / 0.13))
    top = lambda s: hoog + boog * (1 - s / w.L) ** 2
    for i in range(n + 1):
        s = w.L * i / n
        c, dik = w.p(s, 0), 0.009 if i % n else 0.022
        h.buis((c[0], c[1], 0.06), (c[0], c[1], top(s) + 0.05), dik, IJZER, 5)
        if punt and i % n:
            h.draai(c[:2], [(0.009, top(s) + 0.05), (0.022, top(s) + 0.08), (0.0, top(s) + 0.16)], IJZER, 5)
    for z in (0.14, 0.62):
        w.kist((0, w.L), (z, z + 0.03), (-0.012, 0.012), IJZER)
    P = [w.L * i / 8 for i in range(9)]
    for s, t in zip(P[:-1], P[1:]):
        p, q = w.p(s, 0), w.p(t, 0)
        h.balk((p[0], p[1], top(s)), (q[0], q[1], top(t)), 0.028, 0.03, IJZER)


def brug(h):
    """de ingang van Rustenhoven: twee pijlers, een open poort en een hek langs de sloot"""
    for p in landgoed.BRUG:
        pijler(h, hier(p))
    for a, b in landgoed.HEK:
        spijlen(h, hier(a), hier(b), 1.15)
    for a, b in landgoed.VLEUGELS:
        a, b, d = hier(a), hier(b), math.dist(a, b)
        s = tuple(p + (q - p) * 0.34 / d for p, q in zip(a, b))
        spijlen(h, s, b, 1.35, boog=0.4)


def hier(p):
    """een echte plek, gerekend vanaf het midden van het perk"""
    return (p[0] - landgoed.PERK[0], p[1] - landgoed.PERK[1])


def tuin(nr=3):
    """de tuin van Rustenhoven, met het perk als midden en het noorden boven"""
    r = random.Random(27)
    h = Huis(nr, landgoed.PERK, (1, 0))
    perk(h, r)
    for p in landgoed.TAXUS:
        kegel(h, r, *hier(p), 0.78, 3.1)
    brug(h)


def lavendel(h):
    """lage rand lavendel langs de voorgevel van Eyckenstein"""
    r = random.Random(9)
    blad, bloem = ("haag", (1.05, 1.12, 1.25)), ("verf", (0.40, 0.31, 0.78))
    for a, b in ((-7.2, -2.3), (8.1, 13.1)):
        n = round((b - a) / 0.36)
        for i in range(n):
            u = a + (b - a) * (i + r.uniform(0.3, 0.7)) / n
            pol(
                h,
                r,
                u,
                -8.02 + r.uniform(-0.07, 0.07),
                r.uniform(0.21, 0.28),
                r.uniform(0.27, 0.36),
                blad,
                bloem,
                20,
                0.014,
                True,
            )


if __name__ == "__main__":
    lavendel(eyckenstein.bouw(0))
    rustenhoven.bouw(1)
    rustenhoven.koetshuis(2)
    tuin(3)
    schrijf("landhuis", SITE, treden=landgoed.treden())
