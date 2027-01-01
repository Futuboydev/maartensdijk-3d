"""Het land van Westbroek, Groenekan en Egelshoek: grond, sloten, wegen, bomen, heggen, borden, straatnamen en de kaart.

python bouw/kernen.py land          alles, ongeveer tien minuten
python bouw/kernland.py 2_5 3_5     alleen deze vakken opnieuw, de andere blijven zoals ze zijn

Open data uit kernbron.py en de luchtfoto uit kernfoto.py, met dezelfde regels als het land rond Maartensdijk (buiten.py,
wegsoort.py, erfland.py en buitendingen.py). Het land is verdeeld in vakken van 1024 meter, zodat een bezoeker alleen
ophaalt wat er om hem heen ligt. In public/data/kern komt per vak:
  l_<i>_<j>.webp   de grondkleur met de zon erin, een meter per beeldpunt; de doorzichtigheid zegt hoe ver de kant van een
                   weg (licht) of het water (donker) is
  l_<i>_<j>.bin    vijf getallen: beeldpunten per meter van de stof, bytes heggen en hekken, bytes bomen, en twee keer nul.
                   Dan achter elkaar: per halve meter of er iets vast staat (een bit), per meter gras, weg, water of huis
                   (twee bits), per vier meter de hoogte in kwart meters, de stof zoals in wegsoort.py, heggen en hekken zoals
                   in buiten.bin, en de bomen zoals in noord_bomen.bin
en voor het hele land samen land.json (vakken, straatnamen en wegen), ding.json (lantaarns, borden en heggen dichtbij),
ver.webp (alles op vier meter per beeldpunt), kaart.webp (de grote kaart) en grens.bin (waar je kunt komen).
Er gaat niets over bewoners mee, ook geen huisnummers.
"""

import functools
import gzip
import json
import math
import os
import pickle
import re
import sys

import buiten
import buitendingen
import cv2
import erfland
import kernbron
import kernfoto
import kernnaad
import kerntuin
import numpy as np
import omgeving
import parkeren
import shapely
from paden import BRON, SITE, WERK
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon, box
from shapely.strtree import STRtree
from wegsoort import GEWOON, LOS, PLUS, REGIO, ROOD, SLA, STEEN, TERREIN, WEG

UIT = os.path.join(SITE, "kern")
MAAT, RUIM = 1024, 128  # meter; RUIM ernaast wordt meegerekend, zodat schaduwen en randen doorlopen
B = MAAT + 2 * RUIM
WEST, NOORD = -6420, 2794  # hoek van vak 0_0
BREED, HOOG = 6, 9  # zoveel vakken
DORPS = 25  # met zoveel huizen in een vak is de stof per halve meter opgeslagen
VERM, KAARTM = 4, 2  # meter per beeldpunt van ver.webp en kaart.webp
GEWOON_GRAS = os.path.join(WERK, "kernen", "gras.json")
SOORT = [("x", "<i2"), ("y", "<i2"), ("h", "u1"), ("s", "u1"), ("r", "u1"), ("t", "u1")]
BEGROEID = {"loofbos": "loofbos", "gemengd bos": "loofbos", "houtwal": "loofbos", "naaldbos": "naaldbos"}
BEGROEID |= {"heide": "heide", "bouwland": "bouwland", "struiken": "struik", "boomteelt": "struik"}
# verharding op een erf waar de kaart niet bij zegt waarvan
ERF = {"gesloten verharding": "beton", "half verhard": "grind", "open verharding": "klinkers_grijs", "zand": "zand"}
TPLUS = {k: v for k, v in erfland.PLUS.items() if v in TERREIN}
VAST = ("schuur", "voedersilo", "bunker")
BOOMAF = 3.6  # zo dicht bij een boom uit de BGT staat er geen tweede


@functools.cache
def laag(naam):
    """(eigenschappen, soort vorm, vorm in cm) en de omtrekken in meters"""
    F, om = [], []
    for f in kernbron.lees()["kaart"][naam]:
        t, c = kernbron.vorm(f[-2], f[-1])
        q = c if t == "Point" else c if t in ("LineString", "MultiPoint") else [p for r in c for p in r]
        q = [p for r in c for s in r for p in s] if t == "MultiPolygon" else q
        a = np.reshape(q, (-1, 2)) / 100
        F.append((f[:-2], t, c))
        om.append((*a.min(0), *a.max(0)))
    return F, np.array(om).reshape(-1, 4)


def bij(naam, vak):
    """wat er van een laag in dit vak (west, zuid, oost, noord) ligt"""
    F, om = laag(naam)
    m = (om[:, 0] < vak[2]) & (om[:, 2] > vak[0]) & (om[:, 1] < vak[3]) & (om[:, 3] > vak[1])
    return [F[i] for i in np.flatnonzero(m)]


@functools.cache
def panden():
    """(plek van het midden, pand) van alles waar 3D BAG een dak van heeft"""
    P = [p for p in kernbron.lees()["pand"]]
    return np.array([kernbron.midden(p[3]) for p in P]), P


@functools.cache
def losse():
    """(hoogte, omtrek) van gebouwen die niet in 3D BAG staan: bijgemaakt door gebouw.py, en de forten en bunkers van kernbouw.py"""
    uit = []
    for naam in ("westbroek", "groenekan"):
        with open(f"{WERK}/{naam}_dorp/los.json") as f:  # eerst python bouw/kernen.py huizen
            uit += [(h, np.array(P)) for h, P in json.load(f)]
    for soort, h in (("fort", 5.5), ("bunker", 2.5)):
        uit += [(h, np.array(v.exterior.coords)) for v in kernbron.omtrekken(soort)]
    return uit


@functools.cache
def leilinden():
    """voor de boerderijen, zie voordeur() in kernbouw.py: [x, y, richting, breedte, geknot]"""
    uit = []
    for naam in ("westbroek", "groenekan"):
        with open(f"{WERK}/{naam}_dorp/linde.json") as f:
            uit += json.load(f)
    return uit


@functools.cache
def gebied():
    """waar je kunt komen: twee meter ruimer dan het land zelf, zodat er geen kier blijft naar het land ernaast"""
    return kernbron.land().buffer(2)


@functools.cache
def vakken():
    uit = []
    for j in range(HOOG):
        for i in range(BREED):
            x, y = WEST + i * MAAT, NOORD - (j + 1) * MAAT
            if kernbron.land().intersection(box(x, y, x + MAAT, y + MAAT)).area > 60:
                uit.append((i, j))
    return uit


def leeg(fijn):
    return np.zeros((B * fijn,) * 2, np.uint8)


