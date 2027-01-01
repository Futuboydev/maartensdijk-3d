"""Gevels van de rijen en twee-onder-een-kappers die later zijn bijgekomen, elk type zoals gezien vanaf de weg."""

from recept import *


def strepen(h, a, z, w, hh, koz=WIT, n=2, soort="een"):
    """raam met liggende roeden, een kenmerk van de huizen rond 2000"""
    if not h.raam(soort, a, z, w, hh, koz):
        return
    _, q, u, _, z0, b, hoog, _ = h.p.ramen[-1]
    s = float((q - h.g.a) @ h.g.u)
    for i in range(1, n + 1):
        y = z0 + hoog * i / (n + 1)
        kist(h.g, s + 0.05, s + b - 0.05, y - 0.026, y + 0.026, 0.045, "verf", koz, 0.012, "n")


def dammen(h, m, t, b=0.42):
    """gemetselde dammen in een andere kleur op de scheiding tussen de huizen"""
    for x in (0.0, h.L - b):
        bekleed(h.g, x, x + b, 0, 99, m, t, 0.03)


def pijpen(h, t=WIT):
    """witte regenpijp op de scheiding, elk huis een; afwerking.py zet er dan geen tweede naast"""
    h.p.o["pijp"] = 1
    kist(h.g, 0.0, 0.08, 0.05, h.t - 0.05, 0.10, "verf", t, 0.04, "new")


def schuin(g, p, z0, z1, d, s0=0.0, s1=None, laag=None):
    """hellend dakvlak tegen de gevel, met goot en onderkant: van hoogte z0 op afstand d naar z1 tegen de muur"""
    s1 = g.L if s1 is None else s1
    m, t = laag or (p.pan, p.pt)
    l = math.hypot(z1 - z0, d)
    BK.quad(
        (pt(g, s0, z0, d), pt(g, s1, z0, d), pt(g, s1, z1, 0.04), pt(g, s0, z1, 0.04)),
        ((s0, 0), (s1, 0), (s1, l), (s0, l)),
        LI[m],
        t,
        k=g.k,
    )
    BK.quad(
        (pt(g, s1, z0 - 0.10, d), pt(g, s0, z0 - 0.10, d), pt(g, s0, z0 - 0.04, 0.0), pt(g, s1, z0 - 0.04, 0.0)),
        ((0, 0), (s1 - s0, 0), (s1 - s0, d), (0, d)),
        LI["verf"],
        tuple(np.array(p.st.goot) * 0.85),
        k=g.k,
        ao=(0.8, 0.8, 0.5, 0.5),
    )
    kist(g, s0 - 0.03, s1 + 0.03, z0 - 0.13, z0 + 0.01, d + 0.10, "verf", p.st.goot, d - 0.02, "tnewb")
    for s, sg in ((s0, -1), (s1, 1)):
        q = (pt(g, s, z0 - 0.08, 0), pt(g, s, z0 - 0.08, d), pt(g, s, z0, d), pt(g, s, z1, 0.0))
        q = q if sg > 0 else q[::-1]
        BK.quad(q, ((0, 0), (d, 0), (d, 0.1), (0, 1)), LI["verf"], p.st.goot, n=(*(np.array(g.u) * sg), 0), k=g.k)


def sier(g, kleur, b=0.34, golf=True, o=0.150):  # lijst langs de schuine kant van een topgevel, met gegolfde onderrand
    for k in range(0, len(g.S), 2):
        a, c, za, zc = g.S[k], g.S[k + 1], g.Z[k], g.Z[k + 1]
        l = c - a
        if abs(l) < 0.3 or abs(zc - za) < 0.25 * abs(l):
            continue
        f = lambda x: za + (zc - za) * (x - a) / l
        BK.quad(
            (pt(g, a, f(a) - b, o), pt(g, c, f(c) - b, o), pt(g, c, f(c) + 0.03, o), pt(g, a, f(a) + 0.03, o)),
            ((0, 0), (abs(l), 0), (abs(l), b), (0, b)),
            LI["verf"],
            kleur,
            n=(*g.n, 0),
            k=g.k,
        )
        if golf:
            n = max(1, int(abs(l) / 0.30))
            d = l / n
            for i in range(n):
                x0, x1 = a + i * d, a + (i + 1) * d
                m0, m1 = x0 + d * 0.22, x0 + d * 0.78
                BK.quad(
                    (
                        pt(g, m0, f(m0) - b - 0.13, o),
                        pt(g, m1, f(m1) - b - 0.13, o),
                        pt(g, x1, f(x1) - b + 0.01, o),
                        pt(g, x0, f(x0) - b + 0.01, o),
                    ),
                    ((0, 0), (0.2, 0), (0.3, 0.1), (0, 0.1)),
                    LI["verf"],
                    kleur,
                    n=(*g.n, 0),
                    k=g.k,
                )


def boograam(g, c, z, w, h, koz, luik=None):
    raam(g, "roede", c - w / 2, z, w, h - w * 0.28, koz, None, 0.02)
    n = 6
    zb = z + h - w * 0.28
    for i in range(n):
        a, b = math.pi * i / n, math.pi * (i + 1) / n
        r, q = w / 2, w * 0.28 + 0.10
        BK.quad(
            (
                pt(g, c, zb, 0.022),
                pt(g, c + r * math.cos(a), zb + q * math.sin(a) * 1.0, 0.022),
                pt(g, c + r * math.cos(b), zb + q * math.sin(b), 0.022),
                pt(g, c, zb, 0.022),
            ),
            ((0, 0), (1, 0), (1, 1), (0, 1)),
            LI["verf"],
            koz,
            n=(*g.n, 0),
            k=g.k,
        )


# ---------------- vanaf de jaren tachtig ----------------
def F_smal(h, o):
    """Noordeinde en Sterrenlaan 2000: drie smalle ramen boven, beneden rode steen en een hoog raam met roeden"""
    g, L = h.g, h.L
    kz = o["koz"]
    if h.t < 4.4 or L < 4.2:
        return smal_deel(h, o["dk"], kz) if h.t > 4.4 else laag_deel(h, o["dk"], kz, 0.2)
    h.k, h.sp = 1.0, False
    h.vlak(0, L, 0, 2.70, "steen_rood", (0.92, 0.94, 0.92), 0.010)
    kist(g, 0, L, 2.70, 2.78, 0.03, "stuc", (0.92, 0.90, 0.84), 0, "tnb")
    for i in range(3):
        h.raam("klein", (i + 0.5) * L / 3 - 0.39, 3.40, 0.78, min(1.36, h.t - 3.52), kz)
    strepen(h, 0.50, 0.12, 0.42, 2.22, kz, 3, "klein")
    h.deur("deur70", 0.98, 0.95, o["dk"], kader=kz, h=2.22)
    strepen(h, 2.45, 0.34, min(2.4, L - 2.95), 2.00, kz)
    pijpen(h)


