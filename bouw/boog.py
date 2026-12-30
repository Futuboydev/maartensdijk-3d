"""Huizen met een ronde kap en een spitse booggevel (Prinses Amalialaan en omgeving, 2009-2017).

De open data kent alleen platte dakvlakken en maakt hier gewone punten van. Daarom krijgen deze huizen een eigen vorm:
een ronde kap met de nok langs de straat, en op de scheiding met de buren een booggevel die daar dwars op staat.
Alle maten komen uit de open data van het pand zelf, alleen de kromming is nagemeten vanaf de straat.
"""

from los import *

STRATEN_BOOG = ("Prinses Amalialaan", "Prinses Arianelaan", "Prinses Alexialaan", "Prinsenlaan", "Drakensteyn")
ZB = 2.95  # hier begint de boog
N = 9  # aantal stappen in de kromming
STEEN = ("steen_rood", (1.00, 0.93, 0.90))
PAN = ("pan_donker", (0.92, 0.94, 0.94))
DEUR = VF(0.055, 0.075, 0.105)
GRIJS = VF(0.10, 0.11, 0.12)


def is_boog(p):
    return p.straat in STRATEN_BOOG and p.jaar in (2009, 2012, 2017) and p.s == "huis" and p.h > 9.3


def vl(P, uv, laag, tint, buiten, k, **kw):
    """vierkant vlak dat altijd naar buiten kijkt, in welke volgorde de punten ook staan"""
    P = [np.asarray(q, float) for q in P]
    n = np.cross(P[2] - P[0], P[3] - P[1])
    if n @ np.asarray(buiten, float) < 0:
        P, uv = P[::-1], list(uv)[::-1]
    BK.quad([tuple(q) for q in P], uv, LI[laag], tint, k=k, **kw)


def kromme(H, xe, ze):
    """cirkelboog van de nok op hoogte H naar (xe, ze): afstand tot de nok bij hoogte y (hoogtes vanaf ZB)"""
    c = max((H * H - ze * ze - xe * xe) / (2 * xe), 0.15)
    r = math.hypot(c, H)
    f = lambda y: max(0.0, math.sqrt(max(r * r - y * y, 0.0)) - c)
    f.c, f.r = c, r
    return f


def wand(p, a, u, n, l, s=None, z=None):
    """gevel als hulpvlak, zodat ramen en deuren op de gewone manier geplaatst kunnen worden"""
    g = Gevel()
    g.a, g.u, g.n, g.L, g.p, g.k = np.asarray(a, float), u, n, float(l), p, BK.key(*p.c)
    g.S = np.array([0.0, l]) if s is None else np.array(s, float)
    g.Z = np.array([99.0, 99.0]) if z is None else np.array(z, float)
    g.zmin, g.zmax, g.m = g.Z.min(), g.Z.max(), g.a + u * l / 2
    g.d = voorkant(g.m, n)
    return g


def strepen(g, x, z, w, h, n=2, soort="een"):
    """wit raam met liggende roeden"""
    raam(g, soort, x, z, w, h, WIT, "verf", 0.014)
    for i in range(1, n + 1):
        y = z + h * i / (n + 1)
        kist(g, x + 0.05, x + w - 0.05, y - 0.028, y + 0.028, 0.045, "verf", WIT, 0.014, "n")


