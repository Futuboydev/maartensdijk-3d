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


RAND = {}
for i_ in range(len(E)):
    RAND.setdefault(int(FA[int(E[i_, 6])].pi), []).append(i_)


def terug(p, laag=2.3, hoog=7.0, dh=2.0):
    """muren die pas boven een lager dak van hetzelfde pand beginnen, als gevels met g.z0 = onderkant"""
    uit = []
    for i in RAND.get(p.i, ()):
        if NB[i] < 0 or FA[NB[i]].pi != p.i or L[i] < 2.2:
            continue
        z0 = float(min(NZ[i].max(), E[i, 4:6].min()))
        if not laag < z0 < hoog or E[i, 4:6].min() - z0 < dh:
            continue
        g = Gevel()
        g.a, g.u, g.n, g.L, g.p = E[i, :2], U[i], NO[i], float(L[i]), p
        g.S, g.Z = np.array([0.0, g.L]), E[i, 4:6].copy()
        g.zmin, g.zmax, g.z0 = g.Z.min(), g.Z.max(), z0
        g.m, g.k = MID[i], BK.key(*p.c)
        uit.append(g)
    return uit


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
                vlak(
                    g, s0 + i * b, s0 + (i + 1) * b, z0 + j * h, z0 + (j + 1) * h, "verf", VF(0.030, 0.060, 0.40), 0.022
                )


def stadsvilla(p):
    """Maertensplein noordzijde, 1996: gele steen, blauwe kozijnen, ronde balkons en blauw-witte tegelvakken"""
    bl, glas = VF(0.022, 0.035, 0.11), VF(0.42, 0.47, 0.50)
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
    lang = max(muren(p), key=lambda g: g.L).n
    for g in muren(p):
        if abs(g.n @ lang) < 0.5:  # de kopgevels zijn dicht
            continue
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


def spijlraam(g, s, z, w, h, n=2, soort="een2"):
    """wit raam met liggende spijlen"""
    if s < 0.05 or s + w > g.L - 0.05 or ztop(g, s, s + w) < z + h + 0.12:
        return
    raam(g, soort, s, z, w, h, WIT, "verf", 0.014)
    for i in range(1, n + 1):
        y = z + h * i / (n + 1)
        kist(g, s + 0.05, s + w - 0.05, y - 0.026, y + 0.026, 0.045, "verf", WIT, 0.014, "n")


def reling(g, s0, s1, z, d, kleur, hoog=0.95, stap=2.0):
    """dun hekje op een plat dak of balkon"""
    kist(g, s0, s1, z + hoog - 0.04, z + hoog, d, "verf", kleur, d - 0.04, "tnsb")
    n = max(1, round((s1 - s0) / stap))
    for i in range(n + 1):
        q = s0 + (s1 - s0 - 0.04) * i / n
        kist(g, q, q + 0.04, z, z + hoog, d, "verf", kleur, d - 0.04, "nsew")


def alexia(p):
    """Prinses Alexialaan 2010: rode steen, blokken van drie lagen met daartussen een steile kap, bergingen aan de kop"""
    deur_, grijs = VF(0.055, 0.075, 0.105), VF(0.20, 0.22, 0.24)
    for g in [h for q in muren(p) for h in delen(q)]:
        if g.L < 2.2 or g.zmax < 2.4:
            continue
        L, t = g.L, ztop(g, 0.3, g.L - 0.3)
        kop = abs(g.n @ p.front) > 0.7
        if kop and t < 4.4:  # bergingen: grijze deuren om en om dicht bij elkaar, met een hekje op het dak
            s, i = 0.9, 0
            while s + 0.95 < L - 0.4:
                raam(g, "deur70", s, 0.06, 0.95, 2.28, deur_, None, 0.014)
                kist(g, s + 0.35, s + 0.60, 2.52, 2.62, 0.10, "verf", WIT, 0, "tnewb")
                s += 2.0 if i % 2 == 0 else 2.75
                i += 1
            ingang(p, g, 1.4)
            kist(g, 0, L, t - 0.10, t + 0.02, 0.05, "verf", grijs, -0.25, "tnb")
            reling(g, 0.05, L - 0.05, t, -0.10, grijs, 0.55)
        elif t > 8.0:  # drie lagen
            om = (int(abs(g.m[0]) * 3) + (g.n[0] > 0)) % 2
            X = lambda a, w: L - a - w if om else a
            for a, z, w, h, n in (
                (0.45, 0.72, 3.0, 1.60, 4),
                (L - 2.75, 0.72, 2.2, 1.60, 4),
                (0.40, 3.55, 3.4, 1.35, 3),
                (4.75, 3.95, 0.85, 0.95, 1),
                (0.50, 6.40, 1.35, 1.35, 2),
                (2.75, 6.40, 1.05, 1.35, 2),
                (4.70, 6.40, 0.95, 1.35, 2),
            ):
                if a + w < L - 0.3:
                    spijlraam(g, X(a, w), z, w, h, n, "een2" if w > 1.5 else "een")
            if L > 7.5:
                spijlraam(g, X(L - 1.75, 0.50), 4.15, 0.50, min(4.2, t - 4.6), 9, "klein")
            if L > 6.5:
                raam(g, "deur70", X(4.45, 0.98), 0.08, 0.98, 2.25, deur_, None, 0.02)
                ingang(p, g, X(4.45, 0.98) + 0.5)
            kist(g, 0, L, t - 0.16, t + 0.03, 0.10, "verf", grijs, 0, "tnewb")
        elif t > 4.0:  # lage stukken met de steile kap
            if t > 4.2:
                n = max(1, round(L / 6.2))
                mansarde(g, p, 3.12, [((i + 0.5) / n, 2.7, "slaap3") for i in range(n)])
            n = max(1, round((L - 0.4) / 4.3))
            b = (L - 0.3) / n
            for i in range(n):
                a = 0.15 + i * b
                raam(g, "deur70", a + 0.25, 0.08, 0.98, 2.20, deur_, None, 0.02)
                ingang(p, g, a + 0.7)
                spijlraam(g, a + 1.50, 0.82, min(2.3, b - 1.8), 1.42, 3)
            kist(g, 0, L, 2.92, 3.12, 0.22, "verf", WIT, 0, "tnewb")
    for g in terug(p, 2.5, 7.0, 2.0):  # de muren boven de bergingen
        L, t = g.L, g.zmin
        if L < 5 or t < 8:
            continue
        for z in (3.95, 6.60):
            if z < g.z0 + 0.1:
                continue
            spijlraam(g, L / 2 - 1.25, z, 2.5, 1.25, 3)
            for a in (L * 0.12, L * 0.88 - 0.8):
                spijlraam(g, a, z, 0.80, 1.25, 2, "een")
        kist(g, 0, L, t - 0.16, t + 0.03, 0.10, "verf", grijs, 0, "tnewb")