def voordak(h, zg, zk, d=0.62, kraam="slaap3", breed=3.2, zijde=0.0):
    """dak dat tot laag voor de gevel doorloopt, met een dakkapel waar de open data de muur hoger maakt"""
    g, L, p = h.g, h.L, h.p
    p.eigenluifel = True
    bekleed(g, 0, L, zg + 0.45, 99, p.pan, p.pt, 0.03)
    schuin(g, p, zg, zg + 1.75 * d, d)
    xs = [x for x in np.arange(0.2, L - 0.2, 0.1) if ztop(g, x, x + 0.1) > zk + 0.95]
    if len(xs) < 11:
        return
    a, b = min(xs), max(xs) + 0.1
    if b - a > breed:
        m = min(max((a + b) / 2, a + breed / 2), b - breed / 2)
        a, b = m - breed / 2, m + breed / 2
    a, b = max(zijde, a), min(L - zijde, b)
    zt = ztop(g, a + 0.05, b - 0.05) - 0.05
    if zt - zk < 0.85:
        return
    kist(g, a, b, zk, zt, 0.40, "verf", WIT, 0, "tnew")
    kist(g, a - 0.14, b + 0.14, zt, zt + 0.14, 0.58, "verf", p.st.goot, 0, "tnewb")
    n = max(1, round((b - a) / 3.0))
    w = (b - a - 0.2) / n
    for i in range(n):
        raam(g, kraam, a + 0.1 + i * w + 0.03, zk + 0.20, w - 0.06, zt - zk - 0.32, WIT, None, 0.412)


def F_bever(h, o):
    """Beverweerd 2000: het dak loopt door tot boven de voordeur, met een brede witte dakkapel"""
    g, L = h.g, h.L
    kz = o["koz"]
    if g.zmax > 6.2 or L < 4.2:
        return F_mar57(h, o) if h.t > 4.6 and L > 4 else laag_deel(h, o["dk"], kz, 0.2)
    h.k, h.sp = 1.0, False
    voordak(h, 2.62, 3.62)
    w = min(2.45, L - 2.5)
    h.vlak(0.42, w + 1.35, 0.10, 2.42, "verf", kz, 0.010)
    strepen(h, 0.50, 0.22, w, 2.12, kz, 2, "een2")
    h.deur("deurglas", 0.58 + w, 0.98, o["dk"], kader=None, h=2.24)


def F_od39(h, o):
    """Otto Doornenbalweg 1939: laag, met een groot oranje dak dat tot vlak boven de ramen doorloopt"""
    g, L = h.g, h.L
    if h.t < 3.5 or L < 4.2:
        if h.t > 2.2 and L > 2.2:
            h.raam("slaap", L / 2 - 0.65, 0.85, 1.3, 1.15, WIT)
        return
    z = min(3.05, h.t - 0.75)
    bekleed(g, 0, L, z + 0.40, 99, h.p.pan, h.p.pt, 0.03)
    schuin(g, h.p, z, h.t - 0.02, 0.62)
    h.k = L / 5.2
    h.raam("slaap", 0.55, 0.82, 1.55, 1.32, WIT)
    h.deur("deurglas", 3.10, 0.95, o["dk"], kader=WIT, h=2.1)
    for a in (2.55, 4.45):
        h.raam("klein", a, 1.62, 0.32, 0.62, WIT)
    h.p.eigenluifel = True


def F_dill91(h, o):
    """Dillenburg 1991: lichte twee-onder-een-kap met een paarsbruine baan op de scheiding en onder de goot"""
    g, L = h.g, h.L
    if h.t < 4.4 or L < 4.4:
        return smal_deel(h, o["dk"], WIT) if h.t > 4.4 else laag_deel(h, o["dk"], WIT, 0.2)
    h.k = 1.0
    d = o["dam"]
    h.vlak(L - 0.62, 0.62, 0, 99, *d, 0.014)
    h.vlak(0, L, h.t - 1.02, 99, *d, 0.012)
    h.vlak(0, L, 0, 0.62, *d, 0.012)
    b = min(2.25, L - 2.4)
    h.raam("smalr", L - 0.70 - b, 3.42, b, min(1.62, h.t - 3.55), WIT, None, 0.02)
    h.raam("strook", 0.55, 4.30, 0.80, 0.46, WIT, None, 0.02)
    h.raam("small", L - 0.70 - b * 0.82, 0.92, b * 0.82, 1.32, WIT)
    h.deur("deurglas", 0.55, 0.98, o["dk"], kader=WIT)


def A_hof75(h, o):
    """achterkant van de rijen uit 1975, die je vanaf de garages ziet: boven een baan van ramen en gekleurde vakken"""
    g, L = h.g, h.L
    if h.t < 4.4 or L < 3.0:
        return huisgevel(g, h.p, "achter")
    h.sp, h.k = False, 1.0
    kl = tuple(h.p.st.goot)
    a, b = 0.42, L - 0.42
    bekleed(g, a, b, 3.36, min(4.78, h.t - 0.24), "verf", kl if max(kl) < 0.6 else V("flesgroen"), 0.012)
    w = (b - a) * 0.40
    for x, n in ((a + 0.04, "small"), (b - w - 0.04, "smalr")):
        h.raam(n, x, 3.40, w, min(1.32, h.t - 3.72), WIT, None, 0.022)
    raam(g, "schuif", a, 0.10, min(2.7, L - 2.0), 2.18, WIT)
    if L > 4.4:
        raam(g, "deurglas", b - 0.95, 0.10, 0.95, 2.12, WIT, None, 0.02)


def F_vrede(h, o):
    """Vredesteinlaan: lange schuur met woningen, deels baksteen met zwarte deuren, deels zwarte planken met tuindeuren"""
    g, L, p = h.g, h.L, h.p
    if h.t < 2.2 or L < 3:
        return
    h.sp, h.k = False, 1.0
    steen = (g.m - p.c) @ np.array([p.front[1], -p.front[0]]) > o["deel"][0]
    n = max(1, round(L / 3.1))
    b = L / n
    for i in range(n):
        x = (i + 0.5) * b
        if steen and i % 3 == 1:
            h.deur("deurglas", x - 0.5, 1.0, o["dk"], kader=o["koz"], boven=0.0)
        elif not steen and i % 3 == 1:
            h.raam("pui3", x - 0.95, 0.10, 1.9, 2.15, o["koz"], None)
            p.deur = p.deur or (pt(g, x, 0, 0.9), g.n)
        else:
            h.raam("roede", x - 0.42, 0.95, 0.84, 1.15, o["koz"], latei=(1.0, 0.88, 0.62) if steen else None)


def F_blind(h, o):
    """dichte gevel: alleen aan de andere kanten zitten ramen"""


