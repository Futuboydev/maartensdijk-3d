"""Landhuis Rustenhoven (rijksmonument 27368) met het koetshuis, in het stelsel van bouwstenen.py: u langs de voorgevel, v van de weg af.

Plattegrond, goten en nokken komen uit 3D BAG. Voorgevel, zijgevels en toren zijn nagemeten op open foto's van Wikimedia Commons en de
Rijksdienst voor het Cultureel Erfgoed; er gaat niets van die foto's mee. Aan de achterkant is de indeling van de ramen een aanname.
"""

import math

from bouwstenen import Huis, Wand, maal, ring

MIDDEN, LANGS = (737.75, 229.92), (0.9613, -0.2756)
STEEN = ("steen_bruin", (0.90, 0.72, 0.66))  # voorgevel
ZIJ = ("steen_oud", (0.92, 0.76, 0.70))
WIT = ("verf", (1.18, 1.16, 1.08))
CREME = ("verf", (1.08, 1.02, 0.86))
KOZIJN = (1.12, 1.10, 1.02)
LUIK = ("verf", (0.050, 0.066, 0.056))
DEUR = ("verf", (0.040, 0.085, 0.060))
NATUUR = ("beton", (1.45, 1.38, 1.24))
DORPEL = ("beton", (1.25, 1.22, 1.15))
PLINT = ("stuc", (0.42, 0.42, 0.42))
PAN = ("pan_donker", (0.86, 0.92, 1.02))
LOOD = ("verf", (0.74, 0.75, 0.74))
PLAT = ("dakleer", (0.85, 0.87, 0.9))
KOPER = ("verf", (0.24, 0.42, 0.34))
GOUD = ("verf", (1.25, 0.80, 0.22))
ZWART = ("verf", (0.03, 0.03, 0.032))
L, R, VOOR, HART = -4.85, 6.28, -14.2, 0.72
GOOT = [
    (0, 0),
    (0.04, 0.02),
    (0.04, 0.12),
    (0.10, 0.17),
    (0.12, 0.25),
    (0.30, 0.31),
    (0.31, 0.40),
    (0.38, 0.47),
    (0.38, 0.52),
    (0, 0.52),
]


def goot(z, f=1.0):
    return [(d * f, z - 0.52 + y) for d, y in GOOT]


def kap(h, P, stof):
    """dakvlak, altijd met de goede kant boven"""
    n = sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(P, [*P[1:], P[0]]))
    h.vlak(P if n > 0 else P[::-1], stof)


def venster(w, c, z, b, h, luik=0.0, soort="r4x6", steen=None, hoek=0.1, dorpel=True):
    """schuifraam met kleine ruiten, een lijst eromheen, een gemetselde boog, een dorpel en eventueel luiken"""
    w.ruitjes(c, z, b, h, soort, KOZIJN)
    x0, x1, r = c - b / 2, c + b / 2, 0.055
    for q in ((x0 - r, x0), (x1, x1 + r)):
        w.kist(q, (z, z + h + r), (0, 0.035), WIT, "o")
    w.kist((x0, x1), (z + h, z + h + r), (0, 0.035), WIT, "lr")
    if steen:
        w.strek(c, z + h + r, b + 2 * r, maal(steen, 1.12))
    if dorpel:
        w.kist((x0 - 0.1, x1 + 0.1), (z - 0.1, z), (0, 0.09), DORPEL)
    if luik:
        for k in (-1, 1):
            w.luik(
                c + k * (b / 2 + r + 0.005),
                z - 0.01,
                luik,
                h + 0.05,
                k,
                LUIK,
                hoek=hoek,
                los=0.06,
                delen=(0.5,),
                stap=0.07,
            )


def geveltop(h, w, P, stof, steen=NATUUR):
    """de muur loopt een stukje boven het dak uit en is afgedekt met platen natuursteen. P = (s, z) van links naar rechts"""
    for (a, z0), (b, z1) in zip(P[:-1], P[1:]):
        w.vel([(b, z1 - 0.05), (a, z0 - 0.05), (a, z0 + 0.24), (b, z1 + 0.24)], -0.30, stof)
        w.plaat([(a, z0 + 0.24), (b, z1 + 0.24), (b, z1 + 0.35), (a, z0 + 0.35)], -0.36, 0.07, steen)
        w.vel([(b, z1 + 0.24), (a, z0 + 0.24), (a, z0 + 0.35), (b, z1 + 0.35)], -0.36, steen)


def taps(h, u, v, profiel, stof):
    """vierkant blok dat naar boven smaller of breder wordt: profiel = (uitstek, hoogte) van onder naar boven"""
    (a, b), (c, d) = u, v
    Q = [[(a - q, c - q, z), (b + q, c - q, z), (b + q, d + q, z), (a - q, d + q, z)] for q, z in profiel]
    for A, B in zip(Q[:-1], Q[1:]):
        for i in range(4):
            j = (i + 1) % 4
            h.vlak((A[i], A[j], B[j], B[i]), stof)
    if min(b - a, d - c) + 2 * profiel[-1][0] > 0.02:
        h.vlak(Q[-1], stof)


def schoorsteen(h, u, v, z0, z1, stof, kop=True):
    """gemetselde schoorsteen met een gezwenkte loden kap en een bol, zoals op de voorste nok"""
    (a, b), (c, d) = u, v
    h.doos(u, v, (z0, z1), stof)
    taps(h, u, v, [(0, z1 - 0.34), (0.05, z1 - 0.32), (0.05, z1 - 0.22), (0.0, z1 - 0.2)], NATUUR)
    taps(h, u, v, [(0, z1 - 0.1), (0.07, z1 - 0.05), (0.09, z1 + 0.03), (0, z1 + 0.05)], NATUUR)
    if not kop:
        h.doos((a + 0.12, b - 0.12), (c + 0.12, d - 0.12), (z1 + 0.04, z1 + 0.22), ("steen_rood", (0.8, 0.7, 0.66)))
        return
    m = min(b - a, d - c) / 2
    taps(
        h,
        u,
        v,
        [
            (0.02, z1 + 0.05),
            (0.03, z1 + 0.16),
            (-0.04, z1 + 0.3),
            (-0.13, z1 + 0.5),
            (-0.19, z1 + 0.72),
            (-0.21, z1 + 0.86),
            (-m + 0.05, z1 + 0.98),
        ],
        LOOD,
    )
    h.bol(((a + b) / 2, (c + d) / 2, z1 + 1.08), 0.13, LOOD, 12, 8)
    for q in (-1, 1):  # rookgaten in de kap
        x = (a + b) / 2 + q * 0.16
        h.vlak(
            (
                (x - 0.09, c + 0.09, z1 + 0.36),
                (x + 0.09, c + 0.09, z1 + 0.36),
                (x + 0.09, c + 0.155, z1 + 0.56),
                (x - 0.09, c + 0.155, z1 + 0.56),
            ),
            ZWART,
        )


