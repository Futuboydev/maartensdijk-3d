"""Heggen en schuttingen in de tuinen van De Bilt en Bilthoven, op de echte erfgrenzen.

python bouw/bilttuin.py haal      de erfgrenzen uit de kadastrale kaart van PDOK (CC BY 4.0), naar bronnen/bilttuin.json.gz
python bouw/erven.py              zet ze neer, tegelijk met de straten van biltstraat.py

De kaart kent alleen vlakken: geen namen en geen nummers, en die halen we ook niet op. Of er op een grens een heg of een schutting
staat is verzonnen: aan de straat een lage heg met een opening voor de deur en de oprit, om de achtertuin iets hoogs.
"""

import gzip
import json
import math
import sys
from concurrent.futures import ThreadPoolExecutor

import biltstraat
import buiten
import cv2
import numpy as np
from paden import BRON, SITE

NAAM = f"{BRON}/bilttuin.json.gz"
TEGEL, FIJN = 256, 2
GROOT = 4000  # m2: een groter perceel is geen tuin maar een school of een flat
STAP = 0.5
SCHUTTING = ((0.16, 0.125, 0.09), (0.125, 0.105, 0.082), (0.085, 0.062, 0.045), (0.20, 0.19, 0.17))
LAAG, HEG, SCHUT = 1, 2, 3


