"""Het wegennet van De Bilt en Bilthoven voor het verkeer: public/data/bilt/net.json.

python bouw/biltwegen.py      een minuut; na kernen.py en biltstraat.py haal

Lijnen, kruispunten en rijrichting komen uit het Nationaal Wegenbestand, het midden en de breedte van de rijbaan uit de BGT. Een
weg over het spoor is dicht tot het spel er slagbomen zet, en een weg door een van de tunnels van tunnels.py krijgt een 1 achteraan: daar volgt het verkeer de helling.
"""

import json

import biltstraat
import buiten
import cv2
import kernbron
import kernland
import numpy as np
import shapely
from paden import SITE
from shapely.geometry import LineString, box

NAAM = f"{SITE}/bilt/net.json"
FIJN = 2  # vakjes per meter
WEST, NOORD, BREED, HOOG = -2100, -1700, 5300, 6700


def punten():
    """kruispunt uit het wegenbestand -> nummer in het spel, en de lijnen die al in een ander bestand staan"""
    B, N, _, P, rijen = kernland.oude_wegen()
    al = {json.dumps(q[5]) for q in B + N}
    hier = kernland.gebied().buffer(8)
    with open(f"{SITE}/kern/land.json") as f:
        kern = json.load(f)["wegen"]
    rijen["kern"] = []
    for naam, soort, kant, a, e, c in kernbron.lees()["kaart"]["nwb"]:
        c = kernbron.punten(c).tolist()
        lijn = LineString(np.array(c, float) / 100)
        if json.dumps(c) in al or not hier.intersects(lijn) or lijn.intersection(hier).length < 4:
            continue
        rijen["kern"].append([naam, soort, kant, a, e, c])
        for k in (a, e):
            P.setdefault(k, len(P))
    assert [(P[q[3]], P[q[4]]) for q in rijen["kern"]] == [tuple(w[3:5]) for w in kern]
    return P, rijen


def kaarten(V):
    """hoe ver de kant van de rijbaan is, en hoe ver die van het fietspad"""
    uit = []
    for functies in (("rijbaan",), ("fiets", "rijbaan")):
        m = np.zeros((HOOG * FIJN, BREED * FIJN), np.uint8)
        for f, _, ringen in V:
            if biltstraat.FUNCTIE[f] in functies:
                r = [np.round(((r - (WEST, NOORD)) * (FIJN, -FIJN) - 0.5) * 16).astype(np.int32) for r in ringen]
                cv2.fillPoly(m, r, 1, cv2.LINE_8, 4)
        uit.append(cv2.distanceTransform(m, cv2.DIST_L2, 5) / FIJN)
    return uit


def cel(P):
    P = np.atleast_2d(P)
    i = np.clip(((P[:, 0] - WEST) * FIJN).astype(int), 0, BREED * FIJN - 1)
    j = np.clip(((NOORD - P[:, 1]) * FIJN).astype(int), 0, HOOG * FIJN - 1)
    return j, i


def midden(P, ver):
    """de lijn naar het midden van de rijbaan; de uiteinden blijven liggen, want daar komen andere wegen uit"""
    lijn = LineString(P)
    n = max(int(np.ceil(lijn.length / 4)), 1)
    Q = np.array([lijn.interpolate(t, normalized=True).coords[0] for t in np.linspace(0, 1, n + 1)])
    if n < 2:
        return Q
    u = np.gradient(Q, axis=0)
    u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]
    w = np.stack([-u[:, 1], u[:, 0]], 1)
    O = np.arange(-3, 3.01, 0.25)
    d = np.stack([ver[cel(Q + w * o)] for o in O]) - abs(O)[:, None] * 0.12
    o = O[d.argmax(0)] * (d.max(0) > 0.8)
    o[[0, -1]] = 0
    for _ in range(6):  # vloeiend, anders slingert hij bij elke inrit
        o[1:-1] = (o[:-2] + 2 * o[1:-1] + o[2:]) / 4
    return Q + w * o[:, None]