def leeuw(h, u, v, kijk):
    """zittende stenen leeuw op een sokkel, opgebouwd uit bollen; kijk = richting van de kop"""
    s = ("beton", (1.30, 1.24, 1.08))
    taps(
        h,
        (u - 0.2, u + 0.2),
        (v - 0.3, v + 0.3),
        [(0.06, 0), (0.06, 0.12), (0.0, 0.16), (0.0, 0.62), (0.05, 0.66), (0.05, 0.74), (0.0, 0.76)],
        s,
    )
    ca, sa, z = math.cos(kijk), math.sin(kijk), 0.76
    p = lambda x, y, q: (u + x * ca - y * sa, v + x * sa + y * ca, z + q)
    b = lambda c, r, knik=0.0, n=12, m=8: h.bol(p(*c), r, s, n, m, kijk, knik)
    b((-0.13, 0, 0.15), (0.19, 0.135, 0.15))  # achterlijf
    b((-0.03, 0, 0.27), (0.13, 0.11, 0.25), -0.5)  # rug
    b((0.07, 0, 0.33), (0.115, 0.115, 0.21), -0.15)  # borst
    for k in (-1, 1):
        b((0.145, k * 0.072, 0.18), (0.042, 0.04, 0.19), 0.0, 9, 6)  # voorpoten met klauwen
        for t in (-0.026, 0, 0.026):
            b((0.215, k * 0.075 + t, 0.022), (0.045, 0.017, 0.026), 0.0, 7, 5)
        b((-0.05, k * 0.125, 0.12), (0.15, 0.055, 0.115), 0.55, 11, 7)  # bil en achterpoot
        for t in (-0.022, 0, 0.022):
            b((0.075, k * 0.145 + t, 0.02), (0.05, 0.016, 0.024), 0.0, 7, 5)
    # manen: twee kransen lokken om de kop, en ze lopen door over de borst
    for straal, x, n, r in ((0.115, 0.115, 11, 0.052), (0.155, 0.055, 13, 0.062), (0.12, 0.0, 9, 0.075)):
        for i in range(n):
            a = 2 * math.pi * (i + 0.5) / n
            b((x, straal * math.sin(a), 0.585 + straal * 1.1 * math.cos(a)), (0.045, r * 0.72, r), 0.0, 7, 5)
    for i, (y, q) in enumerate(
        ((0, 0.43), (-0.06, 0.40), (0.06, 0.40), (0, 0.33), (-0.045, 0.31), (0.045, 0.31), (0, 0.24))
    ):
        b((0.165 - 0.008 * i, y, q), (0.03, 0.034, 0.062), 0.0, 7, 5)
    b((0.10, 0, 0.585), (0.13, 0.115, 0.125))  # kop
    b((0.20, 0, 0.555), (0.075, 0.062, 0.052))  # snuit, neus en kin
    b((0.262, 0, 0.578), (0.022, 0.03, 0.017), 0.0, 8, 5)
    b((0.215, 0, 0.505), (0.05, 0.036, 0.022), 0.0, 8, 5)
    for k in (-1, 1):
        b((0.205, k * 0.048, 0.628), (0.032, 0.036, 0.016), 0.0, 7, 5)  # wenkbrauwen
        b((0.075, k * 0.105, 0.695), (0.02, 0.028, 0.034), 0.0, 7, 5)  # oren, bijna weg in de manen
    P = [(-0.31, 0.0, 0.03), (-0.34, 0.09, 0.03), (-0.26, 0.19, 0.03), (-0.1, 0.215, 0.03), (0.0, 0.21, 0.04)]
    for a, c in zip(P[:-1], P[1:]):  # staart om de poot heen, met een pluim
        h.buis(p(*a), p(*c), 0.02, s, 7)
    b((0.04, 0.205, 0.045), (0.055, 0.034, 0.034), 0.0, 8, 5)


def spiegel(P, c):
    """omtrek van een sierlijst: de rechterhelft van onder naar boven gegeven, links gespiegeld"""
    return [(c + x, z) for x, z in P] + [(c - x, z) for x, z in P[::-1] if x > 1e-6]


def ingang(h, w, s):
    """groene paneeldeur, bovenlicht met krullen en een lantaarn, en een omlijsting van natuursteen"""
    b, z0, zd, zb = 0.96, 0.33, 2.28, 3.12
    x0, x1 = s - b / 2, s + b / 2
    w.gaten.append(ring(s, z0, b, zb - z0))
    w.dag(ring(s, z0, b, zb - z0), 0, -0.16, NATUUR)
    w.vel([(x0, z0), (x1, z0), (x1, zd), (x0, zd)], -0.16, DEUR)
    for q, (y0, y1) in ((0, (0.52, 1.0)), (1, (1.12, 1.62)), (2, (1.74, 2.18))):  # panelen in de deur
        for k in (-1, 1):
            c = s + k * 0.225
            w.lat(
                [(c - 0.17, y0), (c + 0.17, y0), (c + 0.17, y1), (c - 0.17, y1)],
                0.03,
                -0.16,
                maal(DEUR, 1.25),
                dicht=True,
                dik=0.022,
            )
            w.kist((c - 0.10, c + 0.10), (y0 + 0.07, y1 - 0.07), (-0.16, -0.143), DEUR)
    w.kist((s - 0.02, s + 0.02), (1.30, 1.36), (-0.14, -0.06), GOUD)
    w.kist((x0, x1), (zd, zd + 0.09), (-0.16, -0.06), WIT, "lr")
    w.glas(s, zd + 0.09, b, zb - zd - 0.09, "recht", -0.15)
    w.lat(ring(s, zd + 0.09, b, zb - zd - 0.09), 0.05, -0.15, WIT, dicht=True, dik=0.05)
    m = zd + 0.09 + (zb - zd - 0.09) / 2
    for k in (-1, 1):  # krullen
        for q in (-1, 1):
            K = []
            for i in range(17):
                a = i * 0.36
                r = 0.135 - 0.0062 * i
                K.append((s + k * (0.30 - r * math.cos(a) * 0.9), m + q * (0.165 - r * math.sin(a) - 0.02)))
            w.lat(K, 0.02, -0.12, WIT, dik=0.02)
            w.lat(K[::-1], 0.02, -0.12, WIT, dik=0.02)
    c = w.p(s, 0, -0.02)[:2]  # lantaarn
    h.draai(
        c,
        [(0.05, m - 0.27), (0.13, m - 0.18), (0.13, m + 0.16), (0.05, m + 0.26)],
        ("verf", (0.95, 0.90, 0.68)),
        4,
        0,
        2 * math.pi,
        glad=False,
    )
    for i in range(4):
        a = i * math.pi / 2
        h.buis(
            (c[0] + 0.13 * math.cos(a), c[1] + 0.13 * math.sin(a), m - 0.18),
            (c[0] + 0.13 * math.cos(a), c[1] + 0.13 * math.sin(a), m + 0.16),
            0.012,
            WIT,
            5,
        )
    h.draai(c, [(0.15, m + 0.15), (0.05, m + 0.27), (0.02, m + 0.31)], WIT, 4, 0, 2 * math.pi, glad=False)
    # omlijsting: pilasters, hoofdgestel, kroonlijst
    for k in (-1, 1):
        c = s + k * (b / 2 + 0.17)
        w.kist((c - 0.17, c + 0.17), (0.33, zb + 0.02), (0, 0.10), NATUUR, "o")
        w.kist((c - 0.20, c + 0.20), (0.33, 0.62), (0, 0.13), NATUUR, "o")
        w.kist((c - 0.10, c + 0.10), (0.75, zb - 0.28), (0.10, 0.12), maal(NATUUR, 1.08))
        w.kist((c - 0.20, c + 0.20), (zb - 0.12, zb + 0.02), (0, 0.135), NATUUR)
    w.kist((s - 0.825, s + 0.825), (zb + 0.02, 3.41), (0, 0.09), NATUUR)
    w.kist((s - 0.88, s + 0.88), (3.41, 3.46), (0, 0.16), NATUUR)
    w.kist((s - 0.99, s + 0.99), (3.46, 3.58), (0, 0.27), NATUUR)
    h.vlak(
        [w.p(s - 0.99, 3.581, 0.27), w.p(s + 0.99, 3.581, 0.27), w.p(s + 0.9, 3.66, 0.0), w.p(s - 0.9, 3.66, 0.0)], LOOD
    )


