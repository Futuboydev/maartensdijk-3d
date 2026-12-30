"""De A27 langs Groenekan: het stuk van waar a27.py ophoudt tot net over de gemeentegrens.

python bouw/a27zuid.py            verlengt public/data/a27.json; na a27.py, voor spoor.py en kernen.py

De ligging komt uit het Nationaal Wegenbestand. Een hoogtekaart is hier niet gebruikt: de snelweg loopt op naar het viaduct
over de Groenekanseweg, en gaat daarna zelf onder de Noordelijke Randweg door, net als het spoor. Wat waar bovenlangs gaat,
zegt de BGT; hoe hoog het is, is geschat. Een tweede keer verandert er niets, dan is het stuk er al.
"""

import json

import kernbron
import numpy as np
import shapely
from paden import SITE
from shapely.geometry import LineString, Point
from shapely.ops import substring

NAAM = SITE + "/a27.json"
EIND = -4395.0  # tot hier, in meters naar het noorden
STAP = 8.0
# hoogte van het wegdek boven het land: y, meters
HOOG = [(-3300, 2.5), (-3480, 3.2), (-3690, 6.1), (-3780, 6.1), (-4000, 2.6), (-4120, 1.2), (-4400, 0.8)]
VIADUCT = [(-3722, -3751)]  # tussen deze hoogten is er ruimte onder de weg
RANDWEG = "Noordelijke Randweg"
RAND_X = (-3040, -2505)  # van west naar oost
RAND_HOOG = [(-3040, 2.0), (-2985, 7.6), (-2620, 7.6), (-2505, 2.0)]
RAND_BRUG = [(-2938, -2900), (-2694, -2632)]  # over het spoor en over de snelweg


def glad(v, keer):
    v = np.array(v, float)
    for _ in range(keer):
        v[1:-1] = (v[:-2] + 2 * v[1:-1] + v[2:]) / 4
    return v


def lijn(P, noord):
    """de rijbaan verder vanaf punt P, langs de lijnen van het wegenbestand die daarop aansluiten"""
    L = [LineString(kernbron.punten(q[-1]) / 100) for q in kernbron.lees()["kaart"]["nwb"] if q[1] == "snelweg"]
    L = [l if (l.coords[-1][1] > l.coords[0][1]) == noord else shapely.reverse(l) for l in L if l.length > 60]
    # van het bekende stuk af naar het zuiden: steeds de lijn die verder gaat waar de vorige ophield
    uit, p = [P], P
    while p[1] > EIND:
        kies = []
        for l in L:
            c = np.array(l.coords)
            c = c[::-1] if noord else c  # nu loopt alles naar het zuiden
            s = LineString(c).project(Point(p))
            if LineString(c).distance(Point(p)) < 6 and LineString(c).length - s > 30 and c[-1, 1] < p[1] - 25:
                rest = substring(LineString(c), s + 12, LineString(c).length)
                # de hoofdbaan gaat rechtdoor, een afrit buigt af
                a = np.array(rest.interpolate(min(60, rest.length)).coords[0]) - p
                b = p - uit[max(0, len(uit) - 6)] if len(uit) > 5 else np.array([-0.36, -0.93])
                kies.append((-(a @ b) / np.hypot(*a) / max(np.hypot(*b), 1e-6), np.array(rest.coords)))
        if not kies:
            break
        _, c = min(kies, key=lambda q: q[0])
        for q in c:
            uit.append(q)
        p = uit[-1]
    return np.array(uit)


def verleng(P, noord):
    """P = [x, y, hoogte, halve breedte] van de bekende strook, van noord naar zuid"""
    Q = lijn(P[-1, :2], noord)
    l = LineString(Q)
    n = int(l.length // STAP)
    Q = np.array([l.interpolate((i + 1) * STAP).coords[0] for i in range(n)])
    Q = Q[Q[:, 1] > EIND]
    # vloeiend verder vanuit de laatste punten van het bekende stuk
    A = np.concatenate([P[-14:, :2], Q])
    A = np.stack([glad(A[:, 0], 12), glad(A[:, 1], 12)], 1)[14:]
    y, z = zip(*HOOG[::-1])
    hoog = np.interp(A[:, 1], y, z)
    hoog = glad(np.concatenate([P[-14:, 2], hoog]), 10)[14:]
    return np.column_stack([A, hoog, np.full(len(A), P[-1, 3])])


def meters(P, y):
    """zover langs de strook ligt een plek op deze hoogte"""
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(P[:, :2], axis=0).T))]
    o = np.argsort(P[:, 1])
    return float(np.interp(y, P[o, 1], d[o]))


def randweg():
    """de Randweg buigt met een viaduct over het spoor en de snelweg heen, net buiten de gemeente"""
    L = [
        LineString(kernbron.punten(q[-1]) / 100)
        for q in kernbron.lees()["kaart"]["nwb"]
        if q[0].startswith("Utrecht-Noord")
    ]
    l = max(L, key=lambda l: l.length)
    l = l if l.coords[0][0] < l.coords[-1][0] else shapely.reverse(l)
    P = np.array([l.interpolate(s).coords[0] for s in np.arange(0, l.length, STAP)])
    P = P[(P[:, 0] > RAND_X[0]) & (P[:, 0] < RAND_X[1]) & (P[:, 1] > -4500)]
    P = np.stack([glad(P[:, 0], 6), glad(P[:, 1], 6)], 1)
    P = np.column_stack([P, glad(np.interp(P[:, 0], *zip(*RAND_HOOG)), 6), np.full(len(P), 7.0)])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(P[:, :2], axis=0).T))]
    b = [[round(float(np.interp(x, P[:, 0], d))) for x in v] for v in RAND_BRUG]
    return dict(s=4, n=RANDWEG, b=b, P=np.round(P, 2).ravel().tolist())


if __name__ == "__main__":
    with open(NAAM, encoding="utf-8") as f:
        J = json.load(f)
    for s in J["stroken"][:2]:
        P = np.reshape(s["P"], (-1, 4))
        noord = P[-1, 1] > P[0, 1]
        P = P[::-1] if noord else P
        if P[-1, 1] < -3400:
            print("staat er al, tot", round(P[-1, 1]))
            continue
        oud = float(np.hypot(*np.diff(P[:, :2], axis=0).T).sum())
        R = np.concatenate([P, verleng(P, noord)])
        R = R[::-1] if noord else R
        lang = float(np.hypot(*np.diff(R[:, :2], axis=0).T).sum())
        if noord:  # alles schuift op, want er komt een stuk voor
            s["b"] = [[round(a + lang - oud), round(b + lang - oud)] for a, b in s["b"]]
        s["b"] = sorted(s["b"] + [sorted(round(meters(R, y)) for y in v) for v in VIADUCT])
        s["P"] = np.round(R, 2).ravel().tolist()
        print("rijbaan naar het", "noorden" if noord else "zuiden", round(lang - oud), "m erbij, bruggen", s["b"])
    J["stroken"] = [s for s in J["stroken"] if s["n"] != RANDWEG] + [randweg()]
    print(RANDWEG, len(J["stroken"][-1]["P"]) // 4, "punten, bruggen", J["stroken"][-1]["b"])
    with open(NAAM, "w", encoding="utf-8") as f:
        json.dump(J, f, separators=(",", ":"))