class Maat:
    """maten van een huis in eigen richting: x naar rechts als je ervoor staat, d de diepte in"""

    def __init__(s, p):
        f = p.front / np.hypot(*p.front)
        s.p, s.f, s.u = p, f, np.array([-f[1], f[0]])
        s.vast = [FA[i] for i in p.fi if FA[i].pitch < 14 and FA[i].a > 1.5]
        kap = [FA[i] for i in p.fi if FA[i].pitch >= 20]
        ziet = lambda q, v, m: q.n[:2] @ v > m * np.hypot(*q.n[:2])
        langs = [q for q in kap if abs(q.n[:2] @ f) > 0.7 * np.hypot(*q.n[:2])]
        achter = [q for q in langs if ziet(q, -f, 0.7)]
        dwars = [q for q in kap if abs(q.n[:2] @ s.u) > 0.7 * np.hypot(*q.n[:2]) and q.o[:, 2].max() > 8.3]
        o = np.concatenate([q.o for q in langs])
        s.top = float(max(q.o[:, 2].max() for q in kap))
        s.dn = float(s.loc(o[o[:, 2] > o[:, 2].max() - 0.45][:, :2])[1].mean())  # plek van de nok
        s.da = float(max((s.loc(q.o[:, :2])[1].max() for q in achter), default=s.dn + 4.0))
        s.plat = any(5.4 < q.m[2] < 6.7 and q.a > 12 for q in s.vast)  # plat achterhuis van twee lagen
        s.za = float(min((q.o[:, 2].min() for q in achter), default=6.0)) if s.plat else ZB
        s.rij = p.gn == 4 and p.opp < 62
        # de voormuren van twee lagen: de booggevel staat vaak iets naar voren
        w = [(float(s.loc(h.m)[1]), h) for g in p.G if g.n @ f > 0.95 for h in delen(g) if h.L > 0.9]
        w = [(d, g) for d, g in w if ztop(g, 0.2, max(0.3, g.L - 0.2)) > 3.6 and d < s.dn]
        w = [(d, g) for d, g in w if d < min(d for d, _ in w) + 1.2]  # wat verder naar achteren ligt telt niet mee
        x = np.array([s.loc(q)[0] for _, g in w for q in (g.a, g.a + g.u * g.L)])
        s.x0, s.x1 = float(x.min()), float(x.max())
        d = sorted(d for d, _ in w)
        s.dg, s.dv = d[0], d[-1] if d[-1] - d[0] < 1.2 else d[0]
        s.boog = 0
        if dwars:
            o = np.concatenate([q.o for q in dwars])
            xx, dd = s.loc(o[:, :2])
            t = xx[o[:, 2] > o[:, 2].max() - 0.5].mean()
            s.boog = 1 if t > (s.x0 + s.x1) / 2 else -1  # kant waar de buren zitten
            s.a = float(np.clip(np.abs(xx - (s.x1 if s.boog > 0 else s.x0)).max(), 3.6, 3.8))
        if s.rij:
            s.dn = (s.dv + s.da) / 2
            s.dg = s.dv

    def loc(s, q):
        w = np.asarray(q, float) - s.p.c
        return w @ s.u, w @ -s.f

    def w(s, x, d, z):
        q = s.p.c + s.u * x - s.f * d
        return (float(q[0]), float(q[1]), float(z))