def kleurnaam(p, rijbaan=False):
    """waar een weg van gemaakt is, zoals wegsoort.haal(); de foto zegt of een fietspad of straat rood is"""
    functie, soort, plus = p[:3]
    k = PLUS.get(plus) or GEWOON.get(soort, LOS)
    return k


@functools.cache
def wegen():
    """per wegdeel (nummer in de stof, hoogte, vorm, omtrek), eerst wat onder een viaduct door gaat"""
    F, om = laag("bgt_wegdeel")
    uit = []
    for (p, t, c), o in zip(F, om):
        functie, soort, plus, hoog = p[:4]
        if t != "Polygon" or functie in SLA or (hoog or 0) < 0:
            continue
        k = PLUS.get(plus) or GEWOON.get(soort, LOS)
        if k not in (LOS, "grind", "beton") and (functie == "fietspad" or k == "klinkers_grijs"):
            r = rood(c)
            if functie == "fietspad" and r > ROOD - 0.02:
                k = "asfalt_rood"
            elif k == "klinkers_grijs" and r > STEEN - 0.03:
                k = "klinkers_rood"
        uit.append((WEG.index(k) + (8 if functie == "rijbaan regionale weg" else 0), hoog or 0, c, o, functie))
    return sorted(uit, key=lambda q: q[1])


def rood(c):
    """het midden van rood / groen op de voorjaarsfoto binnen dit vlak; schaduw en bomen tellen niet mee"""
    v = shapely.make_valid(Polygon(np.array(c[0]) / 100, [np.array(r) / 100 for r in c[1:]])).buffer(-0.5)
    if v.is_empty or v.area < 6:
        return 1
    a, b, d, e = v.bounds
    stap = max(0.6, math.sqrt((d - a) * (e - b) / 40000))
    x, y = np.meshgrid(np.arange(a, d, stap), np.arange(b, e, stap))
    m = shapely.contains_xy(v, x, y)
    q = kernfoto.kleur(x[m], y[m], "lente")
    q = q[q.sum(1) > 0.82]
    return float(np.median(q[:, 0] / np.maximum(q[:, 1], 0.01))) if len(q) > 20 else 1


@functools.cache
def gras():
    """de kleur van een gewoon weiland op de voorjaarsfoto, over het hele land; anders krijgt elk vak een eigen groen"""
    if os.path.exists(GEWOON_GRAS):
        return np.float32(json.load(open(GEWOON_GRAS)))
    L = []
    for i, j in vakken():
        im = kernfoto.beeld("lente", WEST + i * MAAT, NOORD - j * MAAT, MAAT, 0.25)
        c, g = omgeving.groen_licht(im)
        L.append(c[(g > 0.95) & (im.max(2) > 20)])
    m = np.median(np.concatenate(L), 0)
    json.dump([float(v) for v in m], open(GEWOON_GRAS, "w"))
    return np.float32(m)


@functools.cache
def verre_foto():
    """omg_ver.webp als lineaire kleur, voor wat buiten de scherpe foto valt"""
    im = cv2.imread(SITE + "/omg_ver.webp", cv2.IMREAD_UNCHANGED)[..., 2::-1]
    return omgeving.lin(im.astype(np.float32) / 255).astype(np.float32)


def van_ver(west, noord, maat, fijn):
    W, N, _, m = omgeving.VER
    n = round(maat * fijn)
    M = np.float32([[1 / fijn / m, 0, (west - W) / m], [0, 1 / fijn / m, (N - noord) / m]])
    return cv2.warpAffine(verre_foto(), M, (n, n), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)