class Bak:
    """een tunnel uit tunnels.json: waar ligt de rijbaan, en waar het pad"""

    def __init__(self, t):
        self.P = np.array(t["P"]) * (
            1,
            -1,
            1,
            1,
            1,
            1,
            1,
        )  # x, y, links, rechts, diepte, grens met het pad, diepte van het pad
        self.as_ = LineString(self.P[:, :2])
        self.L = np.r_[0, np.cumsum(np.hypot(*np.diff(self.P[:, :2], axis=0).T))]

    def plek(self, p):
        """meters langs de as, meters rechts ervan, en de maten daar; of niets als het voor of voorbij de bak is"""
        s = self.as_.project(shapely.Point(p))
        if not 0.05 < s < self.L[-1] - 0.05:
            return None
        m = [np.interp(s, self.L, self.P[:, k]) for k in range(7)]
        a, b = (np.array(self.as_.interpolate(s + o).coords[0]) for o in (-1, 1))
        u = (b - a) / np.hypot(*(b - a))
        return s, float((np.array(p) - m[:2]) @ (u[1], -u[0])), m, u

    def door(self, Q, soort):
        """de lijn midden op zijn eigen strook, en hoe breed die is; of niets als hij er niet doorheen gaat"""
        lijn = LineString(Q)
        W = [np.array(lijn.interpolate(t).coords[0]) for t in np.linspace(0, lijn.length, max(2, int(lijn.length / 3)))]
        K = [self.plek(p) for p in W]
        binnen = [k is not None and k[2][2] < k[1] < k[2][3] for k in K]
        if np.mean(binnen) < 0.6 or min(k[2][4] for k, b in zip(K, binnen) if b) > -0.3:
            return None
        ruim = 9.0
        for i, (k, b) in enumerate(zip(K, binnen)):
            if not b:
                continue
            _, _, m, u = k
            pad = m[3] - m[5] > 1.5
            van, tot = (m[5], m[3]) if soort and pad else (m[2], m[5])
            ruim = min(ruim, (tot - van) / 2)
            if 0 < i < len(K) - 1:
                W[i] = np.array(m[:2]) + np.array([u[1], -u[0]]) * (van + tot) / 2
        return np.array(W), ruim


