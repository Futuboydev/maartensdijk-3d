"""Grotere woongebouwen met een eigen gevel: appartementen bij het Maertensplein, de Prinses Alexialaan en meer."""

from tabel_dorpsweg import *


def balkon(g, s, w, z, d, kl, o0=0.0, hek=1.02):  # met afgeronde hoeken
    P = [
        (0, 0),
        (0, d * 0.55),
        (w * 0.05, d * 0.82),
        (w * 0.16, d),
        (w * 0.84, d),
        (w * 0.95, d * 0.82),
        (w, d * 0.55),
        (w, 0),
    ]
    for (a, b), (c, e) in zip(P[:-1], P[1:]):
        l = math.hypot(c - a, e - b)
        q = [pt(g, s + a, z, o0 + b), pt(g, s + c, z, o0 + e)]
        BK.quad(
            (q[0], q[1], (*q[1][:2], z + 0.16), (*q[0][:2], z + 0.16)),
            ((0, 0), (l, 0), (l, 0.16), (0, 0.16)),
            LI["beton"],
            (1.3, 1.3, 1.25),
            k=g.k,
        )
        for sg in (1, -1):
            r = q if sg > 0 else q[::-1]
            BK.quad(
                ((*r[0][:2], z + 0.24), (*r[1][:2], z + 0.24), (*r[1][:2], z + hek + 0.1), (*r[0][:2], z + hek + 0.1)),
                ((0, 0), (l, 0), (l, 0.8), (0, 0.8)),
                LI["verf"],
                kl,
                k=g.k,
            )
    for (a, b), (c, e), (f, h_) in (
        ((0, 0), (w * 0.05, d * 0.82), (w * 0.16, d)),
        ((0, 0), (w * 0.16, d), (w * 0.84, d)),
        ((0, 0), (w * 0.84, d), (w * 0.95, d * 0.82)),
        ((0, 0), (w * 0.95, d * 0.82), (w, 0)),
    ):
        for zz, om in ((z + 0.16, 1), (z, 0)):
            t = [pt(g, s + a, zz, o0 + b), pt(g, s + c, zz, o0 + e), pt(g, s + f, zz, o0 + h_)]
            t = t if not om else t[::-1]
            BK.quad((t[0], t[1], t[2], t[2]), ((0, 0), (1, 0), (1, 1), (1, 1)), LI["beton"], (1.1, 1.1, 1.05), k=g.k)



def muren(p, l=2.2):
    return [g for g in p.G if g.L > l and g.zmax > 2.4]


def ingang(p, g, s):
    p.deur = p.deur or (pt(g, s, 0, 1.0), g.n)


def ruitjes(g, s0, s1, z0, z1, d=0.30):
    """blauw met witte tegelvakken in schaakbordpatroon"""
    vlak(g, s0, s1, z0, z1, "verf", (1.0, 1.0, 1.0), 0.014)
    nx, nz = max(2, round((s1 - s0) / d)), max(2, round((z1 - z0) / d))
    b, h = (s1 - s0) / nx, (z1 - z0) / nz
    for i in range(nx):
        for j in range(nz):
            if (i + j) % 2:
                vlak(g, s0 + i * b, s0 + (i + 1) * b, z0 + j * h, z0 + (j + 1) * h, "verf", VF(0.030, 0.060, 0.40), 0.022)


