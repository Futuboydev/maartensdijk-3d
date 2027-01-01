"""Zoekt huizen met een kale of vreemde voorkant, zodat je niet het hele dorp hoeft af te lopen.

python test/gevels.py          lijst van verdachte huizen per straat
python test/gevels.py alles    ook de aantallen per straat

Gemeld wordt: geen raam beneden, geen raam boven bij een muur van twee lagen, geen voordeur (ook niet opzij), een muur van
meer dan zes meter breed met maar een raam en een kaal stuk van meer dan drieënhalve meter, een hoog stuk muur dat boven helemaal dicht is,
of iets uit een recept dat op geen enkele muur past en dus stilletjes wegvalt.
Niet gemeld: een garage of schuurdeur in plaats van een raam, en gevels die met de hand compleet zijn opgeschreven (vast=1).
"""

import collections
import contextlib
import io
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, "..", "bouw"))
RAMEN = collections.defaultdict(list)
with contextlib.redirect_stdout(io.StringIO()):
    import gevel

    echt = gevel.raam

    def raam(g, naam, s0, z0, w, h, *a, **k):
        p = getattr(g, "p", None)
        if p is not None:
            RAMEN[p.i].append((naam, float(g.n[0]), float(g.n[1]), z0, w, h))
        return echt(g, naam, s0, z0, w, h, *a, **k)

    gevel.raam = raam
    import winkel

    pui = winkel.onthoud

    def onthoud(g, s0, z, b, h):  # een winkelpui telt als twee ramen
        p = getattr(g, "p", None)
        if p is not None:
            RAMEN[p.i] += [("winkel", float(g.n[0]), float(g.n[1]), z, b / 2, h)] * 2
        return pui(g, s0, z, b, h)

    winkel.onthoud = onthoud
    from huis import *

DICHT = ("deur", "garage", "schuurdeur")
fout = collections.defaultdict(list)
tel = collections.Counter()
for p in PN:
    if p.s != "huis" or p.opp < 30:
        continue
    voor = [g for g in p.G if g.n @ p.front > 0.75 and g.L > 1.5 and g.zmax > 2.3]
    breed = sum(g.L for g in voor)
    if breed < 3.5:
        continue
    r = [q for q in RAMEN[p.i] if q[1] * p.front[0] + q[2] * p.front[1] > 0.75]
    glas = [q for q in r if not q[0].startswith(DICHT)]
    onder, boven = [q for q in glas if q[3] < 2.5], [q for q in glas if q[3] >= 2.5]
    hoog = sum(g.L for g in voor if g.L > 2.4 and ztop(g, 0.2, g.L - 0.2) > 4.8)
    # hoog genoeg voor een raam van 1,3 meter breed, maar zonder raam tussen 2,6 en 6 meter
    dicht_boven = 0
    for g in (h for q in p.G for h in delen(q)):
        if g.n @ p.front < 0.75 or g.L < 2.1:
            continue
        plek = any(ztop(g, s, s + 1.3) > 4.75 for s in np.arange(0.3, g.L - 1.59, 0.1))
        ziet = any(
            q[4] < 6 and q[4] + q[6] > 2.6 and abs(d @ g.n) < 1.3 and -0.3 < (d + q[2] * q[5] / 2) @ g.u < g.L + 0.3
            for q in getattr(p, "ramen", [])
            if q[3] @ g.n > 0.9
            for d in [q[1] - g.a]
        )
        dicht_boven += plek and not ziet
    m = []
    for wat, al in getattr(p, "lijsten", {}).values():
        m += ["%s valt weg" % q[0] for i, q in enumerate(wat) if i not in al]
    o = getattr(p, "o", None) or {}
    # met de hand compleet, of een laag dak met dakramen (F_oudlaag): dan zijn de dichte stukken zo bedoeld
    klaar = o.get("vast") or getattr(getattr(p, "rc", None), "__name__", "") == "F_oudlaag"
    poort = any(q[0].startswith(("garage", "schuurdeur")) for q in r)
    if klaar:
        onder, hoog, dicht_boven = [1], 0, 0
    if not onder and not poort:
        m.append("geen raam beneden")
    if hoog > 3 and not boven:
        m.append("geen raam boven")
    if p.deur is None:
        m.append("geen deur")
    # een deur, een garage en een breed raam vullen een lage voorkant ook; het gaat om muur waar niets in zit
    leeg_ = 0
    for g in voor:
        x = 0
        for a, b in sorted(
            sorted((d @ g.u, (d + q[2] * q[5]) @ g.u))
            for q in getattr(p, "ramen", [])
            if q[3] @ g.n > 0.9 and q[4] < 2.5
            for d in [q[1] - g.a]
            if abs(d @ g.n) < 1.3
        ) + [(g.L, g.L)]:
            leeg_, x = max(leeg_, min(a, g.L) - x), max(x, b)
    if not klaar and not poort and breed > 6 and len(onder) + len(boven) < 2 and leeg_ > 3.5:
        m.append("maar een raam op %.0f m" % breed)
    if dicht_boven:
        m.append("dichte muur boven")
    tel[p.straat, bool(m)] += 1
    if m:
        fout[p.straat].append((str(p.id)[-6:], p.jaar, np.round(p.c).astype(int).tolist(), ", ".join(m)))
for s in sorted(fout, key=lambda s: -len(fout[s])):
    print("%s: %d van %d" % (s, len(fout[s]), tel[s, True] + tel[s, False]))
    for q in fout[s]:
        print("   ", *q)
print("samen", sum(map(len, fout.values())), "van", sum(tel.values()), "huizen")
if "alles" in sys.argv[1:]:
    for s in sorted({s for s, _ in tel}, key=str):
        print(s, tel[s, True] + tel[s, False])