def middenraam(h, w, s):
    """raam boven de deur, in een gebeeldhouwd kader met een kuif en gezwenkte voet"""
    P = [
        (0.12, 3.86),
        (0.34, 3.92),
        (0.50, 4.04),
        (0.74, 4.02),
        (0.82, 4.14),
        (0.80, 4.30),
        (0.68, 4.42),
        (0.66, 5.55),
        (0.74, 5.72),
        (0.74, 6.0),
        (0.66, 6.12),
        (0.52, 6.18),
        (0.40, 6.32),
        (0.20, 6.40),
        (0.10, 6.55),
        (0.0, 6.60),
    ]
    w.plaat(spiegel(P, s), 0, 0.08, CREME)
    b, z, hg = 0.98, 4.14, 1.86
    w.ruitjes(s, z, b, hg, "r4x6", KOZIJN, d=0.095)
    w.lat(ring(s, z - 0.05, b + 0.1, hg + 0.1), 0.05, 0.08, WIT, dicht=True, dik=0.05)
    w.kist((s - 0.66, s + 0.66), (z - 0.13, z - 0.05), (0.08, 0.17), CREME)
    # krullen en een schelp in de kuif, bladeren langs de zijkanten
    h.bol(w.p(s, 6.33, 0.09), (0.15, 0.06, 0.13), CREME, 12, 8)
    for k in (-1, 1):
        for x, y, r in ((0.27, 6.22, 0.09), (0.60, 5.88, 0.10), (0.66, 4.24, 0.11), (0.30, 4.02, 0.07)):
            K = [
                (
                    s + k * (x + (r - 0.011 * i * r / 0.1) * math.cos(0.5 * i)),
                    y + (r - 0.011 * i * r / 0.1) * math.sin(0.5 * i),
                )
                for i in range(13)
            ]
            w.lat(K if k < 0 else K[::-1], 0.022, 0.08, CREME, dik=0.025)
        for i in range(7):
            h.bol(w.p(s + k * 0.605, 4.55 + i * 0.16, 0.085), (0.045, 0.03, 0.085), CREME, 8, 5)


def voorhuis(h):
    w = Wand(h, (L, VOOR), (R, VOOR), (0, 6.9))
    s = lambda x: HART + x - L
    for x in (-4.13, -2.03, 2.03, 4.13):
        venster(w, s(x), 1.0, 1.16, 2.2, 0.44, steen=STEEN)
        venster(w, s(x), 4.05, 1.16, 2.05, 0.44, steen=STEEN)
        # kelderlicht in de plint
        w.kist((s(x) - 0.42, s(x) + 0.42), (0.12, 0.36), (0.03, 0.055), ZWART, "o")
        for i in range(5):
            w.kist(
                (s(x) - 0.36 + i * 0.18 - 0.012, s(x) - 0.36 + i * 0.18 + 0.012),
                (0.12, 0.36),
                (0.055, 0.075),
                maal(ZWART, 2.5),
                "ob",
            )
    ingang(h, w, s(0))
    middenraam(h, w, s(0))
    w.vul(STEEN)
    for a, b in ((0, s(-0.85)), (s(0.85), w.L)):
        w.kist((a, b), (0, 0.46), (0, 0.04), PLINT, "o")
    for k in (0.0, w.L - 0.3):  # hoeklisenen
        w.kist((k, k + 0.3), (0.46, 6.45), (0, 0.035), maal(STEEN, 1.03), "o")
    h.lijst([(L - 0.02, VOOR), (R + 0.02, VOOR)], goot(7.28), CREME)
    # stoep met leeuwen
    h.doos((HART - 1.15, HART + 1.15), (-15.2, VOOR), (0, 0.33), DORPEL, "oa")
    h.doos((HART - 1.15, HART + 1.15), (-15.55, -15.19), (0, 0.165), DORPEL, "oa")
    for k in (-1, 1):
        leeuw(h, HART + k * 1.42, -15.15, -math.pi / 2 - k * 0.12)
        h.doos(sorted((HART + k * 1.15, HART + k * 1.72)), (-15.55, VOOR), (0, 0.16), DORPEL, "oa")
    kappen(h)


NOK = [(-14.2, 7.3), (-10.85, 11.3), (-9.0, 9.1), (-7.2, 11.1), (-3.55, 7.3)]