def booghuis(p):
    m = Maat(p)
    k = BK.key(*p.c)
    f, u = m.f, m.u
    H = m.top - ZB
    st, tt = p.m, p.mt
    voor3, achter3, op = (*f, 0.0), (*(-f), 0.0), (0.0, 0.0, 1.0)
    if m.rij:  # rij van vier: buren aan een of twee kanten
        naast = {kant: any(2.5 < (q.c - p.c) @ u * kant < 7.5 for q in gp[p.g] if q is not p) for kant in (-1, 1)}
    else:
        naast = {m.boog: True, -m.boog: False}
    xk = m.x1 if m.boog > 0 else m.x0  # scheiding met de buren
    sg = m.boog
    gv = kromme(H, m.dn - m.dv, 0.0)  # voorkant van de kap
    ze = max(0.0, m.za - ZB)
    ga = kromme(H, m.da - m.dn, ze)  # achterkant, bij sommige huizen afgesneden door een plat dak
    ov = 0.13
    xl, xr = m.x0 - (0 if naast[-1] else ov), m.x1 + (0 if naast[1] else ov)
    gb = kromme(H, m.a, 0.0) if sg else None
    Y = [H * (i / N) for i in range(N + 1)]
    lengte = lambda g, a, b: math.hypot(g(a) - g(b), a - b)

    # ---- de kap langs de straat ----
    s = 0.0
    for y0, y1 in zip(Y[:-1], Y[1:]):
        l = lengte(gv, y0, y1)
        d0, d1 = m.dn - gv(y0), m.dn - gv(y1)
        a0 = xl if sg >= 0 else xk + gb(y0)
        a1 = xl if sg >= 0 else xk + gb(y1)
        b0 = xr if sg <= 0 else xk - gb(y0)
        b1 = xr if sg <= 0 else xk - gb(y1)
        q = (m.w(a0, d0, ZB + y0), m.w(b0, d0, ZB + y0), m.w(b1, d1, ZB + y1), m.w(a1, d1, ZB + y1))
        vl(q, ((a0, s), (b0, s), (b1, s + l), (a1, s + l)), *PAN, (*f, 0.6), k)
        s += l
    s = 0.0
    Ya = [ze + (H - ze) * i / N for i in range(N + 1)]
    for y0, y1 in zip(Ya[:-1], Ya[1:]):
        l = lengte(ga, y0, y1)
        d0, d1 = m.dn + ga(y0), m.dn + ga(y1)
        q = (m.w(xl, d0, ZB + y0), m.w(xr, d0, ZB + y0), m.w(xr, d1, ZB + y1), m.w(xl, d1, ZB + y1))
        vl(q, ((xl, s), (xr, s), (xr, s + l), (xl, s + l)), *PAN, (*(-f), 0.6), k)
        s += l
    # ---- de booggevel met zijn eigen dak ----
    if sg:
        s = 0.0
        df = m.dg - ov
        for y0, y1 in zip(Y[:-1], Y[1:]):
            l = lengte(gb, y0, y1)
            x0, x1 = xk - sg * gb(y0), xk - sg * gb(y1)
            d0, d1 = m.dn - gv(y0), m.dn - gv(y1)
            q = (m.w(x0, df, ZB + y0), m.w(x0, d0, ZB + y0), m.w(x1, d1, ZB + y1), m.w(x1, df, ZB + y1))
            vl(q, ((df, s), (d0, s), (d1, s + l), (df, s + l)), *PAN, (*(-sg * u), 0.6), k)
            s += l
            q = (m.w(x0, m.dg, ZB + y0), m.w(xk, m.dg, ZB + y0), m.w(xk, m.dg, ZB + y1), m.w(x1, m.dg, ZB + y1))
            vl(q, ((x0, ZB + y0), (xk, ZB + y0), (xk, ZB + y1), (x1, ZB + y1)), st, tt, voor3, k)
            rand(m, gb, y0, y1, lambda x, z, o: m.w(xk - sg * x, m.dg - o, z), voor3, k)
    # ---- muren ----
    xb = xk - sg * m.a if sg else None
    if sg:
        a, b = sorted((xb, xk))
        muur(m, a, b, m.dg, 0, ZB, voor3, k, st, tt)
        if m.dv - m.dg > 0.08:
            vl(
                (m.w(xb, m.dg, 0), m.w(xb, m.dv, 0), m.w(xb, m.dv, ZB), m.w(xb, m.dg, ZB)),
                ((0, 0), (m.dv - m.dg, 0), (m.dv - m.dg, ZB), (0, ZB)),
                st,
                tt,
                (*(-sg * u), 0),
                k,
            )
    c, e = (m.x0, m.x1) if not sg else tuple(sorted((xb, m.x0 if sg > 0 else m.x1)))
    muur(m, c, e, m.dv, 0, ZB, voor3, k, st, tt)
    muur(m, m.x0, m.x1, m.da, 0, ZB + ze, achter3, k, st, tt)
    for kant in (-1, 1):
        if naast[kant]:
            continue
        x, n3 = (m.x0, (*(-u), 0)) if kant < 0 else (m.x1, (*u, 0))
        dw = lambda a, b, z0, z1, z2, z3: vl(
            (m.w(x, a, z0), m.w(x, b, z1), m.w(x, b, z2), m.w(x, a, z3)),
            ((a, z0), (b, z1), (b, z2), (a, z3)),
            st,
            tt,
            n3,
            k,
        )
        dw(m.dv, m.da, 0, 0, ZB, ZB)
        for g_, ys, ri in ((gv, Y, -1), (ga, Ya, 1)):
            if ri > 0 and ze:
                dw(m.dn, m.da, ZB, ZB, ZB + ze, ZB + ze)
            for y0, y1 in zip(ys[:-1], ys[1:]):
                q = (
                    m.w(x, m.dn, ZB + y0),
                    m.w(x, m.dn + ri * g_(y0), ZB + y0),
                    m.w(x, m.dn + ri * g_(y1), ZB + y1),
                    m.w(x, m.dn, ZB + y1),
                )
                e_ = [m.dn, m.dn + ri * g_(y0), m.dn + ri * g_(y1), m.dn]
                vl(q, list(zip(e_, (ZB + y0, ZB + y0, ZB + y1, ZB + y1))), st, tt, n3, k)
                rand(m, g_, y0, y1, lambda a, z, o: m.w(x + kant * o, m.dn + ri * a, z), n3, k)
    # ---- witte lijst boven de deur ----
    g = wand(p, m.w(c, m.dv, 0)[:2], u, f, e - c)
    x0, x1 = (-0.12 if not naast[-1] or sg else 0.0), g.L + (0.12 if not naast[1] or sg else 0.0)
    kist(g, x0, x1, ZB - 0.20, ZB + 0.10, 0.36, "verf", WIT, -0.02, "tnewb")
    if not ze:
        h = wand(p, m.w(m.x1, m.da, 0)[:2], -u, -f, m.x1 - m.x0)
        kist(h, 0, h.L, ZB - 0.16, ZB + 0.06, 0.30, "verf", WIT, -0.02, "tnewb")
    # ---- nok, pijpjes en dakraam ----
    y = 1.35
    xm = (max(xl, c) + min(xr, e)) / 2
    for i in range(1 if sg else 2):
        x = xm if sg else c + (0.28 + 0.44 * i) * (e - c)
        dakraam(m, gv, x, y, 0.80, 1.15, k)
    x = m.x0 + 0.8 if sg > 0 else m.x1 - 0.8 if sg < 0 else (m.x0 + m.x1) / 2
    BK.doos(m.w(x - 0.17, m.dn - 0.5, m.top - 0.4), u * 0.34, -f * 0.34, 1.25, LI["verf"], GRIJS, k=k)
    gevelramen(m, g, wand, sg, xb, xk, c, e, naast)
    bijgebouw(m, k)
    for i, a in enumerate((0.10, 0.56) if not ze else ()):  # ramen achter
        h = wand(p, m.w(m.x1, m.da, 0)[:2], -u, -f, m.x1 - m.x0)
        w = min(2.6, h.L * 0.36)
        raam(
            h, "schuif" if i == 0 else "een2", h.L * a, 0.12 if i == 0 else 0.85, w, 2.2 if i == 0 else 1.45, WIT, None
        )


