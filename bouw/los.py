"""Losse huizen (Dorpsweg) en bijzondere gebouwen, elk met een eigen beschrijving."""

from blokken import *
import winkel
from scipy.spatial import cKDTree
from straatpunt import S as STRATEN


def F_los(h, o):
    g, L, p = h.g, h.L, h.p
    kz = o["koz"]
    h.sp = False
    h.k = 1.0
    if o.get("plint") is not None and L > 1.0:
        kist(g, 0, L, -0.05, o.get("ph", 0.42), 0.025, "verf", o["plint"], 0, "tn")
    if o.get("band"):
        for z in o["band"]:
            bekleed(g, 0, L, z, z + 0.10, "stuc", (1.1, 1.05, 0.95), 0.02)
    if o.get("top_hout") is not None and g.zmax - h.t > 1.4:
        zt = g.zmax - o.get("th", 1.9)
        bekleed(g, 0, L, zt, 99, "rabat", o["top_hout"], 0.05)
    if o.get("sier") and g.zmax - h.t > 1.2:
        sier(g, o["sier"], golf=o.get("golf", True))
    if h.t < 2.05 or L < o.get("minl", 1.25):
        return
    if o.get("loggia") and L > 7:
        return loggia(h, o)
    if o.get("schuurdeur") is not None and p.deur is None and L > 3.6:
        b = min(2.9, L - 0.8)
        raam(
            g,
            "garage_wit",
            L / 2 - b / 2,
            0.05,
            b,
            min(2.9, ztop(g, L / 2 - b / 2, L / 2 + b / 2) - 0.25),
            o["schuurdeur"],
            None,
            0.02,
        )
        p.deur = (pt(g, L / 2, 0, 1.0), g.n)
        return
    twee = h.t > 4.55 and not ((o.get("mans") or o.get("boog")) and not is_goot(g))
    if o.get("luifel") is not None and L > 1.5 and h.t > 2.3:  # donkere band boven de ramen
        kist(g, 0.05, L - 0.05, 2.36, 2.50, 0.55, "verf", o["luifel"], 0, "tnewb")
    w0, h0 = o.get("maat", (1.15, 1.62))
    zs = o.get("zs", 0.80)
    hh = min(h0, h.t - zs - 0.22)
    eerst = p.deur is None and o.get("dp", 0.5) is not None and L > 2.4
    # nb en n2 gelden voor de hele voorkant: verdelen over de delen van de gevel
    voor = (
        [q.L for q in getattr(p, "D", ()) if q.n @ p.front > 0.75 and q.L > 1.5 and q.zmax > 2.2]
        if g.n @ p.front > 0.75
        else []
    )
    deel = min(1.0, L / max(sum(voor), 0.1)) if len(voor) > 1 else 1.0
    if o.get("winkel") and (eerst or voor and L > 3.0):
        n = max(1, int((L - 1.2) // 3.3))  # zoveel ramen op de verdieping
        winkel.pui(
            p,
            g,
            0.12,
            L - 0.12,
            o.get("soort", "kantoor"),
            o.get("wkoz", WIT),
            o["winkel"],
            deur=o.get("dp", 0.5) if eerst else None,
            z1=min(2.62, h.t - 0.7),
            **o.get("pui", {}),
        )
        p.deur = p.deur or (pt(g, L / 2, 0, 1.0), g.n)
    else:
        n = max(1, round(o["nb"] * deel)) if o.get("nb") else max(1, round(L / o.get("bb", 2.55)))
        di = min(n - 1, int(o.get("dp", 0.5) * n)) if eerst else -1
        if o.get("dd") and eerst:
            h.deur(
                o.get("dn", "deurglas"),
                L / 2 - 1.12,
                1.0,
                o["dk"],
                kader=o.get("kader", kz),
                boven=0.4 if h.t > 3.0 else 0,
            )
            h.deur(
                o.get("dn", "deurglas"),
                L / 2 + 0.12,
                1.0,
                o["dk"],
                kader=o.get("kader", kz),
                boven=0.4 if h.t > 3.0 else 0,
            )
            di = -1
            xs = [x for i in range(max(2, n - 1)) for x in [(i + 0.5) * L / max(2, n - 1)] if abs(x - L / 2) > 1.9]
        elif o.get("bx"):  # vaste plekken voor de ramen beneden
            xs, di = [x for x, *_ in plekken_op(p, g, [(b, w0) for b in o["bx"]])], -1
            n = max(1, min(n, len(xs)))
        else:
            xs = [(i + 0.5) * L / n for i in range(n)]
        if o.get("erk") and L > 4 and h.t > 2.7:  # erker: (plek, breedte)
            ((ex, ew),) = plekken_op(p, g, [o["erk"]])
            if h.erker(ex - ew / 2, ew, 0.62, 2.42, 0.60, o.get("ekoz", kz), p.st.goot, "stolp", 2):
                xs = [x for x in xs if abs(x - ex) > (ew + w0) / 2 + 0.1]
        for i, x in enumerate(xs):
            if i == di and not o.get("dd"):
                h.deur(
                    o.get("dn", "deurglas"),
                    x - 0.52,
                    1.04,
                    o["dk"],
                    kader=o.get("kader", kz),
                    boven=0.42 if h.t > 2.95 else 0,
                )
                continue
            w = min(w0, L / max(n, 1) - 0.35)
            h.raam(o.get("ro", "stolp"), x - w / 2, zs, w, hh, kz, luik=o.get("luik"))
            if o.get("scherm") is not None and L > 5:
                h.scherm(x - w / 2 - 0.1, w + 0.2, zs + hh + 0.05, o["scherm"], 0.7)
    m = float(g.S[int(np.argmax(g.Z))])
    if twee:
        nb = max(1, round(o["n2"] * deel)) if o.get("n2") else n
        for i in range(nb):
            x = (i + 0.5) * L / nb
            w = min(o.get("m2", (w0 * 0.92, 1.35))[0], L / nb - 0.35)
            h.raam(
                o.get("rb", o.get("ro", "stolp")),
                x - w / 2,
                o.get("z2", 3.42),
                w,
                min(o.get("m2", (0, 1.35))[1], h.t - 3.55),
                kz,
            )
    elif g.zmax > 5.3 and (L > 4.2 or o.get("tx")) and not h.kap:
        nt = o.get("nt", 2)
        w = o.get("mt", (1.0, 1.32))
        kt = o.get("kt", kz)
        if o.get("boog"):
            boograam(g, m, 3.35, 1.5, 1.75, kz)
        elif o.get("tx"):  # vaste plekken voor de ramen in de topgevel
            for x, *_ in plekken_op(p, g, [(b, w[0]) for b in o["tx"]]):
                h.raam(o.get("rt", "stolp"), x - w[0] / 2, 3.32, w[0], w[1], kt, luik=o.get("luik"))
        else:
            for i in range(nt):
                h.raam(
                    o.get("rt", "stolp"), m + (i - (nt - 1) / 2) * o.get("st", 1.75) - w[0] / 2, 3.32, w[0], w[1], kt
                )
            if o.get("bloembak") is not None:
                b = (nt - 1) * o.get("st", 1.75) + w[0] + 0.5
                kist(g, m - b / 2, m + b / 2, 3.04, 3.26, 0.24, "verf", o["bloembak"], 0, "tnewb")
        if g.zmax > 7.6 and not o.get("boog"):
            h.raam("klein", m - 0.36, 5.85, 0.72, 0.82, kz)


def loggia(h, o):
    """winkel met woning erboven: witte pui over twee lagen, met een balkon ertussen"""
    g, L, p = h.g, h.L, h.p
    a, b = (f * L for f in o["loggia"])
    n = max(2, round((b - a) / 3.1))
    v = (b - a) / n
    kamer = winkel.Kamer(g, a, b, o.get("soort", "kantoor"))
    winkel.onthoud(g, a, 0.05, b - a, 2.55)
    for i in range(n):
        x = a + i * v
        if i == n // 2:  # winkeldeur, en de deur naar de woning erboven
            winkel.deurglas(g, kamer, x + 0.30, 1.0, 2.55, WIT)
            raam(g, "deur70", x + 1.75, 0.10, 0.95, 2.45, WIT, None, 0.03)
            p.deur = p.deur or (pt(g, x + 0.80, 0, 1.0), g.n)
        else:
            winkel.glas(g, kamer, x + 0.10, 0.42, v - 0.20, 2.16, 0.03)
            for q in (x + 0.10, x + v / 2, x + v - 0.10):
                winkel.stijl_(g, q, 0.40, 2.58, WIT)
            for z in (0.36, 2.52):
                winkel.regel(g, x + 0.07, x + v - 0.07, z, WIT)
        raam(g, "pui3", x + 0.10, 3.14, v - 0.20, min(2.3, h.t - 3.4), WIT, None, 0.03)
    for x in (a - 0.16, a + round(n / 2) * v - 0.08, b):
        kist(g, x, x + 0.16, 0.05, min(5.6, h.t - 0.1), 0.62, "verf", WIT, 0, "tnew")
    kist(g, a - 0.16, b + 0.16, 2.72, 2.98, 0.70, "verf", WIT, 0, "tnewb")
    kist(g, a, b, 2.98, 3.62, 0.66, "verf", VF(0.42, 0.43, 0.43), 0.62, "tnsew")


def kapelpoort(p):
    """voorhuisje van een oude schuur met zwarte dubbele deuren en een klein raam erboven"""
    v = sorted((g for g in p.G if g.n @ p.front > 0.9 and 1.5 < g.L < 2.4 and g.zmax < 4.8), key=lambda g: g.m @ g.u)
    if len(v) < 2:
        return
    g = v[0]
    m = g.L
    raam(g, "deurglas", m - 0.62, 0.05, 1.24, 2.15, V("creme"), None, 0.03)
    for x in (m - 1.34, m + 0.70):
        kist(g, x, x + 0.64, 0.10, 2.16, 0.07, "verf", V("zwart"), 0, "tnew")
    raam(g, "klein", m - 0.28, 2.72, 0.56, 0.78, V("antraciet"), None, 0.02)
    p.deur = (pt(g, m, 0, 1.0), g.n)


def schuurpoort(p):
    """oude schuur aan de Dorpsweg: zwarte planken met een dubbele deur, in de top een rond raampje"""
    g = max((g for g in p.G if g.n @ p.front > 0.9), key=lambda g: g.zmax)
    m = float(g.S[int(np.argmax(g.Z))])
    bekleed(g, 0.25, g.L - 0.25, 0.05, 2.95, "rabat", R("zwart"), 0.03)
    for x in (m - 1.32, m + 0.02):
        raam(g, "garage_wit", x, 0.06, 1.30, 2.25, V("flesgroen"), None, 0.05)
        raam(g, "roede", x + 0.30, 1.45, 0.70, 0.62, V("antraciet"), None, 0.06)
    for x, w, z, h in ((m - 1.42, 0.10, 0.0, 2.42), (m + 1.32, 0.10, 0.0, 2.42), (m - 1.42, 2.84, 2.32, 0.10)):
        kist(g, x, x + w, z, z + h, 0.09, "verf", V("antraciet"), 0, "tnew")
    r, n = 0.42, 14  # rond raampje
    z = min(4.55, ztop(g, m - 0.5, m + 0.5) - 0.65)
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        P = lambda q, w, o: pt(g, m + w * math.cos(q), z + w * math.sin(q), o)
        BK.quad(
            (P(a, 0, 0.02), P(a, r, 0.02), P(b, r, 0.02), P(b, 0, 0.02)),
            ((0, 0), (1, 0), (1, 1), (0, 1)),
            LI["verf"],
            V("zwart"),
            n=(*g.n, 0),
            k=g.k,
        )
        BK.quad(
            (P(a, r, 0.05), P(a, r + 0.09, 0.05), P(b, r + 0.09, 0.05), P(b, r, 0.05)),
            ((0, 0), (1, 0), (1, 1), (0, 1)),
            LI["verf"],
            WIT,
            n=(*g.n, 0),
            k=g.k,
        )
    p.deur = (pt(g, m, 0, 1.0), g.n)


def puntgevels(p):
    """winkel aan de Dorpsweg met een steile zwarte kap: twee houten topgevels steken erdoorheen"""
    g = max((g for g in p.G if g.n @ p.front > 0.9), key=lambda g: g.L)
    for m, b in ((g.L * 0.50, 4.3), (g.L * 0.86, 4.1)):
        x0, x1, zk, zt, d = m - b / 2, m + b / 2, 4.35, 8.1, 0.50
        n3 = (*g.n, 0)
        for q in (((x0, 2.95), (x1, 2.95), (x1, zk), (x0, zk)), ((x0, zk), (x1, zk), (m, zt), (m, zt))):
            BK.quad([pt(g, x, z, d) for x, z in q], q, LI["rabat"], R("bruin"), n=n3, k=g.k)
        l = math.hypot(b / 2, zt - zk)
        diep = 5.0
        for s, xa in ((-1, x0), (1, x1)):  # dakvlakken en wangen
            P = (pt(g, xa, zk, d + 0.16), pt(g, xa, zk, -diep), pt(g, m, zt, -diep), pt(g, m, zt, d + 0.16))
            U = ((0, 0), (diep, 0), (diep, l), (0, l))
            P, U = (P, U) if s > 0 else (P[::-1], U[::-1])
            BK.quad(P, U, LI[p.pan], p.pt, k=g.k)
            Q = (pt(g, xa, 2.95, d), pt(g, xa, 2.95, -0.1), pt(g, xa, zk, -0.1), pt(g, xa, zk, d))
            V_ = ((0, 0), (0.6, 0), (0.6, 1.4), (0, 1.4))
            Q, V_ = (Q, V_) if s > 0 else (Q[::-1], V_[::-1])
            BK.quad(Q, V_, LI["rabat"], R("bruin"), k=g.k)
            R_ = ((xa, zk - 0.18), (m, zt - 0.18), (m, zt + 0.06), (xa, zk + 0.06))
            R_ = R_ if s < 0 else R_[::-1]
            BK.quad([pt(g, x, z, d + 0.17) for x, z in R_], R_, LI["verf"], WIT, n=n3, k=g.k)
        for x in (m - 1.02, m + 0.14):
            raam(g, "slaap", x, 3.70, 0.88, 1.25, WIT, None, d + 0.015)


# ---------------- bijzondere gebouwen ----------------
def staaf(g, s, z0, o0, z1, o1, kl, b=0.07):  # schuine staander in het vlak loodrecht op de gevel
    for q in (-b / 2, b / 2):
        BK.quad(
            (
                (pt(g, s + q, z0, o0), pt(g, s + q, z1, o1), pt(g, s + q, z1 + b, o1), pt(g, s + q, z0 + b, o0))
                if q > 0
                else (pt(g, s + q, z1, o1), pt(g, s + q, z0, o0), pt(g, s + q, z0 + b, o0), pt(g, s + q, z1 + b, o1))
            ),
            ((0, 0), (1, 0), (1, 0.1), (0, 0.1)),
            LI["verf"],
            kl,
            k=g.k,
        )
    BK.quad(
        (pt(g, s - b / 2, z1, o1), pt(g, s - b / 2, z0, o0), pt(g, s + b / 2, z0, o0), pt(g, s + b / 2, z1, o1)),
        ((0, 0), (1, 0), (1, 0.1), (0, 0.1)),
        LI["verf"],
        kl,
        k=g.k,
    )


# het winkelcentrum: per gebouw de winkels aan het plein, van links naar rechts, met hun breedte in meters
PLEIN = np.array([-566.0, -265.0])
WINKELS = {
    "679769": (("kapper", 8), ("boeken", 8), ("drogist", 9), ("supermarkt", 25)),
    "660305": (("bakker", 9), ("bloemist", 8), ("slager", 9), ("kleding", 10), ("eetzaak", 9)),
    "680878": (("kantoor", 12),),
}
PUI_ = {  # kleur van de stijlen en de band
    "supermarkt": (V("antraciet"), VF(0.40, 0.41, 0.42)),
    "bakker": (V("bruin"), V("creme")),
    "bloemist": (V("flesgroen"), V("flesgroen")),
    "kapper": (V("zwart"), V("zwart")),
    "drogist": (V("wit"), VF(0.10, 0.24, 0.30)),
    "boeken": (V("navy"), V("navy")),
    "kleding": (V("zwart"), VF(0.30, 0.29, 0.27)),
    "eetzaak": (V("antraciet"), V("donkerrood")),
    "slager": (V("wit"), V("donkerrood")),
    "kantoor": (V("helblauw"), VF(0.50, 0.51, 0.52)),
}


def winkelrij(p, g):
    """de puien aan het plein, gescheiden door muurdammen"""
    rij_ = WINKELS[str(p.id)[-6:]]
    maat = g.L / sum(b for _, b in rij_)
    s = 0.0
    for i, (soort, b) in enumerate(rij_):
        koz, band = PUI_[soort]
        deur = {"supermarkt": 0.22, "kantoor": 0.5}.get(soort, (0.18, 0.82, 0.5)[(i + p.i) % 3])
        winkel.pui(p, g, s + 0.22, s + b * maat - 0.22, soort, koz, band, deur, z1=2.60, hoog=0.42, buiten=1)
        s += b * maat


def achterkant(p, g, t):
    """de kant van de bevoorrading: stalen deuren, een rolluik en een rooster"""
    n = max(1, round(g.L / 6.5))
    b = g.L / n
    for i in range(n):
        m = (i + 0.5) * b
        if g.L > 9 and i % 3 == 1 and t > 3.2:
            raam(g, "garage_wit", m - 1.5, 0.05, 3.0, 2.75, V("grijs"), None, 0.02)
        elif b > 1.6:
            raam(g, "deur_wit", m - 0.5, 0.05, 1.0, 2.2, V("grijs"), None, 0.02)
            if b > 4:
                kist(g, m + 1.0, m + 1.9, 2.0, 2.45, 0.05, "damwand", (1.0, 1.0, 1.0), 0, "tnewb")


def maertens(p):
    bl = VF(0.030, 0.070, 0.46)
    r = p.rr
    for g in list(p.G) + terug(p):
        if g.L < 2.2 or g.zmax < 2.6:
            continue
        basis = getattr(g, "z0", 0.0)  # verdiepingen die terugliggen boven de winkels
        t = ztop(g, 0.3, g.L - 0.3)
        n = max(1, int((g.L - 0.6) // 4.3))
        b = (g.L - 0.4) / n
        nv = max(1, int((t + 0.35) // 3.0))
        lang = g.L > 8
        m = g.a + g.u * g.L / 2
        plein = not basis and g.L > 5 and g.n @ (PLEIN - m) > 0.55 * np.hypot(*(PLEIN - m))
        if plein and g.L > 10:
            winkelrij(p, g)
        elif not basis and t > 8 and g.L > 5:
            for i in range(n):  # aan de zijkant de entree van de woningen, met ramen ernaast
                x = 0.2 + (i + 0.5) * b
                if i == n // 2 and g.L > 9:
                    raam(g, "pui3", x - 1.3, 0.06, 2.6, 2.45, bl, None, 0.02)
                    kist(g, x - 1.7, x + 1.7, 2.66, 2.80, 1.3, "verf", V("antraciet"), 0, "tnewb")
                else:
                    raam(g, "vak6", x - 1.2, 0.95, 2.4, 1.35, bl)
        elif not basis:
            achterkant(p, g, t)
        lang = lang and plein  # de luifel zit alleen aan het plein
        if lang and not basis:
            BK.quad(
                (pt(g, 0, 3.30, 1.75), pt(g, g.L, 3.30, 1.75), pt(g, g.L, 3.52, 0.05), pt(g, 0, 3.52, 0.05)),
                ((0, 0), (g.L, 0), (g.L, 1.8), (0, 1.8)),
                LI["verf"],
                VF(0.24, 0.30, 0.32),
                k=g.k,
            )
            BK.quad(
                (pt(g, g.L, 3.28, 1.75), pt(g, 0, 3.28, 1.75), pt(g, 0, 3.50, 0.05), pt(g, g.L, 3.50, 0.05)),
                ((0, 0), (g.L, 0), (g.L, 1.8), (0, 1.8)),
                LI["verf"],
                VF(0.34, 0.38, 0.39),
                k=g.k,
            )
            kist(g, 0, g.L, 3.20, 3.36, 1.82, "verf", V("antraciet"), 1.74, "tnewb")
            for i in range(n + 1):
                staaf(g, min(g.L - 0.1, 0.2 + i * b), 3.30, 1.7, 3.86, 0.04, V("antraciet"))
        for f in range(1, nv):
            z = 0.35 + 2.95 * f
            if z < basis - 0.4:
                continue
            for i in range(n):
                x = 0.2 + (i + 0.5) * b
                if lang and i % 4 in (1, 2) and z + 2.4 < t:
                    zb = max(z - 0.10, 3.58)  # boven de glazen luifel van de winkels
                    raam(g, "pui3", x - 1.5, zb + 0.18, 3.0, 2.16, WIT, None, 0.03)
                    balkon(g, x - 1.7, 3.4, zb, 1.35, VF(0.50, 0.53, 0.55))
                elif z + 2.35 < t + 0.2:
                    raam(g, "vak6", x - 1.32, z + 0.82, 2.64, min(1.55, t - z - 1.0), bl)
        if p.deur is None and not basis:
            p.deur = (pt(g, g.L / 2, 0, 1.0), g.n)
    for g in terug(p, 7.0, 13.0, 1.5):  # teruggelegde bovenste laag van donker metaal en glas
        t = ztop(g, 0.3, g.L - 0.3)
        rij(g, "smalr", 3.1, 2.5, g.z0 + 0.45, min(1.6, t - g.z0 - 0.65), VF(0.50, 0.53, 0.55), m=0.4, dorpel=None)


def dijck(p):
    kl = V("teal")
    for g in p.G:
        if g.L < 2.4 or g.zmax < 2.6:
            continue
        t = ztop(g, 0.3, g.L - 0.3)
        nv = max(1, int((t + 0.3) // 2.85))
        n = max(1, int((g.L - 0.5) // 3.7))
        b = (g.L - 0.4) / n
        for i in range(n):
            x = 0.2 + (i + 0.5) * b
            er = g.L > 14 and i % 4 == 1 and nv > 1
            if er:
                h = min(t - 0.3, 2.85 * nv - 0.2)
                kist(g, x - 1.6, x + 1.6, 2.75, h, 0.75, "verf", kl, 0, "tnewb")
                for f in range(1, nv):
                    if 2.85 * f + 2.5 < h + 0.2:
                        raam(g, "pui3", x - 1.45, 2.85 * f + 0.25, 2.9, 2.15, kl, None, 0.765)
                raam(g, "pui3", x - 1.4, 0.1, 2.8, 2.4, kl, None, 0.02)
                p.deur = p.deur or (pt(g, x, 0, 1.0), g.n)
                continue
            for f in range(nv):
                z = 2.85 * f + 0.75
                if z + 1.4 < t:
                    raam(g, "vak6", x - 1.25, z, 2.5, 1.5, kl)


def schoolb(p):
    """een laag: elke twee meter een creme kolom, ertussen blauwe tegels en een groot raam, creme band erboven"""
    creme, tegel = (0.95, 0.90, 0.76), (0.20, 0.42, 0.98)
    for g in sorted(p.G, key=lambda g: (-round(float(g.n @ p.front), 1), -g.L)):
        if g.L < 1.6 or g.zmax < 2.4:
            continue
        t = ztop(g, 0.3, g.L - 0.3)
        n = max(1, round((g.L - 0.2) / 1.95))
        b = (g.L - 0.2) / n
        zt = min(3.05, t - 0.35)  # onderkant van de band
        blind = g.L < 12 and (int(g.L * 10) + p.i) % 3 == 0
        bekleed(g, 0, g.L, 0.05, zt, "tegels", tegel, 0.012)
        for i in range(n):
            x = 0.1 + i * b
            if not blind and (i * 5 + int(g.L)) % 9 < 8:
                raam(g, ("een", "een2", "smalr")[(i + p.i) % 3], x + 0.12, 0.95, b - 0.22, zt - 1.05, WIT, None, 0.03)
        for i in range(n + 1):
            x = 0.1 + i * b
            kist(g, max(0, x - 0.09), min(g.L, x + 0.09), 0, zt, 0.09, "stuc", creme, 0, "new")
        kist(g, 0, g.L, zt, t - 0.02, 0.12, "stuc", (1.02, 0.97, 0.84), 0, "tnewb")
        if p.deur is None and g.L > 6 and g.n @ p.front > 0.6:
            raam(g, "pui3", g.L * 0.62, 0.06, 2.6, 2.35, V("zwart"), None, 0.05)
            p.deur = (pt(g, g.L * 0.62 + 1.3, 0, 1.0), g.n)


def gezond(p):
    dn = V("zwart")
    for g in sorted(p.G, key=lambda g: -g.zmax):
        if g.L < 2:
            continue
        m = float(g.S[int(np.argmax(g.Z))])
        if g.zmax - ztop(g, 0.2, 0.6) > 3.5 and g.L > 9:
            top = ztop(g, m - 0.8, m + 0.8) - 0.25
            z = 0.08
            while z < top - 0.5:
                h = min(3.1, top - z)
                raam(g, "glasbaan", m - 0.82, z, 1.64, h, WIT, None, 0.03)
                z += h
            for x, z, w, h in ((m + 3.2, 0.9, 0.62, 4.3), (m - 6.6, 0.95, 2.0, 0.72)):
                if past(g, x, z, w, h, 0.2):
                    raam(g, "glasbaan" if h > 2 else "strook", x, z, w, h, dn if h < 2 else WIT, None, 0.03)
            if p.deur is None:
                p.deur = (pt(g, m, 0, 1.0), g.n)
        else:
            rij(g, "smalr", 3.4, 2.0, 0.9, 1.4, dn, m=0.4, dorpel=None)


def martin(p):
    for g in p.G:
        if g.L < 1.6:
            continue
        t = ztop(g, 0.3, g.L - 0.3)
        if t > 3.6:
            rij(g, "band", 2.6, 2.45, t - 0.95, 0.72, DON, m=0.05, dorpel=None)
            kist(g, 0, g.L, t - 0.20, t + 0.02, 0.30, "verf", WIT, 0, "tnewb")
        elif g.L > 4:
            if p.deur is None and g.n @ p.front > 0.5:
                raam(g, "garage_wit", g.L - 3.4, 0.05, 2.5, 2.25, WIT, None)
                p.deur = (pt(g, g.L - 2.1, 0, 1.0), g.n)
                [
                    raam(g, "smalr", x, 1.0, 1.15, 1.25, V("antraciet"))
                    for x in np.arange(0.7, g.L - 4.6, 1.9)
                    if past(g, x, 1.0, 1.15, 1.25, 0.1)
                ]
            else:
                rij(g, "smalr", 3.2, 1.2, 1.0, 1.25, V("antraciet"), m=0.5)
    c = max((FA[i] for i in p.fi), key=lambda q: q.o[:, 2].max())
    j = int(np.argmax(c.o[:, 2]))
    x, y, z = c.o[j]
    k = BK.key(*p.c)
    if str(p.id)[-6:] == "660333":
        for dx, dy in ((-0.55, -0.55), (0.55, -0.55), (0.55, 0.55), (-0.55, 0.55)):
            BK.doos((x + dx - 0.05, y + dy - 0.05, z - 0.6), (0.1, 0), (0, 0.1), 2.9, LI["verf"], V("antraciet"), k=k)
        BK.doos(
            (x - 0.65, y - 0.65, z + 2.3), (1.3, 0), (0, 1.3), 0.12, LI["verf"], V("antraciet"), k=k, faces="tneswb"
        )
        BK.doos((x - 0.28, y - 0.28, z + 1.35), (0.56, 0), (0, 0.56), 0.6, LI["verf"], V("zink"), k=k, faces="tneswb")


def ontmoet(p):
    for g in p.G:
        if g.L < 1.8:
            continue
        t = ztop(g, 0.3, g.L - 0.3)
        if t > 4.0:
            rij(g, "smalr", 3.4, 1.45, t - 1.75, 1.15, WIT, m=0.6)
            kist(g, 0, g.L, t - 0.28, t + 0.02, 0.16, "verf", WIT, 0, "tnewb")
        else:
            rij(g, "pui3", 3.1, 2.9, 0.25, min(2.3, t - 0.6), WIT, m=0.1, dorpel=None)
            p.deur = p.deur or (pt(g, g.L / 2, 0, 1.0), g.n)


def vierstee(p):
    m = VF(0.045, 0.070, 0.090)
    p.front = np.array([0.944, -0.330])  # de ingang zit aan de kant van de brug
    for g in sorted(p.G, key=lambda g: -g.L):
        if g.L < 2:
            continue
        t = ztop(g, 0.3, g.L - 0.3)
        h = min(1.15, t * 0.28)
        bekleed(g, 0, g.L, t - h, 99, "damwand", (1.9, 1.35, 2.0), 0.06)
        kist(g, 0, g.L, t - h - 0.05, t - h, 0.07, "verf", m, 0, "nb")
        if p.deur is None and g.n @ p.front > 0.6 and g.L > 7:
            [
                raam(g, "pui3", g.L / 2 - 4.4 + i * 2.95, 0.08, 2.9, min(2.5, t - h - 0.2), WIT, None, 0.04)
                for i in range(3)
            ]
            p.deur = (pt(g, g.L / 2, 0, 1.0), g.n)
            kist(g, g.L / 2 - 4.8, g.L / 2 + 4.8, 2.72, 2.92, 2.6, "verf", WIT, 0, "tnewb")
        elif t - h > 2.3 and g.L > 4:
            rij(g, ("smalr", "slaap3")[p.i % 2], 4.4, 2.3, 0.95, min(1.35, t - h - 1.2), V("antraciet"), 0.8, p.rr)


HALBRUIN = RB(0.075, 0.050, 0.037)
HALOKER = {"680065": RB(0.30, 0.205, 0.10)}  # deze hal heeft okergele planken


def halbruin(p):
    hout = HALOKER.get(str(p.id)[-6:], HALBRUIN)
    for g in p.G:
        if g.L < 2:
            continue
        t = ztop(g, 0.3, g.L - 0.3)
        zb = min(t - (0.95 if hout is not HALBRUIN else 0.1), 3.35)
        bekleed(g, 0, g.L, zb, 99, "rabat", hout, 0.10)
        n = max(1, round(g.L / 5.0))
        b = g.L / n
        for i in range(n + 1):
            x = float(np.clip(i * b - 0.09, 0, g.L - 0.18))
            kist(g, x, x + 0.18, 0.35, zb, 0.14, "verf", VF(0.075, 0.026, 0.026), 0, "new")
            kist(g, x - 0.06, x + 0.24, 0, 0.35, 0.22, "stuc", (1.1, 1.1, 1.1), 0, "tnew")
        if abs(g.n @ p.front) > 0.6:
            for i in range(n):
                if (i * 3 + p.i) % 4 == 1 and b > 3.4:
                    raam(g, "garage_wit", i * b + b / 2 - 1.5, 0.04, 3.0, min(3.1, zb - 0.2), V("zink"), None, 0.02)
                    p.deur = p.deur or (pt(g, i * b + b / 2, 0, 1.0), g.n)
                elif (i * 3 + p.i) % 4 == 3:
                    raam(g, "strook", i * b + b / 2 - 0.9, zb - 1.05, 1.8, 0.62, V("antraciet"), None, 0.02)


def touten(p):
    for g in p.G:
        if g.L < 2.2:
            continue
        s = int(round(float(g.m @ g.u) / 4.5))  # om en om, ook als de gevel uit losse stukken bestaat
        t = ztop(g, 0.3, g.L - 0.3)
        bekleed(g, 0, g.L, 0, 0.75, "steen_oud", (1.4, 1.05, 0.95), 0.012)
        bekleed(g, 0, g.L, t - 0.52, 99, "rabat", RB(0.05, 0.09, 0.20), 0.05)
        n = max(1, int((g.L - 0.4) // 3.4))
        b = (g.L - 0.3) / n
        v = abs(g.n @ p.front) > 0.6
        for i in range(n):
            x = 0.15 + (i + 0.5) * b
            for f in range(max(1, int((t + 0.2) // 2.8))):
                z = 2.8 * f
                if v and (i + s) % 3 == 1 and f > 0 and z + 2.3 < t - 0.4:
                    raam(g, "pui3", x - 1.4, z + 0.12, 2.8, 2.15, WIT, None, 0.03)
                    kist(g, x - 1.6, x + 1.6, z - 0.02, z + 0.13, 1.35, "beton", (1.3, 1.3, 1.25), 0, "tnewb")
                    kist(g, x - 1.6, x + 1.6, z - 0.06, z + 1.10, 1.38, "verf", WIT, 1.33, "tnsewb")
                    for q in (x - 1.6, x + 1.56):
                        kist(g, q, q + 0.04, z - 0.06, z + 1.10, 1.38, "verf", WIT, 0, "tnew")
                elif v and (i + s) % 3 == 1 and f == 0:
                    raam(g, "strook", x - 1.3, 1.75, 2.6, 0.55, WIT)
                elif z + 2.35 < t - 0.35:
                    raam(g, ("slaap3", "smalr")[i % 2], x - 1.2, z + 0.95, 2.4, 1.4, WIT)
        if p.deur is None and v:
            raam(g, "deurglas", 0.5, 0.08, 1.0, 2.2, WIT, None)
            p.deur = (pt(g, 1.0, 0, 1.0), g.n)


# fmt: off
OKER = ("steen_geel", (1.20, 1.10, 0.80))      # de gele steen van het Maertensplein
HAL = ("steen_licht", (0.82, 0.74, 0.76))      # paarsrood
HALDAK = ("golfplaat", (0.66, 0.74, 0.64))
# bijzondere gebouwen: functie, steen, dak (None = zoals op de luchtfoto), bekleding van muren boven lagere daken
GROOT = {
    "679769": (maertens, OKER, None, ("verf", V("antraciet"))),
    "660305": (maertens, OKER, None, ("verf", V("antraciet"))),
    "680878": (stadsvilla, OKER, None, ("verf", V("antraciet"))),
    "664982": (stadsvilla, OKER, None, ("verf", V("antraciet"))),
    "681878": (appart91, ("steen_geel", (0.70, 0.73, 0.88)), DP, None),
    "681879": (appart91, ("steen_geel", (0.70, 0.73, 0.88)), DP, None),
    "660355": (kazerne, ("steen_oud", (0.98, 0.98, 1.05)), ("pan_oranje", (0.98, 0.92, 0.94)), None),
    "728036": (galerijflat, ("steen_bruin", (0.58, 0.58, 0.64)), None, None),
    "728037": (galerijflat, ("steen_bruin", (0.58, 0.58, 0.64)), None, None),
    "662108": (alexia, ("steen_rood", (1.00, 0.93, 0.90)), DP, None),
    "662109": (alexia, ("steen_rood", (1.00, 0.93, 0.90)), DP, None),
    "660329": (grasp, ("steen_rood", (1.12, 1.12, 1.10)), DP, None),
    "660331": (grasp, ("steen_rood", (1.12, 1.12, 1.10)), DP, None),
    "660339": (grasp, ("steen_rood", (1.12, 1.12, 1.10)), DP, None),
    "660340": (grasp, ("steen_rood", (1.12, 1.12, 1.10)), DP, None),
    "660313": (dijck, ("steen_geel", (1.12, 0.98, 0.56)), None, None),
    "661165": (schoolb, ("stuc", (0.95, 0.90, 0.78)), None, None),
    "679764": (gezond, ("rabat", R("paars")), ("golfplaat", (0.80, 0.85, 0.95)), None),
    "660333": (martin, ("steen_bruin", (1.12, 1.42, 1.55)), ("pan_donker", (1.3, 1.5, 1.0)), None),
    "660332": (martin, ("steen_bruin", (1.12, 1.42, 1.55)), ("pan_donker", (1.3, 1.5, 1.0)), None),
    "681385": (ontmoet, ("steen_geel", (0.70, 0.64, 0.60)), ("pan_bruin", (0.80, 0.78, 0.78)), None),
    "660322": (vierstee, ("steen_oud", (1.20, 1.10, 1.15)), ("golfplaat", (0.35, 0.52, 0.72)), ("damwand", (1.9, 1.35, 2.0))),
    "670097": (halbruin, HAL, HALDAK, ("rabat", HALBRUIN)),
    "680065": (halbruin, HAL, HALDAK, ("rabat", HALBRUIN)),
    "670096": (halbruin, HAL, HALDAK, ("rabat", HALBRUIN)),
    "664991": (halbruin, HAL, HALDAK, ("rabat", HALBRUIN)),
    "681015": (touten, ("steen_geel", (1.42, 1.40, 1.34)), None, None),
}
# fmt: on
DORPSWEG = unary_union(STRATEN["Dorpsweg"])


def naar_de_weg(p):
    """de gevel die naar de Dorpsweg kijkt is de voorkant, ook als de voordeur opzij zit"""
    q = DORPSWEG.interpolate(DORPSWEG.project(Point(p.c)))
    r = np.array([q.x, q.y]) - p.c
    r /= np.linalg.norm(r) + 1e-6
    c = [w for w in p.G if w.L > 2.2 and w.zmax > 2.2]
    b = max(c, key=lambda w: (w.n @ r) * 3 + min(w.L, 8) * 0.12, default=None)
    if b is not None and b.n @ r > 0.7:
        p.front = b.n
        p.fd = min(getattr(w, "d", 99) for w in c if w.n @ p.front > 0.9)


nl = 0
for p in PN:
    i = str(p.id)[-6:] if str(p.id)[0] != "x" else str(p.id)
    if i in LOS and LOS[i].get("kies"):
        p.front = np.array(LOS[i]["voor"], float) / np.hypot(*LOS[i]["voor"])
    elif i in LOS:
        p.s = "huis"
        p.rc = LOS[i].get("rc", F_los)
        zetstijl(p, LOS[i], np.random.default_rng(abs(int(round(p.c[0] * 3))) * 97 + abs(int(round(p.c[1] * 3)))))
        if LOS[i].get("voor"):
            p.front = np.array(LOS[i]["voor"], float) / np.hypot(*LOS[i]["voor"])
        elif LOS[i].get("straat", 1) and p.rc is F_los:
            naar_de_weg(p)
        p.kap = LOS[i].get("kap")
        p.kraam = LOS[i].get("kraam")
        nl += 1
    if i in GROOT:
        f, m, pan, opb = GROOT[i]
        p.s = "eigen"
        p.mw = f
        p.m, p.mt = m
        s = P2()
        s.__dict__.update(p.st.__dict__)
        p.st = s
        s.goot = {
            "dijck": WIT,
            "maertens": V("antraciet"),
            "schoolb": VF(0.55, 0.52, 0.42),
            "vierstee": VF(0.045, 0.07, 0.09),
            "halbruin": VF(0.075, 0.050, 0.037),
            "touten": VF(0.05, 0.09, 0.20),
            "stadsvilla": V("antraciet"),
            "appart91": V("antraciet"),
            "grasp": V("antraciet"),
            "galerijflat": VF(0.62, 0.63, 0.62),
        }.get(f.__name__, WIT)
        p.opb = opb
        p.opbz = 8.0 if f in (maertens, stadsvilla) else 2.5
        if pan:
            p.pan, p.pt = pan
print("losse gebouwen", nl, "bijzonder", sum(p.s == "eigen" for p in PN))

# een stenen schuurtje is van dezelfde steen als de huizen waar het bij hoort
_huis = [p for p in PN if p.s == "huis" and str(p.m).startswith("steen")]
_boom = cKDTree([p.c for p in _huis])
ns = 0
for p in PN:
    if p.s == "schuur" and str(p.m).startswith("steen"):
        for d_, j_ in zip(*_boom.query(p.c, k=8)):
            q = _huis[j_]
            if d_ < 34 and q.straat == p.straat and abs(q.jaar - p.jaar) < 12:
                p.m, p.mt = q.m, tuple(0.95 * float(v) for v in q.mt)
                ns += 1
                break
print("schuurtjes met de steen van het huis", ns)


def aanvullen(p):
    """vangnet: geen grote kale stukken aan de voorkant, en altijd een raam beneden"""
    o = getattr(p, "o", None) or {}
    if o.get("schuurdeur") is not None or o.get("extra") or o.get("vast") or p.opp < 30:
        return
    R_ = getattr(p, "ramen", [])
    dicht = ("deur", "garage", "schuurdeur")
    glas = [q for q in R_ if not q[0].startswith(dicht) and np.array(q[3]) @ p.front > 0.75]
    onder = [q for q in glas if q[4] < 2.4]
    boven = [q for q in glas if 2.6 < q[4] < 5.2]
    soort_ = lambda l, d: max((q[0] for q in l), key=[q[0] for q in l].count) if l else d
    sb, sv = soort_(onder, "een2"), soort_(boven, "slaap")
    sb = "een2" if sb in ("strook", "klein", "winkel", "luik") else sb
    sv = "slaap" if sv in ("strook", "klein", "pui3") else sv
    koz = glas[0][7] if glas else p.st.koz
    voor = [h for g in p.G for h in delen(g) if h.n @ p.front > 0.75 and h.L > 1.5 and h.zmax > 2.0]
    voor = [h for h in voor if tuple(np.round(h.a, 1)) not in getattr(p, "dicht", ())]
    if o.get("kopdicht"):  # een dichte topgevel blijft dicht
        over = [h for h in voor if h.L < 5 or h.zmax - ztop(h, 0.2, h.L - 0.2) < 1.6]
        voor = over if over or onder else voor  # is de topgevel de hele voorkant, dan hoort er beneden wel een raam

    def vrij(g, z0, z1):  # lege stukken van een muur tussen twee hoogtes
        v = []
        for _, a, u, n, z, w, h, _k in R_:
            d = np.array(a) - g.a
            if np.array(n) @ g.n > 0.9 and abs(d @ g.n) < 1.3 and z < z1 and z + h > z0:
                s0, s1 = d @ g.u, (d + np.array(u) * w) @ g.u
                v.append((min(s0, s1) - 0.3, max(s0, s1) + 0.3))
        x, uit = 0.3, []
        for a, b in sorted(v) + [(g.L - 0.3, 99)]:
            if a - x > 0.8:
                uit.append((x, min(a, g.L - 0.3)))
            x = max(x, b)
        return uit

    def zet(g, naam, a, b, z, h, wm):
        n = max(1, round((b - a) / 3.4))
        for i in range(n):
            w = min(wm, (b - a) / n - 0.1)
            s = a + (i + 0.5) * (b - a) / n - w / 2
            hh = min(h, ztop(g, s, s + w) - 0.14 - z)
            if w > 0.5 and hh > 0.6:
                raam(g, naam, s, z, w, hh, koz)

    def deurplek(g, a, b):
        return p.deur is None and p.gn > 1 and p.rc is not F_los and b - a > 1.1 and ztop(g, a, a + 1.1) > 2.2

    p.rc = getattr(p, "rc", None)
    # een smal vrij huis met een dak tot bijna op de grond: opzij of naast de ramen past geen deur, dus midden onder de top
    laag = all(h.zmax < 2.3 for g in p.G for h in delen(g) if abs(h.n @ p.front) < 0.5)
    if p.deur is None and p.gn == 1 and p.rc is None and laag and voor and max(g.L for g in voor) < 7.25:
        g = max(voor, key=lambda g: g.L)
        s = g.L / 2 - 0.48
        for a, b in vrij(g, 0.1, 2.3):
            if a <= s and s + 0.95 <= b and ztop(g, s, s + 0.95) > 2.34:
                deur(g, "deurglas", s, 0.95, 2.12)
                p.deur = (pt(g, g.L / 2, 0, 1.0), g.n)
                for c, d in ((a, s - 0.3), (s + 1.25, b)):
                    zet(g, sb, c, d, 0.8 if ztop(g, c, d) > 2.45 else 0.5, 1.45, 2.1)
                onder.append(None)
                R_ = p.ramen  # was de muur helemaal leeg, dan bestond deze lijst nog niet
                break
    plekken = [(b - a, g, a, b) for g in voor for a, b in vrij(g, 0.7, 2.1) if ztop(g, a, b) > 1.7]
    for l, g, a, b in sorted(plekken, key=lambda q: -q[0]):
        z = 0.80 if ztop(g, a, b) > 2.45 else 0.50
        if deurplek(g, a, b):
            deur(g, "deurglas", a + 0.1, 0.95, min(2.12, ztop(g, a, a + 1.1) - 0.12))
            p.deur = (pt(g, a + 0.6, 0, 1.0), g.n)
            a += 1.4
        if b - a > 3.0 or not onder and b - a > 0.8:
            zet(g, sb, a, b, z, 1.45, 2.1)
            onder.append(None)
    for g in voor:
        for a, b in vrij(g, 3.2, 4.6):
            if b - a > 3.0 and ztop(g, a, b) > 4.75:
                zet(g, sv, a, b, 3.38, 1.2, 1.6)
    # een muur te smal voor het vorige, maar hoog en boven helemaal dicht: toch een raam, zover mogelijk onder de top
    for g in voor:
        if g.L < 2.1:
            continue
        for a, b in vrij(g, 2.6, 6.0):
            if b - a < g.L - 0.7:  # er zit al een raam in, dit is de muur ernaast
                continue
            w = min(1.3, b - a)
            s = max(
                np.arange(a, b - w + 0.01, 0.1), key=lambda s: (round(ztop(g, s, s + w), 1), -abs(s + w / 2 - g.L / 2))
            )
            if w > 0.9 and ztop(g, s, s + w) > 4.75:
                raam(g, sv, float(s), 3.38, w, min(1.2, ztop(g, s, s + w) - 3.6), koz)


def zijdeur(p):
    """nog geen voordeur: dan zit hij opzij, zoals bij veel echte huizen, of in een smalle strook aan de voorkant

    Een deur in de achtermuur telt niet mee. Van een huis dat los is nagemaakt kennen we de voorkant, dus daar komt hij
    alleen opzij.
    """
    o = getattr(p, "o", None) or {}
    R_ = getattr(p, "ramen", [])
    if p.deur is not None or p.s != "huis" or p.opp < 30 or o.get("schuurdeur") is not None or o.get("extra"):
        return
    if any(q[0].startswith("deur") and np.array(q[3]) @ p.front > -0.5 for q in R_):
        return

    def vrij(g):  # lege stukken muur op deurhoogte
        v = []
        for _, a, u, n, z, w, h, _k in R_:
            d = np.array(a) - g.a
            if np.array(n) @ g.n > 0.9 and abs(d @ g.n) < 1.3 and z < 2.3:
                s = sorted((d @ g.u, (d + np.array(u) * w) @ g.u))
                v.append((s[0] - 0.3, s[1] + 0.3))
        x, uit = 0.3, []
        for a, b in sorted(v) + [(g.L - 0.3, 99)]:
            if a - x > 0.8:
                uit.append((x, min(a, g.L - 0.3)))
            x = max(x, b)
        return uit

    def open_(g, s):  # je kunt voor de deur staan: daar is geen ander gebouw
        q = Point(*(g.a[:2] + g.u[:2] * s + g.n[:2] * 0.8))
        return not any(b is not p and b.fp.distance(q) < 0.3 for b in PN) and not p.fp.contains(q)

    laagst = 1.88 if p.jaar < 1960 else 2.2  # een oude boerderij heeft een lage zijmuur met een lage deur
    kan, voorst = [], max(np.array(p.fp.exterior.coords)[:, :2] @ p.front[:2])
    for g in p.G:
        c = float(g.n @ p.front)
        if c < -0.5 or g.L < 1.3 or c > 0.5 and o.get("vast"):
            continue
        for a, b in vrij(g):
            w = min(0.95, b - a)
            for s in np.arange(a, b - w + 0.01, 0.25):
                if ztop(g, s, s + w) > laagst and open_(g, s + w / 2):
                    # liefst opzij, in de lange muur en niet te ver van de straat
                    ver = (voorst - (g.a[:2] + g.u[:2] * (s + w / 2)) @ p.front[:2]) if abs(c) < 0.5 else 0
                    kan.append((abs(c) >= 0.5, g.L < 2.5, abs(ver - 2.5), -g.L, s, w, g))
    if kan:
        *_, s, w, g = min(kan, key=lambda q: q[:5])
        deur(g, "deurglas", s, w, min(2.12, ztop(g, s, s + w) - 0.12))
        p.deur = (pt(g, s + w / 2, 0, 1.0), g.n)


def kapelstukken(g):
    """stukken van een voormuur die in de open data als dakkapel tot op straat doorlopen: (van, tot, hoogte goot)"""
    q = sorted((min(g.S[k], g.S[k + 1]), max(g.S[k], g.S[k + 1]), g.Z[k], g.Z[k + 1]) for k in range(0, len(g.S), 2))
    q = [t for t in q if t[1] - t[0] > 0.03]
    laag = [min(t[2:]) for t in q if t[1] - t[0] > 0.5]
    if len(q) < 2 or not laag or not 2.2 < min(laag) < 4.45:
        return []
    goot = min(laag)
    uit = []
    for a, b, za, zb in q:
        if min(za, zb) < goot + 0.75:
            continue
        if uit and a - uit[-1][1] < 0.05:
            uit[-1][1], uit[-1][3] = b, max(uit[-1][3], za, zb)
        else:
            uit.append([a, b, goot, max(za, zb)])
    ruim = lambda t: 0.9 < t[1] - t[0] < min(0.62 * g.L, 6.4) and t[3] < g.p.h - 0.25 and t[3] < 6.7
    return [tuple(t[:3]) for t in uit if ruim(t)]


def zonder_kapel(g, stukken):
    """dezelfde muur, maar met een doorlopende goot"""
    h = Gevel()
    h.__dict__.update(g.__dict__)
    h.Z = np.array(g.Z, float)
    for k in range(0, len(g.S), 2):
        m = (g.S[k] + g.S[k + 1]) / 2
        for a, b, goot in stukken:
            if a - 0.02 < m < b + 0.02:
                h.Z[k] = h.Z[k + 1] = goot
    h.zmin, h.zmax = h.Z.min(), h.Z.max()
    return h


def gevelkapel(g, p, a, b, goot):
    """zo'n stuk muur weer als dakkapel: pannen tot onder het raam, met bekleding, een breed raam en een lijst"""
    m, t = p.kap or ("verf", WIT)
    hoog = max(goot + 0.62, min(goot + 1.0, ztop(g, a, b) - 1.15))
    schuin(g, p, goot + 0.02, hoog, 0.42, a, b)
    bekleed(g, a, b, hoog - 0.05, 99, m, t, 0.045)
    w = b - a - 0.30
    top = ztop(g, a + 0.15, b - 0.15) - 0.16
    if w > 0.5 and top - hoog > 0.45:
        n = max(1, round(w / 2.7))
        for i in range(n):
            naam = (p.kraam or ("slaap3" if w / n > 1.9 else "slaap", 0))[0] if w / n > 1.1 else "klein"
            raam(g, naam, a + 0.15 + i * w / n + 0.03, hoog + 0.14, w / n - 0.06, top - hoog - 0.20, WIT, None, 0.06)
    if g.zmax - ztop(g, a + 0.1, b - 0.1) < 0.5:
        kist(g, a - 0.06, b + 0.06, top + 0.14, top + 0.28, 0.16, "verf", p.st.goot, 0, "tnewb")


def recvul(p):
    p.deur = None
    o = p.o
    for g in p.G:
        g.d = getattr(g, "d", None) or voorkant(g.m, g.n)
    kapel = {}  # muren met een dakkapel die tot op straat doorloopt
    if o.get("kapel", p.rc not in (F_noord, f_molen, f_kruiden)):
        kapel = {id(g): v for g in p.G if g.n @ p.front > 0.75 and g.L > 3 for v in [kapelstukken(g)] if v}
    if o.get("bovenkap"):  # vanaf deze hoogte zit rondom beplating
        for g in p.G:
            bekleed(g, 0, g.L, o["bovenkap"], 99, *p.kap, 0.007)
    p.D = [h for g in p.G for h in delen(zonder_kapel(g, kapel[id(g)]) if id(g) in kapel else g)]
    if o.get("gevels"):  # een huis dat al zijn gevels zelf tekent
        return o["gevels"](p)
    for g in sorted(p.D, key=lambda g: (-round(float(g.n @ p.front), 1), -round(min(g.zmax, 6.0) / 1.6), -g.L)):
        if g.zmax < 1.9 or g.L < 0.9:
            continue
        c = g.n @ p.front
        t = ztop(g, 0.2, g.L - 0.2) if g.L > 0.6 else g.zmax
        z = o.get("mans")
        kap = bool(z) and is_goot(g) and t > z + 0.9
        if kap:
            mansarde(g, p, z, (o.get("mk") or ()) if c > 0.75 else ())
        if c > 0.75:
            # om en om gespiegeld; om=1 begint andersom, recht=1 of -1 zet alle huizen in de rij dezelfde kant op
            om = o["recht"] < 0 if o.get("recht") else (p.k + o.get("om", 0)) % 2 == 1 and p.gn > 1
            h = H(g, p, None, om)
            if kap:
                h.t, h.kap = z, True
            p.rc(h, o)
            if o.get("laag3") and p.kap and g.zmax > 6.6 and ztop(g, g.L * 0.25, g.L * 0.6) > 6.4:
                derde_laag(g, p)
        elif zijde(g, p) in o:  # zij- of achterkant met een eigen lijst, zie F_plek
            k = zijde(g, p)
            p.gezet = p.__dict__.setdefault("gezet_" + k, set())
            F_plek(H(g, p), dict(o, wat=o[k]))
        elif p.rc is F_los and c > -0.75:
            q = dict(o)
            q.update(
                dp=None,
                winkel=None,
                sier=o.get("sier"),
                scherm=None,
                luik=o.get("luik"),
                nb=max(1, int(g.L // o.get("zbb", 3.6))),
                maat=o.get("zmaat", (min(1.2, o.get("maat", (1.1, 1.5))[0]), 1.35)),
                zs=o.get("zzs", 0.95),
                ro=o.get("zro", o.get("ro", "stolp")),
                boog=None,
                bx=None,
                tx=None,
                erk=None,
                loggia=None,
                bloembak=None,
                n2=max(1, int(g.L // 3.8)),
            )
            h = H(g, p)
            if kap:
                h.t, h.kap = z, True
            F_los(h, q)
        elif t > 2.3 and c < -0.75 and o.get("achter"):
            o["achter"](H(g, p), o)
        elif t > 2.3:
            huisgevel(g, p, "achter" if c < -0.75 else "zij")
    for g in p.G:
        for v in kapel.get(id(g), ()):
            gevelkapel(g, p, *v)
    if o.get("hoog"):  # ramen in een muur die pas boven een lager dak begint
        p.gezet = set()
        for g in sorted(terug(p, 2.0, 7.5, 1.2), key=lambda g: -g.L):
            if g.n @ p.front > 0.75:
                F_plek(H(g, p), dict(o, wat=o["hoog"], plint=None, top_hout=None))
    for k in ("rechts", "links", "achterom"):  # wat aan de zijkant boven een aanbouw hoort
        if p.rc is F_plek and len(p.__dict__.get("gezet_" + k, ())) < len(o.get(k, ())):
            p.gezet = p.__dict__.setdefault("gezet_" + k, set())
            for g in sorted(terug(p, 2.0, 7.5, 1.2), key=lambda g: -g.L):
                if zijde(g, p) == k:
                    F_plek(H(g, p), dict(o, wat=o[k], plint=None, top_hout=None))
    if o.get("extra"):
        globals()[o["extra"]](p)