def kappen(h):
    """twee kappen achter elkaar langs de weg, met topgevels aan de zijkanten en een plat stuk ertussen in het midden"""
    a, b = L + 0.3, R - 0.3
    V = [(-14.55, 6.88), *NOK[1:4], (-3.2, 6.93)]
    for (v0, z0), (v1, z1) in zip(V[:-1], V[1:]):
        kap(h, ((a, v0, z0), (b, v0, z0), (b, v1, z1), (a, v1, z1)), PAN)
    for v, z in (NOK[1], NOK[3]):
        h.nok((a, v, z), (b, v, z), LOOD, 0.2, 0.06)
    c, d, z = -3.2, 4.45, 11.08
    h.vlak(((c, -10.7, z), (d, -10.7, z), (d, -7.2, z), (c, -7.2, z)), PLAT)
    for u, om in ((c, 0), (d, 1)):
        P = ((u, -10.7, z), (u, -9.0, 9.1), (u, -7.2, z))
        h.vlak(P if om else P[::-1], PLAT)
    # rechterzijgevel
    w = Wand(h, (R, VOOR), (R, -3.55), (0, 7))
    s = lambda v: v - VOOR
    top = [(s(v), z) for v, z in NOK]
    venster(w, s(-10.8), 1.35, 1.25, 1.95, 0.42, steen=ZIJ)
    venster(w, s(-10.8), 4.2, 1.25, 2.05, 0.42, steen=ZIJ)
    venster(w, s(-10.6), 7.2, 1.15, 1.75, 0.0, "r4x4", steen=ZIJ)
    venster(w, s(-6.35), 7.2, 1.15, 1.75, 0.0, "r4x4", steen=ZIJ)
    venster(w, s(-7.05), 4.2, 1.05, 2.05, 0.0, steen=ZIJ)
    venster(w, s(-7.05), 1.35, 1.05, 1.95, 0.0, steen=ZIJ)
    w.vul(ZIJ, [(0, 0), (w.L, 0), (w.L, 7.3), *top[1:-1][::-1], (0, 7.3)])
    w.kist((0, s(-5.3)), (0, 0.46), (0, 0.04), PLINT, "o")
    geveltop(h, w, top, ZIJ)
    ankers(w, [(s(-12.6), 3.7), (s(-9.0), 3.7), (s(-12.6), 6.75), (s(-9.0), 6.75), (s(-5.6), 6.75)])
    # linkerzijgevel, met de hijsbalk en een dichtgezet raam
    q = Wand(h, (L, -4.77), (L, VOOR), (0, 7))
    t = lambda v: -4.77 - v
    top = [(t(v), z) for v, z in (*NOK[:-1], (-4.77, 8.55))][::-1]
    for z0, hg in ((1.35, 1.95), (4.2, 2.05)):
        venster(q, t(-12.5), z0, 1.1, hg, 0.42, steen=ZIJ)
        venster(q, t(-9.4), z0, 1.1, hg, 0.42, steen=ZIJ)
        venster(q, t(-6.4), z0, 1.0, hg, 0.0, steen=ZIJ)
    for v in (-12.0, -9.75):
        venster(q, t(v), 7.35, 0.62, 1.35, 0.0, "r2x4", steen=ZIJ)
    # zolderdeur onder de hijsbalk
    q.vel([(t(-10.35), 7.3), (t(-11.35), 7.3), (t(-11.35), 9.0), (t(-10.35), 9.0)][::-1], 0.02, LUIK)
    q.lat(ring(t(-10.85), 7.3, 1.0, 1.7), 0.06, 0.0, WIT, dicht=True, dik=0.05)
    h.balk((L - 0.95, -10.85, 9.62), (L + 0.1, -10.85, 9.62), 0.13, 0.17, LUIK)
    h.buis((L - 0.82, -10.85, 9.54), (L - 0.82, -10.85, 9.34), 0.02, ZWART, 6)
    venster(q, t(-7.1), 7.35, 1.15, 1.7, 0.0, "r4x4", steen=ZIJ)
    q.vul(ZIJ, [(0, 0), (q.L, 0), (q.L, 7.3), *top[1:-1][::-1], (0, 8.55)])
    q.kist((0, q.L), (0, 0.46), (0, 0.04), PLINT, "o")
    geveltop(h, q, top, ZIJ)
    ankers(q, [(t(-13.6), 3.7), (t(-10.95), 3.7), (t(-7.9), 3.7), (t(-13.6), 6.75), (t(-10.95), 6.75), (t(-7.9), 6.75)])
    # schouders waar de topgevel op de goot begint
    for u in (L, R):
        taps(
            h,
            sorted((u + (0.36 if u < 0 else -0.36), u + (-0.07 if u < 0 else 0.07))),
            (-14.62, -14.05),
            [(0, 6.76), (0, 7.45), (0.05, 7.48), (0.05, 7.62), (0, 7.66)],
            NATUUR,
        )
    schoorsteen(h, (L - 0.02, L + 0.88), (-11.16, -10.54), 9.8, 12.0, ZIJ)
    schoorsteen(h, (R - 0.88, R + 0.02), (-11.16, -10.54), 9.8, 12.0, ZIJ)
    for u in ((L - 0.02, L + 0.52), (R - 0.52, R + 0.02)):
        schoorsteen(h, u, (-7.45, -6.95), 9.8, 11.75, ZIJ, False)


def ankers(w, P):
    """smeedijzeren muurankers"""
    for s, z in P:
        w.kist((s - 0.02, s + 0.02), (z - 0.24, z + 0.24), (0, 0.035), ZWART)
        for q in (-1, 1):
            w.kist((s - 0.07, s + 0.07), (z + q * 0.2 - 0.016, z + q * 0.2 + 0.016), (0, 0.035), ZWART)


def toren(h, c, r):
    """halfronde traptoren in de hoek, met een koepeltje van groen koper"""
    h.draai(c, [(r, 0), (r, 5.2)], ZIJ, 36)
    h.draai(c, [(r + 0.04, 0), (r + 0.04, 0.46), (r, 0.48)], PLINT, 36)
    h.draai(
        c,
        [
            (r, 5.1),
            (r + 0.05, 5.13),
            (r + 0.06, 5.25),
            (r + 0.17, 5.36),
            (r + 0.18, 5.5),
            (r + 0.24, 5.56),
            (r + 0.24, 5.62),
            (r, 5.64),
        ],
        CREME,
        36,
    )
    kapje = [
        (r + 0.16, 5.62),
        (r + 0.12, 5.86),
        (r - 0.05, 6.18),
        (r - 0.42, 6.5),
        (r - 0.95, 6.74),
        (0.12, 6.86),
        (0.05, 7.05),
        (0.0, 7.06),
    ]
    h.draai(c, kapje, KOPER, 36)
    for i in range(12):  # felsnaden
        a = i * math.pi / 6
        for (r0, z0), (r1, z1) in zip(kapje[:5], kapje[1:6]):
            h.balk(
                (c[0] + r0 * math.cos(a), c[1] + r0 * math.sin(a), z0 + 0.01),
                (c[0] + r1 * math.cos(a), c[1] + r1 * math.sin(a), z1 + 0.01),
                0.03,
                0.04,
                maal(KOPER, 0.8),
                eind=False,
            )
    h.bol((*c, 7.12), 0.08, KOPER, 10, 6)
    for z, a in ((4.45, -0.55), (1.75, -0.55), (3.1, 0.12)):
        n = (math.cos(a), math.sin(a))
        t = (-n[1], n[0])
        p = lambda q: (c[0] + n[0] * (r - 0.01) + t[0] * q, c[1] + n[1] * (r - 0.01) + t[1] * q)
        w = Wand(h, p(-0.5), p(0.5))
        o = ring(0.5, z, 0.56, 0.7, "oog")
        w.glas(0.5, z, 0.56, 0.7, "oog", 0.012)
        w.lat(o[::-1], 0.08, -0.03, NATUUR, dicht=True, dik=0.09)
        w.kist((0.485, 0.515), (z, z + 0.7), (0.012, 0.03), WIT, "ob")
        w.kist((0.22, 0.78), (z + 0.335, z + 0.365), (0.012, 0.03), WIT, "lr")