def galerijflat(p):
    """woongebouwen uit 2013: paarsbruine steen, oranje deuren en delen, witte stalen galerijen met ruiten op de bovenste laag"""
    ora, wit = V("oranje"), VF(0.62, 0.63, 0.62)
    grijs = V("antraciet")
    G = [g for g in muren(p, 1.2) if g.zmax > 5]
    lang = max((g.L for g in G if g.n @ p.front > 0.75), default=0)
    for g in sorted(G, key=lambda g: -g.L):
        L, t, c = g.L, ztop(g, 0.2, g.L - 0.2), g.n @ p.front
        nv = max(1, round(t / 3.15))
        zf = [3.1 * f for f in range(nv)]
        if L < 2.0:
            continue
        kist(g, 0, L, t - 0.22, t + 0.04, 0.10, "verf", wit, 0, "tnewb")
        voor = c > 0.75 and nv > 2 and L > 2.6
        n = max(1, round(L / 3.7))
        b = L / n
        if voor:  # galerij: vloeren, kolommen, een spijlenhek en boven een rij ruiten in witte lijsten
            hal_ = L < lang + 0.01 and abs((g.m - p.c) @ g.u) < 6.5 and p.deur is None and L > 3
            for z in zf[1:]:
                kist(g, 0, L, z - 0.20, z, 1.35, "verf", wit, 0, "tnewb")
            kist(g, 0, L, t - 0.16, t + 0.05, 1.45, "verf", wit, 0, "tnewb")
            for i in range(n + 1):
                q = min(L - 0.12, i * b)
                kist(g, q, q + 0.12, 0, t - 0.1, 1.35, "verf", wit, 1.23, "nsew")
            for z in zf[1:]:
                if z == zf[-1]:
                    for y in (z + 0.10, z + 1.15, t - 0.30):
                        kist(g, 0, L, y, y + 0.05, 1.33, "verf", wit, 1.28, "tnsb")
                    m = max(1, round(L / 1.25))
                    for i in range(m + 1):
                        q = min(L - 0.05, i * L / m)
                        kist(g, q, q + 0.05, z, t - 0.2, 1.33, "verf", wit, 1.28, "nsew")
                else:
                    kist(g, 0, L, z + 1.02, z + 1.07, 1.33, "verf", grijs, 1.28, "tnsb")
                    for q in np.arange(0.12, L, 0.22):
                        kist(g, q, q + 0.025, z, z + 1.02, 1.315, "verf", grijs, 1.29, "nsew")
            for f, z in enumerate(zf):
                for i in range(n):
                    a = i * b
                    if f == 0 and hal_ and i == n // 2:  # de ingang, met een oranje lijst
                        bekleed(g, a + 0.05, a + b - 0.05, 0.05, 2.85, "verf", ora, 0.02)
                        raam(g, "pui3", a + 0.25, 0.10, b - 0.5, 2.45, wit, None, 0.04)
                        ingang(p, g, a + b / 2)
                        continue
                    om = i % 2
                    raam(g, "deur70", a + (b - 1.35 if om else 0.35), z + 0.08, 0.98, 2.20, ora, None, 0.02)
                    w = min(1.7, b - 1.75)
                    if w > 0.7:
                        raam(
                            g, "een2" if w > 1.2 else "een", a + (0.30 if om else b - 0.30 - w), z + 0.85, w, 1.40, WIT
                        )
            continue
        if L < 2.6:  # smalle stukken naast een inham zijn van oranje delen
            bekleed(g, 0, L, 0.05, 99, "rabat", R("oranje"), 0.012)
            continue
        if L < 5.6 and nv == 2 or c < -0.75:  # woonkant: puien met een balkon
            for f, z in enumerate(zf):
                for i in range(n):
                    a = i * b
                    w = min(2.4, b - 0.9)
                    raam(g, "pui3" if w > 1.6 else "deurglas", a + (b - w) / 2, z + 0.12, w, 2.25, WIT, None, 0.02)
                    if f > 0 and (i + f) % 2 == 0 and b > 2.8:
                        kist(g, a + 0.15, a + b - 0.15, z - 0.18, z + 0.02, 1.30, "verf", wit, 0, "tnewb")
                        kist(g, a + 0.15, a + b - 0.15, z + 1.0, z + 1.05, 1.28, "verf", wit, 1.23, "tnsb")
                        for q in np.arange(a + 0.2, a + b - 0.2, 0.16):
                            kist(g, q, q + 0.05, z, z + 1.0, 1.27, "verf", wit, 1.25, "nsew")
            continue
        # kopgevels: gesloten, met een strook oranje delen langs de hoek en een enkel raam
        bekleed(g, L - 2.4, L, 0.05, t - 0.2, "rabat", R("oranje"), 0.012)
        if L > 7:
            for z in zf:
                raam(g, "een", L * 0.34, z + 0.85, 1.1, 1.40, WIT)