class Vak:
    """een vak met RUIM meter eromheen; fijn = beeldpunten per meter van de kaarten"""

    def __init__(self, i, j):
        self.i, self.j = i, j
        self.west, self.noord = WEST + i * MAAT - RUIM, NOORD - j * MAAT + RUIM
        self.om = (self.west, self.noord - B, self.west + B, self.noord)
        self.mid = np.array([self.west + B / 2, self.noord - B / 2])
        self.rng = np.random.default_rng(1000 + 40 * j + i)
        buiten.zet(self.west, self.noord, B)
        xy, P = panden()
        m = (abs(xy[:, 0] - self.west - B / 2) < B / 2 + 60) & (abs(xy[:, 1] - self.noord + B / 2) < B / 2 + 60)
        self.pand = [P[k] for k in np.flatnonzero(m) if max(max(r[2::3]) for f in P[k][3] for r in f) > 160]
        binnen = (abs(xy[:, 0] - self.west - B / 2) < MAAT / 2) & (abs(xy[:, 1] - self.noord + B / 2) < MAAT / 2)
        self.pm = 2 if binnen.sum() >= DORPS else 1
        self.kaarten()

    # --- wat er ligt ---
    def kaarten(self):
        """weg, water en huis met vier beeldpunten per meter, en van welke stof de weg is"""
        f = 4
        self.stof = leeg(f)  # 0 is geen weg, anders het nummer plus een
        self.rijbaan = leeg(f)
        water = leeg(f)
        for p, t, c in bij("bgt_waterdeel", self.om):
            if p[0] != "greppel, droge sloot":
                buiten.teken(water, t, c, f)
        for nr, _, c, o, functie in wegen():
            if o[0] < self.om[2] and o[2] > self.om[0] and o[1] < self.om[3] and o[3] > self.om[1]:
                m = leeg(f)
                buiten.teken(m, "Polygon", c, f)
                self.stof[m > 0] = nr + 1
                self.rijbaan[m > 0] = functie.startswith("rijbaan")
        # een smalle sloot valt weg op een grondkleur van een meter per beeldpunt: die wordt aan weerskanten een halve meter breder
        smal = water & (1 - cv2.morphologyEx(water, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)))
        water |= cv2.dilate(smal, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
        huis = leeg(f)
        for p in self.pand:
            for v in p[3]:
                buiten.teken(huis, "Polygon", [np.reshape(r, (-1, 3)).tolist() for r in v], f)
        for p, t, c in bij("bgt_overigbouwwerk", self.om):
            if p[1] in VAST or p[0] in ("opslagtank", "lage trafo"):
                buiten.teken(huis, t, c, f)
        self.los = [(h, P) for h, P in losse() if (abs(P.mean(0) - self.mid) < B / 2 + 30).all()]
        for h, P in self.los:
            buiten.teken(huis, "Polygon", [(P * 100).tolist()], f)
        self.weg = (self.stof > 0).astype(np.uint8)
        water[(self.weg | huis) > 0] = 0
        self.water, self.huis = water, huis
        self.weg2, self.water2, self.huis2 = (
            k.reshape(B * 2, 2, B * 2, 2).max((1, 3)) for k in (self.weg, self.water, self.huis)
        )

    def terrein(self):
        """twee beeldpunten per meter: wat er naast de weg ligt, met de nummers van TERREIN; 0 is weiland"""
        ZELF, f = erfland.ZELF, 2
        m = leeg(f)

        def verf(t, c, nr):
            if nr is not None:
                q = leeg(f)
                buiten.teken(q, t, c, f)
                m[q > 0] = nr

        for (soort, plus), t, c in bij("bgt_begroeidterreindeel", self.om):
            if soort == "groenvoorziening":
                verf(t, c, TERREIN[TPLUS[plus]] if plus in TPLUS else ZELF)
            elif soort in BEGROEID:
                verf(t, c, TERREIN[BEGROEID[soort]])
        for (soort, plus), t, c in bij("bgt_onbegroeidterreindeel", self.om):
            if plus == "kunststof":
                verf(t, c, TERREIN["gras"])
            elif plus in TPLUS:
                verf(t, c, TERREIN[TPLUS[plus]])
            else:
                verf(t, c, ZELF if soort in ("erf", "onverhard") else TERREIN[ERF.get(soort, "klinkers_grijs")])
        for (_, soort, plus), t, c in bij("bgt_ondersteunendwegdeel", self.om):
            if soort != "groenvoorziening" or plus not in (None, "gras- en kruidachtigen"):
                k = TPLUS.get(plus) or ERF.get(soort)
                verf(t, c, TERREIN[k] if k in TERREIN else None)
        zelf = m == ZELF
        if zelf.any():
            K = kernfoto.soort(self.west, self.noord, B)
            K = erfland.leg_recht(K, self.richting(), 2, self.west, NOORD - self.noord)
            m = np.where(zelf, K, m).astype(np.uint8)
        # een smal erf ver van een huis is een pad door het land: grind met gras ernaast
        vol = zelf.astype(np.uint8)
        breed = cv2.morphologyEx(vol, cv2.MORPH_OPEN, np.ones((erfland.SMAL * f,) * 2, np.uint8))
        ver = cv2.distanceTransform(1 - (self.huis2 > 0).astype(np.uint8), cv2.DIST_L2, 5) > erfland.VER * f
        pad = zelf & (breed == 0) & ver
        m[pad] = np.where(m[pad] >= TERREIN["aarde"], TERREIN["grind"], TERREIN["gras"])
        return m

    def richting(self):
        """per vak van vier meter hoe het dichtstbijzijnde huis staat, in radialen van 0 tot een kwart slag"""
        P, H = [], []
        for p in self.pand:
            for g in p[3]:
                r = np.reshape(g[0], (-1, 3))[:, :2] / 100
                d = np.roll(r, -1, 0) - r
                k = np.hypot(*d.T).argmax()
                P.append(r.mean(0))
                H.append(np.arctan2(d[k, 1], d[k, 0]) % (np.pi / 2))
        n = B // 4
        if not P:
            return np.zeros((n, n), np.float32)
        x, y = np.meshgrid(self.west + np.arange(n) * 4 + 2, self.noord - np.arange(n) * 4 - 2)
        return np.array(H, np.float32)[cKDTree(P).query(np.stack([x, y], -1))[1]]

    def stofkaart(self, terrein):
        """per beeldpunt de stof van de weg in de lage vier bits en het terrein in de hoge, zie wegsoort.py"""
        f = 2
        v = self.stof.reshape(B * f, 2, B * f, 2).transpose(0, 2, 1, 3).reshape(B * f, B * f, 4)
        v = np.sort(v, 2)[..., 2]
        d, (j, i) = ndimage.distance_transform_edt(v == 0, return_indices=True)
        w = np.where(d < 8 * f, v[j, i].astype(int) - 1, 0).clip(0)
        # onder de rand van een weg loopt de tuin door, anders blijft daar een streep foto over
        ver, (j, i) = ndimage.distance_transform_edt(terrein == 0, return_indices=True)
        t = np.where((ver < 3 * f) & (d < 1.5 * f), terrein[j, i], terrein)
        # tussen en naast de rails ligt ballast, daar groeit geen gras
        bed = leeg(f)
        for l in sporen():
            buiten.teken(bed, "LineString", (l * 100).tolist(), f, 6)
        t = np.where((bed > 0) & (d > 0), TERREIN["grind"], t)
        return (w | t.astype(int) << 4).astype(np.uint8)

    # --- bomen ---
    def bomen(self, zomer, lente, dicht, terrein):
        """echte bomen uit de BGT, en verder een op elke plek waar de zomerfoto een kroon laat zien

        dicht = per meter waar geen stam mag staan. Naaldbomen zijn ook op de voorjaarsfoto groen, het loofbos is dan bruin.
        """
        rng = self.rng
        k, groep = omgeving.bomen(zomer)
        dt = cv2.distanceTransform(k, cv2.DIST_L2, 5)
        kaal = cv2.GaussianBlur(lente.astype(np.float32), (0, 0), 4)
        naald = (kaal[..., 1] > kaal[..., 2]) & (kaal.mean(2) < 105)
        bos = np.isin(terrein[1::2, 1::2], (TERREIN["loofbos"], TERREIN["naaldbos"]))
        # waar je zelf rijdt of loopt staat het bos dichter
        weg = self.weg2.reshape(B, 2, B, 2).max((1, 3))
        d = cv2.distanceTransform(1 - weg, cv2.DIST_L2, 5)
        bezet = dicht.copy()
        uit = []

        def zet(x, y, h, s, r):
            uit.append((x, y, h, s, r))

        for x, y in self.punten():
            i, j = int(x - self.west), int(self.noord - y)
            if not (0 <= i < B and 0 <= j < B) or self.huis2[j * 2, i * 2]:
                continue
            # een vakje van het spel is vier van deze hokjes: in geen daarvan water, anders staat de stam in de sloot
            if self.water2[j * 2 : j * 2 + 2, i * 2 : i * 2 + 2].any():
                continue
            # hoe groot de kroon is laat de foto zien; een jonge boom zie je daar niet
            t = dt[max(0, j - 2) : j + 3, max(0, i - 2) : i + 3].max()
            r = float(np.clip(1.3 + 0.78 * t, 1.5, 6.2) * rng.uniform(0.92, 1.08))
            h = np.clip(3.2 + 2.0 * r, 4.5, 19) * rng.uniform(0.88, 1.12)
            zet(x, y, h, 1 if r > 2.6 else 0, r)
            cv2.circle(bezet, (i, j), max(2, round(r * 1.15)), 1, -1)
        J, I = np.nonzero(k)
        volg = rng.permutation(len(J))
        volg = volg[np.argsort(-np.minimum(dt[J[volg], I[volg]], 5), kind="stable")]
        for q in volg:
            j, i = J[q], I[q]
            if bezet[j, i]:
                continue
            t = dt[j, i]
            if t < 1.7 and groep[j, i] > 70:  # rafelrand van een bosje, geen eigen boom
                continue
            vol = t > 9 or bos[j, i] and t > 3
            r = rng.uniform(3.6, 5.4) if vol else min(5.5, 1.6 + 0.62 * t)
            w = np.clip((d[j, i] - 90) / 260, 0, 1) if vol else 0
            r *= 1 + 1.35 * w
            h = rng.uniform(12, 20) if vol else np.clip(4.5 + 1.75 * r, 5, 13) * rng.uniform(0.85, 1.15)
            cv2.circle(bezet, (int(i), int(j)), max(1, round(r * (1.45 + 0.45 * w if vol else 1.3))), 1, -1)
            s = 2 if vol and rng.random() < (0.8 if naald[j, i] else 0.05) else 1 if vol or r > 3.4 else 0
            zet(self.west + i + 0.5, self.noord - j - 0.5, h, s, r)
        A = np.zeros(len(uit), dtype=SOORT)
        if uit:
            U = np.array(uit)[rng.permutation(len(uit))]  # door elkaar: een lichte stand tekent alleen het eerste deel
            A["x"], A["y"] = np.round(U[:, 0] * 4), np.round(U[:, 1] * 4)
            A["h"], A["s"], A["r"] = U[:, 2] * 10, U[:, 3], np.minimum(U[:, 4] * 20, 255)
            A["t"] = rng.integers(0, 256, len(U))
        return A

    def punten(self):
        """losse bomen uit de BGT, aangevuld met die uit TOP10NL"""
        x0, y0, x1, y1 = self.om
        P = boompunten()
        return P[(P[:, 0] > x0) & (P[:, 0] < x1) & (P[:, 1] > y0) & (P[:, 1] < y1)]

    def binnen(self, x, y):
        """ligt dit in het vak zelf, zonder de rand eromheen"""
        x, y = np.asarray(x) - self.west - RUIM, self.noord - RUIM - np.asarray(y)
        return (x >= 0) & (x < MAAT) & (y >= 0) & (y < MAAT)


@functools.cache
def sporen():
    J = json.load(open(SITE + "/spoor.json"))
    return [np.cumsum(np.reshape(l, (-1, 2)), 0) / 100 for l in J["sporen"]]


@functools.cache
def snelweg():
    """de A27 en zijn afritten uit a27.py: [x, y, hoogte, halve breedte] per strook"""
    return [np.reshape(s["P"], (-1, 4)) for s in json.load(open(SITE + "/a27.json"))["stroken"]]


@functools.cache
def boompunten():
    P = [c for (p, *_), t, c in laag("bgt_vegetatieobject_punt")[0]]
    P = np.array(P, float).reshape(-1, 2) / 100
    T = np.array([c for (p, *_), t, c in laag("top_inrichtingselement_punt")[0] if p == "boom"], float) / 100
    T = T[cKDTree(P).query(T)[0] > 5]
    P = np.concatenate([P, T])
    los = np.ones(len(P), bool)
    for a, b in cKDTree(P).query_pairs(1.2):
        los[b] = False
    return P[los]


class Dingen(buitendingen.Dingen):
    """met toeval dat bij de plek hoort: een heg op de grens van twee vakken is dan aan beide kanten even hoog"""

    def zaad(self, P):
        self.rng = np.random.default_rng(int(abs(np.round(np.sum(P) * 100))) % 2**31)

    def plant(self, bron, P):
        self.zaad(P)
        super().plant(bron, P)

    def zet_hek(self, P):
        self.zaad(P)
        super().zet_hek(P)

    def landhek(self, P):
        self.zaad(P)
        super().landhek(P)


@functools.cache
def dinglijst():
    """lantaarns, borden, heggen en hekken in de vorm die buitendingen.py kent, met per ding een plek in meters"""
    uit = []
    for (soort, *_), t, c in laag("bgt_paal")[0]:
        if soort in buitendingen.PAAL:
            uit.append([buitendingen.PAAL[soort], *c])
    for (soort, *_), t, c in laag("bgt_bord")[0]:
        if soort == "plaatsnaambord":
            uit.append(["plaats", *(c if t == "Point" else c[0])])
    for naam, bron in (
        ("bgt_vegetatieobject_lijn", "bgt"),
        ("bgt_vegetatieobject_vlak", "bgt"),
        ("bgt_scheiding_lijn", "bgt"),
        ("top_inrichtingselement_lijn", "top"),
    ):
        for (soort, *_), t, c in laag(naam)[0]:
            if soort not in buitendingen.LIJN:
                continue
            if t in ("Polygon", "MultiPolygon"):  # een smal vlak: de lijn door het midden
                r = c[0] if t == "Polygon" else c[0][0]
                q = np.array(Polygon(r).minimum_rotated_rectangle.exterior.coords)[:4]
                if np.hypot(*(q[0] - q[1])) < np.hypot(*(q[1] - q[2])):
                    q = np.roll(q, -1, 0)
                c, t = [((q[0] + q[3]) / 2).tolist(), ((q[1] + q[2]) / 2).tolist()], "LineString"
            for l in c if t == "MultiLineString" else [c]:
                uit.append([buitendingen.LIJN[soort], bron, l])
    kom = {}
    for (naam, dicht), t, c in laag("top_plaats_vlak")[0]:
        if dicht == "ja":
            kom.setdefault(naam, []).extend([c] if t == "Polygon" else c)
    plek = [np.reshape(q[2] if isinstance(q[2], list) else q[1:3], (-1, 2)) / 100 for q in uit]
    om = np.array([(*p.min(0), *p.max(0)) for p in plek])
    return uit, om, [["kom", n, L] for n, L in sorted(kom.items())]


@functools.cache
def straten():
    """alle wegvakken in de buurt als [naam, soort, richting, van, naar, lijn in cm], ook die van het oude land"""
    L = [[*q[:5], kernbron.punten(q[-1]).tolist()] for q in kernbron.lees()["kaart"]["nwb"]]
    al = {json.dumps(q[5]) for q in L}
    for naam in ("buiten", "noord"):
        with gzip.open(f"{BRON}/{naam}.json.gz", "rt") as f:
            L += [q for q in json.load(f)["net"] if json.dumps(q[5]) not in al]
    return L


def dingen(v, bekend):
    """wat er in een vak staat, met de regels van buitendingen.py"""
    L, om, kom = dinglijst()
    x0, y0, x1, y1 = v.om
    m = (om[:, 0] < x1) & (om[:, 2] > x0) & (om[:, 1] < y1) & (om[:, 3] > y0)
    ruim = box(*v.om).buffer(200)
    net = [q for q in straten() if ruim.intersects(LineString(np.array(q[5]) / 100))]
    D = dict(ding=[L[i] for i in np.flatnonzero(m)] + kom, net=net)
    d = Dingen(D, v.weg2, v.huis2, 2, v.west, v.noord, (9e5, 9e5, 9e5 + 1, 9e5 + 1), buiten.FOUT, v.water2, bekend)
    hier = gebied()
    shapely.prepare(hier)
    mag = lambda x, y: v.binnen(x, y) and hier.contains(shapely.Point(x, y))
    for naam in ("lamp", "bord", "paaltje"):
        setattr(d, naam, [q for q in getattr(d, naam) if mag(*q[:2])])
    for naam in ("naam", "kom"):
        setattr(d.namen, naam, [q for q in getattr(d.namen, naam) if mag(*q[:2])])
    return d


def hoort(v, L):
    """de heggen of hekken waarvan het midden in dit vak ligt"""
    hier = gebied()
    return [
        q
        for q in L
        if v.binnen((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)
        and hier.contains(shapely.Point((q[0] + q[2]) / 2, (q[1] + q[3]) / 2))
    ]


def parkeer(v, D):
    """auto's op de parkeervakken waarvan de plek in dit vak ligt, maar niet door een boom, paal of huis"""
    P = [v.punten()] + [np.array([q[:2] for q in L]) for L in (D.lamp, D.bord, D.paaltje) if L]
    boom = cKDTree(np.concatenate(P)) if sum(map(len, P)) else None

    def bezet(x, y):
        a, b = int((x - v.west) * 2), int((v.noord - y) * 2)
        if not (0 <= a < 2 * B and 0 <= b < 2 * B) or v.huis2[b, a]:
            return True
        return boom is not None and boom.query((x, y))[0] < 1.3

    L = [parkeren.omtrek(c) for p, t, c in bij("bgt_wegdeel", v.om) if p[0] == "parkeervlak" and t == "Polygon"]
    hier = gebied()
    return [q for q in parkeren.autos(L, bezet) if v.binnen(*q[:2]) and hier.contains(shapely.Point(q[:2]))]


def maak_vak(i, j, bekend):
    v = Vak(i, j)
    west, noord = v.west, v.noord
    s = np.s_[RUIM : RUIM + MAAT, RUIM : RUIM + MAAT]
    terrein = v.terrein()
    stof = v.stofkaart(terrein)
    D = dingen(v, bekend)
    erf = leeg(2)
    for p, t, c in bij("bgt_onbegroeidterreindeel", v.om):
        if p[0] == "erf":
            buiten.teken(erf, t, c, 2)
    D.heg += kerntuin.heggen(v, erf, v.richting(), D.heg, terrein)
    lente = kernfoto.beeld("lente", west, noord, B, 1)
    zomer = kernfoto.beeld("zomer", west, noord, B, 1)
    oud = kernnaad.oud(west, noord, B)
    lente, zomer = kernnaad.spiegel((lente, zomer), oud)
    foto = cv2.erode((zomer.max(2) > 0).astype(np.uint8), np.ones((3, 3), np.uint8), borderValue=1)

    # geen boom op of tegen een weg, dijk, spoor, huis of in het water
    los = cv2.dilate(v.huis2, np.ones((7, 7), np.uint8)) | cv2.dilate(v.water2, np.ones((3, 3), np.uint8))
    los |= cv2.dilate(v.weg2, np.ones((3, 3), np.uint8))
    for P in snelweg():
        for a, b in zip(P, P[1:]):
            if box(*v.om).buffer(40).contains(shapely.Point(a[:2])):
                breed = 2 * (max(a[3], b[3]) + 5 + 1.6 * max(a[2], b[2], 0))
                buiten.teken(los, "LineString", [(a[:2] * 100).tolist(), (b[:2] * 100).tolist()], 2, breed)
    for l in sporen():
        buiten.teken(los, "LineString", (l * 100).tolist(), 2, 13)
    D.teken(los)
    autos = parkeer(v, D)
    linden = [q for q in leilinden() if v.binnen(*q[:2])]
    for x, y, r, breed, _ in linden:
        a, b = math.cos(r) * breed / 2, math.sin(r) * breed / 2
        buiten.teken(los, "LineString", [[(x - a) * 100, (y - b) * 100], [(x + a) * 100, (y + b) * 100]], 2, 4)
    dicht = los.reshape(B, 2, B, 2).max((1, 3))
    A = v.bomen(zomer, lente, dicht, terrein)

    # waar je tegenaan loopt
    vast = v.huis2 | v.water2
    D.teken(vast)
    spoor = leeg(2)
    for l in sporen():
        buiten.teken(spoor, "LineString", (l * 100).tolist(), 2, 4.8)
    vast[(spoor > 0) & (v.weg2 == 0)] = 1
    for x, y, r, _ in autos:
        a, b = math.cos(r) * 1.35, math.sin(r) * 1.35
        buiten.teken(vast, "LineString", [[(x - a) * 100, (y - b) * 100], [(x + a) * 100, (y + b) * 100]], 2, 1.5)
    for x, y, *_ in linden:
        vast[int((noord - y) * 2), int((x - west) * 2)] = 1
    a, b = ((A["x"] / 4 - west) * 2).astype(int), ((noord - A["y"] / 4) * 2).astype(int)
    vast[b.clip(0, B * 2 - 1), a.clip(0, B * 2 - 1)] = 1
    soort = np.zeros((B, B), np.uint8)
    for n, m in ((1, v.weg2), (2, v.water2), (3, v.huis2)):
        soort[m[1::2, 1::2] > 0] = n
    q = soort[s].reshape(MAAT, -1, 4)
    q = q[..., 0] | q[..., 1] << 2 | q[..., 2] << 4 | q[..., 3] << 6

    # schaduw van bomen en huizen, zoals in noord.py
    H = np.zeros((B, B), np.float32)
    for t in np.sort(A, order="h"):
        plek = (int(t["x"] / 4 - west), int(noord - t["y"] / 4))
        cv2.circle(H, plek, max(1, round(t["r"] / 20 * 0.85)), float(t["h"] / 10 * 0.9), -1)
    kroon = (H > 0).astype(np.uint8)
    zon = buiten.schaduw(H)
    H[:] = 0
    for p in v.pand:
        for f in p[3]:
            r = np.reshape(f[0], (-1, 3)) / 100
            cv2.fillPoly(H, [np.stack([r[:, 0] - west, noord - r[:, 1]], 1).astype(np.int32)], float(r[:, 2].mean()))
    for h, P in v.los:
        cv2.fillPoly(H, [np.stack([P[:, 0] - west, noord - P[:, 1]], 1).astype(np.int32)], float(h))
    grof = np.ceil(H[s].reshape(MAAT // 4, 4, MAAT // 4, 4).max((1, 3)).clip(0, 60) * 4).astype(np.uint8)
    D.teken(H, True)
    zon = np.minimum(buiten.schaduw(H), 0.22 + 0.78 * zon)
    voet = cv2.GaussianBlur((H > 0).astype(np.float32), (0, 0), 1.6)
    zon *= 1 - 0.40 * np.clip(voet * 1.6, 0, 1)

    # de kleur; buiten de scherpe foto die van heel ver, met een zachte overgang
    licht = 0.42 + 0.58 * zon
    dichtbij = np.maximum(v.weg, v.water).reshape(B, 4, B, 4).max((1, 3))
    c = kernnaad.gelijk(omgeving.veld(lente, zomer, gras()), licht, oud, west, noord, dichtbij)
    f = np.clip(cv2.distanceTransform(foto, cv2.DIST_L2, 5) / 24, 0, 1)[..., None]
    f = f if (foto == 0).any() else np.ones_like(f)
    zee = van_ver(west, noord, B, 1)
    c = zee + (c * licht[..., None] - zee) * f
    w = 0.5 + 0.5 * (buiten.rand(v.weg, 4) - buiten.rand(v.water, 4))
    im = np.dstack([omgeving.srgb(c)[..., ::-1], w])
    im = (np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8)[s]
    n = f"{UIT}/l_{i}_{j}"
    cv2.imwrite(n + ".webp", im, [cv2.IMWRITE_WEBP_QUALITY, 78])

    A = A[v.binnen(A["x"] / 4, A["y"] / 4)]
    A = A[shapely.contains_xy(gebied().buffer(60), A["x"] / 4, A["y"] / 4)]
    heg, hek = hoort(v, D.heg), hoort(v, D.hek)
    mx, my = WEST + i * MAAT + MAAT // 2, NOORD - j * MAAT - MAAT // 2
    buiten.zet(mx - 2048, my + 2048)
    buiten.schrijf(f"kern/heg_{i}_{j}.bin", buiten.huizen([], None, heg, hek))
    with open(f"{UIT}/heg_{i}_{j}.bin", "rb") as h:
        net = gzip.decompress(h.read())
    os.remove(f"{UIT}/heg_{i}_{j}.bin")
    s2 = np.s_[RUIM * 2 : (RUIM + MAAT) * 2, RUIM * 2 : (RUIM + MAAT) * 2]
    st = stof[s2]
    if v.pm == 1:
        st = st[1::2, 1::2]
    data = np.array([v.pm, len(net), A.nbytes, 0, 0], "<u4").tobytes()
    data += np.packbits(vast[s2], axis=1, bitorder="little").tobytes() + q.tobytes() + grof.tobytes() + st.tobytes()
    data += net + A.tobytes()
    with open(n + ".bin", "wb") as h:
        h.write(gzip.compress(data, 9, mtime=0))
    klein = cv2.resize(im, (MAAT // VERM,) * 2, interpolation=cv2.INTER_AREA)
    k = kaartplaat(v, kroon, terrein)[s]
    print(f"{i}_{j}", "stof", v.pm, "bomen", len(A), "heggen", len(heg), "hekken", len(hek), end=" ")
    print("lampen", len(D.lamp), *(os.path.getsize(n + e) // 1000 for e in (".webp", ".bin")), "kB", flush=True)
    d = dict(lamp=D.lamp, bord=D.bord, paaltje=D.paaltje, heg=heg, naam=D.namen.naam, kom=D.namen.kom, auto=autos)
    d["linde"] = [(x, y, r, round(breed * 10) + 64 * knot) for x, y, r, breed, knot in linden]
    return dict(
        ver=klein, kaart=cv2.resize(k, (MAAT // KAARTM,) * 2, interpolation=cv2.INTER_AREA), ding=d, erbij=D.namen.erbij
    )


def kaartplaat(v, kroon, terrein):
    """het vak op de grote kaart, in de kleuren van buiten.plattegrond(); buiten de grens doorzichtig"""
    buiten.zet(v.west, v.noord, B)
    im = np.full((B, B, 3), (214, 230, 192), np.float32)

    def verf(m, kleur, dek=1.0):
        a = m if m.shape[0] == B else cv2.resize(m.astype(np.float32), (B, B), interpolation=cv2.INTER_AREA)
        a = a.astype(np.float32)[..., None] * dek
        im[:] = im * (1 - a) + np.array(kleur, np.float32) * a

    bos = np.isin(terrein, (TERREIN["loofbos"], TERREIN["naaldbos"])).astype(np.float32)
    verf(np.maximum(bos[::2, ::2], cv2.blur(kroon.astype(np.float32), (41, 41)) > 0.33), (140, 178, 122))
    verf(v.water, (142, 190, 222))
    verf(kroon, (98, 132, 78), 0.45)
    spoor, huis, schuur = leeg(2), leeg(4), leeg(4)
    for l in sporen():
        buiten.teken(spoor, "LineString", (l * 100).tolist(), 2, 2.4)
    for p in v.pand:
        for f in p[3]:
            buiten.teken(huis if p[2] > 50 else schuur, "Polygon", [np.reshape(r, (-1, 3)).tolist() for r in f], 4)
    for _, P in v.los:
        buiten.teken(schuur, "Polygon", [(P * 100).tolist()], 4)
    snel = leeg(2)
    for q in straten():
        if q[1] == "snelweg":
            buiten.teken(snel, "LineString", q[5], 2, 13)
    verf(spoor, (110, 108, 106))
    verf(snel, (150, 146, 140))
    verf(v.weg, (255, 255, 255))
    verf(schuur, (214, 164, 158))
    verf(huis, (178, 74, 66))
    x, y = v.west + np.arange(B) + 0.5, v.noord - np.arange(B) - 0.5
    m = shapely.contains_xy(gebied(), *np.meshgrid(x, y))
    return np.dstack([im[..., ::-1], cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8) * 255]).astype(np.float32)


# --- voor het hele land samen ---
def oude_wegen():
    """de wegen van buiten.py en noord.py: bron, bestand, de nummers van de kruispunten, en welke bron bij welke regel hoort"""
    B_ = json.load(gzip.open(buiten.NAAM, "rt"))["net"]
    N_ = json.load(gzip.open(BRON + "/noord.json.gz", "rt"))["net"]
    oud = {n: json.load(open(f"{SITE}/{n}_wegen.json"))["wegen"] for n in ("buiten", "noord")}
    punten = {}
    dorp = box(*buiten.RAND)
    # welke lijn hoort bij welke regel in de bestanden: dezelfde volgorde en dezelfde keus als in buiten.net()
    rijen = {}
    for naam, L, hoek, sla in (
        ("buiten", B_, (-2324, 1770), set()),
        ("noord", N_, (-1250, 5826), {json.dumps(q[5]) for q in B_}),
    ):
        buiten.zet(*hoek)
        rijen[naam] = []
        for q in L:
            P = np.array(q[5], float) / 100
            if dorp.contains(LineString(P)) or not buiten.vak_binnen(P).any() or json.dumps(q[5]) in sla:
                continue
            for k in q[3:5]:
                punten.setdefault(k, len(punten))
            rijen[naam].append(q)
        assert [(punten[q[3]], punten[q[4]]) for q in rijen[naam]] == [tuple(w[3:5]) for w in oud[naam]], naam
    return B_, N_, oud, punten, rijen


def wegennet():
    """land.json: als noord_wegen.json. De nummers van kruispunten lopen door na die van buiten.py en noord.py

    open = [nummer, richting] van wegen in buiten_wegen.json die aan de rand ophielden en nu verder gaan; opennoord hetzelfde
    voor noord_wegen.json"""
    B_, N_, oud, punten, rijen = oude_wegen()
    overal = shapely.union_all([gebied(), box(-2324, -2326, 1727, 1770), box(-1250, 1700, 2801, 5781)])
    shapely.prepare(overal)
    hek = shapely.union_all(
        [LineString(l) for l in sporen()] + [LineString(np.array(q[5]) / 100) for q in straten() if q[1] == "snelweg"]
    )
    randen = {"buiten": (-2324, 1770), "noord": (-1250, 5826)}
    meer = dict(open=[], opennoord=[])
    for naam, sleutel in (("buiten", "open"), ("noord", "opennoord")):
        for i, (q, w) in enumerate(zip(rijen[naam], oud[naam])):
            P = np.array(q[5], float) / 100
            if w[1] < 2 and w[6] == 2 and overal.contains(LineString(P)) and not LineString(P).intersects(hek):
                a, b = randen[naam]
                rand = (abs(P[:, 0] - a - 2048) > 2003) | (abs(P[:, 1] - b + 2048) > 2003)
                if rand.any():  # deze hield alleen op omdat het land daar ophield
                    meer[sleutel].append([i, 1 if q[2] == "H" else 0])
    al = {json.dumps(q[5]) for q in B_ + N_}
    breed, plek = wegbreedte()
    xy, P_ = panden()
    huizen = STRtree(shapely.points(xy))
    namen, uit, hier = [], [], gebied().buffer(8)
    for naam, bst, kant, a, e, c in (
        [*q[:5], kernbron.punten(q[-1]).tolist()] for q in kernbron.lees()["kaart"]["nwb"]
    ):
        P = np.array(c, float) / 100
        lijn = LineString(P)
        if json.dumps(c) in al or not hier.intersects(lijn) or lijn.intersection(hier).length < 4:
            continue
        soort = {"RB": 0, "HR": 0, "NRB": 0, "FP": 1, "snelweg": 2}.get(bst, 3)
        if soort < 2:
            P = plek(P)
            lijn = LineString(P)
        q = np.array([lijn.interpolate(s).coords[0] for s in np.arange(0, lijn.length + 0.1, 4)])
        h = float(np.clip(np.percentile(breed(q), 35), 1.0, 5.0))
        if any(t in naam for t in "0123456789") and soort != 2 or naam in ("", "Fietspad"):
            naam = ""
        naam = buiten.FOUT.get(naam, naam)
        if naam and naam not in namen:
            namen.append(naam)
        straat = len(huizen.query(lijn, "dwithin", 32)) / max(lijn.length, 60) > 0.035
        richting = 2 if soort > 1 or not overal.contains(lijn) or lijn.intersects(hek) else 0 if kant != "H" else 1
        k = (np.round(lijn.simplify(0.12).coords[:] if lijn.length > 1 else P, 1) * 10).astype(int)
        d = np.vstack([k[:1], np.diff(k, axis=0)]).ravel().tolist()
        a, e = (punten.setdefault(v, len(punten)) for v in (a, e))
        uit.append([namen.index(naam) + 1 if naam else 0, soort, round(h * 10), a, e, d, richting, int(straat)])
    print("wegen", len(uit), "namen", len(namen), "open", len(meer["open"]), len(meer["opennoord"]))
    return dict(namen=namen, wegen=uit, **meer)


def wegbreedte():
    """twee functies: hoe ver de kant van de weg is op punten, en punten van een lijn naar het midden van de echte weg"""
    f = 2
    n = (HOOG * MAAT * f, BREED * MAAT * f)
    m = np.zeros(n, np.uint8)
    for _, _, c, _, functie in wegen():
        q = [np.round(((np.array(r) / 100 - (WEST, NOORD)) * (f, -f) - 0.5) * 16).astype(np.int32) for r in c]
        cv2.fillPoly(m, q, 1, cv2.LINE_8, 4)
    d = (cv2.distanceTransform(m, cv2.DIST_L2, 5) * 8 / f).clip(0, 255).astype(np.uint8)  # achtste meters

    def breed(P):
        i = np.clip(((P[:, 0] - WEST) * f).astype(int), 0, n[1] - 1)
        j = np.clip(((NOORD - P[:, 1]) * f).astype(int), 0, n[0] - 1)
        return d[j, i] / 8

    def plek(P):
        lijn = LineString(P)
        k = max(int(np.ceil(lijn.length / 4)), 1)
        s = np.unique(
            np.concatenate([np.linspace(0, lijn.length, k + 1), shapely.line_locate_point(lijn, shapely.points(P))])
        )
        Q = shapely.get_coordinates(shapely.line_interpolate_point(lijn, s))
        for q in Q[breed(Q) < 0.8]:
            i, j, r = int((q[0] - WEST) * f), int((NOORD - q[1]) * f), 6 * f
            b = d[max(0, j - r) : j + r + 1, max(0, i - r) : i + r + 1]
            y, x = np.nonzero(b >= 8)
            if len(x):
                e = np.hypot(x - min(i, r), y - min(j, r)).argmin()
                q[:] = WEST + (max(0, i - r) + x[e] + 0.5) / f, NOORD - (max(0, j - r) + y[e] + 0.5) / f
        return Q

    return breed, plek


def ding_schrijf(D, erbij):
    """ding.json in de vorm van buiten_ding.json; D = per vak wat er staat, met eigen nummers voor de teksten"""
    rij = lambda L: [
        v
        for x, y, r, k in sorted(L)
        for v in (round(x * 10), round(y * 10), round(r / 2 / math.pi * 256) % 256, int(k))
    ]
    alles = {
        k: [q for d in D for q in d.get(k, [])]
        for k in ("lamp", "bord", "paaltje", "heg", "naam", "kom", "auto", "linde")
    }
    heg = [round(v * s) for h in alles["heg"] for v, s in zip(h, (10, 10, 10, 10, 100, 100))]
    d = dict(lamp=rij(alles["lamp"]), bord=rij(alles["bord"]), paaltje=rij(alles["paaltje"]), heg=heg)
    d.update(
        naambord=rij(alles["naam"]),
        kombord=rij(alles["kom"]),
        auto=rij(alles["auto"]),
        linde=rij(alles["linde"]),
        namen=erbij,
    )
    t = json.dumps(d, separators=(",", ":"), ensure_ascii=False)
    with open(f"{UIT}/ding.json", "w", encoding="utf-8") as f:
        f.write(t)
    print("ding", {k: len(v) for k, v in alles.items()}, "teksten erbij", len(erbij), len(t) // 1000, "kB")


def bekende_teksten():
    """teksten die al op een bord staan, in de volgorde van model.py"""
    uit = []
    for n in ("buiten_ding", "noord_ding", "wijzers"):
        uit += json.load(open(f"{SITE}/{n}.json", encoding="utf-8"))["namen"]
    return uit


def grens():
    """waar je kunt komen, een bit per vier meter, rij voor rij vanaf het noordwesten"""
    m = np.zeros((HOOG * MAAT // 4, BREED * MAAT // 4), bool)
    x, y = WEST + np.arange(m.shape[1]) * 4 + 2, NOORD - np.arange(m.shape[0]) * 4 - 2
    m[:] = shapely.contains_xy(gebied().buffer(1.5), *np.meshgrid(x, y))
    with open(f"{UIT}/grens.bin", "wb") as f:
        f.write(gzip.compress(np.packbits(m, axis=1, bitorder="little").tobytes(), 9, mtime=0))


def gemeente():
    """de grens van de gemeente voor de kaart, in hele meters: [x, y, x, y, ...]"""
    g = max(shapely.get_parts(kernbron.grenzen()["gemeente"].simplify(4)), key=lambda q: q.area)
    return [int(round(v)) for p in g.exterior.coords[:-1] for v in p]


def bewaard(i, j):
    return os.path.join(WERK, "kernen", f"vak_{i}_{j}.pickle")


def een_vak(i, j, bekend):
    """een vak maken en onthouden wat er in de gezamenlijke bestanden moet"""
    r = maak_vak(i, j, bekend)
    with open(bewaard(i, j), "wb") as f:
        pickle.dump(r, f)


def maak(alleen=()):
    """alles, of alleen de genoemde vakken (2_5 3_5); de gezamenlijke bestanden worden altijd opnieuw gemaakt"""
    from concurrent.futures import ProcessPoolExecutor

    os.makedirs(UIT, exist_ok=True)
    bekend = bekende_teksten()
    lijst = vakken()
    gras()
    doen = [tuple(map(int, a.split("_"))) for a in alleen] or lijst
    with ProcessPoolExecutor(2) as T:
        list(T.map(een_vak, *zip(*doen), [bekend] * len(doen)))
    R = []
    for i, j in lijst:
        with open(bewaard(i, j), "rb") as f:  # ontbreekt er een, maak dan eerst alles
            R.append(pickle.load(f))
    for f in os.listdir(UIT):
        a = re.fullmatch(r"l_(\d+)_(\d+)\.(webp|bin)", f)
        if a and (int(a[1]), int(a[2])) not in lijst:
            os.remove(os.path.join(UIT, f))
    # elk vak heeft zijn eigen nieuwe teksten geteld: maak daar een lijst van
    dorp = len(json.load(open(SITE + "/dorp.json"))["namen"]) + len(bekend)
    erbij = []
    for r in R:
        for q in r["erbij"]:
            if q not in erbij:
                erbij.append(q)
        for k in ("naam", "kom"):
            r["ding"][k] = [
                (x, y, h, n if n < dorp else dorp + erbij.index(r["erbij"][n - dorp])) for x, y, h, n in r["ding"][k]
            ]
    ding_schrijf([r["ding"] for r in R], erbij)
    ver = np.zeros((HOOG * MAAT // VERM, BREED * MAAT // VERM, 4), np.uint8)
    # onder de vakken zonder land ligt de verre foto, zodat er geen gat zit
    z = van_ver(WEST, NOORD, HOOG * MAAT, 1 / VERM)[:, : ver.shape[1]]
    ver[..., :3] = (omgeving.srgb(z)[..., ::-1] * 255 + 0.5).astype(np.uint8)
    ver[..., 3] = 128
    kaart = np.zeros((HOOG * MAAT // KAARTM, BREED * MAAT // KAARTM, 4), np.float32)
    for (i, j), r in zip(lijst, R):
        n = MAAT // VERM
        ver[j * n : (j + 1) * n, i * n : (i + 1) * n] = r["ver"]
        n = MAAT // KAARTM
        kaart[j * n : (j + 1) * n, i * n : (i + 1) * n] = r["kaart"]
    cv2.imwrite(f"{UIT}/ver.webp", ver, [cv2.IMWRITE_WEBP_QUALITY, 74])
    cv2.imwrite(f"{UIT}/kaart.webp", (kaart + 0.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
    grens()
    net = dict(
        hoek=[WEST, NOORD, MAAT, BREED, HOOG], vakken=[list(q) for q in lijst], gemeente=gemeente(), **wegennet()
    )
    with open(f"{UIT}/land.json", "w", encoding="utf-8") as f:
        json.dump(net, f, separators=(",", ":"), ensure_ascii=False)
    for n in ("ver.webp", "kaart.webp", "grens.bin", "land.json", "ding.json"):
        print(n, os.path.getsize(f"{UIT}/{n}") // 1000, "kB")


if __name__ == "__main__":
    maak(sys.argv[1:])
