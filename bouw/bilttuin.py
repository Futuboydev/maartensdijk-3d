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
import shapely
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


def deuren(x, y):
    """de deuren van de huizen in dit vak, zoals de shader van src/buiten.js ze tekent: [plek, richting naar buiten]"""
    with open(f"{SITE}/bilt/{x}_{y}_huizen.bin", "rb") as f:
        data = gzip.decompress(f.read())
    n = int(np.frombuffer(data, "<u4", 1)[0])
    kop = np.frombuffer(data, "<u4", n * 4, 4).reshape(-1, 4)
    nv, p = int(kop[:, 2].sum()), 4 + 16 * n
    K = []
    for _ in range(12):
        laag, hoog = np.frombuffer(data, np.uint8, 2 * nv, p).reshape(2, -1).astype(np.uint32)
        K.append(np.cumsum(laag + 256 * hoog).astype("<u2"))
        p += 2 * nv
    V = np.ascontiguousarray(np.stack(K, 1)).view([("p", "<i2", 4), ("n", "i1", 4), ("k", "u1", 4), ("m", "<u2", 4)])[
        :, 0
    ]
    V = V[(V["n"][:, 3] == -127) & (V["m"][:, 0] == 0)]
    uit = {}
    for q in V:
        m = np.array([q["n"][0], -q["n"][2]]) / 127
        l, zaad = q["m"][2] / 100, q["k"][3] / 255
        ramen = math.floor((l - 0.3) / 2.35)
        if ramen < 1:
            continue
        breed = min((l - 0.3) / ramen, 2.7)
        i = min(math.floor(zaad * ramen), ramen - 1)
        langs = (i + 0.5 - ramen / 2) * breed + l / 2
        plek = np.array([q["p"][0], -q["p"][2]]) / 15.9 + (x + 1024, y - 1024) + np.array([-m[1], m[0]]) * langs
        uit[tuple(np.round(plek, 1))] = plek, m
    return list(uit.values())


