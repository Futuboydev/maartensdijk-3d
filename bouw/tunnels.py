"""De tunnels onder het spoor in Bilthoven, opgemeten uit de hoogtekaart van Nederland.

python bouw/tunnels.py     maakt public/data/tunnels.json en haalt bomen en auto's uit de bakken (public/data/bilt)

Bron: https://service.pdok.nl/rws/ahn/wcs/v1_0, Actueel Hoogtebestand Nederland (CC0), punten om de halve meter.
De assen hieronder zijn grof; elke doorsnede wordt daar dwars op gemeten. In het spel is het land vlak: alle dieptes gelden vanaf het
maaiveld ernaast. Een brugdek is wat er in de bak niet als grond is gemeten.
Per tunnel: P = per punt [x, z, links, rechts, diepte, grens, diepte van het pad] in meters; tussen grens en rechts ligt een hoger pad.
gat = de openingen in de grond en kap = de brugdekken, elk als x, z, x, z ...
dek = per brugdek [x, z, richting x, richting z, halve breedte]. Draai dit opnieuw na bilt.py.
"""

import gzip
import json
import urllib.request
from pathlib import Path

import cv2
import numpy as np
import shapely
from shapely.geometry import LineString, Polygon

from paden import SITE, WERK
from spoorlijn import pand

OX, OY = 141150, 463360
BRON = (
    "https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&version=2.0.1&request=GetCoverage&coverageId=dtm_05m"
    "&format=image/tiff&subset=x({},{})&subset=y({},{})"
)
RUIM = 25  # meter kaart om de as heen
STAP = 4
SPOOR = (0.9205, -0.3907)  # de richting van het spoor hier, en van de brugdekken

# naam, soort (0 = rijbaan, 1 = fietsers en voetgangers), hoogste pad ernaast, as, brugdekken [x, z, halve breedte]
TUNNELS = [
    dict(
        naam="Leyenseweg",
        soort=0,
        pad=True,
        as_=[
            (498, 3353),
            (505, 3373),
            (520, 3412),
            (535, 3446),
            (552, 3476),
            (570, 3498),
            (595, 3514),
            (630, 3525),
            (662, 3535),
        ],
    ),
    dict(
        naam="Soestdijkseweg Noord",
        soort=0,
        pad=False,
        as_=[
            (1316, 3118),
            (1290, 3125),
            (1267, 3132),
            (1250, 3143),
            (1242, 3158),
            (1242, 3174),
            (1249, 3190),
            (1262, 3202),
            (1285, 3214),
            (1320, 3230),
            (1332, 3236),
        ],
    ),
    dict(
        naam="Emmaplein",
        soort=1,
        pad=False,
        as_=[
            (1457, 3012),
            (1449, 3030),
            (1436, 3052),
            (1424, 3080),
            (1412, 3108),
            (1400, 3135),
            (1385, 3172),
            (1378, 3187),
        ],
    ),
]


def hoogtekaart(t):
    P = np.array(t["as_"], float)
    w, n = np.floor(P.min(0) - RUIM)
    o, z = np.ceil(P.max(0) + RUIM)
    naam = Path(WERK, "ahn", f"tunnel_{w:.0f}_{n:.0f}_{o:.0f}_{z:.0f}.tif")
    if not naam.exists():
        naam.parent.mkdir(parents=True, exist_ok=True)
        naam.write_bytes(urllib.request.urlopen(BRON.format(OX + w, OX + o, OY - z, OY - n), timeout=60).read())
    D = cv2.imread(str(naam), cv2.IMREAD_UNCHANGED).astype(float)
    D[D > 1000] = np.nan
    return D, w, n


def vloei(v, n=3):
    v = np.array(v, float)
    ok = np.isfinite(v)
    v = np.interp(np.arange(len(v)), np.flatnonzero(ok), v[ok])
    for _ in range(n):
        v[1:-1] = (v[:-2] + 2 * v[1:-1] + v[2:]) / 4
    return v


