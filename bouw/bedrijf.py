"""Bedrijven waarvan de gevel van de straat af bekend is: de hallen aan de Industrieweg en een werkplaats bij het Oostveen.

Sleutel = laatste zes cijfers van het BAG-nummer. Alles is nagebouwd zonder namen, logo's of borden.
  m            muur: (materiaal, tint)
  rand, randh  kleur en hoogte van de lijst langs het dak
  onder        onderste deel van de muur: (materiaal, tint, hoogte)
  zij          andere muur voor de zij- en achterkant
  banden       stroken over de hele breedte: (onderkant, bovenkant, materiaal, tint[, dikte])
  b            breedte van een vak; de voorgevel krijgt zoveel vakken als erin passen
  vakken       wat er in de vakken zit, van links naar rechts gezien vanaf de straat; daarna begint de lijst opnieuw
  rondom=1     de zijkanten krijgen dezelfde vakken, zonder de deuren
  laag         dezelfde soort regel voor de delen van de voorgevel die lager zijn dan 5,5 meter
In een vak: (wat, x, onderkant, breedte, hoogte, kleur). Wat is een raamsoort, of
  poort        bedrijfsdeur met een stalen kozijn
  deur         gewone dichte deur
  vlak         een ander materiaal op de muur, met (materiaal, tint) in plaats van een kleur
  blok         iets wat uitsteekt; achter de kleur staat hoe ver
"""

from recept import *