def F_dill92(h, o):
    """Dillenburg 1992: gele steen, plat, rode kozijnen en een donkere band tussen de verdiepingen"""
    g, L = h.g, h.L
    rood = V("donkerrood")
    h.k, h.sp = 1.0, False
    bekleed(g, 0, L, 2.62, 3.12, "steen_bruin", (0.92, 1.04, 1.10), 0.012)
    bekleed(g, 0, L, h.t - 0.42, 99, "steen_bruin", (0.92, 1.04, 1.10), 0.012)
    n = max(1, round(L / 5.4))
    b = L / n
    for i in range(n):
        s = i * b
        for z in (0.62, 3.45):
            if z + 1.7 < h.t:
                raam(g, "smalr" if i % 2 else "small", s + 0.7, z, min(2.2, b - 2.4), 1.62, rood)
        if h.p.deur is None or i:
            raam(g, "deurglas", s + b - 1.35, 0.08, 0.95, 2.2, rood, None, 0.02)
            h.p.deur = h.p.deur or (pt(g, s + b - 0.9, 0, 0.8), g.n)
        raam(g, "klein", s + b - 1.25, 3.75, 0.7, 1.1, rood)


def F_od91(h, o):
    """Otto Doornenbalweg 1991: twee ramen boven elkaar met donkere steen ertussen"""
    g, L = h.g, h.L
    if h.t < 4.6 or L < 4.4:
        return smal_deel(h, o["dk"], WIT) if h.t > 4.6 else laag_deel(h, o["dk"], WIT, 0.2)
    h.k, h.sp = 1.0, False
    for a in (0.55, 2.75):
        h.vlak(a, 1.35, 2.20, 3.36, "steen_bruin", (0.98, 1.10, 1.14), 0.014)
        h.raam("slaap", a, 3.36, 1.35, 1.52, WIT)
        h.raam("slaap", a, 0.95, 1.35, 1.28, WIT)
    h.deur("deurglas", 4.30, 0.95, WIT, kader=WIT)
    h.raam("klein", 4.42, 3.55, 0.72, 1.20, WIT)
    pijpen(h, ZINK)


def F_st98(h, o):
    """Steijlingweg 1998: beige rij met pannenluifels boven de woonkamers"""
    g, L = h.g, h.L
    kz = WIT
    if h.t < 3.2:
        if L > 2.2:
            h.sp, h.k = False, 1.0
            h.raam("een2", 0.25, 0.62, L - 0.5, 1.62, kz)
            f = h.p.front / np.hypot(*h.p.front)  # breed raam op de verdieping, boven de pannenluifel
            m = float((np.array(g.a) + g.u * L / 2 - h.p.c) @ np.array([-f[1], f[0]]))
            h.p.o["hoog"] = [("slaap3", m - 1.30, 4.02, 2.60, 1.22)]
        return
    if L < 4.2:
        h.sp, h.k = False, 1.0
        x = max(0.2, L / 2 - 0.5)
        if h.p.deur is None:
            h.deur("deurglas", x, 0.98, o["dk"], kader=kz)
        h.raam("slaap", x - 0.2, 4.50, min(1.35, L - 0.4), 0.74, kz)
        h.raam("klein", x + 1.12, 1.35, 0.42, 0.72, kz)
        return
    F_mar57(h, o)


def F_ml03(h, o):
    """Molenweg 2003: topgevel van lichte steen met een rond raampje, een erker en daarboven een balkon met witte planken"""
    g, L, p = h.g, h.L, h.p
    m = float(g.S[int(np.argmax(g.Z))])
    if g.zmax < 6.4 or L < 4.5:
        if h.t > 2.3 and L > 2.2 and g.zmax < 6.4:
            raam(g, "garage_wit", max(0.15, L / 2 - 1.2), 0.05, min(2.4, L - 0.3), 2.1, WIT, None)
            p.garage = (pt(g, L / 2, 0, 1), g.n, L)
        elif L > 1.4 and h.t > 4.9:
            raam(g, "slaap", max(0.2, L / 2 - 0.65), 3.6, min(1.3, L - 0.4), 1.2, WIT, None, 0.02)
        return
    van_links(h)
    if p.k % 2 == 0:  # de buren zijn gespiegeld
        h.sp = not h.sp
    h.k = L / 6.9
    h.raam("klein", 0.97, 4.08, 0.85, 1.22, WIT)
    h.raam("slaap3", 3.12, 4.24, 2.25, 1.04, WIT)
    if p.deur is None:
        h.deur("deurglas", 0.95, 0.95, o["dk"], kader=WIT)
    h.erker(2.98, 3.05, 1.05, 2.86, 1.05, WIT, WIT, "een2", 1, ("steen_oud", (0.84, 0.74, 0.74)))
    x, w = h.X(2.92, 3.17)
    kist(g, x, x + w, 3.06, 4.18, 1.14, "rabat", R("wit"), 0, "tnewb")
    z = ztop(g, max(0.0, m - 0.3), min(L, m + 0.3))
    if z > 7.4:
        rondje(g, m, 6.98, 0.0, 0.30, V("antraciet"), 0.02)
        rondje(g, m, 6.98, 0.30, 0.38, WIT, 0.045)


# ---------------- jaren zeventig ----------------
def F_dam(h, o):
    """bruine steen tussen gele dammen, met een breed raam op elke verdieping (Kievitlaan, Valklaan, Marijkelaan)"""
    L = h.L
    F_band(h, o)
    if h.t > 4.4 and L > 4.2:
        dammen(h, *o["dam"])


def F_klad(h, o):
    """Marijkelaan en Spechtlaan 1969: verdieping met gekleurde platen, brede witte ramen"""
    g, L = h.g, h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.2
    plaat = ("damwand", (0.85, 0.98, 1.05)) if o["hout_n"] == "groen" else ("verf", V(o["hout_n"]))
    bekleed(g, 0, L, 2.74, 99, *plaat, 0.045)
    kist(g, 0, L, 2.68, 2.74, 0.055, "verf", WIT, 0, "nb")
    h.vlak(1.15, 3.55, 3.32, min(4.74, h.t - 0.1), "verf", WIT, 0.052)
    h.raam("slaap3", 1.20, 3.38, 3.45, 1.28, WIT, None, 0.062)
    h.raam("small", 0.55, 0.70, 2.95, 1.62, WIT)
    h.deur("deurglas", 3.95, 0.95, o["dk"], kader=WIT)
    h.raam("strook", 4.95, 0.95, 0.55, 1.30, WIT)
    kist(g, 0.0, 0.10, 0.05, h.t - 0.05, 0.12, "verf", WIT, 0.045, "new")