def haal():
    from shapely.geometry import box
    from uitbreiden import OX, OY, wfs

    vakken = set()
    for x, y, u, v, b, h, *_ in biltstraat.info():
        for i in range((x + u) // TEGEL, (x + u + b - 1) // TEGEL + 1):
            for j in range((y - v - h) // TEGEL, (y - v - 1) // TEGEL + 1):
                vakken.add((i * TEGEL + OX, j * TEGEL + OY, (i + 1) * TEGEL + OX, (j + 1) * TEGEL + OY))

    def stuk(vak):
        for poging in range(4):
            try:
                L = wfs("https://service.pdok.nl/kadaster/kadastralekaart/wfs/v5_0", "kadastralekaart:Perceel", vak)
                assert len(L) < 1000, vak
                return [f["geometry"]["coordinates"] for f in L if f["geometry"]["type"] == "Polygon"]
            except OSError:
                if poging == 3:
                    raise

    uit = set()
    with ThreadPoolExecutor(6) as pool:
        for L in pool.map(stuk, sorted(vakken)):
            for c in L:
                P = np.rint((np.array(c[0])[:-1, :2] - (OX, OY)) * 10).astype(int)
                opp = abs(np.sum(P[:, 0] * np.roll(P[:, 1], -1) - P[:, 1] * np.roll(P[:, 0], -1))) / 200
                if 30 < opp < GROOT:
                    uit.add(tuple(np.diff(P, axis=0, prepend=[[0, 0]]).ravel().tolist()))
    with open(NAAM, "wb") as f:
        f.write(gzip.compress(json.dumps(sorted(uit), separators=(",", ":")).encode(), 9, mtime=0))
    print(len(uit), "percelen")


def lees():
    with gzip.open(NAAM, "rt") as f:
        return [np.cumsum(np.reshape(r, (-1, 2)), 0) / 10 for r in json.load(f)]


class Tuinen:
    """een vak van bilt.py met een byte per meter, en welk perceel waar ligt"""

    def __init__(self, a, west, noord, functie, dicht, percelen):
        self.a, self.west, self.noord = a, west, noord
        self.h, self.b = a.shape
        self.huis = (a >= biltstraat.HUIS) & (a < biltstraat.ASFALT)
        F = biltstraat.FUNCTIE
        self.straat = np.isin(functie, [F.index(f) for f in F if f != "erf"]) & (functie >= 0)
        self.dicht = dicht
        rijdt = np.isin(functie, [F.index(f) for f in ("rijbaan", "fiets")])
        _, nr = cv2.distanceTransformWithLabels((~rijdt).astype(np.uint8), cv2.DIST_L2, 5, labelType=1)
        self.plek = np.zeros((nr.max() + 1, 2), np.float32)
        J, I = np.nonzero(rijdt)
        self.plek[nr[J, I]] = np.stack([I, J], 1)
        self.nr = nr
        # welk perceel, per halve meter; alleen percelen met een huis erop tellen
        self.van = np.zeros((self.h * FIJN, self.b * FIJN), np.int32)
        self.P = {}
        for n, r in enumerate(percelen, 1):
            q = (r - (west, noord)) * (1, -1)
            if q[:, 0].max() < 0 or q[:, 1].max() < 0 or q[:, 0].min() > self.b or q[:, 1].min() > self.h:
                continue
            huis = self.huizen(q)
            if huis is not None:
                self.P[n] = q, huis
                cv2.fillPoly(self.van, [np.round((q * FIJN - 0.5) * 16).astype(np.int32)], n, cv2.LINE_8, 4)

    def huizen(self, q):
        """midden van het huis, de richting naar de straat, en hoe ver het huis naar voren en naar achteren steekt"""
        i0, j0 = np.maximum(np.floor(q.min(0)).astype(int), 0)
        i1, j1 = np.minimum(np.ceil(q.max(0)).astype(int) + 1, (self.b, self.h))
        if i1 - i0 < 2 or j1 - j0 < 2:
            return None
        m = np.zeros((j1 - j0, i1 - i0), np.uint8)
        cv2.fillPoly(m, [np.round((q - (i0, j0) - 0.5) * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
        hoog = np.where(m > 0, self.a[j0:j1, i0:i1].astype(int), 0) - biltstraat.HUIS
        woon = self.huis[j0:j1, i0:i1] & (hoog >= 5)
        if woon.sum() < 22 or hoog[woon].max() > 13:
            return None
        J, I = np.nonzero(woon)
        H = np.stack([I + i0 + 0.5, J + j0 + 0.5], 1)
        c = H.mean(0)
        naar = self.plek[self.nr[min(self.h - 1, int(c[1])), min(self.b - 1, int(c[0]))]] + 0.5 - c
        l = np.hypot(*naar)
        if not 2 < l < 90:
            return None
        s = naar / l
        t = (H - c) @ s
        return c, s, t.max() + 0.5, t.min() - 0.5

    def soort(self, p, binnen, n, keus):
        """wat er op deze plek van de grens hoort: 0 niets"""
        x, y = binnen
        if not (0.5 < x < self.b - 1 and 0.5 < y < self.h - 1):
            return 0, False
        cel = int(y), int(x)
        g = self.a[cel]
        if g not in (biltstraat.GRAS, biltstraat.BOS) and not (g >= biltstraat.ASFALT and g % 2 == 0):
            return 0, False
        if self.straat[cel] or self.dicht[cel]:
            return 0, False
        buur = p + (p - binnen) * 1.6
        bx, by = (buur * FIJN).astype(int)
        ander = self.van[by, bx] if 0 <= bx < self.b * FIJN and 0 <= by < self.h * FIJN else 0
        if ander and ander < n:  # de buren zetten hem neer
            return 0, False
        c, s, voor, achter = self.P[n][1]
        t = (p - c) @ s
        if t > voor - 0.5:
            return (keus["voor"] if not ander else keus["tussen"]), not ander
        if t < achter + 1 or not ander and t < 0:
            return keus["achter"], False
        return 0, False

    def zet(self):
        """heggen en schuttingen als [x0, y0, x1, y1, hoogte, dikte, soort] in meters"""
        uit = []
        for n, (q, (c, s, voor, achter)) in self.P.items():
            rng = np.random.default_rng([311, *np.abs(np.round((c + (self.west, -self.noord)) * 10)).astype(int)])
            w = np.array([-s[1], s[0]])
            breed = np.ptp((q - c) @ w)
            keus = dict(
                voor=LAAG if rng.random() < (0.8 if breed > 13 else 0.6) else 0,
                tussen=LAAG if rng.random() < 0.45 else 0,
                achter=SCHUT if rng.random() < (0.35 if breed > 13 else 0.8) else HEG,
            )
            hoog = {
                LAAG: rng.choice((0.9, 1.1, 1.3, 1.6) if breed > 13 else (0.55, 0.7, 0.85, 1.0)),
                HEG: rng.choice((1.6, 1.8, 2.0)),
                SCHUT: 1.8,
            }
            # openingen: een pad naar de deur, bij een breed huis een oprit, en achter een poortje
            pad, oprit = rng.uniform(-0.25, 0.25) * min(breed, 9), (breed / 2 - 2.3) * rng.choice((-1, 1))
            poort = rng.uniform(-0.3, 0.3) * breed
            draai = np.sum(q[:, 0] * np.roll(q[:, 1], -1) - q[:, 1] * np.roll(q[:, 0], -1)) > 0
            for p0, p1 in zip(q, np.roll(q, -1, 0)):
                l = np.hypot(*(p1 - p0))
                if l < 1:
                    continue
                u = (p1 - p0) / l
                binnen = np.array([-u[1], u[0]]) * (1 if draai else -1)
                k = max(1, round(l / STAP))
                S = []
                for i in range(k):
                    p = p0 + u * l * (i + 0.5) / k
                    wat, straat = self.soort(p, p + binnen * 0.45, n, keus)
                    o, t = (p - c) @ w, (p - c) @ s
                    if straat and (abs(o - pad) < 0.9 or breed > 11 and abs(o - oprit) < 1.9):
                        wat = 0
                    if wat in (HEG, SCHUT) and t < achter and abs(o - poort) < 0.8 and abs(u @ s) < 0.5:
                        wat = 0
                    S.append(wat)
                i = 0
                while i < k:
                    j = i
                    while j < k and S[j] == S[i]:
                        j += 1
                    if S[i] and (j - i) * l / k > 1.4:
                        m = binnen * 0.4
                        A, B = p0 + u * l * i / k + m, p0 + u * l * j / k + m
                        self.vast(A, B)
                        uit.append((*self.echt(A), *self.echt(B), hoog[S[i]], 0.06 if S[i] == SCHUT else 0.55, S[i], n))
                    i = j
        return uit

    def echt(self, p):
        return float(self.west + p[0]), float(self.noord - p[1])

    def vast(self, a, b):
        l = np.hypot(*(b - a))
        P = a + (b - a) * np.linspace(0.3 / l, 1 - 0.3 / l, max(2, math.ceil(l * 3)))[:, None]
        biltstraat.dik(self.a, {(int(y), int(x)) for x, y in P})


def schrijf(x, y, L):
    """de vorm voor overal, en de heggen nog eens als lijst voor het blad van dichtbij"""
    N = biltstraat.TEGEL
    buiten.zet(x - 1024, y + 1024)
    kleur = lambda n: SCHUTTING[n * 7 % len(SCHUTTING)]
    heg = [q[:6] if q[6] != SCHUT else (*q[:6], buiten.SCHUUR, kleur(q[7])) for q in L]
    V = buiten.huizen([], None, heg, [])
    V = {(buiten.TUIN + a, b): q for (a, b), q in V.items()}
    buiten.schrijf(f"bilt/{x}_{y}_tuin.bin", V, klein=True)
    lijst = [
        [round((q[0] - x) * 10), round((q[1] - y) * 10), round((q[2] - x) * 10), round((q[3] - y) * 10)]
        + [round(q[4] * 100), round(q[5] * 100)]
        for q in L
        if q[6] != SCHUT
    ]
    with open(f"{SITE}/bilt/{x}_{y}_heg.bin", "wb") as f:
        f.write(gzip.compress(np.array(lijst, "<i2").tobytes(), 9, mtime=0))


if __name__ == "__main__" and sys.argv[1:] == ["haal"]:
    haal()