# fmt: off
ANT = ("damwand", (2.0, 0.80, 1.95))            # antraciet staal
ZWART = ("damwand", (1.35, 0.52, 1.25))         # zwarte panelen
GRIJS = ("golfplaat", (1.12, 1.16, 1.34))       # middelgrijs staal
LICHT = ("golfplaat", (2.0, 1.95, 2.0))         # lichtgrijze damwand
GEEL53 = ("steen_geel", (0.74, 0.68, 0.58))     # geelbruine steen uit de jaren vijftig
PL53 = ("steen_oud", (1.10, 0.92, 0.88))
A_, Z_ = VF(0.045, 0.052, 0.062), VF(0.026, 0.028, 0.030)
POORT, OKER_ = VF(0.055, 0.072, 0.090), VF(0.62, 0.30, 0.02)
CREME_, LG = VF(0.52, 0.49, 0.40), VF(0.36, 0.36, 0.34)
GRIND = ("beton", (0.62, 0.62, 0.68))
LAMEL = ("rabat", RB(0.050, 0.056, 0.064))
HALLEN = {
    # ---- westkant, van zuid naar noord ----
    "726996": dict(m=("steen_bruin", (0.80, 0.92, 1.04)), rand=VF(0.20, 0.21, 0.22), randh=0.12, b=3.72, rondom=1,
                   banden=[(4.55, 99, "verf", VF(0.20, 0.215, 0.225), 0.05)],
                   vakken=[(("r3x1", 0.10, 3.42, 3.30, 1.10, WIT),), (("r2x1", 0.10, 3.42, 3.30, 1.10, WIT),)]),
    "659448": dict(m=GEEL53, rand=WIT, randh=0.42, onder=(*PL53, 0.95), b=4.4, rondom=1,
                   vakken=[(("r4x1", 0.40, 1.02, 3.50, 1.50, WIT),),
                           (("vlak", 0.40, 0.08, 3.50, 0.98, ("verf", WIT)), ("r4x1", 0.40, 1.02, 3.50, 1.50, WIT), ("deurglas", 2.85, 0.08, 0.98, 2.35, WIT))]),
    "680043": dict(m=LICHT, rand=VF(0.33, 0.33, 0.31), randh=0.20, onder=("steen_rood", (1.0, 0.95, 0.92), 0.95), b=6.28,
                   vakken=[(("r3x3", 0.45, 0.97, 2.30, 4.90, WIT), ("deurglas", 1.90, 0.05, 0.90, 2.20, WIT), ("poort", 3.15, 0.03, 2.95, 5.05, LG))]),
    "659929": dict(m=ANT, rand=A_, b=5.45,
                   vakken=[(("blok", 0.0, 0.0, 0.42, 7.35, A_, 0.12), ("r3x1", 0.62, 4.45, 4.45, 2.05, A_), ("poort", 0.75, 0.03, 4.20, 3.35, POORT))]),
    "668437": dict(m=ANT, rand=A_, b=5.7,
                   vakken=[(("r3x1", 0.35, 4.55, 4.90, 1.60, A_), ("poort", 0.50, 0.03, 4.60, 3.50, POORT)),
                           (("r3x1", 0.35, 4.55, 4.10, 1.60, A_), ("poort", 0.40, 0.03, 3.90, 3.50, POORT), ("dam", 4.90, 0.0, 0.80, 7.75, ("steen_geel", (0.98, 0.86, 0.72)), 0.16))]),
    "659455": dict(m=ANT, rand=A_, b=4.17,
                   vakken=[(("r3x1", 0.25, 4.25, 3.60, 2.10, A_), ("deur", 0.30, 0.05, 1.05, 2.10, A_), ("r2x1", 0.30, 2.20, 1.05, 0.72, A_), ("poort", 1.65, 0.03, 2.25, 2.85, POORT)),
                           (("vlak", 0.05, 4.10, 4.07, 3.05, LAMEL), ("poort", 0.90, 0.03, 2.60, 2.90, POORT))]),
    "729393": dict(m=ANT, rand=A_, b=4.3,
                   vakken=[(("vlak", 0.05, 4.10, 4.20, 3.05, LAMEL), ("poort", 1.35, 0.03, 2.75, 2.90, POORT)),
                           (("r3x1", 0.20, 4.25, 3.90, 2.00, A_), ("r3x1", 0.20, 1.75, 3.90, 1.10, A_))]),
    "675706": dict(m=ANT, rand=A_, randh=0.55, b=4.12, banden=[(3.62, 3.72, "verf", A_, 0.05)],
                   vakken=[(("r4x1", 0.25, 4.65, 3.65, 1.40, A_), ("deurglas", 0.45, 0.05, 1.05, 2.35, A_), ("r2x1", 1.70, 0.35, 2.05, 2.05, A_)),
                           (("r4x1", 0.25, 4.65, 3.65, 1.40, A_), ("poort", 0.30, 0.03, 3.50, 3.15, POORT), ("blok", 0.0, 0.0, 0.10, 6.95, ZINK, 0.14))]),
    "673056": dict(m=ANT, rand=A_, b=7.25, vakken=[(("poort", 0.95, 0.03, 5.30, 4.35, Z_),)]),
    "659454": dict(m=ANT, rand=A_, b=4.7, banden=[(3.72, 4.62, "verf", Z_, 0.95)],
                   vakken=[(("r3x1", 0.25, 5.00, 4.20, 1.35, A_), ("r3x1", 0.30, 2.50, 3.80, 0.66, LG), ("deur", 1.55, 0.05, 0.95, 2.10, A_)),
                           (("r3x1", 0.25, 5.00, 4.20, 1.35, A_), ("poort", 0.30, 0.03, 4.00, 3.35, POORT))]),
    "659924": dict(m=GRIJS, rand=VF(0.24, 0.25, 0.26), b=5.35,
                   vakken=[(("vlak", 0.10, 0.30, 0.62, 3.05, ("verf", OKER_)), ("vlak", 0.10, 4.55, 0.62, 1.60, ("verf", OKER_)), ("vlak", 4.62, 0.30, 0.62, 3.05, ("verf", OKER_)), ("vlak", 4.62, 4.55, 0.62, 1.60, ("verf", OKER_)),
                            ("r4x1", 0.85, 4.62, 3.65, 1.45, A_), ("poort", 0.95, 0.03, 3.45, 3.25, Z_))],
                   laag=dict(muur=("golfplaat", (0.72, 0.74, 0.86)), b=5.1,
                             vakken=[(("poort", 1.90, 1.35, 1.20, 1.45, LG),), (("een", 1.00, 0.95, 2.60, 1.95, Z_),), (("deur", 2.10, 0.05, 1.00, 2.20, A_),)])),
    # ---- oostkant, van zuid naar noord ----
    "659450": dict(m=GEEL53, rand=WIT, randh=0.38, onder=(*PL53, 0.92), b=4.45, rondom=1,
                   vakken=[(("poort", 0.55, 0.60, 3.30, 2.55, WIT), ("blok", 0.70, 4.75, 2.60, 0.42, WIT, 0.30)),
                           *[(("blok", 0.0, 0.0, 0.40, 7.90, GEEL53, 0.10), ("slaap3", 0.60, 1.05, 3.65, 1.95, WIT), ("slaap3", 0.60, 4.95, 3.65, 1.80, WIT))] * 9]),
    "659453": dict(m=("steen_geel", (0.66, 0.74, 0.96)), rand=VF(0.42, 0.41, 0.36), randh=0.16, onder=("steen_oud", (1.15, 0.95, 0.92), 0.95), b=5.17,
                   banden=[(6.95, 7.12, "steen_oud", (1.10, 0.92, 0.90))],
                   vakken=[*[(("r4x1", 0.90, 0.99, 3.45, 1.42, CREME_),)] * 2,
                           (("vlak", 0.25, 0.0, 4.65, 4.05, LICHT), ("poort", 0.70, 0.03, 3.70, 3.70, CREME_))]),
    "680206": dict(m=("steen_oud", (0.30, 0.52, 0.80)), rand=A_, b=4.75, vakken=[(("poort", 0.55, 0.03, 3.65, 2.75, VF(0.17, 0.125, 0.135)),)]),
    "674775": dict(m=("steen_oud", (0.30, 0.52, 0.80)), rand=A_, b=4.06,
                   vakken=[(("deurglas", 0.25, 0.05, 0.98, 2.25, A_), ("r2x1", 1.45, 0.92, 2.15, 1.30, A_)), (("r2x1", 0.45, 0.92, 2.15, 1.30, A_), ("deurglas", 2.80, 0.05, 0.98, 2.25, A_))]),
    "682343": dict(m=("steen_oud", (0.30, 0.52, 0.80)), rand=A_, zij=LICHT, b=5.3,
                   vakken=[(("een", 1.55, 3.80, 2.30, 1.80, A_), ("r3x3", 1.35, 0.35, 1.45, 2.15, A_), ("deurglas", 2.85, 0.05, 1.00, 2.35, A_))]),
    "744233": dict(m=ZWART, rand=Z_, randh=0.10, onder=(*GRIND, 2.78), b=10.5,
                   vakken=[(("poort", 0.45, 0.03, 3.30, 3.05, Z_), ("deur", 4.05, 0.05, 1.02, 2.25, Z_), ("deur", 5.45, 0.05, 1.02, 2.25, Z_), ("poort", 6.75, 0.03, 3.30, 3.05, Z_),
                            ("r4x1", 1.80, 4.45, 2.75, 0.92, A_), ("r4x1", 6.00, 4.45, 2.75, 0.92, A_), ("blok", 5.20, 0.0, 0.10, 7.4, Z_, 0.12))]),
    "744228": dict(m=ZWART, rand=Z_, randh=0.10, onder=(*GRIND, 2.78), b=8.15,
                   vakken=[(("deur", 0.65, 0.05, 1.02, 2.30, Z_), ("r4x1", 0.70, 4.70, 2.65, 0.92, A_), ("poort", 3.75, 0.03, 4.00, 4.50, Z_))]),
    "681379": dict(m=GRIJS, rand=VF(0.24, 0.25, 0.26), b=5.4, vakken=[(("poort", 0.80, 0.03, 3.60, 3.30, LG),), (("r4x1", 0.80, 1.05, 3.60, 1.20, WIT),)]),
    # ---- werkplaats bij het Oostveen: gemetselde topgevel met een stalen raam, en een plat deel met een groene band ----
    "661313": dict(m=("steen_licht", (0.74, 0.70, 0.70)), rand=VF(0.10, 0.10, 0.10), randh=0.10, b=19.0,
                   vakken=[(("r4x2", 1.05, 1.05, 4.35, 2.10, Z_), ("vlak", 0.85, 3.17, 4.75, 0.34, ("beton", (1.35, 1.30, 1.25))), ("blok", 6.30, 0.0, 0.10, 5.2, ZINK, 0.12),
                            ("vlak", 6.55, 3.55, 6.60, 1.55, ("verf", VF(0.016, 0.060, 0.045))), ("poort", 7.10, 0.03, 2.75, 3.30, VF(0.11, 0.17, 0.09)),
                            ("d2x3", 11.40, 1.30, 0.75, 1.95, Z_), ("deur", 13.90, 0.05, 1.00, 2.20, V("flesgroen")), ("r3x1", 15.40, 1.05, 2.60, 1.25, Z_))]),
}
# fmt: on