def stadsvilla(p):
    """Maertensplein noordzijde, 1996: gele steen, blauwe kozijnen, ronde balkons en blauw-witte tegelvakken"""
    bl, glas = VF(0.030, 0.050, 0.26), VF(0.42, 0.47, 0.50)
    for j, g in enumerate(sorted(muren(p), key=lambda g: -g.L)):
        t = ztop(g, 0.3, g.L - 0.3)
        nv = max(1, int((t + 0.45) // 2.9))
        n = max(1, round((g.L - 0.6) / 3.2))
        b = (g.L - 0.4) / n
        for i in range(n):
            c = 0.2 + (i + 0.5) * b
            w = min(1.75, b - 0.7)
            balk = g.L > 9 and i % 3 == 1
            for f in range(nv):
                z = 2.9 * f
                if z + 2.4 > t:
                    break
                if f == 0:
                    if (i + j) % 3 == 0:
                        ruitjes(g, c - w / 2, c + w / 2, 0.18, 2.50)
                    elif (i + j) % 3 == 1 and g.L > 5:
                        raam(g, "deur70", c - 0.5, 0.08, 1.0, 2.35, WIT, None, 0.02)
                        ruitjes(g, c + 0.62, c + 1.22, 0.18, 2.50)
                        ingang(p, g, c)
                    elif w > 0.7:
                        raam(g, "vak6", c - w / 2, 0.80, w, 1.55, bl)
                elif balk:
                    raam(g, "pui3", c - 1.25, z + 0.16, 2.5, 2.15, bl, None, 0.03)
                    balkon(g, c - 1.55, 3.1, z, 1.30, glas)
                    bekleed(g, c - 1.55, c + 1.55, z - 0.30, z - 0.02, "beton", (1.2, 1.2, 1.15), 0.05)
                elif w > 0.7:
                    raam(g, "vak6", c - w / 2, z + 0.78, w, 1.62, bl)
        kist(g, 0, g.L, t - 0.22, t + 0.02, 0.22, "verf", V("antraciet"), 0, "tnewb")


def appart91(p):
    """Prins Bernhardlaan 1991: beige blokken met witte balkons en een glazen trappenhuis met een puntdak"""
    donker, blauw = V("antraciet"), V("blauw")
    for g in muren(p):
        t = ztop(g, 0.3, g.L - 0.3)
        m = float(g.S[int(np.argmax(g.Z))])
        punt = g.zmax - t > 1.5
        n = max(1, round((g.L - 0.5) / 3.6))
        b = (g.L - 0.4) / n
        for i in range(n):
            c = 0.2 + (i + 0.5) * b
            if punt and abs(c - m) < 2.0:
                continue
            w = min(2.2, b - 0.8)
            for f in range(4):
                z = 2.78 * f
                if ztop(g, c - w / 2, c + w / 2) < z + 2.35 or w < 0.7:
                    break
                if i % 4 == 1 and f > 0:
                    raam(g, "deurglas", c - 1.0, z + 0.12, 0.95, 2.1, WIT, None, 0.02)
                    raam(g, "slaap", c + 0.05, z + 0.85, 1.05, 1.35, WIT)
                    kist(g, c - 1.7, c + 1.7, z - 0.05, z + 0.10, 1.35, "beton", (1.2, 1.2, 1.15), 0, "tnewb")
                    kist(g, c - 1.7, c + 1.7, z - 0.10, z + 1.02, 1.38, "verf", WIT, 1.32, "tnsewb")
                    for q in (c - 1.7, c + 1.65):
                        kist(g, q, q + 0.05, z - 0.10, z + 1.02, 1.35, "verf", WIT, 0, "tew")
                    kist(g, c + 1.55, c + 1.73, 0, z, 1.36, "verf", blauw, 1.18, "nsew")
                elif i % 4 == 1:
                    for s in (c - 1.05, c + 0.10):
                        raam(g, "deurglas", s, 0.08, 0.95, 2.15, donker, None, 0.02)
                    ingang(p, g, c)
                else:
                    raam(g, "smalr" if i % 2 else "small", c - w / 2, z + 0.82, w, 1.42, WIT)
        if punt:
            top, z = ztop(g, max(0, m - 0.7), min(g.L, m + 0.7)) - 0.2, 0.1
            while z < top - 0.6:
                h = min(2.7, top - z)
                raam(g, "glasbaan", max(0.1, m - 1.2), z, min(2.4, g.L - 0.2), h, donker, None, 0.03)
                z += h
            ingang(p, g, m)


def alexia(p):
    """Prinses Alexialaan 2010: rode steen, steile kap met brede witte dakkapellen en blokken van drie lagen"""
    deur_, grijs = VF(0.055, 0.075, 0.105), VF(0.20, 0.22, 0.24)

    def streep(g, s, z, w, h, n=2, soort="een"):
        raam(g, soort, s, z, w, h, WIT, "verf", 0.014)
        for i in range(1, n + 1):
            y = z + h * i / (n + 1)
            kist(g, s + 0.05, s + w - 0.05, y - 0.026, y + 0.026, 0.045, "verf", WIT, 0.014, "n")

    for g in muren(p):
        t = ztop(g, 0.3, g.L - 0.3)
        hoog = t > 5.0
        n = max(1, round((g.L - 0.4) / (4.4 if hoog else 3.7)))
        b = (g.L - 0.3) / n
        achter = g.n @ p.front < -0.75
        for i in range(n):
            c = 0.15 + (i + 0.5) * b
            if hoog:
                raam(g, "pui3" if i == n // 2 and not achter else "een2", c - 1.15, 0.12, 2.3, 2.30, WIT, None, 0.02)
                if i == n // 2:
                    ingang(p, g, c)
                for z in (3.55, 6.35):
                    if z + 1.6 < t:
                        streep(g, c + 0.15, z, 1.25, 1.35)
                if t > 7.5:
                    streep(g, c - 1.30, 3.55, 0.55, min(4.3, t - 4.0), 8, "klein")
                continue
            if i % 2 == 0:
                raam(g, "deur70", c - b / 2 + 0.25, 0.08, 0.98, 2.25, deur_, None, 0.02)
                ingang(p, g, c - b / 2 + 0.7)
            w = min(2.2, b - 1.5)
            if w > 0.8:
                streep(g, c - b / 2 + 1.45, 0.88, w, 1.30)
            if g.L > 14 and i % 2 == 0 and p.h > 6:  # dakkapel in de steile kap erboven
                a, e = c - 0.1, c + 2.9
                if e < g.L - 0.2:
                    kist(g, a, e, 3.72, 5.18, -0.10, "verf", WIT, -1.7, "new")
                    kist(g, a - 0.15, e + 0.15, 5.18, 5.32, 0.06, "verf", WIT, -1.9, "tnewb")
                    raam(g, "slaap3", a + 0.12, 3.92, 2.76, 1.14, WIT, None, -0.088)
        kist(g, 0, g.L, t - 0.22, t + 0.03, 0.24, "verf", WIT if not hoog else grijs, 0, "tnewb")


def grasp(p):
    """Graspieper 1982: kleine appartementen van rode steen, met een lichtblauwe baan in de kopgevel"""
    lb = VF(0.30, 0.44, 0.58)
    for g in sorted(muren(p, 1.6), key=lambda g: -g.L):
        t = ztop(g, 0.3, g.L - 0.3)
        if g.zmax - t > 0.7 or g.L < 7.0:  # kopgevel
            hoogste = g.S[int(np.argmax(g.Z))]
            if g.zmax > 7.2 and g.L > 4:
                s = g.L - 2.4 if hoogste < g.L / 2 else 1.6
                top = ztop(g, s, s + 0.78) - 0.05
                bekleed(g, s, s + 0.78, 0.95, top, "rabat", RB(0.30, 0.44, 0.58), 0.02)
                raam(g, "klein", s, 0.95, 0.78, 1.10, WIT, None, 0.03)
                raam(g, "klein", s, 3.75, 0.78, 1.05, WIT, None, 0.03)
            elif g.L > 3 and t > 4.6:
                raam(g, "klein", g.L * 0.32, 3.70, 0.82, 0.82, WIT)
            continue
        n = max(1, round((g.L - 0.4) / 3.8))
        b = (g.L - 0.3) / n
        voor = g.n[0] > 0 or g.n[1] < -0.5
        for i in range(n):
            c = 0.15 + (i + 0.5) * b
            for f in range(2 if t > 4.8 else 1):
                z = 2.75 * f
                if voor and i % 2 == 0:
                    raam(g, "deurglas", c - 1.35, z + 0.08 if f == 0 else z + 0.30, 0.95, 2.1, WIT, None, 0.02)
                    raam(g, "slaap", c, z + 0.85, 1.25, 1.35, WIT)
                    if f == 0:
                        ingang(p, g, c - 0.9)
                        kist(g, c - 1.6, c - 0.1, 2.34, 2.46, 0.85, "verf", lb, 0, "tnewb")
                else:
                    raam(g, "slaap3" if i % 2 else "smalr", c - 1.05, z + 0.85, 2.1, 1.35, WIT)