def kazerne(p):
    """brandweerkazerne uit 1938 met een slangentoren, en rechts de nieuwe hal met twee glazen deuren. De grote witte deur in de
    topgevel hoort bij de binnenkant in het spel (DEUR in src/brandweer.js) en moet op zijn plek blijven"""
    f = p.front / np.hypot(*p.front)
    r = np.array([-f[1], f[0]])
    grijs, rand = VF(0.058, 0.064, 0.072), VF(0.030, 0.033, 0.037)
    for g in sorted(muren(p, 1.0), key=lambda g: -g.L):
        L, c = g.L, g.n @ f
        t = ztop(g, 0.2, L - 0.2) if L > 0.6 else g.zmax
        if (g.m - p.c) @ r > 0.9 and t > 5:  # nieuwe hal
            bekleed(g, 0, L, -0.05, 99, "rabat", RB(0.058, 0.064, 0.072), 0.012)
            kist(g, 0, L, t - 0.45, t + 0.04, 0.10, "verf", rand, 0, "tnewb")
            if c > 0.75 and L > 9:
                for a in (0.75, 5.55):
                    kist(g, a - 0.14, a + 4.44, 0.02, 4.62, 0.05, "verf", rand, 0, "tnew")
                    raam(g, "d4x4", a, 0.05, 4.30, 4.45, rand, None, 0.06)
            continue
        kist(g, 0, L, -0.05, 0.45, 0.025, "verf", VF(0.055, 0.050, 0.048), 0, "tn")
        if c > 0.75 and L > 9:
            m = L / 2
            raam(g, "garage_wit", m - 1.8, 0.03, 3.6, 3.5, WIT, None, 0.012)
            ingang(p, g, m)
            kist(g, m - 2.0, m + 2.0, 3.55, 3.80, 0.06, "beton", (1.0, 1.0, 0.95), 0, "tnewb")
            for a in (0.95, L - 2.25):
                raam(g, "r3x3", a, 1.05, 1.30, 1.55, WIT)
            rondje(g, m, 6.25, 0.0, 0.55, VF(0.42, 0.44, 0.45), 0.02)
            rondje(g, m, 6.25, 0.55, 0.66, WIT, 0.05)
        elif t > 2.8 and L > 2.4:
            n = max(1, round(L / 3.2))
            for i in range(n):
                raam(g, "r3x3", (i + 0.5) * L / n - 0.65, 1.15, 1.30, min(1.45, t - 1.5), WIT)
    for g in terug(p, 2.0, 9.5, 4.0):  # de slangentoren
        L, t = g.L, g.zmin
        kist(g, 0, L, t - 0.22, t + 0.05, 0.12, "beton", (1.0, 1.0, 0.96), 0, "tnewb")
        for z in (t - 5.1, t - 3.0):
            for i in range(3):
                raam(g, "r2x3", L / 2 - 1.08 + i * 0.78, z, 0.60, 1.55, WIT, None, 0.014)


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