def poort(g, p, s, z, w, h, kl):
    raam(g, "garage_wit", s, z, w, h, kl, None, 0.02)
    rand = tuple(0.8 * v for v in kl)
    for a, b in ((s - 0.11, s), (s + w, s + w + 0.11)):
        kist(g, a, b, 0, z + h + 0.11, 0.08, "verf", rand, f="new")
    kist(g, s, s + w, z + h, z + h + 0.11, 0.08, "verf", rand, f="tnb")
    if z < 0.5 and p.deur is None:
        p.deur = (pt(g, s + w / 2, 0, 1.0), g.n)


def zet(g, p, q, voor):
    """de vakken over de gevel verdelen, links en rechts zoals gezien vanaf de straat"""
    n = max(1, round(g.L / q["b"]))
    k = g.L / n / q["b"]
    links = g.u @ np.array([-g.n[1], g.n[0]]) > 0
    for i in range(n):
        for wat, x, z, b, h, kl, *diep in q["vakken"][i % len(q["vakken"])]:
            if not voor and (wat in ("poort", "deur", "deurglas") or z < 0.5):
                continue
            w = b * k
            s = (i * q["b"] + x) * k
            s = s if links else g.L - s - w
            boven = ztop(g, max(0.0, s), min(g.L, s + w))
            if wat == "vlak":
                bekleed(g, s, s + w, z, z + h, *kl, 0.018)
            elif wat in ("blok", "dam"):
                m, t = kl if isinstance(kl[0], str) else ("verf", kl)
                kist(
                    g,
                    max(0, s),
                    min(g.L, s + w),
                    z,
                    min(z + h, boven),
                    diep[0],
                    m,
                    t,
                    0,
                    "tnewb" if z > 0.1 else "tnew",
                )
            elif s > 0.05 and s + w < g.L - 0.05:
                h = min(h, boven - 0.12 - z)
                if h < 0.4:
                    continue
                if wat == "poort":
                    poort(g, p, s, z, w, h, kl)
                elif wat == "deur":
                    raam(g, "deur_wit", s, z, w, h, kl, None, 0.03)
                    p.deur = p.deur or (pt(g, s + w / 2, 0, 1.0), g.n)
                else:
                    raam(g, wat, s, z, w, h, kl, None if z < 0.9 else "verf", 0.035)
                    if z < 0.1:
                        p.deur = p.deur or (pt(g, s + w / 2, 0, 1.0), g.n)


