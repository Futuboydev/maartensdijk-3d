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
        return
    if L < 4.2:
        h.sp, h.k = False, 1.0
        x = max(0.2, L / 2 - 0.5)
        if h.p.deur is None:
            h.deur("deurglas", x, 0.98, o["dk"], kader=kz)
        h.raam("slaap", x - 0.1, 3.72, min(1.2, L - 0.5), 0.80, kz)
        return
    F_mar57(h, o)


def F_ml03(h, o):
    """Molenweg 2003: topgevel van lichte steen met een rond raampje en een wit balkonhek"""
    g, L, p = h.g, h.L, h.p
    m = float(g.S[int(np.argmax(g.Z))])
    if g.zmax < 6.4 or L < 2.0:
        if h.t > 2.3 and L > 2.2 and g.zmax < 6.4:
            raam(g, "garage_wit", max(0.15, L / 2 - 1.2), 0.05, min(2.4, L - 0.3), 2.1, WIT, None)
            p.garage = (pt(g, L / 2, 0, 1), g.n, L)
        return
    c = float(np.clip(m, 1.2, L - 1.2)) if L > 2.4 else L / 2
    w = min(2.3, L - 0.35)
    x = float(np.clip(c - w / 2, 0.15, L - w - 0.15))
    raam(g, "een2", x, 0.55, w, 1.75, WIT, None, 0.03)
    kist(g, x - 0.12, x + w + 0.12, 2.42, 2.58, 0.36, "verf", WIT, 0, "tnewb")
    raam(g, "slaap3", x + 0.15, 3.45, w - 0.3, 1.42, WIT, None, 0.02)
    for z in (3.02, 3.22, 3.42, 3.62):
        kist(g, x - 0.05, x + w + 0.05, z, z + 0.13, 0.30, "verf", WIT, 0.24, "tnew")
    if ztop(g, max(0, m - 0.35), min(L, m + 0.35)) > 7.2:
        raam(g, "klein", min(max(0.1, m - 0.3), L - 0.7), 6.35, 0.6, 0.62, V("blauw"))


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
    """Tolakkerweg 1956: per huis een smal en een breed raam onder een betonnen latei"""
    f = rijhuis(
        [("klein", 0.90, 3.28, 0.82, 1.20), ("slaap3", 3.15, 3.34, 2.65, 1.12)],
        [("smalr", 3.00, 0.66, 2.85, 1.62)],
        ("deurglas", 0.80, 0.98),
        ref=6.8,
    )
    f(h, o)


def F_steijl(h, o):
    """Steijlingweg 1948: hoge goot met alleen twee kleine raampjes eronder, de slaapkamers zitten in de dakkapel"""
    g, L = h.g, h.L
    if h.t < 3.6 or L < 4.2:
        return laag_deel(h, o["dk"], WIT) if L > 2.4 else None
    h.k = L / 5.5
    h.raam("schuif", 0.75, 0.75, 1.45, 1.72, WIT)
    h.deur("deurglas", 3.35, 0.95, o["dk"], kader=WIT, boven=0.30)
    for a in (2.95, 4.30):
        h.raam("klein", a, 3.42, 0.42, 0.55, WIT)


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
    if not top and h.t > 4.6:
        return F_mar57(h, o) if L > 4.4 else smal_deel(h, o["dk"], kz)
    h.k, h.sp = 1.0, False
    a, b = 0.55, L - 0.55
    if p.deur is None and L > 3.4:
        h.deur("deurglas", b - 0.98, 0.98, o["dk"], kader=kz, h=min(2.15, h.t - 0.12))
        b -= 1.5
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