def dakkapel(h, a, b, z0, z1, diep, stof=WIT, soort="r3x4"):
    """dakkapel met een gebogen fronton; a en b = de hoeken van de voorkant, diep = zover loopt hij het dak in"""
    w = Wand(h, a, b, (z0, z1))
    m, x = w.L / 2, 0.11
    w.vul(stof)
    w.ruitjes(m, z0 + 0.14, w.L - 2 * x, z1 - z0 - 0.26, soort, KOZIJN)
    for s in (0, w.L - 0.1):
        w.kist((s, s + 0.1), (z0, z1), (0, 0.03), stof, "o")
    w.kist((-0.06, w.L + 0.06), (z0, z0 + 0.09), (0, 0.10), stof)
    w.kist((-0.09, w.L + 0.09), (z1 - 0.03, z1 + 0.07), (-0.05, 0.12), stof)
    n, f = 12, 0.3
    B = [
        (m + (w.L / 2 + 0.09) * q, z1 + 0.07 + f * math.sqrt(max(0, 1 - q * q * 0.92)) - f * math.sqrt(0.08))
        for q in [1 - 2 * i / n for i in range(n + 1)]
    ]
    w.vel([(m - w.L / 2 - 0.09, z1 + 0.07), (m + w.L / 2 + 0.09, z1 + 0.07), *B[1:-1]], 0.04, stof)
    w.lat(B, 0.075, -0.02, stof, dik=0.14)
    for (s0, y0), (s1, y1) in zip(B[:-1], B[1:]):  # rond dakje naar achteren
        h.vlak((w.p(s0, y0, 0.12), w.p(s0, y0, -diep), w.p(s1, y1, -diep), w.p(s1, y1, 0.12)), LOOD)
    for s, om in ((0, 0), (w.L, 1)):
        P = (w.p(s, z0, 0), w.p(s, z1 + 0.05, -diep), w.p(s, z1 + 0.05, 0))
        h.vlak(P if om else P[::-1], stof)