def F_twin70(h, o):
    """Marijkelaan 1970: beige twee-onder-een-kap met donkere luifel over de voordeur en de garage"""
    L = h.L
    if h.t < 3.7:
        laag_deel(h, o["dk"], WIT, 0.0)
        kist(h.g, -0.05, L + 0.05, h.t - 0.36, h.t + 0.02, 0.30, "verf", o["dk"], 0, "tnewb")
        return
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.3
    h.raam("slaap3", 1.10, 3.32, 3.1, 1.38, WIT)
    h.raam("een2", 2.75, 0.55, 2.9, 1.82, WIT)
    h.deur("deur70", 0.55, 0.95, o["dk"], kader=V("zwart"), h=2.2)
    h.raam("strook", 1.58, 0.30, 0.55, 1.98, V("zwart"))
    h.luifel(0.1, 2.35, 2.42, 0.85, o["dk"], 0.24)


def F_patr72(h, o):
    """Patrijslaan en Gruttolaan 1972: breed raam met twee smalle ernaast, witte luifel boven de deur"""
    L = h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.2
    h.raam("smalr", 0.55, 3.40, 2.55, 1.30, WIT)
    h.raam("klein", 3.95, 3.34, 0.36, 1.32, WIT)
    h.raam("klein", 4.75, 3.34, 0.36, 1.32, WIT)
    h.raam("een2", 0.45, 0.62, 2.75, 1.68, WIT)
    h.vlak(3.75, 2.2, 0.12, 2.38, "verf", WIT, 0.012)
    h.deur("deurglas", 3.85, 0.95, o["dk"], kader=None, h=2.2)
    h.raam("strook", 4.95, 0.95, 0.85, 1.30, WIT, None, 0.02)
    h.luifel(3.45, 2.75, 2.44, 0.55, WIT, 0.16)


def F_gru68(h, o):
    """Gruttolaan 1968: gele steen, liggend strookraam boven de deur en witte latten op de scheiding"""
    g, L = h.g, h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.3
    h.raam("smalr", 0.50, 3.30, 2.80, 1.58, WIT)
    h.raam("strook", 4.00, 4.36, 1.75, 0.42, V("zwart"))
    h.raam("smalr", 0.45, 0.55, 2.90, 1.78, WIT)
    h.deur("deurglas", 3.85, 0.95, o["dk"], kader=WIT, h=2.2)
    h.vlak(4.85, 1.40, 0.12, 2.36, "verf", V("antraciet"), 0.012)
    for i in range(5):
        h.kist(4.92 + i * 0.28, 0.13, 0.12, 2.36, 0.06, "verf", WIT, 0, "new")


def F_val68(h, o):
    """Valklaan 1968: twee onder een kap, met een gekleurd vak en een balkon met planken naast de scheiding"""
    g, L = h.g, h.L
    if h.t < 3.7:
        return laag_deel(h, WIT, WIT, 0.0)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.4
    kl = VF(*KL[o["hout_n"]])
    hek = V("donkerrood") if o["hout_n"] == "donkerrood" else WIT
    h.raam("smalr", 0.75, 3.30, 2.35, 1.42, WIT)
    h.raam("smalr", 0.75, 0.70, 2.35, 1.62, WIT)
    h.vlak(4.05, 2.30, 0.10, min(5.15, h.t - 0.1), "verf", kl, 0.015)
    h.raam("pui3", 4.20, 2.98, 2.00, 1.98, WIT, None, 0.03)
    h.kist(4.0, 2.4, 2.72, 2.88, 0.75, "beton", (1.2, 1.2, 1.15), 0, "tnewb")
    for z in (2.98, 3.24, 3.50):
        h.kist(4.0, 2.4, z, z + 0.15, 0.75, "verf", hek, 0.70, "tnsewb")
    h.deur("deurglas", 4.25, 0.95, kl if o["hout_n"] == "wit" else WIT, kader=WIT)
    h.raam("strook", 5.30, 1.05, 0.80, 1.15, WIT, None, 0.03)


# ---------------- jaren vijftig en zestig ----------------
def F_b63b(h, o):
    """Prins Bernhardlaan 1963: brede ramen, en in het midden van elk paar een luifel boven de deuren en de berging"""
    g, L = h.g, h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.1
    h.raam("smalr", 0.42, 3.32, 2.75, 1.12, WIT)
    h.raam("strook", 4.35, 3.92, 0.85, 0.46, WIT)
    h.raam("een2", 0.38, 0.66, 2.85, 1.62, WIT)
    h.vlak(3.75, 2.35, 0.10, 2.40, "verf", o.get("kader", WIT), 0.012)
    h.deur("deurglas", 3.85, 0.95, o["dk"], kader=None, h=2.12)
    h.vlak(4.90, 1.20, 0.12, 2.26, "rabat", o.get("berging", R("groen")), 0.022)
    h.luifel(3.60, 2.52, 2.44, 0.80, o.get("luifel", WIT), 0.15)


def F_kj57(h, o):
    """Koningin Julianalaan 1957: rij van oranjerode steen, een klein en een groot raam boven"""
    f = rijhuis(
        [("klein", 0.95, 3.70, 0.62, 0.80), ("slaap", 3.30, 3.30, 1.70, 1.15)],
        [("een2", 3.05, 0.76, 2.10, 1.45)],
        ("deurglas", 0.95, 0.95),
        ref=6.0,
    )
    f(h, o)


def F_pb66(h, o):
    """Prins Bernhardlaan 1966: gele steen, verdieping in roodbruin met drie gelijke ramen op een rij"""
    L = h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.4
    h.vlak(0, 99, 3.40, 5.05, *o["band"], 0.012)
    for a in (0.62, 2.72, 4.82):
        h.raam("een", a, 3.68, 0.98, 0.98, WIT)
    h.raam("een", 0.62, 0.42, 2.35, 1.90, WIT)
    h.deur("deurglas", 4.35, 0.95, o["dk"], kader=WIT)
    h.raam("klein", 3.45, 1.30, 0.42, 0.75, WIT)


def F_tol56(h, o):
    """Tolakkerweg 1956: per huis een smal en een breed raam onder een betonnen latei, soms met een gekleurde plaat eronder"""
    f = rijhuis(
        [("klein", 0.90, 3.28, 0.82, 1.20), ("een2", 3.05, 3.34, 2.85, 1.18)],
        [("smalr", 3.05, 0.66, 2.85, 1.62)],
        ("deurglas", 0.80, 0.98),
        ref=6.8,
    )
    f(h, o)
    if h.t > 4.4 and h.L > 4.2 and o.get("plaat") and h.p.rr.random() < 0.45:
        h.vlak(3.05, 2.85, 2.42, 3.26, "verf", o["plaat"], 0.02)


