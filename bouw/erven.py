"""Auto's bij de huizen van de andere dorpen, en de heggen van Hollandsche Rading: public/data/erven.json en erven_heg.bin.

python bouw/erven.py      een minuut; na kernen.py, buiten.py, noord.py en bilt.py (en radingheg.py bij een nieuwe luchtfoto)

Op parkeervakken zet parkeren.py al auto's. Hier komen ze op de oprit: op bestrating naast een huis, waar je vanaf de weg ook echt
kunt komen. In Bilthoven en De Bilt legt biltstraat.py eerst de straten; daarna komen ze er ook in de berm langs de straat. Bij
boerderijen komt niets, daar werk je met de trekker. Welke auto waar staat is toeval dat bij de plek hoort.
Dit leest de gebouwde bestanden (grondkaart.py) en schrijft er alleen in bij waar je tegenaan loopt. Een tweede keer geeft hetzelfde.
"""

import json
import math
import os

import biltstraat
import bilttuin
import buiten
import cv2
import grondkaart
import kernbron
import naamborden
import numpy as np
import radingheg
import shapely
from grondkaart import HUIS, WATER, WEG
from paden import SITE
from parkeren import KLEUREN, SOORT
from wegsoort import TERREIN

NAAM = f"{SITE}/erven.json"
HARD = [TERREIN[k] for k in ("tegels", "klinkers_rood", "klinkers_grijs", "grind", "asfalt", "beton")]
LANG, BREED = 4.4, 2.0  # meter, met een beetje ruimte eromheen
VAK = 512  # zo groot is een stuk dat het spel in een keer neerzet
HUISMAAT, STAL, STALVER = (45, 700), 330, 60  # vierkante meter en meter
VOL = 0.62  # zo vaak staat er iemand op de oprit
BERM = 0.75  # en langs de straat
GRAS_, STAM_, HUIS_, ASFALT_ = 48, 52, 64, 160  # zoals in bilt.py


def kies(x, y):
    """soort en kleur die bij de plek horen"""
    r = np.random.default_rng(abs(int(round(x * 10)) * 7919 + int(round(y * 10))) % 2**31)
    return r, int(r.choice(8, p=SOORT)) + 8 * int(r.integers(0, KLEUREN))


def streep(m, g, q, n):
    """de auto [x, y in dm, richting in 256sten] op een kaart met twee vakjes per meter, zoals in kernland.py"""
    x, y, r = q[0] / 10, q[1] / 10, q[2] / 128 * math.pi
    a, b = math.cos(r) * 1.35, math.sin(r) * 1.35
    P = [[round(((x + s * a - g.west) * 2 - 0.5) * 16), round(((g.noord - y - s * b) * 2 - 0.5) * 16)] for s in (-1, 1)]
    cv2.line(m, P[0], P[1], n, 3, cv2.LINE_8, 4)


def huizen(soort):
    """(rechthoek, oppervlak) van elk gebouw, in vakjes van een halve meter"""
    _, nr, maat, _ = cv2.connectedComponentsWithStats((soort == HUIS).astype(np.uint8), connectivity=4)
    uit = []
    for k in range(1, len(maat)):
        x, y, b, h, n = maat[k]
        if n / 4 < HUISMAAT[0]:
            continue
        j, i = np.nonzero(nr[y : y + h, x : x + b] == k)
        uit.append((cv2.minAreaRect(np.stack([i + x, j + y], 1).astype(np.float32)), n / 4))
    return uit