def achterhuis(h):
    """het hoofdhuis achter de voorste kappen, uit 1922: hoge daken om een plat stuk, met een uitbouw aan elke kant"""
    pl = 10.16
    links = [
        (-6.85, 11.45),
        (-6.85, 5.76),
        (-7.98, 5.76),
        (-8.82, 4.92),
        (-8.82, 2.65),
        (-7.99, 1.81),
        (-5.49, 1.81),
        (-5.49, -4.77),
        (L, -4.77),
    ]
    rechts = [(6.85, -3.55), (6.85, 1.7), (8.0, 1.7), (8.0, 5.54), (8.45, 5.54), (8.45, 11.45)]
    W = [Wand(h, p, q, (0, 7.0)) for p, q in zip(links[:-1], links[1:])]
    for z0, hg, so in ((1.1, 2.1, "r4x6"), (4.25, 1.95, "r4x6")):
        for s in (1.3, 4.1):
            venster(W[0], s, z0, 1.15, hg, 0.0, so, steen=ZIJ)
        for w in W[2:5]:
            venster(
                w, w.L / 2, z0, min(1.35, w.L - 0.36), hg, 0.0, "r4x6" if w.L > 1.3 else "r3x6", steen=ZIJ, dorpel=True
            )
        venster(W[5], 1.25, z0, 1.0, hg, 0.0, so, steen=ZIJ)
        for s in ((1.2, 5.2) if z0 < 3 else (1.2, 3.2, 5.2)):
            venster(W[6], s, z0, 1.1, hg, 0.42 if z0 > 3 else 0.0, so, steen=ZIJ)
    # de ingang opzij, tussen witte pilasters
    w, s = W[6], 1.81 + 0.3 + 1.1
    w.vel([(s - 0.5, 0.3), (s + 0.5, 0.3), (s + 0.5, 2.45), (s - 0.5, 2.45)], 0.02, DEUR)
    for k in (-1, 1):
        w.kist((s + k * 0.24 - 0.17, s + k * 0.24 + 0.17), (0.5, 1.2), (0.02, 0.04), maal(DEUR, 1.3))
        w.kist((s + k * 0.24 - 0.17, s + k * 0.24 + 0.17), (1.35, 2.3), (0.02, 0.04), maal(DEUR, 1.3))
        w.kist((s + k * 0.72 - 0.17, s + k * 0.72 + 0.17), (0.3, 2.95), (0, 0.11), WIT, "o")
        w.kist((s + k * 0.72 - 0.2, s + k * 0.72 + 0.2), (2.83, 2.95), (0, 0.14), WIT)
    w.ruitjes(s, 2.5, 1.0, 0.4, "r4x1", KOZIJN, d=0.03)
    w.kist((s - 0.95, s + 0.95), (2.95, 3.22), (0, 0.13), WIT)
    w.kist((s - 1.05, s + 1.05), (3.22, 3.34), (0, 0.26), WIT)
    w.kist((s - 1.0, s + 1.0), (0, 0.3), (0, 0.9), DORPEL, "o")
    w.kist((s - 1.2, s + 1.2), (0, 0.15), (0, 1.25), DORPEL, "o")
    Q = [Wand(h, p, q, (0, 7.0)) for p, q in zip(rechts[:-1], rechts[1:])]
    for z0, hg in ((1.1, 2.1), (4.25, 1.95)):
        for s in (2.6, 4.3):
            venster(Q[0], s, z0, 1.0, hg, 0.0, steen=ZIJ)
        venster(Q[2], 1.92, z0, 1.5, hg, 0.44, steen=ZIJ)
    for q in (*W, *Q):
        if q in (Q[2], Q[4]):
            continue
        q.vul(ZIJ)
        q.kist((0, q.L), (0, 0.46), (0, 0.04), PLINT, "o")
    # dwarsgevel rechts, met een top
    w = Q[2]
    top = [(-0.0, 7.05), (1.92, 10.3), (3.84, 7.05)]
    venster(w, 1.92, 7.55, 0.8, 1.2, 0.0, "r3x4", steen=ZIJ)
    w.vul(ZIJ, [(0, 0), (w.L, 0), (w.L, 7.05), (1.92, 10.3), (0, 7.05)])
    w.kist((0, w.L), (0, 0.46), (0, 0.04), PLINT, "o")
    geveltop(h, w, top, ZIJ)
    erker(h, Q[4])
    # goten
    h.lijst(links, goot(7.2), CREME)
    h.lijst(rechts[:3], goot(7.2), CREME)
    h.lijst([(8.0, 5.54), *rechts[4:]], goot(7.2), CREME)
    # daken: links, met de uitbouw als tent erin
    e, z = 0.36, 6.72
    kap(
        h,
        (
            (-5.85, -4.77, z),
            (-5.85, 1.45, z),
            (-5.49, 1.81, 7.22),
            (-3.36, 3.8, pl),
            (-3.36, -5.6, pl),
            (-4.85, -4.9, 8.1),
        ),
        PAN,
    )
    punt = (-7.35, 3.79, 10.25)
    T = [(-5.13, 1.45, z), (-8.14, 1.45, z), (-9.18, 2.5, z), (-9.18, 5.07, z), (-8.13, 6.12, z), (-7.0, 6.12, z)]
    kap(h, (T[0], T[1], punt, (-3.36, 3.79, 10.25)), PAN)
    for p, q in zip(T[1:4], T[2:5]):
        kap(h, (p, q, punt), PAN)
    kap(h, (T[4], T[5], (-4.75, 4.1, 10.0), (-4.55, 3.79, 10.25), punt), PAN)
    for p in T[1:5]:
        h.nok(p, punt, LOOD, 0.1, 0.05)
    h.nok(punt, (-4.6, 3.79, 10.25), LOOD, 0.14, 0.05)
    h.draai(punt[:2], [(0.14, 10.2), (0.10, 10.36), (0.05, 10.42), (0.05, 10.5)], LOOD, 10)
    h.bol((*punt[:2], 10.6), 0.13, LOOD, 12, 8)
    # links achter en rechts, met de twee toppen aan de tuinkant
    kap(
        h,
        (
            (-7.21, 5.4, z),
            (-7.21, 11.4, z),
            (-4.55, 11.4, 10.5),
            (-4.55, 8.95, 10.5),
            (-4.78, 8.95, pl),
            (-4.78, 4.0, pl),
        ),
        PAN,
    )
    kap(
        h,
        (
            (7.21, -3.55, z),
            (7.21, 1.35, z),
            (6.85, 1.7, 7.22),
            (4.67, 3.6, pl),
            (4.67, -5.9, pl),
            (6.28, -4.4, 8.2),
            (6.85, -3.55, 7.15),
        ),
        PAN,
    )
    kap(h, ((8.0, 1.34, z), (6.4, 1.34, z), (4.62, 3.62, 10.3), (7.75, 3.62, 10.3)), PAN)
    kap(h, ((7.75, 3.62, 10.3), (6.0, 3.62, 10.3), (6.1, 3.7, pl), (7.75, 5.05, 7.9)), PAN)
    h.nok((4.6, 3.62, 10.3), (7.7, 3.62, 10.3), LOOD, 0.14, 0.05)
    kap(
        h,
        (
            (8.81, 5.54, z),
            (8.81, 11.4, z),
            (5.83, 11.4, 10.5),
            (5.83, 8.95, 10.5),
            (6.09, 8.95, pl),
            (6.09, 3.7, pl),
            (8.0, 5.2, 7.75),
        ),
        PAN,
    )
    kap(h, ((-4.55, 11.4, 10.5), (-4.55, 8.95, 10.5), (-4.32, 8.95, pl), (-2.2, 11.45, 7.03)), PAN)
    kap(h, ((5.83, 11.4, 10.5), (5.83, 8.95, 10.5), (5.57, 8.95, pl), (3.2, 11.45, 7.03)), PAN)
    kap(
        h,
        (
            (-2.0, 11.72, 6.7),
            (3.0, 11.72, 6.7),
            (3.2, 11.45, 7.03),
            (5.57, 8.95, pl),
            (-4.32, 8.95, pl),
            (-2.2, 11.45, 7.03),
        ),
        PAN,
    )
    for u in (-4.55, 5.83):
        h.nok((u, 8.95, 10.5), (u, 11.2, 10.5), LOOD, 0.14, 0.05)
    h.vlak(
        (
            (-4.78, 3.6, pl),
            (-3.36, 3.6, pl),
            (-3.36, -7.0, pl),
            (4.67, -7.0, pl),
            (4.67, 3.6, pl),
            (6.09, 3.6, pl),
            (6.09, 8.95, pl),
            (-4.78, 8.95, pl),
        ),
        PLAT,
    )
    # lichtkap op het plat, schoorstenen en dakkapellen
    taps(
        h,
        (-1.9, 1.4),
        (3.2, 5.9),
        [(0, pl), (0, pl + 0.3), (-0.2, pl + 0.36), (-1.2, pl + 0.75)],
        ("verf", (0.55, 0.62, 0.66)),
    )
    for u, v in ((-3.0, 0.3), (4.1, -1.6), (3.6, 7.6)):
        schoorsteen(h, (u - 0.4, u + 0.4), (v - 0.32, v + 0.32), pl - 0.3, 11.9, ZIJ, False)
    dakkapel(h, (-5.3, 0.4), (-5.3, -0.95), 7.4, 8.85, 1.0)
    dakkapel(h, (-5.3, -2.2), (-5.3, -3.55), 7.4, 8.85, 1.0)
    dakkapel(h, (6.66, -2.1), (6.66, -0.75), 7.4, 8.85, 1.0)
    dakkapel(h, (-6.6, 9.7), (-6.6, 8.35), 7.4, 8.85, 1.0)
    dakkapel(h, (8.2, 7.4), (8.2, 8.75), 7.4, 8.85, 1.0)
    dakkapel(h, (1.35, 11.1), (-0.35, 11.1), 7.5, 9.05, 1.2, soort="r4x4")
    tuinkant(h)


def erker(h, w):
    """houten erker van twee verdiepingen in de rechtermuur"""
    P = [(8.45, 6.2), (9.39, 7.12), (9.39, 9.0), (8.45, 9.93)]
    for a, b in zip(P[:-1], P[1:]):
        m = Wand(h, a, b, (0, 5.9))
        n = 2 if m.L > 1.5 else 1
        for z0, hg in ((0.95, 2.15), (3.75, 1.85)):
            for i in range(n):
                c, br = m.L * (i + 0.5) / n, m.L / n - 0.16
                m.ruitjes(c, z0, br, hg, "r3x5", KOZIJN)
        m.vul(WIT)
        for s in (0, m.L - 0.09):
            m.kist((s, s + 0.09), (0, 5.6), (0, 0.04), WIT, "o")
        for y in (0.82, 3.2, 3.62):
            m.kist((0, m.L), (y, y + 0.08), (0, 0.09), WIT)
        m.kist((0, m.L), (0, 0.4), (0, 0.05), PLINT, "o")
    h.lijst(P, goot(5.98, 0.7), CREME)
    h.vlak([(*p, 5.98) for p in (P[0], P[1], P[2], P[3])], LOOD)
    w.vul(ZIJ)
    for s in (0.33, w.L - 0.75):
        w.kist((s - 0.02, s + 0.02), (3.45, 3.95), (0, 0.035), ZWART)


