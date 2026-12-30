"""Kiest per huis de gevel uit de tabellen en zet de kleuren klaar."""

from tabel_straten import *


def kies(p):
    for st, (a, b), f, o in REG:
        if p.straat in st and a <= p.jaar <= b:
            x0, y0, x1, y1 = o.get("waar", (-9999, -9999, 9999, 9999))
            if x0 < p.c[0] < x1 and y0 < p.c[1] < y1:
                return f, o
    return None


def diep(m):
    """steen zoals hij op de foto's uitvalt. De kleurafwerking van de site haalt donkere kleuren op en maakt rood en geel
    feller, dus donkere steen wordt hier nog iets donkerder en alle steen iets grijzer"""
    naam, t = m
    c = TM[naam] * np.array(t)
    y = float(np.dot(c, (0.2126, 0.7152, 0.0722)))
    c = (y + (c - y) * 0.86) * np.clip((y / 0.17) ** 0.5, 0.62, 1.0)
    return naam, tuple(float(v) for v in np.minimum(c / TM[naam], 2.0))


def zetstijl(p, o, gr):
    """kleuren kiezen: per blok of per huis"""
    q = dict(o)
    for k in ("m", "onder", "boven", "dam", "band", "laag", "vak"):
        if isinstance(q.get(k), tuple) and isinstance(q[k][0], str) and q[k][0].startswith("steen"):
            q[k] = diep(q[k])
    rr = p.rr if o.get("per_huis") else gr
    for k in ("dk", "hout", "koz", "goot"):
        v = q.get(k)
        if isinstance(v, tuple) and v and isinstance(v[0], str):
            n = v[int(rr.random() * len(v)) % len(v)]
            q[k] = R(n) if k == "hout" else V(n)
            q[k + "_n"] = n
    if q.get("dk") == "hout":
        q["dk"] = V(q["hout_n"]) if q["hout_n"] != "zwart" else V("wit") if p.rr.random() < 0.5 else V("zwart")
    kp = q.get("kap")
    if kp == "hout":
        kp = ("rabat", q["hout"])
    elif isinstance(kp, tuple) and isinstance(kp[1], tuple) and isinstance(kp[1][0], str):
        n = kp[1][int(gr.random() * len(kp[1])) % len(kp[1])]
        kp = (kp[0], R(n) if kp[0] == "rabat" else V(n))
    s = P2()
    s.__dict__.update(p.st.__dict__)
    p.st = s
    p.m, p.mt = q["m"]
    p.mt = tuple(np.array(p.mt) * gr.uniform(0.96, 1.04))
    p.pan, p.pt = q["pan"]
    s.pan, s.pt = q["pan"]
    s.goot = q["goot"]
    s.koz = q["koz"]
    p.kap = kp
    p.kraam = q.get("kraam")
    p.opb = (("rabat", q["hout"]) if q.get("hout") else kp) if q.get("opb") else None
    p.schoor = q.get("schoor")
    p.o = q


nrc = 0
for g_, ps in gp.items():
    sd = abs(int(round(ps[0].c[0] * 7)) * 31 + int(round(ps[0].c[1] * 7)))
    for p in ps:
        p.rr = np.random.default_rng(abs(int(round(p.c[0] * 11)) * 53 + int(round(p.c[1] * 11))))
        p.kap = p.kraam = p.opb = p.schoor = None
        p.rc = p.o = None
        p.dakkapel = False
        if p.s not in ("huis",):
            continue
        f = kies(p)
        if f:
            p.rc = f[0]
            zetstijl(p, f[1], np.random.default_rng(sd))
            nrc += 1
print("huizen met recept", nrc, "van", sum(p.s == "huis" for p in PN))