def opritten(g, mag):
    """auto's op de opritten in dit stuk; mag(x, y) = hoort die plek erbij"""
    n = len(g.vast)
    hard = np.isin(g.terrein, HARD) & (g.soort == 0)
    dicht = cv2.dilate(((g.vast > 0) | (g.soort >= WATER)).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    plek = (hard & ~dicht).astype(np.uint8)
    # waar je met een auto langs kunt vanaf de weg
    baan = ((g.soort == WEG) | hard) & (g.vast == 0)
    baan = cv2.erode(baan.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    _, nr = cv2.connectedComponents(baan, connectivity=4)
    goed = np.unique(nr[(g.soort == WEG) & (baan > 0)])
    baan = np.isin(nr, goed[goed > 0])
    wegver, wegnr = cv2.distanceTransformWithLabels((g.soort != WEG).astype(np.uint8), cv2.DIST_L2, 5, labelType=1)
    H = huizen(g.soort)
    stal = np.array([r[0] for r, o in H if o > STAL]).reshape(-1, 2)
    uit = []
    for ((cx, cy), (b, h), hoek), opp in H:
        x, y = g.west + (cx + 0.5) / 2, g.noord - (cy + 0.5) / 2
        lang = max(b, h) / 2
        if opp > HUISMAAT[1] or not mag(x, y) or b < 4 or h < 4:
            continue
        # een rij huizen is lang en smal, een stal ook, maar daar ligt geen straat voor
        if len(stal) and opp <= STAL and (np.hypot(*(stal - (cx, cy)).T) < STALVER * 2).any() and lang < 25:
            continue
        ruim = int(max(b, h) / 2 + 26)
        i0, j0, i1, j1 = max(0, int(cx) - ruim), max(0, int(cy) - ruim), min(n, int(cx) + ruim), min(n, int(cy) + ruim)
        s = np.s_[j0:j1, i0:i1]
        if not plek[s].any():
            continue
        J, I = np.mgrid[j0:j1, i0:i1].astype(np.float32)
        a = math.radians(hoek)
        u = abs((I - cx) * math.cos(a) + (J - cy) * math.sin(a)) - b / 2
        v = abs((J - cy) * math.cos(a) - (I - cx) * math.sin(a)) - h / 2
        bij = np.hypot(u.clip(0), v.clip(0)) < 20
        rng, _ = kies(x, y)
        for _ in range(max(1, round(lang / 16)) if opp < 330 or lang > 25 else 1):
            if rng.random() > VOL:
                continue
            beste = None
            for draai in (a, a + math.pi / 2):
                r = cv2.boxPoints(((8, 8), (LANG * 2, BREED * 2), math.degrees(draai)))
                kern = cv2.fillPoly(np.zeros((17, 17), np.uint8), [np.round(r * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
                m = (cv2.erode(plek[s], kern, borderValue=0) > 0) & bij & baan[s]
                J_, I_ = np.nonzero(m)
                if not len(J_):
                    continue
                # liefst vooraan bij de weg, met de neus ernaartoe of ervanaf
                d = wegver[s][J_, I_] / 2
                w = abs(d - 5) + rng.uniform(0, 5, len(d))
                k = int(w.argmin())
                q = (i0 + I_[k], j0 + J_[k])
                wj, wi = np.nonzero(wegnr[s] == wegnr[q[1], q[0]])
                naar = math.atan2(j0 + wj.mean() - q[1], i0 + wi.mean() - q[0]) if len(wj) else draai
                w = w[k] + 7 * abs(math.sin(naar - draai))
                if beste is None or w < beste[0]:
                    beste = (w, *q, draai)
            if beste is None:
                break
            _, i, j, draai = beste
            x, y = g.west + (i + 0.5) / 2, g.noord - (j + 0.5) / 2
            if not mag(x, y):
                break
            r, soort = kies(x, y)
            draai = -draai + (math.pi if r.random() < 0.4 else 0) + r.normal(0, 0.025)
            q = [round(x * 10), round(y * 10), round(draai / math.pi * 128) % 256, soort]
            uit.append(q)
            # daar kan geen tweede meer staan
            cv2.circle(plek, (int(i), int(j)), 6, 0, -1)
    return uit


def langs(a, west, noord, al):
    """auto's in de berm van een vak van bilt.py, een byte per meter"""
    asfalt = (a >= ASFALT_) & (a < 200)
    ver, nr = cv2.distanceTransformWithLabels((~asfalt).astype(np.uint8), cv2.DIST_L2, 5, labelType=1)
    kant = asfalt & (cv2.erode(asfalt.astype(np.uint8), np.ones((3, 3), np.uint8)) == 0)
    plek = np.zeros((nr.max() + 1, 2), np.int32)
    j, i = np.nonzero(asfalt)
    plek[nr[j, i]] = np.stack([i, j], 1)
    _, _, maat, M = cv2.connectedComponentsWithStats(((a >= HUIS_) & (a < ASFALT_)).astype(np.uint8), connectivity=4)
    h_, b_ = a.shape
    uit = []

    def cel(p):
        i, j = int(p[0]), int(p[1])
        return a[j, i] if 0 <= i < b_ and 0 <= j < h_ else 0

    for (x, y, b, h, opp), c in zip(maat[1:], M[1:]):
        if not HUISMAAT[0] <= opp <= 1500:
            continue
        rng, _ = kies(west + c[0], noord - c[1])
        for _ in range(max(1, round(max(b, h) / 16))):
            if rng.random() > BERM:
                continue
            p = c + rng.uniform(-0.4, 0.4, 2) * (b, h)
            i, j = int(np.clip(p[0], 0, b_ - 1)), int(np.clip(p[1], 0, h_ - 1))
            if not 4 < ver[j, i] < 28:
                continue
            k = plek[nr[j, i]]
            i0, j0 = max(0, k[0] - 7), max(0, k[1] - 7)
            J, I = np.nonzero(kant[j0 : j0 + 15, i0 : i0 + 15])
            Q = np.stack([I + i0 + 0.5, J + j0 + 0.5], 1)
            # alleen de rand aan de kant van het huis
            naar = (p - k) / max(np.hypot(*(p - k)), 1e-6)
            Q = Q[abs((Q - k - 0.5) @ naar) < 2.5]
            if len(Q) < 10:
                continue
            m = Q.mean(0)
            w, e = np.linalg.eigh(np.cov((Q - m).T))
            if w[0] > 0.35 or w[1] < 9:  # een bocht of een hoek
                continue
            u, o = e[:, 1], e[:, 0] * (1 if e[:, 0] @ naar > 0 else -1)
            m = m + u * ((k + 0.5 - m) @ u)
            z = m + o * 1.75
            if not all(ASFALT_ <= cel(m + u * s - o * 1.3) < 200 for s in (-7, -4, -2, 0, 2, 4, 7)):
                continue
            if any(cel(m + u * s + o * t) != GRAS_ for s in (-3.2, -2, -1, 0, 1, 2, 3.2) for t in (1.1, 1.8, 2.8)):
                continue
            X, Y = west + z[0], noord - z[1]
            if len(al) and np.hypot(*(np.array(al)[:, :2] / 10 - (X, Y)).T).min() < 6:
                continue
            r, soort = kies(X, Y)
            # rechts van de weg, met de neus vooruit
            draai = math.atan2(-u[1], u[0]) if u[0] * o[1] - u[1] * o[0] > 0 else math.atan2(u[1], -u[0])
            q = [round(X * 10), round(Y * 10), round((draai + r.normal(0, 0.02)) / math.pi * 128) % 256, soort]
            uit.append(q)
            al.append(q[:2])
    return uit


def cellen(q, west, noord, vorm):
    """de vakjes van een meter waar een auto op staat"""
    r = q[2] / 128 * math.pi
    uit = set()
    for s in np.arange(-1.8, 1.9, 0.6):
        for t in (-0.6, 0, 0.6):
            i = int(q[0] / 10 + math.cos(r) * s - math.sin(r) * t - west)
            j = int(noord - q[1] / 10 - math.sin(r) * s - math.cos(r) * t)
            if 0 <= i < vorm[1] and 0 <= j < vorm[0]:
                uit.add((j, i))
    return tuple(np.array(sorted(uit), int).reshape(-1, 2).T)


def bilthoven():
    """Bilthoven en De Bilt: de straten van biltstraat.py, en daarna auto's in de berm waar die er nog is"""
    with open(f"{SITE}/bilt/land.json") as f:
        info = json.load(f)["vakken"]
    al = [[round(q[0] * 10), round(-q[1] * 10)] for v in info if v[7] for q in v[7]["auto"]]
    D, uit, vakken = biltstraat.lees(), {}, {}
    percelen, heggen, namen = bilttuin.lees(), {1: 0, 2: 0, 3: 0}, {}
    aantal = np.zeros(2, int)
    for x, y, u, v, b, h, *_ in info:
        naam = f"bilt/{x}_{y}.bin"
        data = grondkaart.pak(naam)
        a = np.frombuffer(data, np.uint8, b * h).reshape(h, b).copy()
        west, noord = x + u, y - v
        functie, dicht, B, over = biltstraat.verf(a, west, noord, biltstraat.bomen(data[b * h :]), D)
        S = biltstraat.zet(a, west, noord, functie, dicht, B, D, namen)
        al += [q[:2] for q in S["auto"]]
        S["auto"] += langs(a, west, noord, al)
        S["auto"] = [q for q in S["auto"] if not biltstraat.spoor().contains(shapely.Point(q[0] / 10, q[1] / 10))]
        for q in S["auto"]:
            biltstraat.dik(a, list(zip(*cellen(q, west, noord, a.shape))))
        tuin = bilttuin.Tuinen(a, west, noord, functie, dicht, percelen)
        grond = a.copy()
        paden, auto = tuin.paden(bilttuin.deuren(x, y), over[1], al)
        al += [q[:2] for q in auto]
        S["auto"] += auto
        for q in auto:
            biltstraat.dik(a, list(zip(*cellen(q, west, noord, a.shape))))
        aantal += len(paden), len(auto)
        rand = biltstraat.randen(grond, west, noord, *over, paden)
        T = tuin.zet()
        bilttuin.schrijf(x, y, T)
        for q in T:
            heggen[q[6]] += 1
        grondkaart.bewaar(naam, a.tobytes() + B.tobytes())
        grondkaart.bewaar(f"bilt/{x}_{y}_rand.bin", rand.tobytes())
        vakken[x, y] = u, v, a
        for n, L in S.items():
            uit.setdefault(n, []).extend(L)
    biltstraat.kaart(vakken)
    print("paden, opritten en terrassen", aantal[0], "auto's op een oprit", aantal[1])
    print("lage heggen, hoge heggen, schuttingen", heggen)
    return uit, list(namen)


def dorpen(vorig, plaats):
    """Westbroek, Groenekan en Egelshoek"""
    with open(f"{SITE}/kern/land.json") as f:
        land = json.load(f)
    west, noord, maat, *_ = land["hoek"]
    uit = []
    for i, j in land["vakken"]:
        k = grondkaart.Kernvak(i, j, west + i * maat, noord - j * maat, maat)
        for q in vorig:
            streep(k.g.vast, k.g, q, 0)
        L = opritten(k.g, lambda x, y: plaats.contains(shapely.Point(x, y)))
        for q in L:
            streep(k.g.vast, k.g, q, 1)
        k.schrijf()
        uit += L
    return uit


def rading(vorig, heggen, plaats):
    x0, y0, x1, y1 = -2324, 1400, 200, 2424
    g = grondkaart.oud(x0, y1, x1 - x0 + (x0 - x1) % 4)
    for q in vorig:
        streep(g.vast, g, q, 0)
    for q in heggen:
        P = [[round((q[k] / 10 - x0) * 2), round((y1 - q[k + 1] / 10) * 2)] for k in (0, 2)]
        cv2.line(g.vast, *P, 1, 1)
    L = opritten(g, lambda x, y: plaats.contains(shapely.Point(x, y)))
    for q in L:
        streep(g.vast, g, q, 1)
    grondkaart.leg_terug(g, plaats)
    return L


def heg_vorm(heggen):
    """de heggen als vorm voor van veraf, in een land van 4096 meter dat Hollandsche Rading helemaal bedekt"""
    west, noord = -2324, 3818
    buiten.zet(west, noord)
    L = [[v / s for v, s in zip(q, (10, 10, 10, 10, 100, 100))] for q in heggen]
    buiten.schrijf("erven_heg.bin", buiten.huizen([], None, L, []))
    return [west, noord]


def maak():
    vorig = {"kern": [], "rading": []}
    if os.path.exists(NAAM):
        with open(NAAM) as f:
            for v in json.load(f)["vakken"]:
                if v["dorp"] in vorig:
                    vorig[v["dorp"]] += np.reshape(v["auto"], (-1, 4)).tolist()
    with open(radingheg.NAAM) as f:
        heggen = json.load(f)
    A = dict(
        kern=dorpen(vorig["kern"], kernbron.land().buffer(-3)),
        rading=rading(vorig["rading"], heggen, kernbron.rading()),
    )
    straat, namen = bilthoven()
    A["bilt"] = straat.pop("auto")
    vakken = {}
    for dorp, L in [
        *((k, ("auto", L)) for k, L in A.items()),
        ("rading", ("heg", heggen)),
        *(("bilt", q) for q in straat.items()),
    ]:
        for q in L[1]:
            k = (dorp, int(q[0] / 10 // VAK), int(q[1] / 10 // VAK))
            vakken.setdefault(k, dict(auto=[], heg=[])).setdefault(L[0], []).append(q)
    uit = [
        dict(dorp=d, x=(i + 0.5) * VAK, y=(j + 0.5) * VAK, **{k: sum(sorted(L), []) for k, L in v.items()})
        for (d, i, j), v in sorted(vakken.items())
    ]
    with open(NAAM, "w") as f:
        f.write(json.dumps(dict(heghoek=heg_vorm(heggen), namen=namen, vakken=uit), separators=(",", ":")))
    print({k: len(L) for k, L in (A | straat).items()}, "vakken", len(uit), os.path.getsize(NAAM) // 1000, "kB")
    naamborden.bilt()


if __name__ == "__main__":
    maak()
