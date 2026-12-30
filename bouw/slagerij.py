"""De buitenkant van de productieslagerij aan de Industrieweg 40, met de deur, het laadperron en wat er op de stoep staat.

python bouw/slagerij.py            maakt public/data/slagerij.bin en slagerij.json, een paar tellen werk

Plek, lengte en hoogte komen uit 3D BAG (pand 244 in bronnen/buiten.json.gz). De nieuwe gevel staat een paar decimeter voor de eenvoudige
gevel uit buiten.py, dus die hoeft niet opnieuw. Hoe het eruitziet is bedacht: ramen, kleuren en het laadperron zijn een aanname. De
maten staan ook in src/slagerij.js; de binnenkant hoort daarbij. Gereedschap: bouwstenen.py.
"""

import math

import numpy as np
from bouwstenen import Huis, Wand, maal, schrijf
from gebouw import TM
from paden import SITE

A, LANGS = (-1132.62, 429.42), (0.93254, -0.36119)  # de hoek linksvoor, en langs de gevel naar rechts
LANG, GOOT = 33.46, 4.06
VOOR, BLOK = (
    -0.26,
    -0.54,
)  # de nieuwe gevel, en de twee stukken die naar voren steken: ruim voor de oude, want er zitten ramen in
DEUR = 3.2  # midden van de deur, langs de gevel
LAAD = (7.62, 12.46, 5.42)  # het laadperron: van, tot en hoogte
STOOK = (24.02, 28.62, 5.14)  # de rookruimte met twee schoorstenen


def echt(laag, *kl):
    """tint waarmee een materiaal gemiddeld deze kleur krijgt"""
    return laag, tuple(min(2.0, k / t) for k, t in zip(kl, TM[laag]))


PLAAT = echt("damwand", 0.060, 0.064, 0.068)
LICHT = echt("golfplaat", 0.30, 0.30, 0.285)
STEEN = ("steen_bruin", (0.62, 0.50, 0.46))
ZWART = ("verf", (0.030, 0.031, 0.033))
RUBBER = ("verf", (0.018, 0.018, 0.019))
WIT = ("verf", (1.15, 1.14, 1.10))
ZINK = ("verf", (0.34, 0.35, 0.36))
RVS = ("verf", (0.62, 0.64, 0.66))
HOUT = ("hout", (1.25, 0.95, 0.70))
BETON = ("beton", (1.15, 1.13, 1.08))
GEEL = ("verf", (1.05, 0.66, 0.05))
KRAT = ("verf", (0.33, 0.022, 0.02))
WORST = ("verf", (0.42, 0.075, 0.045))
BLAD = ("haag", (0.7, 0.85, 0.62))


def langs(w, s):
    """plek langs de gevel zoals de shader hem uitrekent, met de normaal zoals die afgerond in het bestand komt"""
    n = np.round(w.h.richting((*w.n, 0))[0][:2] * 127)
    n /= np.hypot(*n)
    x, y = w.h.wereld([w.p(s, 0)])[0][:2]
    return float(-x * n[1] + y * n[0])


SLAGER, KANTOOR = 278, 279  # wat je achter het glas ziet: zie SOORTEN en NUMMER in winkel.py


