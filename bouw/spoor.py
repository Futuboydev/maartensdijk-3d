"""Rijlijnen voor de treinen: de twee sporen uit de BGT, elk in de rijrichting.

python bouw/spoor.py            maakt public/data/spoor.json
python bouw/spoor.py zuid       alleen het stuk langs Groenekan erbij, de rest van het bestand blijft zoals het is

portalen: [x, y, soort] van de betonnen bogen van de bovenleiding, in meters.
sporen: per spoor [x, y, dx, dy, ...] in cm. In Nederland rijdt een trein rechts, dus op het westelijke spoor naar het
zuiden en op het oostelijke spoor naar het noorden.

Haalt ook de bomen uit omg_bomen.bin die op het spoor staan: die komen uit de luchtfoto en weten niet van de rails.
Draai dit dus opnieuw na omgeving.py.
"""

import gzip
import json
import sys

import kernbron
import numpy as np
import shapely
from paden import *
from shapely.geometry import LineString, Polygon

EIND = -4440.0  # tot net voorbij de gemeentegrens en het viaduct van de Randweg
NAAST = 1.92  # zo ver ligt een spoor uit het midden van de baan


def baan():
    """het midden van de spoorbaan langs Groenekan, van noord naar zuid: tussen de randen van het ballastbed in de BGT"""
    V = [kernbron.vorm(q[-2], q[-1]) for q in kernbron.lees()["kaart"]["bgt_wegdeel"] if q[0] == "spoorbaan"]
    V = [Polygon(np.array(c[0]) / 100) for t, c in V if t == "Polygon"]
    v = min((v for v in V if v.area > 5000), key=lambda v: np.hypot(v.bounds[2] + 2688, v.bounds[3] + 3693))
    # steeds dwars op de lijn kijken waar het midden ligt, en van daar verder
    p, u, uit = np.array([-2697.0, -3706.0]), np.array([-0.40, -0.916]), []
    while p[1] > EIND:
        w = np.array([-u[1], u[0]])
        d = LineString([p - w * 14, p + w * 14]).intersection(v)
        d = max(getattr(d, "geoms", [d]), key=lambda g: g.length)
        if d.is_empty:
            break
        c = np.array(d.interpolate(0.5, normalized=True).coords[0])
        uit.append(c)
        if len(uit) > 6:
            u = uit[-1] - uit[-7]
            u /= np.hypot(*u)
        p = c + u * 8
    P = np.array(uit)
    for _ in range(30):
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    return P


def verder(uit):
    """de twee sporen doortrekken langs Groenekan; ze hielden op bij de overweg in de Groenekanseweg"""
    B = baan()
    u = np.gradient(B, axis=0)
    u /= np.hypot(*u.T)[:, None]
    west = np.stack([u[:, 1], -u[:, 0]], 1)
    for i, kant in ((0, 1), (1, -1)):
        P = np.cumsum(np.reshape(uit[i], (-1, 2)), 0) / 100
        P = P if i == 0 else P[::-1]  # nu lopen ze allebei naar het zuiden
        if P[-1, 1] < -3800:
            print("spoor", i, "ligt er al tot", round(P[-1, 1]))
            continue
        P = np.concatenate([P, B + west * NAAST * kant])
        P = np.array(LineString(P if i == 0 else P[::-1]).simplify(0.03).coords)
        k = np.round(P * 100).astype(int)
        uit[i] = np.vstack([k[:1], np.diff(k, axis=0)]).ravel().tolist()
    return uit


if "zuid" in sys.argv:
    with open(SITE + "/spoor.json", encoding="utf-8") as f:
        J = json.load(f)
    J["sporen"] = verder(J["sporen"])
    with open(SITE + "/spoor.json", "w", encoding="utf-8") as f:
        json.dump(J, f, separators=(",", ":"))
    print("sporen", [round(LineString(np.cumsum(np.reshape(l, (-1, 2)), 0) / 100).length) for l in J["sporen"]], "m")
    sys.exit()

D = json.load(gzip.open(BRON + "/open_data.json.gz"))
L = [LineString(np.array(c, float) / 100) for _, t, c in D["bgt"]["spoor"]]
# waar kruist het spoor de Dorpsweg: het westelijke spoor eerst
dwars = LineString([(-1400, 22), (-1000, 22)])
L.sort(key=lambda l: l.intersection(dwars).x)
uit = []
for i, l in enumerate(L):
    P = np.array(l.simplify(0.03).coords)
    naar_noord = P[-1, 1] > P[0, 1]
    if naar_noord != (i == 1):
        P = P[::-1]
    k = np.round(P * 100).astype(int)
    uit.append(np.vstack([k[:1], np.diff(k, axis=0)]).ravel().tolist())
# De betonnen portalen, van noord naar zuid: x, y en soort (0 open, 1 gesloten, 2 gesloten met tuien naar het zuiden).
# Plek en soort zijn met het oog afgelezen van de luchtfoto (Actueel_orthoHR, Beeldmateriaal Nederland, CC BY 4.0).
# fmt: off
PORTALEN = [
    (-1073.9, 355.9, 0), (-1095.1, 299.9, 0), (-1116.4, 243.8, 2), (-1138.7, 185.3, 0), (-1161.0, 126.7, 0),
    (-1183.6, 66.8, 0), (-1206.7, 6.1, 0), (-1231.7, -59.6, 1), (-1256.7, -125.3, 0), (-1281.6, -191.0, 0),
    (-1305.5, -253.8, 0), (-1330.5, -319.4, 0), (-1355.4, -385.0, 0), (-1380.6, -451.6, 0), (-1405.1, -515.9, 0),
    (-1430.1, -581.7, 0), (-1455.0, -647.3, 0), (-1479.9, -712.8, 0), (-1504.8, -778.5, 0), (-1529.8, -844.0, 0),
    (-1552.9, -904.7, 2),
]
# fmt: on
uit = verder(uit)
json.dump(dict(sporen=uit, portalen=PORTALEN), open(SITE + "/spoor.json", "w"), separators=(",", ":"))
print("sporen", [round(l.length) for l in L], "m", os.path.getsize(SITE + "/spoor.json"), "bytes")

# ---- bomen buiten het dorp: weg van de rails, ruimer naarmate de kroon groter is ----
naam = SITE + "/omg_bomen.bin"
A = np.frombuffer(
    gzip.decompress(open(naam, "rb").read()),
    dtype=[("x", "<i2"), ("y", "<i2"), ("h", "u1"), ("s", "u1"), ("r", "u1"), ("t", "u1")],
)
ver = np.min([shapely.distance(l, shapely.points(A["x"] / 8, A["y"] / 8)) for l in L], axis=0)
vrij = ver > 3.2 + A["r"] / 20
# en weg uit het gebouwde dorp, daar staan de echte bomen
x0, y0, x1, y1 = json.load(open(SITE + "/dorp.json"))["rand"]
vrij &= np.max([x0 - A["x"] / 8, A["x"] / 8 - x1, y0 - A["y"] / 8, A["y"] / 8 - y1], axis=0) >= 3
if not vrij.all():
    open(naam, "wb").write(gzip.compress(A[vrij].tobytes(), 9, mtime=0))
print("bomen van het spoor en uit het dorp", int((~vrij).sum()), "van", len(A))
