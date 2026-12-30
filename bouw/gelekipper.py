"""Grote gele silagekipper op twee assen, voor de maïs en het gras. Maten naar een echte silagekipper van een fabrikant uit de
buurt: 9 meter lang, 2,55 breed en met de verhoogde bak 4 meter hoog, het hoogste dat op de weg mag. Zonder naam, logo en kenteken.

python bouw/gelekipper.py          maakt public/data/gelekipper.bin en gelekipper.json

x = vooruit, y = links, z = omhoog, meters. Midden tussen de twee assen staat op x = 0. Zelfde delen en scharnieren als de
kipper in trekker.py, zodat src/kipper.js ze ook kan bewegen. lak = geel, lak2 = rood.
"""

from trekker import blok, licht, omwenteling, pijp
from voertuig import *

RK, BK, YK = 0.75, 0.34, 0.975  # wiel: straal, halve breedte, plek opzij
AS = 0.91  # de assen liggen zover voor en achter het midden
DISSEL = 6.19  # oog van de dissel
X0, X1, Y1 = -2.72, 4.62, 1.275  # bak: achter, voor (onderaan), halve breedte
Z0, Z1, Z2 = 1.62, 3.62, 4.00  # vloer, onderkant van de bovenrand, bovenkant
SCHUIN = 0.60  # zoveel steekt de voorwand bovenaan verder naar voren
KIEP = [-2.42, 1.44]  # hierom draait de bak
KLEP = [X0 + 0.02, Z2 - 0.04]  # en hieraan hangt de klep
D = "kipper"
# de zijwand van onder naar boven: onderin loopt hij taps toe, daarboven staat hij bijna recht
ZIJ = [(0.98, Z0 - 0.10), (1.075, Z0 + 0.12), (1.165, Z0 + 0.62), (1.195, Z0 + 1.20), (1.205, Z1)]


def neus(z):
    """zo ver naar voren staat de voorwand op deze hoogte"""
    return X1 + SCHUIN * (np.asarray(z, float) - Z0) / (Z2 - Z0)


def vlakje(M, deel, P, mat, ao=1.0, dubbel=False, spiegel=False, naar_=None):
    """vierhoek met een eigen richting; naar_ = een punt aan de kant waar hij heen kijkt"""
    P = np.array(P, float)
    n = np.cross(P[1] - P[0], P[2] - P[0])
    n /= np.linalg.norm(n)
    T = np.array([(0, 1, 2), (0, 2, 3)])
    if naar_ is not None and n @ (np.array(naar_, float) - P.mean(0)) < 0:
        n, T = -n, T[:, ::-1]
    doe = M.spiegel if spiegel else M.bij
    doe(deel, P, T, np.tile(n, (4, 1)), mat, ao=ao)
    if dubbel:
        doe(deel, P - n * 0.004, T[:, ::-1], np.tile(-n, (4, 1)), mat, ao=np.asarray(ao) * 0.7)


