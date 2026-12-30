"""Kiest de gevels in Westbroek, Groenekan en Hollandsche Rading. Wordt door bijzonder.py gebruikt als KERN gezet is.

Eerst de losse huizen en rijen uit tabel_kernen.py. De rest krijgt een gevel naar dorp en bouwjaar: zo'n huis lijkt op zijn
buren, maar is niet nagekeken. De kleur van het dak komt altijd van de zonkant op de luchtfoto, behalve bij de losse huizen.
"""

import kernfoto
import kernvorm
from tabel_kernen import *

ZON = np.array([0.0, -0.75, 0.66])  # van de voorjaarsfoto: laag in het zuiden


def daktint(ps):
    """soort pan en tint van een rij huizen; None als er geen schuin dak in de zon ligt"""
    w = []
    for p in ps:
        for q in (FA[i] for i in p.fi):
            if q.pitch < 14 or q.a < 5 or q.n @ ZON < 0.35:
                continue
            v = q.poly.buffer(-0.7)
            if v.is_empty:
                continue
            a, b, c, d = v.bounds
            xx, yy = np.meshgrid(np.arange(a, c, 0.4), np.arange(b, d, 0.4))
            m = shapely.contains_xy(v, xx, yy)
            if m.sum() > 6:
                w.append((*np.median(kernfoto.kleur(xx[m], yy[m]), 0), min(q.a, 40)))
    if not w:
        return None
    w = np.array(w)
    r, g, b = np.average(w[:, :3], 0, w[:, 3] * (0.3 + np.clip(w[:, 0] - w[:, 2], 0, 0.3) * 4))
    licht = np.clip((r + g + b) / 3 / 0.52, 0.75, 1.25)
    if r - b > 0.085 and r - g > 0.045:
        n, t = "pan_oranje", (0.86, 0.80, 0.86)
    elif r - b > 0.05 and r - g > 0.015:
        n, t = "pan_bruin", (0.85, 0.80, 0.80)
    else:
        n, t = "pan_donker", (1.10, 1.10, 1.08)
    return n, tuple(np.array(t) * licht)


def naar_straat(p):
    """de gevel die naar de dichtstbijzijnde straat kijkt is de voorkant"""
    c = Point(p.c)
    j = min(NWT.query(c.buffer(120)), key=lambda k: NW[k][1].distance(c), default=None)
    if j is None:
        return
    p.straat = NW[j][0][0]
    q = NW[j][1].interpolate(NW[j][1].project(c))
    r = np.array([q.x, q.y]) - p.c
    r /= np.linalg.norm(r) + 1e-6
    w = [g for g in p.G if g.L > 2.2 and g.zmax > 2.2]
    b = max(w, key=lambda g: (g.n @ r) * 3 + min(g.L, 8) * 0.12, default=None)
    if b is not None and b.n @ r > 0.6:
        p.front = b.n
        for g in w:
            if not hasattr(g, "d"):
                g.d = voorkant(g.m, g.n)
        p.fd = min(g.d for g in w if g.n @ p.front > 0.9)


def kop_naar_weg(p):
    """staat de topgevel aan de voorkant, zoals bij de meeste boerderijen"""
    v = [g for g in p.G if g.n @ p.front > 0.9 and g.L > 4]
    return any(g.zmax - ztop(g, 0.3, g.L - 0.3) > 1.5 for g in v)