def muur(m, a, b, d, z0, z1, n3, k, st, tt):
    vl(
        (m.w(a, d, z0), m.w(b, d, z0), m.w(b, d, z1), m.w(a, d, z1)),
        ((a, z0), (b, z0), (b, z1), (a, z1)),
        st,
        tt,
        n3,
        k,
    )
    if z0 < 0.1:  # donkere plint
        o = 0.02
        q = [np.array(m.w(x, d, z)) + np.array(n3) * o for x, z in ((a, -0.05), (b, -0.05), (b, 0.34), (a, 0.34))]
        vl(q, ((a, 0), (b, 0), (b, 0.39), (a, 0.39)), "steen_bruin", (0.40, 0.42, 0.46), n3, k)


def rand(m, g, y0, y1, plek, n3, k, b=0.30, o=0.10):
    """witte rand die de boog volgt, met de onderkant ervan"""

    def binnen(y):  # naar binnen, haaks op de kromming
        x = g(y)
        vx, vy = (x + g.c) / g.r, y / g.r
        return max(0.0, x - b * vx), y - b * vy

    (a0, b0), (a1, b1) = binnen(y0), binnen(y1)
    P = (plek(a0, ZB + b0, o), plek(g(y0), ZB + y0, o), plek(g(y1), ZB + y1, o), plek(a1, ZB + b1, o))
    vl(P, ((0, y0), (b, y0), (b, y1), (0, y1)), "verf", WIT, n3, k)
    Q = (plek(a0, ZB + b0, 0.0), plek(a0, ZB + b0, o), plek(a1, ZB + b1, o), plek(a1, ZB + b1, 0.0))
    mid = np.array(plek(0, ZB, 0)) - np.array(plek((a0 + a1) / 2, ZB + (b0 + b1) / 2, 0))
    vl(Q, ((0, y0), (o, y0), (o, y1), (0, y1)), "verf", tuple(np.array(WIT) * 0.82), mid, k)