def balk(M, deel, a, b, breed, dik, mat, spiegel=False, kant=(0, 1, 0)):
    """rechte koker van a naar b; kant = de richting van de breedte"""
    a, b, k = (np.array(v, float) for v in (a, b, kant))
    u = (b - a) / np.linalg.norm(b - a)
    k = k - u * (k @ u)
    k /= np.linalg.norm(k)
    w = np.cross(u, k)
    H = [k * breed / 2 * s + w * dik / 2 * t for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    m = (a + b) / 2
    for i in range(4):
        p, q = H[i], H[(i + 1) % 4]
        c = (p + q) / 2
        vlakje(
            M,
            deel,
            [a + p, a + q, b + q, b + p],
            mat,
            0.72 + 0.28 * max(c[2] / (abs(c).max() + 1e-9), 0),
            False,
            spiegel,
            m + c * 9,
        )
    for e, s in ((a, -1), (b, 1)):
        vlakje(M, deel, [e + h for h in H], mat, 0.8, False, spiegel, e + u * s)


def bak(M):
    # vloer, met de dwarsliggers eronder
    y0 = ZIJ[0][0]
    blok(M, "bak", (X0, -y0, Z0 - 0.10), (X1, y0, Z0 - 0.04), "lak")
    blok(M, "bak", (X0 + 0.03, -1.06, Z0 - 0.005), (X1 - 0.02, 1.06, Z0), "metaal")
    for x in np.linspace(X0 + 0.5, X1 - 0.3, 7):
        blok(M, "bak", (x, -y0 + 0.02, Z0 - 0.17), (x + 0.08, y0 - 0.02, Z0 - 0.10), "lak")
    blok(M, "bak", (X0, 0.40, Z0 - 0.21), (X1 - 0.1, 0.54, Z0 - 0.10), "lak", True)
    # gladde zijwanden: per baan een vouw, buitenkant geel en binnenkant kaal gereden staal
    x = np.array([X0, X0 + 0.05, X0 + 0.45, -0.6, 1.2, 2.6, 4.0, 9])
    for (ya, za), (yb, zb) in zip(ZIJ[:-1], ZIJ[1:]):
        for a, b in zip(x[:-1], x[1:]):
            pa, pb, qa, qb = min(a, neus(za)), min(b, neus(za)), min(a, neus(zb)), min(b, neus(zb))
            tint = 0.80 + 0.20 * (zb - Z0) / (Z1 - Z0)
            P = [(pa, ya, za), (pb, ya, za), (qb, yb, zb), (qa, yb, zb)]
            vlakje(M, "bak", P, "lak", tint, False, True, (0, 9, 2))
            P = [(u, y - 0.03, z) for u, y, z in P]
            vlakje(M, "bak", P, "metaal", 0.75, False, True, (0, 0, 2.4))
    # de zware bovenrand, als een doos die buiten de wand uitsteekt, en de koker onderlangs
    voor0, voor1 = float(neus(Z1)), float(neus(Z2))
    for y, s in ((Y1, 9), (1.17, 0)):
        P = [(X0, y, Z1), (voor0, y, Z1), (voor1, y, Z2), (X0, y, Z2)]
        vlakje(M, "bak", P, "lak", 1.0 if s else 0.8, False, True, (0, s, 3.4))
    vlakje(
        M,
        "bak",
        [(X0, 1.17, Z2), (voor1, 1.17, Z2), (voor1, Y1, Z2), (X0, Y1, Z2)],
        "lak",
        1.0,
        False,
        True,
        (0, 1.2, 9),
    )
    vlakje(
        M,
        "bak",
        [(X0, 1.19, Z1), (voor0, 1.19, Z1), (voor0, Y1, Z1), (X0, Y1, Z1)],
        "lak",
        0.4,
        False,
        True,
        (0, 1.2, 0),
    )
    balk(M, "bak", (X0, 1.03, Z0 - 0.05), (X1 + 0.02, 1.03, Z0 - 0.05), 0.10, 0.11, "lak", True)
    # een schuine staander halverwege, evenwijdig aan de voorwand
    for (ya, za), (yb, zb) in zip(ZIJ[:-1], ZIJ[1:]):
        f = lambda z: 1.92 + SCHUIN * 0.78 * (z - Z0) / (Z1 - Z0)
        balk(
            M, "bak", (f(za), ya + 0.035, za - 0.01), (f(zb), yb + 0.035, zb + 0.01), 0.25, 0.09, "lak", True, (1, 0, 0)
        )
    # achterstijl, dichte flens met bouten
    balk(M, "bak", (X0 + 0.10, 1.20, Z0 - 0.08), (X0 + 0.10, 1.20, Z1), 0.20, 0.15, "lak", True, (1, 0, 0))
    for z in np.linspace(Z0 + 0.1, Z1 - 0.1, 8):
        pijp(M, "bak", [(X0 + 0.06, 1.272, z), (X0 + 0.06, 1.288, z)], 0.013, "metaal", 6, True)
    voorwand(M)
    # cilinders voor de klep, bovenaan opzij, met hun slangen
    blok(M, "bak", (X0 + 0.95, 1.27, Z1 + 0.04), (X0 + 1.15, 1.33, Z1 + 0.20), "lak", True)
    pijp(M, "bak", [(X0 + 1.08, 1.33, Z1 + 0.12), (X0 + 0.42, 1.33, Z1 + 0.15)], 0.038, "lak", 9, True)
    pijp(M, "bak", [(X0 + 0.42, 1.33, Z1 + 0.15), (X0 + 0.14, 1.33, Z1 + 0.16)], 0.020, "chroom", 8, True)
    P = [
        (X0 + 1.02, 1.33, Z1 + 0.09),
        (X0 + 0.95, 1.30, Z1 - 0.05),
        (X0 + 0.55, 1.255, Z1 - 0.10),
        (X0 + 0.32, 1.27, Z1 - 0.18),
    ]
    pijp(M, "bak", kromme(P + [(X0 + 0.30, 1.275, 2.7), (X0 + 0.30, 1.18, Z0 + 0.05)], 4), 0.011, "rubber", 5, True)


def voorwand(M):
    """schuin naar voren, onderin dicht en daarboven een groot kijkrooster, met een ladder ervoor"""
    laag, hoog = Z0 + 0.62, Z2 - 0.17
    y = lambda z: np.interp(z, [p[1] for p in ZIJ], [p[0] for p in ZIJ])
    P = [Z0 - 0.10, Z0 + 0.12, Z0 + 0.40, laag]
    for a, b in zip(P[:-1], P[1:]):
        V = [(neus(a), -y(a), a), (neus(a), y(a), a), (neus(b), y(b), b), (neus(b), -y(b), b)]
        vlakje(M, "bak", V, "lak", 0.86, True, False, (9, 0, a))
    # rooster: rijen langwerpige gaten, om en om verschoven
    rijen, vak = 15, 0.150
    h = (hoog - laag) / rijen
    for r in range(rijen):
        a, b = laag + r * h, laag + (r + 1) * h
        m = a + h * 0.42
        w = 1.02
        V = [(neus(a), -w, a), (neus(a), w, a), (neus(m), w, m), (neus(m), -w, m)]
        vlakje(M, "bak", V, "lak", 0.95, True, False, (9, 0, a))
        for q in np.arange(-w + (r % 2) * vak / 2, w, vak):
            q0, q1 = q, min(q + 0.045, w)
            V = [(neus(m), q0, m), (neus(m), q1, m), (neus(b), q1, b), (neus(b), q0, b)]
            vlakje(M, "bak", V, "lak", 0.9, True, False, (9, 0, a))
    # dichte stroken naast het rooster en de rand erboven
    for s in (1, -1):
        for a, b in ((laag, (laag + hoog) / 2), ((laag + hoog) / 2, hoog)):
            V = [
                (neus(a), s * 1.0, a),
                (neus(a), s * (y(a) + 0.01), a),
                (neus(b), s * (y(b) + 0.01), b),
                (neus(b), s * 1.0, b),
            ]
            vlakje(M, "bak", V, "lak", 0.92, True, False, (9, 0, a))
    V = [(neus(hoog), -Y1, hoog), (neus(hoog), Y1, hoog), (neus(Z2), Y1, Z2), (neus(Z2), -Y1, Z2)]
    vlakje(M, "bak", V, "lak", 1.0, True, False, (9, 0, hoog))
    balk(M, "bak", (neus(laag) + 0.04, -1.19, laag), (neus(laag) + 0.04, 1.19, laag), 0.10, 0.08, "lak", kant=(0, 0, 1))
    balk(
        M, "bak", (neus(Z2) - 0.03, -Y1, Z2 - 0.03), (neus(Z2) - 0.03, Y1, Z2 - 0.03), 0.07, 0.10, "lak", kant=(0, 0, 1)
    )
    for q in (-0.62, 0.62):
        balk(M, "bak", (neus(laag) + 0.02, q, laag), (neus(hoog) + 0.02, q, hoog), 0.05, 0.04, "lak")
    # ladder
    for q in (-0.20, 0.20):
        balk(M, "bak", (neus(Z0) + 0.13, q, Z0 + 0.02), (neus(Z2) + 0.13, q, Z2 - 0.06), 0.035, 0.045, "lak")
        for z in (Z0 + 0.66, Z2 - 0.12):
            balk(M, "bak", (neus(z), q, z), (neus(z) + 0.13, q, z), 0.03, 0.03, "lak")
    for z in np.arange(Z0 + 0.14, Z2 - 0.1, 0.28):
        pijp(M, "bak", [(neus(z) + 0.13, -0.20, z), (neus(z) + 0.13, 0.20, z)], 0.014, "lak", 6)


def klep(M):
    """één grote klep met twee vouwen, die bovenaan scharniert"""
    d = X0 - 0.03
    z0, z1 = Z0 - 0.10, Z2 - 0.03
    V = [(-1.27, 0.0), (-1.05, 0.0), (-0.36, -0.09), (0.36, -0.09), (1.05, 0.0), (1.27, 0.0)]
    for (ya, da), (yb, db) in zip(V[:-1], V[1:]):
        P = [(d + da, ya, z0), (d + db, yb, z0), (d + db, yb, z1), (d + da, ya, z1)]
        vlakje(M, "klep", P, "lak", 0.97, False, False, (-9, 0, 2.5))
        P = [(X0 - 0.005, ya, z0), (X0 - 0.005, yb, z0), (X0 - 0.005, yb, z1), (X0 - 0.005, ya, z1)]
        vlakje(M, "klep", P, "metaal", 0.6, False, False, (9, 0, 2.5))
    for z in (z0, z1 - 0.10):
        blok(M, "klep", (d - 0.105, -1.275, z), (X0, 1.275, z + 0.10), "lak")
    blok(M, "klep", (d - 0.02, 1.20, z0), (X0, 1.285, z1), "lak", True)
    # draaipunt, graanschuif en de borden met schuine strepen
    blok(M, "klep", (X0 - 0.02, 1.285, Z2 - 0.22), (X0 + 0.22, 1.315, Z2 - 0.02), "lak", True)
    blok(M, "klep", (d - 0.115, -0.26, Z0 + 0.02), (d - 0.09, 0.26, Z0 + 0.30), "metaal")
    blok(M, "klep", (d - 0.150, -0.03, Z0 + 0.10), (d - 0.11, 0.03, Z0 + 0.46), "lak2")
    for y0 in (1.03,):
        for i in range(5):
            blok(
                M,
                "klep",
                (d - 0.045, y0, Z0 + 0.42 + i * 0.084),
                (d - 0.022, y0 + 0.24, Z0 + 0.504 + i * 0.084),
                "remklauw" if i % 2 else "wit",
                True,
            )


def onderstel(M):
    """rood kokerchassis met geveerde dissel, steunpoot, gereedschapskist, pendeltandem en stootbalk"""
    blok(M, D, (X0 + 0.30, 0.42, 1.08), (3.95, 0.58, 1.38), "lak2", True)
    for x in (X0 + 0.30, -1.55, -0.12, 1.45, 2.7, 3.75):
        blok(M, D, (x, -0.42, 1.12), (x + 0.14, 0.42, 1.34), "lak2")
    # kiepscharnier achteraan
    blok(M, D, (KIEP[0] - 0.12, 0.36, 1.30), (KIEP[0] + 0.12, 0.64, 1.50), "lak2", True)
    pijp(M, D, [(KIEP[0], -0.78, KIEP[1]), (KIEP[0], 0.78, KIEP[1])], 0.045, "metaal", 10)
    # dissel: twee zware balken die naar het oog lopen, met een veerblok en een plaat erop
    balk(M, D, (4.00, 0.40, 1.16), (DISSEL - 0.55, 0.13, 0.80), 0.13, 0.24, "lak2", True)
    blok(M, D, (3.70, -0.62, 0.94), (4.12, 0.62, 1.38), "lak2")
    vlakje(
        M,
        D,
        [(4.05, -0.40, 1.27), (4.05, 0.40, 1.27), (5.55, 0.15, 0.93), (5.55, -0.15, 0.93)],
        "lak2",
        0.95,
        True,
        False,
        (4, 0, 9),
    )
    pijp(M, D, [(4.00, 0.0, 1.05), (4.75, 0.0, 0.88)], 0.075, "kunststof", 10)
    blok(M, D, (DISSEL - 0.62, -0.18, 0.66), (DISSEL - 0.36, 0.18, 0.92), "lak2")
    pijp(M, D, [(DISSEL - 0.40, 0, 0.72), (DISSEL - 0.06, 0, 0.66)], 0.055, "metaal", 9)
    a = np.linspace(0, 2 * np.pi, 15)
    pijp(M, D, [(DISSEL + 0.055 * np.cos(q), 0.055 * np.sin(q), 0.64) for q in a], 0.026, "metaal", 7)
    # slangensteun met slangen naar de trekker
    balk(M, D, (4.65, 0.0, 1.10), (5.25, 0.0, 1.42), 0.34, 0.03, "lak2")
    for i in range(5):
        y = -0.16 + i * 0.08
        P = [(3.9, y, 1.42), (4.6, y, 1.22), (5.2, y, 1.50), (5.8, y * 0.8, 1.10), (DISSEL + 0.05, y * 0.7, 1.12)]
        pijp(M, D, kromme(P, 4), 0.013, "rubber", 5)
        pijp(
            M,
            D,
            [(DISSEL + 0.03, y * 0.7, 1.12), (DISSEL + 0.12, y * 0.7, 1.13)],
            0.02,
            "remklauw" if i % 2 else "metaal",
            6,
        )
    # hydraulische steunpoot, opgetrokken
    balk(M, D, (4.30, 0.0, 0.94), (4.02, 0.0, 0.50), 0.16, 0.16, "lak2")
    blok(M, D, (3.86, -0.17, 0.44), (4.18, 0.17, 0.49), "lak2")
    # gereedschapskist links en oliebak rechts, met een bord met strepen ervoor
    blok(M, D, (2.45, 0.68, 0.86), (3.22, 1.22, 1.40), "lak2")
    blok(M, D, (2.75, 1.22, 1.12), (2.92, 1.235, 1.17), "metaal")
    blok(M, D, (2.55, -1.14, 0.92), (3.05, -0.68, 1.36), "lak2")
    for i in range(4):
        blok(M, D, (3.80, 0.68, 0.86 + i * 0.09), (3.83, 0.90, 0.95 + i * 0.09), "remklauw" if i % 2 else "wit", True)
    # pendeltandem: aan elke kant een zware wip om een as in het midden
    pijp(M, D, [(0, -0.72, 0.98), (0, 0.72, 0.98)], 0.085, "lak2", 12)
    P = [(-AS - 0.12, 0.66), (AS + 0.12, 0.66), (AS + 0.12, 0.82), (0.20, 1.10), (-0.20, 1.10), (-AS - 0.12, 0.82)]
    V, T, N = plat(P, 0.075, "y", 0.50)
    M.spiegel(D, V, T, N, "lak2", ao=licht(V, N, 0.4, 1.1))
    for x in (-AS, AS):
        pijp(M, D, [(x, -YK + BK * 0.3, RK), (x, YK - BK * 0.3, RK)], 0.075, "kunststof", 12)
        pijp(M, D, [(x + 0.10, 0.42, RK + 0.12), (x + 0.10, 0.30, RK + 0.12)], 0.075, "metaal", 9, True)
    # stuurstang van de achteras
    pijp(M, D, [(-AS + 0.22, 0.30, 0.66), (2.6, 0.22, 0.86)], 0.022, "chroom", 6)
    # stootbalk, lampen en gevarendriehoeken
    d = X0 + 0.05
    balk(M, D, (X0 + 0.55, 0.50, 1.12), (d + 0.08, 0.62, 0.66), 0.10, 0.09, "lak2", True)
    pijp(M, D, [(d + 0.05, -1.25, 0.62), (d + 0.05, 1.25, 0.62)], 0.060, "lak2", 10)
    blok(M, D, (d + 0.10, -1.15, 1.10), (d + 0.18, 1.15, 1.32), "lak2")
    blok(M, D, (d + 0.06, 0.86, 1.13), (d + 0.10, 1.10, 1.29), "achterlicht", True)
    blok(M, D, (d + 0.06, 0.72, 1.13), (d + 0.10, 0.85, 1.29), "knipper", True)
    V, T, N = plat([(0.48, 1.14), (0.64, 1.14), (0.56, 1.27)], 0.012, "x", d + 0.085)
    M.spiegel(D, V, T, N, "remklauw")
    for x in (-2.0, 1.6, 3.3):
        blok(M, D, (x - 0.05, 0.60, 1.20), (x + 0.05, 0.612, 1.26), "knipper", True)


def cilinder(M):
    """de telescoop onder de voorkant: een meter lang, src/kipper.js rekt hem uit"""
    for a, b, r, m in (
        (0, 0.40, 0.115, "lak2"),
        (0.36, 0.62, 0.094, "chroom"),
        (0.58, 0.82, 0.074, "chroom"),
        (0.78, 1, 0.056, "chroom"),
    ):
        pijp(M, "cilinder", [(0, 0, a), (0, 0, b)], r, m, 14)


def wiel(M):
    """brede lagedrukband met blokken, op een zilveren velg met een rode naaf; de buitenkant wijst naar +y"""
    d, r, b, rand = "karwiel", RK, BK, 0.375
    P = [(rand, -b * 0.80), (r * 0.72, -b), (r * 0.90, -b * 0.96), (r - 0.022, -b * 0.80), (r - 0.018, 0)]
    omwenteling(M, d, P + [(h, -y) for h, y in P[:-1]][::-1], 30, "rubber")
    n = 20
    for i in range(n):
        for s in (1, -1):
            a = (i + (0.5 if s < 0 else 0)) * 2 * np.pi / n
            for y0, y1, q0, q1, w in ((0.02, 0.17, 0.0, 0.07, 0.050), (0.20, 0.335, 0.05, 0.085, 0.058)):
                Q = [
                    (h, y * s, a + q + t)
                    for h, k in ((r - 0.03, 1.15), (r + (0 if y1 < 0.2 else -0.012), 1.0))
                    for y, q in ((y0, q0), (y1, q1))
                    for t in (-w * k, w * k)
                ]
                Q = np.array([(np.cos(o) * h, y, np.sin(o) * h) for h, y, o in Q])
                for f in ((4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)):
                    V = Q[list(f)]
                    vlakje(M, d, V, "rubber", 0.95 if f[0] == 4 else 0.6, naar_=V.mean(0) * 2 - Q.mean(0))
    # diepe velg
    omwenteling(
        M,
        d,
        [(rand + 0.015, b * 0.80), (rand - 0.01, b * 0.86), (rand - 0.035, b * 0.76), (rand - 0.05, b * 0.20)],
        24,
        "chroom",
        0.8,
    )
    omwenteling(M, d, [(rand - 0.05, b * 0.20), (rand * 0.62, b * 0.30), (0.17, b * 0.12)], 24, "velg", 0.75)
    omwenteling(M, d, [(0.17, b * 0.12), (0.155, b * 0.16), (0.12, b * 0.18)], 16, "lak2")
    omwenteling(M, d, [(0.12, b * 0.18), (0.105, b * 0.62), (0.085, b * 0.68), (0.0, b * 0.70)], 14, "lak2")
    omwenteling(M, d, [(0.0, -b * 0.30), (rand + 0.015, -b * 0.80)], 20, "kunststof", 0.5)
    for i in range(10):
        c, s = np.cos(i * np.pi / 5) * 0.145, np.sin(i * np.pi / 5) * 0.145
        pijp(M, d, [(c, b * 0.12, s), (c, b * 0.28, s)], 0.013, "metaal", 5)


def lading(M):
    """haksel, met een rug in het midden die boven de rand uitkomt"""
    nx, ny = 40, 20
    X, Y = np.meshgrid(np.linspace(X0 + 0.04, X1 + SCHUIN * 0.72, nx), np.linspace(-1.165, 1.165, ny), indexing="ij")
    u, w = (X - (X0 + X1) / 2) / ((X1 - X0) / 2), Y / Y1
    los = np.random.default_rng(12)
    Z = Z2 - 0.30 + 0.62 * np.clip(1 - u**4, 0, 1) * np.clip(1 - w**2, 0, 1) ** 0.7
    Z += gaussian_filter(los.normal(size=X.shape), 1.8) * 0.16 + los.normal(size=X.shape) * 0.008
    gx, gy = np.gradient(Z, X[1, 0] - X[0, 0], Y[0, 1] - Y[0, 0])
    N = np.stack([-gx, -gy, np.ones_like(Z)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), indexing="ij")
    q = (i * ny + j).ravel()
    T = np.vstack([np.stack([q, q + ny, q + ny + 1], 1), np.stack([q, q + ny + 1, q + 1], 1)])
    M.bij(
        "vracht",
        np.stack([X, Y, Z], -1).reshape(-1, 3),
        T,
        N / np.linalg.norm(N, axis=1, keepdims=True),
        "gras",
        ao=np.clip(0.55 + 0.45 * np.minimum(1 - abs(u) ** 6, 1 - abs(w) ** 6), 0, 1).ravel(),
    )


if __name__ == "__main__":
    from trekker import hoop

    M = Model()
    onderstel(M)
    bak(M)
    klep(M)
    cilinder(M)
    lading(M)
    hoop(M)
    wiel(M)
    M.schrijf(
        "gelekipper",
        dict(
            wielen=dict(kar=[0, YK, RK]),
            assen=[AS, -AS],
            dissel=DISSEL,
            kiep=KIEP,
            klep=KLEP,
            vloer=Z0,
            cilinder=[[3.10, 1.05], [3.40, 1.46]],
            bak=[X0, X1, Y1, Z2],
        ),
    )