def meet(t):
    D, w, n = hoogtekaart(t)

    def hoogte(x, z):
        i, j = ((x - w) * 2).astype(int), ((z - n) * 2).astype(int)
        uit = np.full(x.shape, np.nan)
        ok = (i >= 0) & (j >= 0) & (i < D.shape[1]) & (j < D.shape[0])
        uit[ok] = D[j[ok], i[ok]]
        return uit

    # de grove as vloeiend maken
    l = LineString(t["as_"])
    P = np.array([l.interpolate(s).coords[0] for s in np.arange(0, l.length, STAP)])
    for _ in range(6):
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    R = np.gradient(P, axis=0)
    R /= np.hypot(*R.T)[:, None]
    dwars = np.stack([-R[:, 1], R[:, 0]], 1)  # naar rechts
    o = np.arange(-15, 15.01, 0.25)
    H = np.array([hoogte(p[0] + d[0] * o, p[1] + d[1] * o) for p, d in zip(P, dwars)])
    uit = []
    for h in H:
        rand = np.r_[h[:8], h[-8:]]
        grond = np.nanmedian(rand) if np.isfinite(rand).any() else np.nan
        midden = h[(o > -4) & (o < 4)]
        if np.isfinite(midden).mean() < 0.7 or not grond - np.nanmedian(midden) > 0.12:
            uit.append([np.nan] * 5 + [grond])
            continue
        y = np.nanpercentile(midden, 25)
        in_ = np.abs(h - y) < min(0.45, max(0.12, (grond - y) * 0.45))
        k = int(np.argmin(np.where(in_, np.abs(o), 99)))
        a = b = k
        while a > 0 and in_[a - 1 : a + 1].any():
            a -= 1
        while b < len(o) - 1 and in_[b : b + 2].any():
            b += 1
        # het hogere pad rechts
        r, yf = o[b], np.nan
        if t["pad"]:
            c = b + 5
            if c < len(h) and np.isfinite(h[c]) and grond - h[c] > 0.12:
                yf = h[c]
                e = c
                while e < len(o) - 1 and abs(h[e + 1] - yf) < 0.35:
                    e += 1
                r = o[e]
        uit.append([o[a], r, y - grond, o[b], yf - grond, grond])
    return P, R, dwars, np.array(uit), hoogte


def rustig(v):
    """uitschieters weg, en dan vloeiend"""
    v = np.array(v, float)
    uit = np.array(
        [
            np.nanmedian(v[max(0, i - 3) : i + 4]) if np.isfinite(v[max(0, i - 3) : i + 4]).any() else np.nan
            for i in range(len(v))
        ]
    )
    return vloei(uit, 6)


def dekken(P, d, V, hoogte):
    """waar in de bak een brug ligt: per halve meter dwars op het spoor het deel dat hoger is dan de vloer, of leeg"""
    nx, nz = -SPOOR[1], SPOOR[0]
    diep = np.flatnonzero(V[:, 4] < -2.2)
    A, B = [], []
    for i in np.arange(diep[0], diep[-1], 0.1):
        k, f = int(i), i % 1
        p, e, v = [q[k] * (1 - f) + q[k + 1] * f for q in (P, d, V)]
        o = np.arange(v[2] + 1, min(v[3], v[5]) - 1, 0.4)
        x, z = p[0] + e[0] * o, p[1] + e[1] * o
        h = hoogte(x, z)
        A += list(x * nx + z * nz)
        B += list(~(np.abs(h - v[6] - v[4]) < 1.2))
    A, B = np.array(A), np.array(B)
    rand = np.arange(A.min(), A.max(), 0.5)
    vol = (
        np.array([B[(A >= r) & (A < r + 0.5)].mean() if ((A >= r) & (A < r + 0.5)).sum() > 3 else 0 for r in rand])
        > 0.55
    )
    uit = []
    for r, q in zip(rand, vol):
        if q and uit and r - uit[-1][1] < 1.6:
            uit[-1][1] = r + 0.5
        elif q:
            uit.append([r, r + 0.5])
    return [q for q in uit if q[1] - q[0] > 2]