def dakraam(m, g, x, y, w, h, k):
    l = math.hypot(g(y) - g(y + h), h)
    a, b = np.array(m.w(x, m.dn - g(y), ZB + y)), np.array(m.w(x, m.dn - g(y + h * h / l), ZB + y + h * h / l))
    v = (b - a) / np.linalg.norm(b - a)
    r = np.array([*m.u, 0.0])
    n = np.cross(r, v)
    a = a + n * 0.09
    la, ce = RAAM["dak"]
    P = [a - r * w / 2, a + r * w / 2, a + r * w / 2 + v * h, a - r * w / 2 + v * h]
    BK.quad([tuple(q) for q in P], ((0, 0), (w, 0), (w, h), (0, h)), la, (0.30, 0.31, 0.33), par=(w, h), cel=ce, k=k)


def gevelramen(m, g, wand, sg, xb, xk, c, e, naast):
    p = m.p
    if sg:
        a, b = sorted((xb, xk))
        h = wand(p, m.w(a, m.dg, 0)[:2], m.u, m.f, b - a)
        X = lambda s, w: h.L - s - w if sg > 0 else s
        if m.rij:
            strepen(h, X(0.45, 1.55), 3.62, 1.55, 1.05)
            strepen(h, X(0.85, 1.45), 0.95, 1.45, 1.15)
        else:
            strepen(h, X(0.36, 1.95), 3.55, 1.95, 1.15)
            strepen(h, X(0.40, 2.35), 0.92, 2.35, 1.30)
        x = X(0.0, 0.19)  # donkere koker op de scheiding, elk huis de helft
        kist(h, x, x + 0.19, 3.15, 5.15, 0.24, "verf", VF(0.055, 0.042, 0.038), 0, "tnewb")
        s = 0.12
        x = g.L - s - 0.98 if sg > 0 else s
        deurtje(p, g, x)
        if not m.rij and g.L > 2.2:
            x = 0.25 if sg > 0 else g.L - 0.72
            raam(g, "klein", x, 1.25, 0.47, 0.95, WIT)
    else:
        r = 1 if naast[1] else -1  # deur aan de kant van de buren
        X = lambda s, w: g.L - s - w if r > 0 else s
        deurtje(p, g, X(0.30, 0.98))
        strepen(g, X(2.55, 2.0), 0.95, 2.0, 1.15)
    for kant in (-1, 1):  # smal hoog raam in de zijgevel
        if naast[kant]:
            continue
        x = m.x0 if kant < 0 else m.x1
        a = m.w(x, m.dn - 0.9 if kant > 0 else m.dn + 0.9, 0)[:2]
        h = wand(p, a, -m.f if kant > 0 else m.f, m.u * kant, 1.8)
        strepen(h, 0.62, 3.75, 0.56, min(4.2, m.top - ZB - 1.9), 8, "klein")