def tuinkant(h):
    """achtergevel met twee toppen en over de hele breedte een veranda met een balkon erop"""
    w = Wand(h, (8.45, 11.45), (-6.85, 11.45), (0, 7.0))
    s = lambda u: 8.45 - u
    for u in (-4.55, 5.83):
        for z0, hg in ((0.45, 2.45), (4.05, 2.2)):
            venster(w, s(u) - 0.95, z0, 1.15, hg, 0.0, steen=ZIJ, dorpel=z0 > 1)
            venster(w, s(u) + 0.95, z0, 1.15, hg, 0.0, steen=ZIJ, dorpel=z0 > 1)
        o = ring(s(u), 8.0, 0.75, 1.0, "oog")
        w.glas(s(u), 8.0, 0.75, 1.0, "oog", 0.012)
        w.lat(o[::-1], 0.1, 0, NATUUR, dicht=True, dik=0.06)
    for u in (-0.9, 0.5, 1.9):
        venster(w, s(u), 0.45, 1.1, 2.45, 0.0, steen=ZIJ, dorpel=False)
        venster(w, s(u), 4.05, 1.1, 2.2, 0.0, steen=ZIJ)
    rand = [
        (0, 0),
        (w.L, 0),
        (w.L, 7.05),
        (s(-4.55), 10.5),
        (s(-2.2), 7.03),
        (s(3.2), 7.03),
        (s(5.83), 10.5),
        (0, 7.05),
    ]
    w.vul(ZIJ, rand)
    geveltop(h, w, rand[:1] and [(0, 7.05), (s(5.83), 10.5), (s(3.2), 7.03)], ZIJ)
    geveltop(h, w, [(s(-2.2), 7.03), (s(-4.55), 10.5), (w.L, 7.05)], ZIJ)
    h.lijst([(3.1, 11.45), (-2.1, 11.45)], goot(7.2), CREME)
    for u in (-4.55, 5.83):
        schoorsteen(h, (u - 0.36, u + 0.36), (11.0, 11.52), 9.9, 11.45, ZIJ, False)
    # veranda
    a, b, v0, v1 = -6.8, 8.4, 11.45, 16.0
    h.doos((a - 0.1, b + 0.1), (v0, v1 + 0.15), (0, 0.3), DORPEL, "ov")
    for i in range(2):
        h.doos((-1.8, 3.4), (v1 + 0.15, v1 + 0.15 + 0.33 * (2 - i)), (0, 0.1 * (i + 1)), DORPEL, "ov")
    h.doos((a, b), (v0, v1), (2.95, 3.1), WIT, "vb")
    h.lijst(
        [(b, v0), (b, v1), (a, v1), (a, v0)],
        [(0, 3.05), (0.05, 3.08), (0.05, 3.16), (0.14, 3.22), (0.16, 3.33), (0, 3.36)],
        WIT,
    )
    h.vlak(((a, v0, 3.35), (b, v0, 3.35), (b, v1, 3.35), (a, v1, 3.35)), LOOD)
    n = 6
    for i in range(n + 1):
        u = a + 0.25 + (b - a - 0.5) * i / n
        h.draai(
            (u, v1 - 0.25),
            [
                (0.2, 0.3),
                (0.2, 0.42),
                (0.15, 0.46),
                (0.145, 1.4),
                (0.115, 2.72),
                (0.15, 2.76),
                (0.15, 2.8),
                (0.2, 2.86),
                (0.2, 2.95),
            ],
            WIT,
            14,
        )
    for p, q in (
        ((b - 0.05, v0), (b - 0.05, v1 - 0.05)),
        ((b - 0.05, v1 - 0.05), (a + 0.05, v1 - 0.05)),
        ((a + 0.05, v1 - 0.05), (a + 0.05, v0)),
    ):
        m = Wand(h, p, q)  # wit hek op het balkon
        m.kist((0, m.L), (4.08, 4.17), (-0.05, 0.05), WIT)
        m.kist((0, m.L), (3.45, 3.51), (-0.03, 0.03), WIT)
        k = max(1, round(m.L / 2.5))
        for i in range(k + 1):
            x = min(max(m.L * i / k, 0.07), m.L - 0.07)
            m.h.doos(*[(q_ - 0.07, q_ + 0.07) for q_ in m.p(x, 0)[:2]], (3.35, 4.24), WIT)
        for i in range(round(m.L / 0.16)):
            x = 0.08 + i * 0.16
            c = m.p(x, 0)
            h.doos((c[0] - 0.016, c[0] + 0.016), (c[1] - 0.016, c[1] + 0.016), (3.5, 4.09), WIT, "ob")
    for u, om in ((b - 0.2, 1), (a + 0.2, 0)):  # windschermen
        m = Wand(h, (u, v0), (u, 13.6)) if om else Wand(h, (u, 13.6), (u, v0))
        for d, w_ in ((0.02, m), (0.02, Wand(h, m.p(m.L, 0)[:2], m.p(0, 0)[:2]))):
            w_.ruitjes(m.L / 2, 0.9, m.L - 0.1, 1.95, "r4x3", KOZIJN, d=d)
            w_.vel([(0, 0.3), (m.L, 0.3), (m.L, 0.9), (0, 0.9)], d, WIT)
            w_.vel([(0, 2.85), (m.L, 2.85), (m.L, 2.96), (0, 2.96)], d, WIT)


def bouw(nr=1):
    h = Huis(nr, MIDDEN, LANGS)
    voorhuis(h)
    achterhuis(h)
    toren(h, (6.8, -3.85), 1.5)
    return h


# ---------- koetshuis ----------
KOETS, KLANGS = (711.27, 233.76), (0.9659, -0.2588)


def poort(w, c, z, b, hg, deuren=2):
    """boogpoort met donkergroene deuren van planken"""
    r = ring(c, z, b, hg, "rond", 14)
    w.gaten.append(r)
    w.dag(r, 0, -0.22, KSTEEN)
    w.vel(r, -0.22, LUIK)
    w.lat(r[1:][::-1] if False else r[1:], -0.2, 0.0, maal(KSTEEN, 1.12), dik=0.02)
    for i in range(1, round(b / 0.16)):
        x = c - b / 2 + i * 0.16
        y = z + hg - b / 2 + math.sqrt(max(0, (b / 2) ** 2 - (x - c) ** 2))
        w.kist((x - 0.006, x + 0.006), (z, y - 0.02), (-0.22, -0.212), maal(LUIK, 0.4), "ob")
    for i in range(deuren):
        x0, x1 = c - b / 2 + b * i / deuren + 0.03, c - b / 2 + b * (i + 1) / deuren - 0.03
        for y in (z + 0.3, z + hg - b / 2 - 0.1):
            w.kist((x0, x1), (y, y + 0.13), (-0.22, -0.18), LUIK, "lr")