def bouw(t, sporen):
    P, R, d, U, hoogte = meet(t)
    weg = rustig(U[:, 2] + U[:, 5])
    ref = np.linspace(weg[0], weg[-1], len(P))
    y = np.minimum(0, weg - ref)
    y[[0, -1]] = 0
    l, g = rustig(U[:, 0]), rustig(U[:, 3])
    r, yf = g.copy(), y.copy()
    # aan de uiteinden loopt de bak uit in een plein of rotonde: daar telt de breedte van iets verderop
    diep = np.flatnonzero(y < -0.6)
    l[: diep[0]], l[diep[-1] :], g[: diep[0]], g[diep[-1] :] = l[diep[0]], l[diep[-1]], g[diep[0]], g[diep[-1]]
    r = g.copy()
    if t["pad"]:
        # het pad loopt minder ver door dan de weg
        pad = np.minimum(0, vloei(U[:, 4] + 0.17, 3))
        in_ = np.flatnonzero(pad < -0.12)
        k = np.arange(in_[0] - 1, in_[-1] + 2)
        breed = rustig(np.where(np.isin(np.arange(len(P)), k), U[:, 1], np.nan))
        yf[:] = 0
        r[k], yf[k] = np.minimum(breed[k], g[k] + 8.5), pad[k]
        yf[k[[0, -1]]] = 0
    V = np.column_stack([P, l, r, y, g, ref])
    D = dekken(P, d, V, hoogte)
    nx, nz = -SPOOR[1], SPOOR[0]
    diep = P[y < -2.2]
    # het spoor in het spel ligt altijd op het dek, met de ballast erbij
    n = [
        q
        for s in sporen
        for q in (s @ [nx, nz])[np.min(np.hypot(*(s[:, None] - diep[None]).transpose(2, 0, 1)), 1) < 12]
    ]
    if D:
        for q in n:
            a = min(D, key=lambda v: max(v[0] - q, q - v[1]))
            a[0], a[1] = min(a[0], q - 2.9), max(a[1], q + 2.9)
    m = diep.mean(0)
    s = m @ SPOOR
    dek = [
        [
            round(float(v), 2)
            for v in (s * SPOOR[0] + (a + b) / 2 * nx, s * SPOOR[1] + (a + b) / 2 * nz, *SPOOR, (b - a) / 2)
        ]
        for a, b in D
    ]
    rij = np.column_stack([P, l, r, y, g, yf])
    return dict(naam=t["naam"], soort=t["soort"], P=np.round(rij, 2).tolist(), dek=dek), P, d


def rij(vorm):
    return [np.round(np.array(f.exterior.coords)[:-1], 2).ravel().tolist() for f in getattr(vorm, "geoms", [vorm])]