def ruit(w, soort, s, z, b, h, d, deur=False):
    """glas met een kamer erachter die meeschuift als je erlangs loopt, zoals een winkelruit; s = linkerkant"""
    links = math.floor(langs(w, s) - 1.2)
    a = min(31, max(0, int((langs(w, s) - links - 0.25) // 0.5)))
    u, v = 1 + 10 * a, 1 + 10 * 16
    P = [w.p(s, z, d), w.p(s + b, z, d), w.p(s + b, z + h, d), w.p(s, z + h, d)]
    uv = [(u, v), (u + b, v), (u + b, v + h), (u, v + h)]
    w.h.vlak(P, ("", (1, 1, 1)), uv=uv, laag=soort, par=(0, 0) if deur else (min(b, 6), min(h, 6)))


def cijfer(w, n, s, z, b, h, stof):
    """een los huisnummer van plaatstaal op de muur; s, z = linksonder"""
    d = b * 0.24
    if n == "0":
        Q = [i * 2 * math.pi / 28 for i in range(28)]
        w.lat(
            [(s + b / 2 + b / 2 * math.cos(a), z + h / 2 + h / 2 * math.sin(a)) for a in Q], d, 0.03, stof, True, 0.03
        )
    elif n == "4":
        for x0, x1, y0, y1 in ((b * 0.56, b * 0.56 + d, 0, h), (0, b, h * 0.24, h * 0.24 + d)):
            w.kist((s + x0, s + x1), (z + y0, z + y1), (0.03, 0.06), stof)
        P = [
            (s, z + h * 0.24),
            (s + d * 1.25, z + h * 0.24),
            (s + b * 0.56 + d, z + h),
            (s + b * 0.56 - d * 0.1, z + h),
        ]
        w.plaat(P, 0.03, 0.06, stof)


def venster(w, s, z, b, h, n=1, soort=SLAGER):
    """breed raam met een zwart stalen kozijn, een dorpel en n - 1 stijlen"""
    R = [(s - b / 2, z), (s + b / 2, z), (s + b / 2, z + h), (s - b / 2, z + h)]
    w.gaten.append(R)
    w.dag(R, 0.035, -0.13, ZWART)
    ruit(w, soort, s - b / 2, z, b, h, -0.13)
    w.lat(R, 0.06, -0.12, ZWART, dicht=True, dik=0.05)
    for i in range(1, n):
        x = s - b / 2 + b * i / n
        w.kist((x - 0.03, x + 0.03), (z + 0.05, z + h - 0.05), (-0.12, -0.07), ZWART, "ob")
    w.kist((s - b / 2 - 0.05, s + b / 2 + 0.05), (z - 0.06, z), (-0.05, 0.05), ZWART)


def muur(h, a, b, v, ramen=(), hoog=GOOT, gat=()):
    """een stuk gevel: een gemetselde plint en daarboven staande plaat; ramen = (midden, onder, breed, hoog, delen)"""
    w = Wand(h, (a, v), (b, v), (0, hoog))
    for s, *m in ramen:
        venster(w, s - a, *m)
    for g in gat:
        w.gaten.append([(x - a, y) for x, y in g])
    p = 0.98
    w.vul(STEEN, [(0, 0), (w.L, 0), (w.L, p), (0, p)])
    w.vul(PLAAT, [(0, p), (w.L, p), (w.L, hoog), (0, hoog)], d=0.035)
    x = 0.0  # het profiel waar de plaat op rust, met de gaten eruit
    for g in sorted(w.gaten, key=lambda g: min(q[0] for q in g)):
        l, r = min(q[0] for q in g), max(q[0] for q in g)
        if min(q[1] for q in g) < p + 0.03 < max(q[1] for q in g):
            w.kist((x, l), (p - 0.02, p + 0.03), (0, 0.055), ZWART)
            x = r
    w.kist((x, w.L), (p - 0.02, p + 0.03), (0, 0.055), ZWART)
    return w


def dakrand(h, a, b, v, z):
    """goot en boeirand"""
    w = Wand(h, (a, v), (b, v))
    w.kist((0, w.L), (z - 0.05, z + 0.17), (0.0, 0.16), ZINK)
    w.kist((0, w.L), (z + 0.17, z + 0.2), (-0.35, 0.18), ZWART)


def pijp(h, u, v, z):
    h.buis((u, v - 0.09, 0.12), (u, v - 0.09, z), 0.045, ZINK, 10)
    for y in (0.7, 2.4):
        h.doos((u - 0.065, u + 0.065), (v - 0.15, v), (y, y + 0.05), ZINK)


def lamp(h, u, v, z):
    """zwarte stallamp op een gebogen arm"""
    P = [(u, v, z + 0.32), (u, v - 0.2, z + 0.42), (u, v - 0.36, z + 0.36), (u, v - 0.4, z + 0.2)]
    for a, b in zip(P[:-1], P[1:]):
        h.buis(a, b, 0.016, ZWART, 7)
    h.draai((u, v - 0.4), [(0.17, z), (0.16, z + 0.05), (0.06, z + 0.16), (0.04, z + 0.22), (0, z + 0.22)], ZWART, 18)
    h.bol((u, v - 0.4, z + 0.03), 0.055, ("verf", (2, 1.8, 1.3)), 10, 6)
    h.doos((u - 0.05, u + 0.05), (v - 0.02, v), (z + 0.22, z + 0.42), ZWART)


def ingang(h):
    """de deur: glas in zwart staal, met een luifel, het huisnummer en een uithangbord in de vorm van een rookworst"""
    s, v = DEUR, VOOR
    w = muur(
        h,
        0,
        LAAD[0],
        v,
        [(1.02, 1.32, 1.3, 1.35), (6.85, 1.32, 1.0, 1.35)],
        gat=[[(s - 0.98, 0), (s + 0.98, 0), (s + 0.98, 2.62), (s - 0.98, 2.62)]],
    )
    k = Wand(h, (s - 0.98, v), (s + 0.98, v))
    R = [(0, 0), (1.96, 0), (1.96, 2.62), (0, 2.62)]
    k.dag(R, 0.035, -0.22, ZWART)
    k.vel(R, -0.22, ZWART)
    for m, b, z, hg in (
        (0.98, 1.06, 0.06, 2.12),
        (0.225, 0.29, 0.06, 2.12),
        (1.735, 0.29, 0.06, 2.12),
        (0.98, 1.8, 2.27, 0.27),
    ):
        ruit(k, SLAGER, m - b / 2, z, b, hg, -0.2, True)
        k.lat([(m - b / 2, z), (m + b / 2, z), (m + b / 2, z + hg), (m - b / 2, z + hg)], 0.05, -0.2, ZWART, True, 0.05)
    k.kist((0.45, 1.51), (0.85, 0.93), (-0.2, -0.14), ZWART)  # de middenregel
    k.kist((1.36, 1.40), (0.98, 1.62), (-0.12, -0.08), RVS)  # de greep
    for z in (1.0, 1.56):
        k.kist((1.36, 1.40), (z, z + 0.04), (-0.2, -0.08), RVS)
    h.doos((s - 1.15, s + 1.15), (v - 0.62, v - 0.0), (0, 0.035), ("verf", (0.05, 0.05, 0.052)))  # schoonloopmat
    # luifel: een stalen rand met houten latjes eronder, aan twee trekstangen
    a, b, d, z = s - 1.55, s + 1.55, 1.35, 2.82
    h.doos((a, b), (v - d, v), (z + 0.03, z + 0.16), ZWART, "o")
    for i in range(15):
        q = v - d + 0.05 + i * (d - 0.08) / 15
        h.doos((a + 0.04, b - 0.04), (q, q + 0.062), (z, z + 0.035), HOUT, "b")
    for x in (a + 0.18, b - 0.18):
        h.buis((x, v - d + 0.12, z + 0.15), (x, v, z + 0.95), 0.012, RVS, 6)
    for x in (s - 0.8, s, s + 0.8):  # spotjes
        h.draai((x, v - 0.7), [(0, z - 0.012), (0.05, z - 0.012), (0.05, z + 0.0)], ("verf", (2, 1.9, 1.6)), 12)
    cijfer(w, "4", s + 1.32, 1.72, 0.34, 0.52, WIT)
    cijfer(w, "0", s + 1.74, 1.72, 0.34, 0.52, WIT)
    # brievenbus en bel
    w.kist((s - 1.72, s - 1.32), (1.12, 1.44), (0.035, 0.18), ZWART)
    w.kist((s - 1.66, s - 1.38), (1.34, 1.365), (0.18, 0.186), RVS)
    w.kist((s + 1.42, s + 1.52), (1.28, 1.48), (0.035, 0.07), RVS)
    # uithangbord
    x, y, t = 0.36, v - 0.62, 3.5
    h.buis((x, v, t), (x, v - 1.12, t), 0.02, ZWART, 8)
    h.buis((x, v, t - 0.5), (x, v - 0.5, t - 0.02), 0.012, ZWART, 6)
    for q in (-0.24, 0.24):
        h.buis((x, y + q, t), (x, y + q, t - 0.17), 0.006, ZWART, 5)
    P = []
    for i in range(15):
        q = math.pi * (0.06 - 1.12 * i / 14)
        P.append((x, y + 0.25 * math.cos(q), t - 0.42 + 0.27 * math.sin(q)))
    P = [(x, y + 0.25, t - 0.2), *P, (x, y - 0.25, t - 0.2)]
    for p, q in zip(P[:-1], P[1:]):
        h.buis(p, q, 0.062, WORST, 12)
        h.bol(q, 0.062, WORST, 12, 8)
    h.bol(P[0], 0.062, WORST, 12, 8)
    for q in (0.25, -0.25):
        h.bol((x, y + q, t - 0.145), 0.02, ("verf", (0.9, 0.8, 0.6)), 8, 5)


def perron(h):
    """het laadperron: lichte platen, een schuifdeur in panelen met een rubber kraag, en geel met zwarte paaltjes"""
    a, b, hg = LAAD
    m, v, br, z = (a + b) / 2, BLOK, 1.8, 3.25
    w = Wand(h, (a, v), (b, v), (0, hg))
    w.gaten.append([(m - a - br, 0), (m - a + br, 0), (m - a + br, z), (m - a - br, z)])
    w.vul(STEEN, [(0, 0), (w.L, 0), (w.L, 0.98), (0, 0.98)])
    w.vul(LICHT, [(0, 0.98), (w.L, 0.98), (w.L, hg), (0, hg)], d=0.03)
    for p, q in (((a, 0.4), (a, v)), ((b, v), (b, 0.4))):  # de zijkanten
        zij = Wand(h, p, q, (0, hg))
        zij.vul(STEEN, [(0, 0), (zij.L, 0), (zij.L, 0.98), (0, 0.98)])
        zij.vul(LICHT, [(0, 0.98), (zij.L, 0.98), (zij.L, hg), (0, hg)], d=0.03)
    h.doos((a - 0.08, b + 0.08), (v - 0.1, 3.9), (hg, hg + 0.12), ZWART, "a")
    k = Wand(h, (m - br, v), (m + br, v))
    # de panelen, met een rij ruiten op ooghoogte
    n = 5
    for i in range(n):
        y0, y1 = z * i / n, z * (i + 1) / n
        k.vel(
            [(0, y0 + 0.012), (2 * br, y0 + 0.012), (2 * br, y1 - 0.012), (0, y1 - 0.012)],
            -0.16,
            ("verf", (0.86, 0.87, 0.87)),
        )
        k.vel([(0, y0), (2 * br, y0), (2 * br, y0 + 0.012), (0, y0 + 0.012)], -0.17, RUBBER)
        if i != 2:
            for j in range(1, 4):
                y = y0 + (y1 - y0) * j / 4
                k.kist(
                    (0.05, 2 * br - 0.05), (y - 0.012, y + 0.012), (-0.16, -0.15), ("verf", (0.78, 0.79, 0.79)), "lr"
                )
            continue
        for j in range(4):
            c = br * (0.27 + j * 0.487)
            ruit(k, SLAGER, c - 0.33, y0 + 0.13, 0.66, 0.38, -0.155, True)
            P = [(c - 0.33, y0 + 0.13), (c + 0.33, y0 + 0.13), (c + 0.33, y0 + 0.51), (c - 0.33, y0 + 0.51)]
            k.lat(P, 0.035, -0.155, RUBBER, True, 0.012)
    k.dag([(0, 0), (2 * br, 0), (2 * br, z), (0, z)], 0, -0.17, ZWART)
    # rubber kraag: twee staande kussens en een klep erboven
    for x in (-0.34, 2 * br):
        k.kist((x, x + 0.34), (0.0, z + 0.36), (0.03, 0.34), RUBBER, "o")
        for y in (0.7, 1.4, 2.1, 2.8):
            k.kist((x + 0.05, x + 0.29), (y, y + 0.08), (0.34, 0.345), GEEL)
    k.kist((0, 2 * br), (z, z + 0.36), (0.03, 0.34), RUBBER)
    for x in (m - br - 0.17, m + br + 0.17):  # stootblokken
        h.doos((x - 0.13, x + 0.13), (v - 0.5, v - 0.34), (0.35, 0.75), RUBBER)
    for x in (a - 0.34, b + 0.34):
        h.buis((x, v - 0.55, 0), (x, v - 0.55, 0.98), 0.075, GEEL, 14)
        h.bol((x, v - 0.55, 0.98), (0.075, 0.075, 0.05), GEEL, 14, 6)
        for y in (0.3, 0.66):
            h.buis((x, v - 0.55, y), (x, v - 0.55, y + 0.17), 0.0765, RUBBER, 14)
    lamp(h, a + 0.36, v - 0.03, 3.9)
    lamp(h, b - 0.36, v - 0.03, 3.9)


def rookhok(h):
    """het stuk met de rookkasten: dicht, met een rooster en twee roestvrije pijpen op het dak"""
    a, b, hg = STOOK
    v = BLOK
    w = Wand(h, (a, v), (b, v), (0, hg))
    w.vul(STEEN, [(0, 0), (w.L, 0), (w.L, 0.98), (0, 0.98)])
    w.vul(PLAAT, [(0, 0.98), (w.L, 0.98), (w.L, hg), (0, hg)], d=0.03)
    for p, q in (((a, 0.4), (a, v)), ((b, v), (b, 0.4))):
        zij = Wand(h, p, q, (0, hg))
        zij.vul(STEEN, [(0, 0), (zij.L, 0), (zij.L, 0.98), (0, 0.98)])
        zij.vul(PLAAT, [(0, 0.98), (zij.L, 0.98), (zij.L, hg), (0, hg)], d=0.03)
    h.doos((a - 0.08, b + 0.08), (v - 0.1, 3.0), (hg, hg + 0.12), ZWART, "a")
    c = w.L / 2
    w.kist((c - 1.0, c + 1.0), (2.9, 3.9), (0.03, 0.09), ZWART)
    for i in range(11):
        y = 2.95 + i * 0.083
        w.h.vlak(
            (
                w.p(c - 0.95, y, 0.12),
                w.p(c + 0.95, y, 0.12),
                w.p(c + 0.95, y + 0.07, 0.09),
                w.p(c - 0.95, y + 0.07, 0.09),
            ),
            ZINK,
        )
    for x, top in ((a + 1.35, 7.4), (a + 3.1, 6.9)):
        P = [(0.2, hg), (0.2, top), (0.26, top), (0.26, top + 0.08), (0.17, top + 0.08), (0.17, top + 0.22)]
        h.draai((x, 1.3), P, RVS, 20)
        h.draai((x, 1.3), [(0.32, top + 0.22), (0.3, top + 0.25), (0, top + 0.4)], RVS, 20)
        h.draai((x, 1.3), [(0, top + 0.2), (0.32, top + 0.22)], RVS, 20)
        h.draai((x, 1.3), [(0.34, hg + 0.1), (0.21, hg + 0.35)], ZINK, 20)


def bak(h, u, v, b=0.42, t=0.62):
    """plantenbak met een geknipte bol"""
    h.draai((u, v), [(b * 0.72, 0.0), (b, t), (b - 0.04, t), (b - 0.07, t - 0.08)], ("verf", (0.085, 0.088, 0.09)), 24)
    h.draai((u, v), [(0, t - 0.08), (b - 0.05, t - 0.08)], ("aarde", (0.7, 0.62, 0.55)), 18)
    h.bol((u, v, t + 0.3), (0.42, 0.42, 0.4), BLAD, 18, 12)


def krat(h, u, v, z, vol=False, om=0):
    """rood krat van 60 bij 40"""
    a, b = (0.3, 0.2) if not om else (0.2, 0.3)
    h.doos((u - a, u + a), (v - b, v + b), (z, z + 0.19), KRAT, "ob" if vol else "o")
    h.doos((u - a - 0.012, u + a + 0.012), (v - b - 0.012, v + b + 0.012), (z + 0.165, z + 0.2), maal(KRAT, 1.15), "o")
    if not vol:
        h.doos(
            (u - a + 0.03, u + a - 0.03),
            (v - b + 0.03, v + b - 0.03),
            (z + 0.198, z + 0.202),
            maal(KRAT, 0.35),
            "vlrao",
        )


def pallet(h, u, v, z=0.0):
    for x in (-0.55, 0, 0.55):
        h.doos((u + x - 0.05, u + x + 0.05), (v - 0.4, v + 0.4), (z, z + 0.022), HOUT)
        for y in (-0.35, 0, 0.35):
            h.doos((u + x - 0.05, u + x + 0.05), (v + y - 0.05, v + y + 0.05), (z + 0.022, z + 0.1), maal(HOUT, 0.8))
    for i in range(7):
        y = v - 0.4 + i * 0.1167
        h.doos((u - 0.6, u + 0.6), (y, y + 0.1), (z + 0.1, z + 0.122), HOUT)


def stoep(h):
    """wat er voor de gevel staat; src/slagerij.js weet waar je tegenaan loopt"""
    for x in (DEUR - 1.55, DEUR + 1.55):
        bak(h, x, VOOR - 0.55)
    # pallets met lege kratten, rechts van het laadperron
    for i in range(4):
        pallet(h, 14.4, -1.1, i * 0.124)
    pallet(h, 16.0, -1.1)
    for i in range(5):
        for x, y in ((-0.3, -0.2), (0.3, -0.2), (-0.3, 0.2), (0.3, 0.2)):
            if i < 4 or (x < 0 and y < 0):
                krat(h, 16.0 + x, -1.1 + y, 0.124 + i * 0.198)
    # drie fietsbeugels
    for i in range(3):
        x = 20.2 + i * 0.95
        P = [(x, -0.95, 0), (x, -0.95, 0.62), (x, -1.08, 0.75), (x, -1.52, 0.75), (x, -1.65, 0.62), (x, -1.65, 0)]
        for p, q in zip(P[:-1], P[1:]):
            h.buis(p, q, 0.024, RVS, 9)
            h.bol(q, 0.024, RVS, 8, 5)
    # bank van een balk op twee blokken
    for x in (30.0, 31.6):
        h.doos((x, x + 0.25), (-1.0, -0.6), (0, 0.38), BETON)
    h.doos((29.75, 32.1), (-1.03, -0.57), (0.38, 0.46), HOUT)


if __name__ == "__main__":
    h = Huis(0, A, LANGS)
    ingang(h)
    perron(h)
    muur(
        h,
        LAAD[1],
        STOOK[0],
        VOOR,
        [(15.4, 1.32, 1.9, 1.35, 2), (18.4, 1.32, 2.4, 1.35, 3, KANTOOR), (21.6, 1.32, 2.4, 1.35, 3, KANTOOR)],
    )
    rookhok(h)
    muur(h, STOOK[1], LANG, VOOR, [(31.0, 1.32, 2.6, 1.35, 3, KANTOOR)])
    for a, b in ((0, LAAD[0] - 0.08), (LAAD[1] + 0.08, STOOK[0] - 0.08), (STOOK[1] + 0.08, LANG)):
        dakrand(h, a, b, VOOR, GOOT)
    for x in (0.12, 7.45, 12.65, 23.85, 28.8, 33.3):
        pijp(h, x, VOOR - 0.035, GOOT)
    eind = Wand(h, (LANG, VOOR), (LANG, 0.4), (0, GOOT))
    eind.vul(PLAAT)
    begin = Wand(h, (0, 0.4), (0, VOOR), (0, GOOT))
    begin.vul(PLAAT)
    for x in (19.35, 23.2, 29.4, 32.6):
        lamp(h, x, VOOR - 0.035, 3.2)
    stoep(h)
    schrijf("slagerij", SITE)