def bedrijf(p, g, c, t):
    q = HALLEN[str(p.id)[-6:]]
    voor = c > 0.7
    if voor and t < 5.5 and q.get("laag"):
        q = {**q, **q["laag"]}
        bekleed(g, 0, g.L, 0, 99, *q["muur"], 0.012)
    if not voor and q.get("zij"):
        bekleed(g, 0, g.L, 0, 99, *q["zij"], 0.012)
    if q.get("onder"):
        m, kl, z = q["onder"]
        bekleed(g, 0, g.L, -0.05, z, m, kl, 0.014)
    for z0, z1, m, kl, *d in q.get("banden", ()):
        if d and d[0] > 0.2 and not voor:  # een luifel zit alleen aan de voorkant
            continue
        if d and z1 < t:
            kist(g, 0, g.L, z0, z1, d[0], m, kl, 0, "tnewb")
        else:
            bekleed(g, 0, g.L, z0, z1, m, kl, d[0] if d else 0.016)
    if is_goot(g):
        kist(g, 0, g.L, t - q.get("randh", 0.26), t + 0.02, 0.09, "verf", q["rand"], 0, "tnewb")
    if g.L < 3.5:
        return
    if voor or q.get("rondom"):
        zet(g, p, q, voor)
    elif t > 3:
        for s in np.arange(4.0, g.L - 2, 8.8):  # regenpijpen
            kist(g, s, s + 0.1, 0, t - 0.2, 0.12, "verf", q["rand"], 0.02, "new")