def vrij(p, r):
    """een gevel die bij dorp en bouwjaar past"""
    j, kop = p.jaar, kop_naar_weg(p)
    k = lambda *q: q[int(r.random() * len(q)) % len(q)]
    dorps = KERN == "groenekan"
    if j < 1905:
        m = k(S2, S1, BR, S2, ST, GB) if not dorps else k(S2, ST, BR, ST)
        riet = p.opp > 95 and max((FA[i].pitch for i in p.fi if FA[i].a > 25), default=0) > 43 and r.random() < 0.5
        o = BO(m, RT if riet else DP, luik=k(R("flesgroen"), R("groen"), R("zwart"), None))
        o["nb"] = max(2, round(max((g.L for g in p.G if g.n @ p.front > 0.9), default=8) / 2.6))
        if kop and r.random() < 0.45:
            o.update(sier=WIT, golf=r.random() < 0.4)
        o["linde"] = k(0, 0, 3, 4)
        return o
    if j < 1927:
        m = k(S1, S2, BR, S2) if not dorps else k(S2, ST, GS, ST)
        o = RV(m, DP, ro=k("schuif", "roede", "stolp"), maat=(1.15, 1.7), dk=k("flesgroen", "zwart", "navy", "bruin"))
        o.update(nt=k(1, 2), rt="slaap", mt=(1.0, 1.35), luik=k(None, None, R("flesgroen")), linde=k(0, 0, 0, 3))
        return o
    if j < 1946:
        m = k(S1, S2, S2, OO, BR) if not dorps else k(S2, S1, ST, S2)
        o = RV(m, DP, koz=k(WIT, CREME, WIT), ro=k("slaap3", "slaap3", "roede"), maat=(2.0, 1.55), **kw())
        o.update(
            dk=V(k("flesgroen", "bruin", "wit", "navy")), nt=1, rt="slaap", mt=(1.5, 1.25), rb="slaap", m2=(1.5, 1.3)
        )
        return o
    if j < 1966:
        m = k(S2, OO, S3, S2, RZ)
        o = RV(
            m, DP, ro="slaap3", maat=(2.2, 1.55), rb="slaap", m2=(1.6, 1.3), nt=1, rt="slaap3", mt=(1.7, 1.25), **kw()
        )
        o["dk"] = V(k("wit", "groen", "navy", "bruin"))
        return o
    if j < 1986:
        m = k(S3, RZ, BR, S2, GB)
        o = RV(m, DB, koz=k(WIT, V("bruin"), WIT, CREME), ro="een", maat=(2.3, 1.6), nt=1, rt="slaap3", mt=(2.0, 1.3))
        o.update(
            rc=F_bung if p.h < 7 and not kop else None,
            dk=V(k("bruin", "wit", "groen")),
            schoor=k(0, 2),
            rb="slaap",
            m2=(1.7, 1.3),
        )
        return {a: b for a, b in o.items() if b is not None}
    m = k(BR, S2, GB, RZ, ST)
    o = RV(
        m, DP, koz=k(WIT, WIT, A_, CREME), ro=k("slaap3", "roede", "een"), maat=(1.8, 1.5), rb="slaap", m2=(1.5, 1.3)
    )
    o.update(dk=V(k("zwart", "flesgroen", "wit", "antraciet")), nt=2, rt="slaap", mt=(1.0, 1.25), schoor=k(0, 0, 2))
    return o


def kleed(PN):
    plek = {k: False for k in LOSK}
    boom = cKDTree(np.array(list(LOSK)))
    sleutel = list(LOSK)
    los_ = {}
    for p in PN:
        # het midden in de tabel is van het hele pand; het mag een meter of twee schelen
        d, i = boom.query(p.c)
        if d < 3.5 and p.opp > 30:
            los_.setdefault(sleutel[i], []).append((d, p))
    for k, v in los_.items():
        plek[k] = True
        los_[k] = min(v, key=lambda q: q[0])[1]
    los_ = {p.i: LOSK[k] for k, p in los_.items()}
    nl = nr = nv = 0
    for ps in gp.values():
        dak = daktint(ps)
        zaad = abs(int(round(ps[0].c[0] * 7)) * 31 + int(round(ps[0].c[1] * 7)))
        for p in ps:
            if kernvorm.eigen(p):
                continue
            r = np.random.default_rng(abs(int(round(p.c[0] * 11)) * 53 + int(round(p.c[1] * 11))))
            if p.i in los_:
                o, p.s = los_[p.i], "huis"
                naar_straat(p)
                nl += 1
            elif p.s != "huis":
                if dak and p.pan != "riet":
                    p.pan, p.pt = dak
                continue
            else:
                rij = next((q for q in RIJEN if p.straat in q[0] and q[1][0] <= p.jaar <= q[1][1]), None)
                if rij and p.opp < 210:
                    p.rc = rij[2]
                    zetstijl(p, rij[3], np.random.default_rng(zaad))
                    nr += 1
                    continue
                if p.gn < 3:
                    naar_straat(p)
                o = vrij(p, np.random.default_rng(zaad) if p.gn > 1 else r)
                if dak and o["pan"][0] != "riet":
                    o["pan"] = dak
                nv += 1
            p.rc = o.get("rc", F_los)
            zetstijl(p, o, np.random.default_rng(zaad))
            p.kap, p.kraam = p.o.get("kap"), p.o.get("kraam")
    print(
        "losse huizen",
        nl,
        "in rijen",
        nr,
        "naar bouwjaar",
        nv,
        "niet gevonden",
        [k for k, v in plek.items() if not v and kernbron.kern(*k) == KERN],
    )