def deurtje(p, g, x):
    raam(g, "deur70", x, 0.08, 0.98, 2.30, DEUR, None, 0.02)
    kist(g, x - 0.15, x + 1.13, 0, 0.08, 0.8, "tegels", (0.9, 0.9, 0.9))
    if p.deur is None:
        p.deur = (pt(g, x + 0.49, 0, 0.8), g.n)


def bijgebouw(m, k):
    """garage en achterhuis: de platte delen uit de open data, met witte rand"""
    p = m.p
    kern = Polygon([m.w(x, d, 0)[:2] for x, d in ((m.x0, m.dv), (m.x1, m.dv), (m.x1, m.da), (m.x0, m.da))]).buffer(0.12)
    for q in m.vast:
        z = float(q.m[2])
        if q.a < 4 and z > 4 or z > 9:
            continue
        P_, I = earcut([q.o[:, :2]] + [h[:, :2] for h in q.h])
        V = np.c_[P_, np.full(len(P_), z)]
        BK.poly(V, I, (0, 0, 1), P_ - p.c, LI["dakleer"], (0.9, 0.9, 0.92), k=k)
        for a, b in zip(q.o, np.roll(q.o, -1, 0)):
            a, b = a[:2], b[:2]
            l = float(np.hypot(*(b - a)))
            if l < 0.3 or kern.contains(Point((a + b) / 2)):
                continue
            t = (b - a) / l
            n = np.array([t[1], -t[0]])
            mid = (a + b) / 2 + n * 0.25
            z0 = 0.0
            for r in m.vast:  # hoger deel achter een lager deel van hetzelfde huis
                if r is not q and r.poly.contains(Point(mid)):
                    z0 = max(z0, float(r.m[2]))
            if z0 >= z - 0.05:
                continue
            if any(o.i != p.i and o.fp.contains(Point(mid)) for o in gp.get(p.g, []) if np.hypot(*(o.c - p.c)) < 16):
                buur = max(
                    (float(FA[i].m[2]) for o in gp[p.g] if o.i != p.i for i in o.fi if FA[i].poly.contains(Point(mid))),
                    default=0.0,
                )
                if buur > z - 0.3:
                    continue
                z0 = max(z0, buur)
            g = wand(p, a, t, n, l)
            vl(
                (pt(g, 0, z0), pt(g, l, z0), pt(g, l, z), pt(g, 0, z)),
                ((0, z0), (l, z0), (l, z), (0, z)),
                p.m,
                p.mt,
                (*n, 0),
                k,
            )
            kist(g, -0.06, l + 0.06, z - 0.24, z + 0.05, 0.08, "verf", WIT, 0, "tnew")
            voor = n @ m.f
            if voor > 0.8 and z < 4 and l > 2.2 and z0 < 0.1:  # garagedeur
                w = min(2.45, l - 0.3)
                raam(g, "garage_wit", l / 2 - w / 2, 0.04, w, 2.12, DEUR, None, 0.02)
                p.garage = (pt(g, l / 2, 0, 1), g.n, l)
            elif voor < -0.8 and l > 1.6:
                w = min(2.4, l - 0.6)
                raam(g, "een2", l / 2 - w / 2, z0 + 0.85, w, 1.4, WIT)
                if z > 5 and z0 < 0.1:
                    raam(g, "slaap3", l / 2 - w / 2, 3.65, w, 1.3, WIT)


BOOG = [p for p in PN if is_boog(p)]
for p in BOOG:
    p.eigenbouw = booghuis
    p.m, p.mt = STEEN
    p.pan, p.pt = PAN
print("booghuizen", len(BOOG))