KSTEEN = ("steen_rood", (0.86, 0.80, 0.76))


def kvenster(w, c, z, b, hg, luik=0.0, soort="r3x4"):
    venster(w, c, z, b, hg, luik, soort, steen=KSTEEN)


def koetshuis(nr=2):
    """een lange vleugel evenwijdig aan de weg en een korte naar voren, met de grote poort in de hoek"""
    h = Huis(nr, KOETS, KLANGS)
    z, nok = 3.95, 8.2
    # lange vleugel: rechts een schild met schuine hoeken
    P = [(-1.8, 0.0), (11.55, 0.0), (12.5, 0.95), (12.5, 6.9), (11.6, 8.2), (-11.0, 8.2), (-11.0, 0.0)]
    W = [Wand(h, p, q, (0, z)) for p, q in zip(P[:-1], P[1:])]
    w = W[0]
    poort(w, 2.15, 0.02, 2.9, 3.35)
    for x in (5.6, 8.2, 10.9):
        kvenster(w, x, 1.0, 1.05, 1.75, 0.5)
    kvenster(W[2], 1.5, 1.0, 1.05, 1.75, 0.5)
    kvenster(W[2], 4.4, 1.0, 1.05, 1.75, 0.5)
    for x in (2.6, 5.4, 10.8, 14.2, 17.4, 20.4):
        kvenster(W[4], x, 1.1, 1.0, 1.55)
    poort(W[4], 8.1, 0.02, 2.2, 2.75)
    # voorvleugel met een topgevel naar de weg
    a, b, v0, n = -10.8, -1.8, -9.5, -5.66 - 0.64
    n = (a + b) / 2
    voor = Wand(h, (a, v0), (b, v0), (0, z))
    m = voor.L / 2
    poort(voor, m - 2.35, 0.02, 1.25, 2.65, 1)
    voor.raam(m + 0.1, 2.05, 1.3, 0.65, WIT, "rond", 0.12, KSTEEN, [("v", 0.33, 0, 0.92), ("v", 0.67, 0, 0.92)])
    kvenster(voor, m + 2.55, 1.0, 1.05, 1.75, 0.5)
    kvenster(voor, m, 4.55, 1.0, 1.55, 0.44)
    top = [(0, z + 0.05), (m, 7.72), (voor.L, z + 0.05)]
    voor.vul(KSTEEN, [(0, 0), (voor.L, 0), (voor.L, z + 0.05), (m, 7.72), (0, z + 0.05)])
    voor.kist((0, voor.L), (0, 0.4), (0, 0.035), PLINT, "o")
    geveltop(h, voor, top, KSTEEN)
    re, li = Wand(h, (b, v0), (b, 0.0), (0, z)), Wand(h, (a, 8.2), (a, v0), (0, z))
    for x in (1.7, 4.3, 7.0):
        kvenster(re, x, 1.0, 1.05, 1.75, 0.5)
    for x in (2.2, 5.6, 9.6, 12.4, 15.6):
        kvenster(li, x, 1.0, 1.05, 1.6)
    li.vul(KSTEEN, [(0, 0), (li.L, 0), (li.L, z), (8.2, z), (4.1, nok), (0, z)])
    geveltop(h, li, [(0, z + 0.05), (4.1, nok - 0.05), (8.2, z + 0.05)], KSTEEN)
    for q in (*W, re, li):
        if q is not li:
            q.vul(KSTEEN)
        if q is not w:
            q.kist((0, q.L), (0, 0.4), (0, 0.035), PLINT, "o")
    h.lijst(P[:6], goot(z + 0.2, 0.8), WIT)
    h.lijst([(b, v0 + 0.05), (b, 0.0)], goot(z + 0.2, 0.8), WIT)
    # daken
    e, y = 0.3, z - 0.22
    k = (nok - y) / 4.4
    A, B = (-10.7, 4.1, nok), (8.9, 4.1, nok)
    kap(h, ((-10.7, 8.5, y), (11.75, 8.5, y), (12.0, 8.1, y + 0.4 * k), B, A), PAN)
    kap(h, ((-1.5, -0.3, y), (11.7, -0.3, y), (12.0, 0.1, y + 0.4 * k), B, (-6.3, 4.1, nok), (-6.3, 3.35, 7.45)), PAN)
    kap(h, ((-10.7, 4.1, nok), (-6.3, 4.1, nok), (-6.3, 3.35, 7.45), (-10.5, -0.3, y)), PAN)
    kap(h, ((12.8, 0.85, y), (12.8, 7.0, y), (12.0, 8.1, y + 0.4 * k), B, (12.0, 0.1, y + 0.4 * k)), PAN)
    kap(h, ((11.7, -0.3, y), (12.8, 0.85, y), (12.0, 0.1, y + 0.4 * k)), PAN)
    kap(h, ((11.75, 8.5, y), (12.8, 7.0, y), (12.0, 8.1, y + 0.4 * k)), PAN)
    kn = (7.7 - y) / (m + 0.3)
    kap(h, ((a - 0.3, v0 + 0.3, y), (n, v0 + 0.3, 7.7), (n, 3.6, 7.7), (a - 0.3, -0.3, y)), PAN)
    kap(h, ((b + 0.3, v0 + 0.3, y), (n, v0 + 0.3, 7.7), (n, 3.6, 7.7), (b + 0.3, -0.3, y)), PAN)
    h.nok(A, B, LOOD, 0.16, 0.05)
    h.nok((n, v0 + 0.3, 7.7), (n, 3.6, 7.7), LOOD, 0.16, 0.05)
    for p in ((12.0, 0.1, y + 0.4 * k), (12.0, 8.1, y + 0.4 * k)):
        h.nok(p, B, LOOD, 0.1, 0.05)
    for p, q in (((3.4, 0.55), (4.6, 0.55)), ((8.0, 0.55), (9.2, 0.55))):
        dakkapel(h, p, q, 4.75, 6.05, 1.3, soort="r3x3")
    dakkapel(h, (b - 0.85, -5.6), (b - 0.85, -4.4), 4.75, 6.05, 1.3, soort="r3x3")
    for u, v in ((9.0, 4.1), (-1.0, 4.1), (-9.9, 4.1)):
        schoorsteen(h, (u - 0.38, u + 0.38), (v - 0.3, v + 0.3), 7.2, 9.3, KSTEEN, False)
        h.doos((u - 0.46, u + 0.46), (v - 0.38, v + 0.38), (9.62, 9.7), NATUUR, "")
        for i in (-1, 1):
            for j in (-1, 1):
                h.doos(
                    (u + i * 0.32 - 0.06, u + i * 0.32 + 0.06),
                    (v + j * 0.24 - 0.06, v + j * 0.24 + 0.06),
                    (9.34, 9.62),
                    NATUUR,
                    "ob",
                )
    return h