def vrij(vlakken):
    """geen bomen, lantaarns, heggen of auto's in de bak"""
    land = Path(SITE, "bilt", "land.json")
    L = json.loads(land.read_text())
    for q in L["vakken"]:
        x, y, u, v, w, h = q[:6]
        naam = Path(SITE, "bilt", f"{x}_{y}.bin")
        ruw = gzip.decompress(naam.read_bytes())
        a = np.frombuffer(ruw[: w * h], np.uint8).reshape(h, w).copy()
        B = np.frombuffer(
            ruw[w * h :], [("x", "<i2"), ("y", "<i2"), ("h", "u1"), ("s", "u1"), ("r", "u1"), ("t", "u1")]
        )
        px, pz = B["x"] / 4, -B["y"] / 4
        weg = np.any([shapely.contains_xy(f.buffer(1.2), px, pz) for f in vlakken], axis=0)
        jj, ii = np.mgrid[0:h, 0:w]
        for f in vlakken:
            x0, z0, x1, z1 = f.bounds
            if x1 < x + u or x0 > x + u + w or z1 < v - y or z0 > v - y + h:
                continue
            in_ = shapely.contains_xy(f, ii + x + u + 0.5, jj + v - y + 0.5)
            for j, i in np.argwhere(in_ & (a >= HUIS) & (a < 160)):
                print("  pand in de bak:", i + x + u, j + v - y)
            print(x, y, "cellen in de bak:", dict(zip(*[k.tolist() for k in np.unique(a[in_], return_counts=True)])))
        # smalle reepjes straat langs de bak worden gras
        in_, dicht = np.zeros((h, w), bool), np.zeros((h, w), bool)
        for f in vlakken:
            x0, z0, x1, z1 = f.bounds
            if x1 > x + u and x0 < x + u + w and z1 > v - y and z0 < v - y + h:
                in_ |= shapely.contains_xy(f, ii + x + u + 0.5, jj + v - y + 0.5)
                dicht |= shapely.contains_xy(f.buffer(7), ii + x + u + 0.5, jj + v - y + 0.5)
        straat = ((a >= ASFALT) & ~in_).astype(np.uint8)
        smal = (straat > 0) & (cv2.morphologyEx(straat, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) == 0) & dicht
        a[smal] = GRAS
        print("reepjes weg", int(smal.sum()))
        if weg.any() or smal.any():
            i, j = np.floor(px[weg] - x).astype(int) - u, np.floor(y + pz[weg]).astype(int) - v
            a[j, i] = np.where(a[j, i] == STAM, GRAS, a[j, i])
            naam.write_bytes(gzip.compress(a.tobytes() + B[~weg].tobytes(), 7, mtime=0))
            print("vak", x, y, "bomen weg", int(weg.sum()))
        for soort in ("auto", "lamp") if len(q) > 7 and q[7] else []:
            n = [e for e in q[7][soort] if any(shapely.contains_xy(f.buffer(1.2), e[0], e[1]) for f in vlakken)]
            print("in de bak:", soort, n)


STAM, GRAS, HUIS, ASFALT = 52, 48, 64, 160

if __name__ == "__main__":
    S = [
        np.array(q).reshape(-1, 2).cumsum(0) / 100 * [1, -1]
        for q in json.loads(Path(SITE, "spoorlijn.json").read_text())["sporen"]
    ]
    # om de halve meter, anders ligt er bij een tunnel soms geen punt
    S = [np.array([LineString(q).interpolate(s).coords[0] for s in np.arange(0, LineString(q).length, 2)]) for q in S]
    uit, vlakken = [], []
    for t in TUNNELS:
        q, P, d = bouw(t, S)
        V = np.array(q["P"])
        bak = Polygon(np.vstack([P + d * V[:, 2:3], (P + d * V[:, 3:4])[::-1]])).buffer(0)
        vlakken.append(bak)
        # de openingen in de grond: de bak zonder de brugdekken
        q["kap"] = []
        for x, z, a, b, h in q["dek"]:
            m, e, n = np.array([x, z]), np.array([a, b]) * 60, np.array([-b, a]) * h
            band = Polygon([m - e - n, m + e - n, m + e + n, m - e + n])
            q["kap"] += rij(vlakken[-1].intersection(band))
            bak = bak.difference(band)
        q["gat"] = rij(bak)
        uit.append(q)
        print(
            t["naam"],
            len(P),
            "punten, diepst",
            V[:, 4].min(),
            "breed",
            np.round((V[:, 3] - V[:, 2])[[8, len(P) // 2, -8]], 1),
            "dek",
            q["dek"],
        )
    naam = Path(SITE, "tunnels.json")
    naam.write_text(json.dumps(uit, separators=(",", ":"), ensure_ascii=False) + "\n")
    print(naam.stat().st_size, "bytes")
    pand(1410, -3102)  # een schuurtje van het station dat boven de fietstunnel zou zweven
    vrij(vlakken)