class Tuinen:
    """een vak van bilt.py met een byte per meter, en welk perceel waar ligt"""

    def __init__(self, a, west, noord, functie, dicht, percelen):
        self.a, self.west, self.noord = a, west, noord
        self.h, self.b = a.shape
        self.huis = (a >= biltstraat.HUIS) & (a < biltstraat.ASFALT)
        F = biltstraat.FUNCTIE
        self.straat = np.isin(functie, [F.index(f) for f in F if f != "erf"]) & (functie >= 0)
        self.dicht = dicht.copy()
        for g in shapely.get_parts(biltstraat.spoor()):
            r = (np.array(g.exterior.coords) - (west, noord)) * (1, -1)
            m = cv2.fillPoly(np.zeros(a.shape, np.uint8), [np.round((r - 0.5) * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
            self.dicht |= m > 0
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

    def vrij(self, n, P):
        """kan hier een pad liggen: alleen gras, in de eigen tuin of ervoor; geeft True, False of 'straat'"""
        for x, y in P:
            if not (1 < x < self.b - 1 and 1 < y < self.h - 1):
                return False
            cel = int(y), int(x)
            if self.straat[cel] and self.a[cel] >= biltstraat.ASFALT:
                return "straat" if self.a[cel] % 2 == 0 else False
            if self.a[cel] not in (biltstraat.GRAS, biltstraat.BOS) or self.dicht[cel] or self.plein[cel]:
                return False
            if self.van[int(y * FIJN), int(x * FIJN)] not in (0, n):
                return False
        return True

    def baan(self, n, p, u, breed, ver):
        """hoe ver je vanaf p in de richting u komt tot de straat, of 0"""
        w = np.array([-u[1], u[0]]) * (breed / 2 - 0.15)
        for l in np.arange(0.9, ver, 0.5):
            m = p + u * l
            if not (3 < m[0] < self.b - 3 and 3 < m[1] < self.h - 3):
                return 0
            v = self.vrij(n, [m])
            if v == "straat":
                return l + 0.3
            if l < 1.9 and any(self.huis[tuple((m + k).astype(int)[::-1])] for k in (w, -w, 0 * w)):
                continue  # een vakje van een meter steekt zo ver uit de gevel
            # schuin op de stoep raakt een kant hem eerder dan de andere
            if not v or not self.vrij(n, [m - w, m + w]):
                return 0
        return 0

    def paden(self, deuren, plein, al):
        """paden naar de deuren, opritten en terrassen als [soort, hoekpunten in meters], en de auto's op de opritten

        al = waar al een auto staat, in decimeters"""
        self.plein = cv2.dilate(plein.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        self.pad = np.zeros_like(self.van, np.uint8)
        self.met = set()
        uit, autos, per = [], [], {}
        for p, m in deuren:
            p, m = (p - (self.west, self.noord)) * (1, -1), m * (1, -1)
            b = p + m * 1.2
            if 0 < b[0] < self.b and 0 < b[1] < self.h:
                n = self.van[int(b[1] * FIJN), int(b[0] * FIJN)]
                if n in self.P:
                    per.setdefault(n, []).append((p, m))

        def leg(soort, P, weg=True):
            if weg:
                lijst.append(P)
            uit.append((soort, P))

        lijst = []
        strook = lambda a, b, d: np.array([a - d, b - d, b + d, a + d])
        for n, (q, (c, s, voor, achter)) in self.P.items():
            rng = np.random.default_rng([313, *np.abs(np.round((c + (self.west, -self.noord)) * 10)).astype(int)])
            w = np.array([-s[1], s[0]])
            o = (q - c) @ w
            breed = np.ptp(o)
            ruim = breed > 11
            tegel = (biltstraat.STOEP, biltstraat.GRIJS, biltstraat.KLINKER)[rng.choice(3, p=(0.55, 0.3, 0.15))]
            steen = (biltstraat.GRIJS, biltstraat.KLINKER, biltstraat.PAD)[rng.choice(3, p=(0.45, 0.25, 0.3))]
            erf = shapely.Polygon(q).buffer(-0.35) if len(q) > 2 else None
            voordeur = next(((p, m) for p, m in per.get(n, ()) if m @ s > 0.7), None)
            # de oprit: naast het huis langs als daar plek is, anders ervoor, zo ver mogelijk van de deur
            oprit = None
            if ruim:
                bij = (voordeur[0] - c) @ w if voordeur else 0
                for t in (voor - 5, voor + 0.6):
                    for x in sorted(np.arange(o.min() + 1.9, o.max() - 1.8, 0.7), key=lambda x: -abs(x - bij)):
                        if abs(x - bij) < 2.6:
                            break
                        p = c + w * x + s * t
                        l = self.baan(n, p, s, 2.8, 32)
                        if l and l > 5.4:
                            oprit = p, l, x
                            break
                    if oprit:
                        break
            if oprit:
                p, l, x = oprit
                leg(steen, strook(p + s * 0.6, p + s * l, w * 1.4))
                if rng.random() < 0.62:
                    autos.append(
                        (p + s * (3.2 + rng.uniform(0, max(0, min(l - 6, 3)))), s * (1 if rng.random() < 0.6 else -1))
                    )
            if voordeur:
                p, m = voordeur
                d = np.array([-m[1], m[0]])
                l = self.baan(n, p, m, 1.2, 30)
                if oprit and (not l or l > 7):
                    # een stoepje voor de gevel langs naar de oprit
                    a = p + m * 1.1
                    x = (oprit[0] - a) @ w
                    k = np.sign(x) * max(0, abs(x) - 1.2)
                    if all(self.vrij(n, [a + w * k * f]) is True for f in np.linspace(0, 1, max(2, int(abs(k) * 2)))):
                        leg(tegel, strook(a - w * np.sign(x) * 0.6, a + w * k, s * 0.6))
                        leg(tegel, strook(p - m * 0.7, p + m * 1.2, d * 0.6), False)
                        self.met.add(n)
                        l = 0
                if l:
                    self.met.add(n)
                    leg(tegel, strook(p - m * 0.7, p + m * l, d * 0.65))
                    # een kleine voortuin is vaak helemaal betegeld
                    if not ruim and l < 6 and rng.random() < 0.4:
                        h = strook(c + s * (voor - 0.4), c + s * (voor + 5), w * 20)
                        for g in shapely.get_parts(erf.intersection(shapely.Polygon(h))):
                            if g.geom_type == "Polygon" and g.area > 3:
                                leg(tegel, np.array(g.exterior.coords), False)
            achterdeur = next((p for p, m in per.get(n, ()) if m @ s < -0.7), None)
            if achterdeur is not None and rng.random() < 0.85:
                half = min(breed / 2, rng.uniform(2.2, 3.8))
                t = (achterdeur - c) @ s
                mid = np.clip((achterdeur - c) @ w, o.min() + half, o.max() - half)
                h = strook(c + s * (t + 0.4) + w * mid, c + s * (t - rng.uniform(2.2, 3.6)) + w * mid, w * half)
                for g in shapely.get_parts(erf.intersection(shapely.Polygon(h))):
                    if g.geom_type == "Polygon" and g.area > 3:
                        leg(tegel, np.array(g.exterior.coords), False)
        punt = lambda P, k: [np.round((P * k - 0.5) * 16).astype(np.int32)]
        for P in lijst:
            cv2.fillPoly(self.pad, punt(P, FIJN), 1, cv2.LINE_8, 4)
        self.pad = cv2.dilate(self.pad, np.ones((3, 3), np.uint8))
        nieuw = np.zeros_like(self.a)
        for soort, P in uit:
            cv2.fillPoly(nieuw, punt(P, 1), soort, cv2.LINE_8, 4)
        m = (nieuw > 0) & np.isin(self.a, (biltstraat.GRAS, biltstraat.BOS)) & ~self.straat & ~self.dicht & ~self.plein
        self.a[m] = nieuw[m]
        from erven import kies

        staat = []
        for p, u in autos:
            x, y = self.echt(p)
            if any(math.hypot(x - q[0] / 10, y - q[1] / 10) < 5.5 for q in [*al, *staat]):
                continue
            _, k = kies(x, y)
            staat.append([round(x * 10), round(y * 10), round(math.atan2(-u[1], u[0]) / math.pi * 128) % 256, k])
        return [(k, np.array([self.echt(p) for p in P])) for k, P in uit], staat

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
        if self.pad[int(y * FIJN), int(x * FIJN)]:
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
            # openingen: waar paden() iets legde, anders ergens bij de deur, en achter een poortje
            pad = rng.uniform(-0.25, 0.25) * min(breed, 9)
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
                    if straat and n not in self.met and abs(o - pad) < 0.9:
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