def F_steijl(h, o):
    """Steijlingweg 1948: hoge goot met alleen een klein raampje eronder, de slaapkamers zitten in de dakkapel"""
    g, L = h.g, h.L
    if h.t < 3.6 or L < 4.2:
        return laag_deel(h, o["dk"], WIT) if L > 2.4 else None
    h.k = L / 5.5
    if h.raam("een", 0.70, 0.72, 1.62, 1.72, WIT):
        h.kist(0.76, 1.50, 2.00, 2.06, 0.05, "verf", WIT, 0.012, "n")
    h.deur("deurglas", 3.05, 0.95, o["dk"], kader=WIT, boven=0.30)
    h.raam("klein", 4.45, 3.42, 0.46, 0.58, WIT)


def F_od51(h, o):
    """Otto Doornenbalweg 1951: brede rijhuizen met bijna vierkante ramen"""
    L = h.L
    if h.t < 3.6 or L < 4.2:
        return laag_deel(h, o["dk"], WIT)
    h.k = L / 7.9
    for a in (0.75, 5.85):
        h.raam("slaap", a, 3.45, 1.30, 1.12, WIT)
    h.raam("een2", 0.70, 0.75, 1.75, 1.62, WIT)
    h.raam("slaap", 5.70, 0.95, 1.45, 1.42, WIT)
    h.deur("deurglas", 3.55, 0.98, o["dk"], kader=WIT)
    h.raam("klein", 4.62, 1.45, 0.40, 0.72, WIT)
    pijpen(h)


def F_od75(h, o):
    """Otto Doornenbalweg 1975: drie ramen boven, donkere luifel boven de deur"""
    L = h.L
    if h.t < 3.7:
        laag_deel(h, WIT, WIT, 0.0)
        return
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.5
    for a in (0.62, 2.62, 4.62):
        h.raam("slaap", a, 3.42, 1.25, 1.18, WIT)
    h.raam("een", 3.35, 0.62, 2.55, 1.72, WIT)
    h.deur("deurglas", 1.45, 0.98, o["dk"], kader=WIT)
    h.luifel(0.95, 2.05, 2.44, 0.70, o["luifel"], 0.22)