def maak():
    D, V, _ = biltstraat.lees()
    P, rijen = punten()
    al = {json.dumps(q[5]) for L in rijen.values() for q in L}
    vakken = biltstraat.info()
    G = kernbron.grenzen()
    hier = shapely.union_all([G["De Bilt"], G["Bilthoven"]]).difference(kernbron.DORP).difference(kernbron.NOORD)
    overal = shapely.union_all([hier.buffer(3), kernland.gebied().buffer(3), box(-2324, -2326, 1772, 1770)])
    shapely.prepare(overal)
    with open(f"{SITE}/spoorlijn.json") as f:
        S = json.load(f)
    spoor = [LineString(np.cumsum(np.reshape(l, (-1, 2)), 0) / 100) for l in S["sporen"] + S["los"]]
    hek = shapely.union_all(
        spoor + [LineString(np.array(q[5]) / 100) for q in D["net"] + kernland.straten() if q[1] == "snelweg"]
    )
    with open(f"{SITE}/tunnels.json") as f:
        bakken = [Bak(t) for t in json.load(f)]
    # waar de weg nog gelijk ligt met de straat hoort hij niet bij de tunnel
    tunnel = shapely.union_all([LineString(t.P[t.P[:, 4] < -0.1, :2]).buffer(4) for t in bakken])
    ver = kaarten(V)
    # hoeveel er om een plek heen gebouwd is: waar huizen staan rijdt iedereen rustig
    huis = np.zeros((HOOG, BREED), bool)
    bebouwd = np.zeros((HOOG // 4, BREED // 4), np.float32)
    for x, y, u, v, b, h, *_ in vakken:
        a = np.frombuffer(biltstraat.grond(x, y), np.uint8, b * h).reshape(h, b)
        J, I = np.nonzero((a >= biltstraat.HUIS) & (a < biltstraat.ASFALT))
        huis[NOORD - y + v + J, x + u + I - WEST] = True
        np.add.at(bebouwd, ((NOORD - y + v + J) // 4, (x + u + I - WEST) // 4), 1 / 16)
    bebouwd = cv2.blur(bebouwd, (19, 19))
    namen, uit = [], []
    for naam, bst, kant, a, e, c in D["net"]:
        soort = {"RB": 0, "HR": 0, "NRB": 0, "FP": 1}.get(bst)
        lijn = LineString(np.array(c, float) / 100)
        if soort is None or json.dumps(c) in al or not hier.intersects(lijn) or lijn.intersection(hier).length < 4:
            continue
        Q = midden(np.array(lijn.coords), ver[soort])
        if kant == "O":
            Q, a, e = Q[::-1], e, a
        h = float(np.clip(np.percentile(ver[soort][cel(Q)], 35), 1.0, 5.0))
        onder = next((q for q in (t.door(Q, soort) for t in bakken) if q), None)
        if onder:
            Q, h = onder[0], float(np.clip(onder[1] - 0.4, 1.0, 2.2 if soort else 5.0))
        lijn = LineString(Q)
        naam = buiten.FOUT.get(naam, naam)
        if any(t in naam for t in "0123456789") or naam == "Fietspad":
            naam = ""
        if naam and naam not in namen:
            namen.append(naam)
        # op een weg zonder wegdek in de basiskaart, in een tunnel, onder een huis door of over het spoor rijdt niemand
        kaal = (ver[soort][cel(Q[1:-1] if len(Q) > 2 else Q)] == 0).mean() > 0.25
        # aan allebei de kanten van de weg, daar rijden ze ook
        for o in (0, max(0.35, h - 0.7), -max(0.35, h - 0.7)):
            l = lijn.offset_curve(o) if o else lijn
            if l.is_empty:
                continue
            j, i = cel(np.array([l.interpolate(t).coords[0] for t in np.arange(0, l.length, 0.5)]))
            kaal = kaal or huis[j // FIJN, i // FIJN].sum() > 2
        dicht = not onder and (kaal or lijn.intersects(hek) or lijn.intersects(tunnel)) or not overal.contains(lijn)
        j, i = cel(Q)
        straat = np.median(bebouwd[j // (4 * FIJN), i // (4 * FIJN)]) > 0.07
        k = np.rint(np.array(lijn.simplify(0.12).coords) * 10).astype(int)
        d = np.diff(k, axis=0, prepend=[[0, 0]]).ravel().tolist()
        a, e = (P.setdefault(v, len(P)) for v in (a, e))
        richting = 2 if dicht else 0 if kant == "B" else 1
        uit.append(
            [namen.index(naam) + 1 if naam else 0, soort, round(h * 10), a, e, d, richting, int(straat)]
            + [1] * bool(onder)
        )
    # wegen die in een ander bestand ophielden omdat hier nog geen land lag, als [kruispunt, kruispunt, richting]
    deuren = []
    for n, bestand in (("buiten", "buiten_wegen"), ("kern", "kern/land")):
        with open(f"{SITE}/{bestand}.json") as f:
            W = json.load(f)["wegen"]
        for q, w in zip(rijen[n], W, strict=True):
            lijn = LineString(np.array(q[5], float) / 100)
            if w[1] < 2 and w[6] == 2 and lijn.distance(hier) < 60 and overal.contains(lijn):
                if not lijn.intersects(hek) and not lijn.intersects(tunnel):
                    deuren.append([w[3], w[4], 1 if q[2] == "H" else 0])
    with open(NAAM, "w") as f:
        f.write(json.dumps(dict(los=True, namen=namen, wegen=uit, deuren=deuren), separators=(",", ":")))
    print(
        "wegen",
        len(uit),
        "dicht",
        sum(w[6] == 2 for w in uit),
        "straat",
        sum(w[7] for w in uit),
        "deuren",
        len(deuren),
        "onderdoor",
        sum(len(w) > 8 for w in uit),
    )


if __name__ == "__main__":
    maak()