def F_vrij(h, o):
    """vrijstaande huizen uit de jaren zeventig en tachtig: grote kap, topgevel met een hoog raam of een balkon"""
    g, L, p = h.g, h.L, h.p
    kz = o["koz"]
    if h.t < 2.2 or L < 1.4:
        return
    top = g.zmax - h.t > 1.6 and g.zmax > 5.2
    if o.get("laag") and g.zmax < 3.7:  # platte uitbouw van een andere steen
        bekleed(g, 0, L, 0, 99, *o["laag"], 0.010)
    if not top and h.t > 4.6:
        return F_mar57(h, o) if L > 4.4 else smal_deel(h, o["dk"], kz)
    h.k, h.sp = 1.0, False
    a, b = 0.55, L - 0.55
    if p.deur is None and L > 3.4:
        h.deur("deurglas", b - 0.98, 0.98, o["dk"], kader=kz, h=min(2.15, h.t - 0.12))
        b -= 1.5
    if o.get("garage") and not getattr(p, "garage", None) and b - a > 2.9:
        raam(g, "garage_wit", a, 0.05, 2.5, min(2.15, h.t - 0.3), V(o["garage"][0]), None, 0.02)
        p.garage = (pt(g, a + 1.25, 0, 1), g.n, L)
        a += 3.0
    n = max(1, int((b - a) // 2.9))
    v = (b - a) / n
    for i in range(n):
        w = min(2.5, v - 0.4)
        if w > 0.5:
            soort_ = ("een2", "smalr", "small")[(i + p.i) % 3] if w > 1.3 else "klein"
            h.raam(soort_, a + (i + 0.5) * v - w / 2, 0.62, w, min(1.65, h.t - 0.80), kz)
    if not top:
        return
    m = float(g.S[int(np.argmax(g.Z))])
    if o.get("strook"):  # donkere of witte baan met ramen boven elkaar
        x, w = m - 0.62, 1.55
        bekleed(g, x, x + w, 2.45, min(g.zmax - 0.35, 8.0), *o["strook"], 0.02)
        h.raam("slaap", x + 0.08, 3.35, w - 0.16, 1.35, kz, None, 0.03)
        h.raam("klein", m - 0.30, 5.45, 0.62, 0.85, kz, None, 0.03)
        h.raam("klein", x + w + 0.75, 3.45, 0.95, 1.25, kz)
    elif o.get("balkon") is not None:
        h.raam("pui3", m - 1.0, 3.0, 2.0, 1.95, kz, None, 0.02)
        for z in (3.02, 3.26, 3.50, 3.74):
            kist(g, m - 1.45, m + 1.45, z, z + 0.13, 0.62, "verf", o["balkon"], 0.56, "tnsew")
        kist(g, m - 1.45, m + 1.45, 2.82, 2.94, 0.64, "beton", (1.1, 1.1, 1.05), 0, "tnewb")
    else:
        h.raam("slaap3", m - 1.1, 3.30, 2.2, 1.30, kz)
        if g.zmax > 7.6:
            h.raam("klein", m - 0.32, 5.55, 0.64, 0.80, kz)


F_pb70 = rijhuis(
    [("smalr", 0.45, 3.42, 2.45, 1.35), ("slaap", 4.05, 3.42, 1.35, 1.35)],
    [("een2", 0.40, 0.60, 2.75, 1.72)],
    ("deurglas", 4.10, 0.98),
    ref=6.2,
)


def F_kaal(h, o):
    """bakstenen topgevel zonder ramen beneden, alleen een klein raam in de top en een deur in de aanbouw"""
    g, L = h.g, h.L
    if g.zmax > 6.0:
        m = float(g.S[int(np.argmax(g.Z))])
        kist(g, 0.0, L, 3.55, 3.68, 0.04, "steen_oud", (0.7, 0.7, 0.7), 0, "tnb")
        h.raam("klein", m - 0.42, 5.10, 0.84, 1.20, o["koz"])
        if o.get("sier"):
            return
    elif L > 2.2 and h.t > 2.2:
        h.sp, h.k = False, 1.0
        if h.p.deur is None:
            h.deur("deurglas", 0.45, 1.0, o["dk"], kader=WIT)
        if L > 3.4:
            h.raam("slaap", 1.85, 0.95, min(1.6, L - 2.2), 1.15, WIT)


# ---------------- nog eens langsgelopen: rijen met een eigen indeling ----------------
def F_drak(h, o):
    """Drakensteyn 1994: beneden lichte steen, de verdieping en het vak boven de deur in bruingrijs"""
    L = h.L
    if h.t < 4.4 or L < 4.2:
        return smal_deel(h, o["dk"], WIT) if h.t > 4.4 else laag_deel(h, o["dk"], WIT, 0.2)
    h.k = L / 5.5
    for x, w, z in ((0.0, 99, 3.12), (3.05, 1.55, 2.36)):
        h.vlak(x, w, z, 99, *o["boven"], 0.012)
    h.raam("smalr", 0.62, 3.36, 1.75, 1.42, WIT, None, 0.022)
    h.raam("klein", 3.22, 3.36, 0.92, 1.42, WIT, None, 0.022)
    h.raam("een2", 0.45, 0.72, 1.85, 1.48, WIT)
    h.deur("deurglas" if h.p.k % 3 else "deur70", 3.18, 0.98, o["dk"], kader=WIT)
    h.raam("klein", 4.58, 1.55, 0.40, 0.55, WIT)
    h.p.eigenluifel = True


def F_b62w(h, o):
    """Prins Bernhardlaan 1962: tussen de gemetselde dammen een witte pui over twee lagen, met de voordeur erin"""
    L = h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.0
    d = V("antraciet")
    h.vlak(1.02, 3.76, 0.10, min(4.98, h.t - 0.06), "verf", WIT, 0.012)
    for a in (1.10, 2.98):
        h.raam("een2", a, 3.44, 1.72, min(1.44, h.t - 3.58), d, None, 0.022)
    h.deur("deurglas", 1.12, 0.94, o["dk"], kader=None, h=2.2)
    h.raam("een2", 2.30, 0.72, 2.40, 1.66, WIT, None, 0.022)
    h.raam("klein", 0.32, 1.52, 0.34, 0.52, WIT)
    h.p.eigenluifel = True


def F_spe65b(h, o):
    """Spechtlaan 1965: grijze natuursteen tussen het raam beneden en dat erboven, een strookje licht boven de deur"""
    L = h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.0
    h.vlak(0.62, 2.42, 2.36, 3.36, "beton", (0.98, 0.98, 1.06), 0.014)
    h.raam("slaap", 1.14, 3.38, 1.38, 1.46, o["koz"], None)
    h.raam("strook", 4.42, 4.40, 0.72, 0.40, o["koz"])
    h.raam("een2", 0.66, 0.66, 2.34, 1.68, WIT)
    h.deur("deurglas", 3.74, 0.95, o["dk"], kader=WIT)


def F_sper(h, o):
    """Sperwerlaan 1970: donkerbruine steen, brede witte ramen en een wit vak naast de voordeur"""
    L = h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.2
    h.raam("smalr", 0.45, 3.36, 3.85, 1.46, WIT)
    h.raam("een2", 0.30, 0.52, 3.12, 1.90, WIT)
    h.vlak(3.50, 1.95, 0.10, 2.42, "verf", WIT, 0.012)
    h.deur("deurglas", 3.60, 0.95, o["dk"], kader=None, h=2.2)
    h.p.eigenluifel = True


def F_mer70(h, o):
    """Merellaan 1970: twee onder een kap van bruine steen, met een breed driedelig raam boven en een donkere luifel die van
    de garage tot over de voordeur loopt"""
    L = h.L
    if h.t < 3.9:
        return garages(h) if h.t > 2.1 and L > 2.4 else None
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 6.1
    h.raam("slaap3", 1.40, 3.42, 3.75, 1.42, o["koz"])
    h.raam("smalr", 2.45, 0.62, 2.85, 1.62, WIT)
    h.deur("deurglas", 0.85, 0.95, o["dk"], kader=WIT)
    h.luifel(0.0, 2.25, 2.42, 0.95, o["dk"], 0.30)


def F_wz59(h, o):
    """Willem de Zwijgerlaan 1959: wit geschilderde rij met een breed en een smal raam boven elkaar"""
    L = h.L
    if h.t < 3.7:
        return laag_deel(h, o["dk"], WIT)
    if L < 4.2:
        return smal_deel(h, o["dk"], WIT)
    h.k = L / 5.9
    br = VF(0.115, 0.085, 0.060)
    h.raam("smalr", 0.55, 3.34, 2.35, 1.46, WIT)
    h.vlak(3.72, 1.22, 3.30, 4.84, "verf", br, 0.012)
    h.raam("klein", 3.86, 3.72, 0.94, 1.04, WIT, None, 0.022)
    h.raam("smalr", 0.55, 0.62, 2.35, 1.72, WIT)
    h.vlak(3.72, 1.22, 0.10, 2.36, "verf", br, 0.012)
    h.deur("deurglas", 3.86, 0.95, o["dk"], kader=None, h=2.16)
    if h.p.rr.random() < 0.4:  # klein pannenluifeltje
        x, w = h.X(3.62, 1.45)
        schuin(h.g, h.p, 2.52, 3.02, 0.72, max(0.02, x), min(L - 0.02, x + w))
    h.p.eigenluifel = True


def F_twee55(h, o):
    """Industrieweg 1955: twee onder een kap met de voordeuren naast elkaar in het midden"""
    h.k = h.L / 6.6
    if h.t < 4.4 or h.L < 4.2:
        return laag_deel(h, o["dk"], WIT)
    h.vlak(0, 99, 0, 0.62, "steen_oud", (1.05, 0.90, 0.86), 0.012)
    h.raam("een2", 1.25, 3.40, 1.75, 1.18, WIT)
    h.raam("klein", 4.35, 3.40, 0.86, 1.18, WIT)
    h.raam("een2", 0.95, 0.80, 2.15, 1.52, WIT)
    h.deur("deurglas", 4.25, 0.98, o["dk"], kader=WIT)
    h.luifel(4.05, 1.40, 2.36, 0.60, o.get("luifel", WIT), 0.10)


def F_plan(h, o):
    """Planetenlaan 1975: grote ramen tussen gemetselde stukken, daarboven alles in gekleurde beplating"""
    g, L, kl = h.g, h.L, h.p.kap
    h.sp, h.k = False, 1.0
    if L < 1.6:
        return
    if h.t > 4.4:  # het hoge blok boven de oprit: onderin een open entree in de schaduw
        b = min(2.6, L - 0.6)
        x = (L - b) / 2
        raam(g, "slaap3" if b > 2.2 else "slaap", x, 3.28, b, min(1.42, h.t - 3.5), WIT, None, 0.03)
        if g.L > 2.4:
            bekleed(g, 0.30, L - 0.30, 0.05, 2.34, "verf", V("antraciet"), 0.012)
            h.deur("deurglas", L - 1.42, 0.98, o["dk"], kader=WIT)
        kist(g, 0, L, 2.36, 2.78, 0.10, *kl, 0, "tnewb")
        return
    n = max(1, round(L / 3.4))
    b = L / n
    for i in range(n):
        if (i + h.p.k) % 2:
            h.raam("pui3", i * b + 0.35, 0.10, b - 0.75, min(2.12, h.t - 0.42), WIT, None, 0.02)
        else:
            h.raam("een2", i * b + 0.35, 0.55, b - 0.75, min(1.68, h.t - 0.85), WIT)
    kist(g, 0, L, max(2.0, h.t - 0.46), h.t - 0.02, 0.24, *kl, 0, "tnewb")


def F_havik(h, o):
    """Havikskruid 1977: topgevel met een smal raam en donkere lamellen erboven tot onder de nok"""
    g, L, p = h.g, h.L, h.p
    if g.zmax - h.t < 2.0 or L < 5.5:
        return F_vogel(h, o)
    h.k = 1.0
    h.sp = False
    m = float(g.S[int(np.argmax(g.Z))])
    om = p.k % 2 == 1  # de buren zijn gespiegeld
    X = lambda a, w: L - a - w if om else a
    b = 1.12
    a = m if om else m - b
    bekleed(g, a, a + b, 4.62, 99, *o["kap"], 0.03)
    for z in np.arange(4.80, ztop(g, a, a + b) + 1.2, 0.16):  # lamellen
        t = min(ztop(g, a, a + 0.05), 99), min(ztop(g, a + b - 0.05, a + b), 99)
        if min(t) > z + 0.06:
            kist(g, a + 0.04, a + b - 0.04, float(z), float(z) + 0.05, 0.055, "verf", V("lood"), 0.03, "tn")
    raam(g, "smalr", a + 0.03, 3.24, b - 0.06, 1.36, WIT, None, 0.035)
    h.raam("klein", X(4.60, 0.70), 3.30, 0.70, 1.28, WIT)
    h.raam("klein", X(0.55, 0.45), 0.85, 0.45, 1.35, WIT)
    h.raam("een2", X(3.45, 1.80), 0.90, 1.80, 1.28, WIT)


def plaats(g, p):
    """zet een plek in meters om naar de afstand vanaf de linkerkant van deze muur. Aan de voor- en achterkant telt een plek
    vanaf het midden van het pand naar rechts, gezien vanaf de straat; opzij vanaf het midden naar achteren"""
    f = p.front / np.hypot(*p.front)
    r = np.array([-f[1], f[0]])
    c, k = float(g.n @ f), float(g.n @ r)
    as_, keer = (r, c < 0) if abs(c) > 0.7 else (-f, k < 0)
    x0 = float((np.array(g.a) - p.c) @ as_)
    return (lambda x, w: x0 - x - w) if keer else (lambda x, w: x - x0)


def zijde(g, p):
    """welke lijst bij deze muur hoort: rechts en links gezien vanaf de straat, of achterom"""
    f = p.front / np.hypot(*p.front)
    k = float(g.n @ np.array([-f[1], f[0]]))
    return "rechts" if k > 0.75 else "links" if k < -0.75 else "achterom" if g.n @ f < -0.75 else None


def rondje(g, x, z, r0, r1, kleur, uit, van=0.0, tot=2 * math.pi):
    """ring of schijf op de muur, met het midden op (x, z)"""
    n = max(6, round(14 * (tot - van) / (2 * math.pi)))
    P = lambda c, r: pt(g, x + r * math.cos(c), z + r * math.sin(c), uit)
    for j in range(n):
        a, b = van + (tot - van) * j / n, van + (tot - van) * (j + 1) / n
        q = (P(a, r0), P(a, r1), P(b, r1), P(b, r0))
        BK.quad(q, ((0, 0), (1, 0), (1, 1), (0, 1)), LI["verf"], kleur, n=(*g.n, 0), k=g.k)


F_iren = rijhuis(  # Prinses Irenelaan 1957: klein vierkant raam boven de deur, groot raam ernaast
    [("klein", 1.02, 4.02, 0.80, 0.84), ("slaap", 3.38, 3.72, 1.56, 1.38)],
    [("een", 2.76, 0.62, 2.34, 1.70)],
    ("deurglas", 0.92, 0.95, 0.0),
    ref=6.1,
)
F_marg = rijhuis(  # Prinses Margrietlaan 1957: twee gelijke ramen boven, deur met een smal bovenlicht
    [("slaap", 1.12, 3.92, 1.34, 1.44), ("slaap", 3.66, 3.92, 1.34, 1.44)],
    [("een2", 2.50, 0.86, 2.48, 1.82)],
    ("deurglas", 1.02, 0.95, 0.30),
    ref=6.0,
)


F_val66 = rijhuis(  # Valklaan 1966
    [("slaap", 0.72, 3.42, 1.50, 1.18), ("slaap", 3.55, 3.42, 1.50, 1.18)],
    [("een", 2.85, 0.74, 2.45, 1.50)],
    ("deurglas", 0.66, 0.95),
    wc=[1.86],
    extra=e_deurvak,
)


F_patr67 = rijhuis(  # Patrijslaan 1967: klein vierkant raam naast een breed raam
    [("klein", 1.40, 4.66, 0.82, 0.82), ("slaap3", 3.35, 4.14, 2.75, 1.42)],
    [("een", 3.30, 0.82, 2.80, 1.72)],
    ("deurglas", 1.32, 0.95),
    ref=6.9,
)


def F_val67(h, o):
    """Valklaan 1967: bungalow met links een raam, in het midden de deur met een smal raam ernaast en rechts een breed raam"""
    g, L, kz = h.g, h.L, o["koz"]
    if L < 10 or h.t < 2.4:
        return F_bung(h, o)
    van_links(h)
    h.k = L / 13.0
    h.raam("slaap", 1.00, 0.92, 1.80, 1.28, kz)
    h.deur("deur70", 5.05, 0.98, o["dk"], kader=kz, h=min(2.12, h.t - 0.2))
    h.raam("deurglas", 6.12, 0.12, 0.72, min(2.12, h.t - 0.2), kz)
    h.raam("smalr", 9.60, 0.80, 2.30, 1.40, kz)


def F_prins00(h, o):
    """Prinsenlaan 2000: grijze topgevel, aan de lage kant een garage met een lange luifel, aan de andere kant rode steen"""
    p = h.p
    if not hasattr(p, "wat00"):
        f = p.front / np.hypot(*p.front)
        r = np.array([-f[1], f[0]])
        P = [
            (float((np.array(g.a) + g.u * s - p.c) @ r), float(z))
            for g in p.G
            if g.n @ f > 0.75 and g.zmax > 4.6
            for s, z in zip(g.S, g.Z)
        ]
        a, b, top = min(P), max(P), max(P, key=lambda q: q[1])[0]
        goot_l = max(z for x, z in P if x < a[0] + 1.6)
        goot_r = max(z for x, z in P if x > b[0] - 1.6)
        k = 1 if goot_r < goot_l else -1  # de kant van de garage: daar is de goot het laagst
        laag, hoog = (b[0], a[0]) if k > 0 else (a[0], b[0])

        def bij(x0, x1):  # van - tot vanaf de nok, met de garagekant als plus
            u, v = sorted((top + k * x0, top + k * x1))
            return u, v - u

        ver = abs(hoog - top)
        x, w = bij(-ver - 3.0, 1.0)
        p.wat00 = [("vlak", x, 0.0, w, 3.02, o["laag"])]
        for soort, x0, x1, z, hh in (
            ("slaap3", -min(4.1, ver - 0.4), -0.45, 0.78, 1.42),
            ("slaap", -min(2.8, ver - 1.2), -0.45, 3.62, 1.45),
            ("klein", 1.35, 2.25, 3.36, 1.86),
        ):
            x, w = bij(x0, x1)
            p.wat00.append((soort, x, z, w, hh))
        r_ = abs(laag - top)
        x, w = bij(r_ - 4.25, r_ - 0.15)
        p.wat00.append(("garage", x, 0.05, w, 2.32, V("hout"), "garage_hout"))
        x, w = bij(r_ - 5.60, r_ - 4.60)
        p.wat00.append(("deur", x, 0.1, w, 2.15))
        x, w = bij(1.05, r_)
        p.wat00.append(("luifel", x, 2.50, w, 0.24, WIT, 1.25))
    F_plek(h, dict(o, wat=p.wat00))


def F_plek(h, o):
    """los huis met alles op zijn echte plek. o["wat"] = lijst van (soort, x, onderkant, breedte, hoogte[, kleur[, extra]]),
    x = linkerkant in meters naar rechts vanaf het midden van het pand, gezien vanaf de straat. Soort is een raam (met een +
    erachter: met luiken), of deur, dubbel (deur met ramen ernaast), garage, boog (raam met ronde bovenkant), boogdeur, rond,
    erker, luifel, vlak (kleur = (materiaal, tint)), kist (extra = hoe ver hij uitsteekt), scherm (zonnescherm) of balkon
    """
    g, p, L = h.g, h.p, h.L
    h.sp, h.k = False, 1.0
    kz = o["koz"]
    if o.get("plint") is not None and L > 1.0:
        kist(g, 0, L, -0.05, o.get("ph", 0.42), 0.025, "verf", o["plint"], 0, "tn")
    if o.get("top_hout") is not None and g.zmax - h.t > 1.4:
        bekleed(g, 0, L, g.zmax - o.get("th", 1.9), 99, "rabat", o["top_hout"], 0.05)
    if o.get("sier") and g.zmax - h.t > 1.2:
        sier(g, o["sier"], golf=o.get("golf", False))
    plek = plaats(g, p)
    al = p.__dict__.setdefault("gezet", set())
    p.__dict__.setdefault("lijsten", {})[id(o["wat"])] = o["wat"], al  # test/gevels.py kijkt of alles een plek kreeg
    p.eigenluifel = True
    for i, (wat, x, z, w, hh, *rest) in enumerate(o["wat"]):
        s = plek(x, w)
        # een kleurvlak in een topgevel wordt langs het dak afgesneden, dus daar telt het hoogste punt
        top = g.zmax if wat == "vlak" else ztop(g, max(0, s), min(L, s + w))
        if i in al or not -0.02 <= s + w / 2 <= L + 0.02 or top < z + min(hh, 0.6):
            continue
        al.add(i)
        kl = rest[0] if rest and rest[0] is not None else None
        ex = rest[1] if len(rest) > 1 else None
        luik = o.get("luik") if wat.endswith("+") else None
        wat = wat.rstrip("+")
        m = s + w / 2
        if wat == "deur":
            b = 0.36 if h.t > hh + 0.75 and hh < 2.2 else 0
            h.deur(ex or "deurglas", s, w, kl or o["dk"], kader=kz, h=hh, boven=b)
        elif wat == "dubbel":
            bekleed(g, s, s + w, 0.10, 0.18 + hh, "verf", kl or kz, 0.010)
            h.deur(ex or "deurglas", m - 0.48, 0.96, o["dk"], kader=None, h=hh)
            for q in (s + 0.08, m + 0.56):
                raam(g, "klein", q, 0.50, w / 2 - 0.64, hh - 0.44, kl or kz, None, 0.02)
        elif wat == "garage":
            raam(g, ex or "garage_wit", s, z, w, hh, kl or WIT, None, 0.02)
            p.garage = (pt(g, m, 0, 1), g.n, L)
        elif wat == "boog":
            boograam(g, m, z, w, hh, kl or kz)
            if luik is not None:
                for q in (s - 0.03 - w * 0.45, s + w + 0.03):
                    kist(g, q, q + w * 0.45, z - 0.02, z + hh - w * 0.22, 0.045, "rabat", luik, 0.0, "tnew")
        elif wat == "boogdeur":  # dubbele deur met een halfrond bovenlicht
            r = w / 2
            zb = z + hh - r
            raam(g, "garage_wit", s, z, r - 0.02, zb - z - 0.06, kl or kz, None, 0.02)
            raam(g, "garage_wit", m + 0.02, z, r - 0.02, zb - z - 0.06, kl or kz, None, 0.02)
            rondje(g, m, zb, 0.0, r - 0.07, V("antraciet"), 0.02, 0.0, math.pi)
            rondje(g, m, zb, r - 0.09, r + 0.06, kz, 0.045, 0.0, math.pi)
            rondje(g, m, zb, r * 0.40, r * 0.40 + 0.05, kz, 0.035, 0.0, math.pi)
            for a in np.linspace(0.0, math.pi, 6):
                rondje(g, m, zb, 0.0, r - 0.06, kz, 0.035, a - 0.035, a + 0.035)
            p.deur = p.deur or (pt(g, m, 0, 0.8), g.n)
        elif wat == "rond":
            rondje(g, m, z + w / 2, 0.0, w / 2, V("antraciet"), 0.02)
            rondje(g, m, z + w / 2, w / 2, w / 2 + 0.09, kl or kz, 0.045)
        elif wat == "erker":
            h.erker(s, w, z, z + hh, ex or 0.6, kl or kz, p.st.goot, "een2", max(1, round(w / 1.3)))
        elif wat == "luifel":
            h.luifel(s, w, z, ex or 0.8, kl or p.st.goot, hh)
        elif wat == "vlak":
            bekleed(g, s, s + w, z, z + hh, *kl, 0.012)
        elif wat == "kist":
            kist(g, max(0, s), min(L, s + w), z, z + hh, ex or 0.1, "verf", kl or kz, 0, "tnewb")
        elif wat == "scherm":
            h.scherm(s, w, z, kl, hh)
        elif wat == "balkon":
            kist(g, s, s + w, z - 0.16, z, 1.1, "beton", (1.15, 1.15, 1.10), 0, "tnewb")
            for q in (0.08, 0.32, 0.56, 0.80):
                kist(g, s, s + w, z + q, z + q + 0.15, 1.1, "verf", kl or kz, 1.05, "tnsew")
        else:
            h.raam(wat, s, z, w, hh, kl or kz, None if z < 0.35 else "verf", 0.02, luik=luik)
