"""De panden van De Bilt en Bilthoven uit 3D BAG: bouwjaar, dakvlakken en hoogte per pand.

python bouw/gemeentebron.py           eerst: luchtfoto's voor de kleur van het dak, en de grens
python bouw/bilthuizen.py haal        een kwartier; het resultaat staat in werk/ en niet in git
python bouw/bilthuizen.py             zet ze in public/data/bilt: de vorm, en waar je tegenaan loopt
python bouw/erven.py                  daarna: de straten en wat er staat, om de nieuwe muren heen
python bouw/biltwegen.py              en het verkeer

De steen, de kozijnen en de deuren zijn verzonnen; ze passen bij het bouwjaar en zijn in een rij gelijk.
"""

import gzip
import json
import sys
from concurrent.futures import ThreadPoolExecutor

import bilt
import biltstraat
import buiten
import cv2
import numpy as np
import omgeving
import shapely
import winkelstraat
from gemeentebron import MAP, OX, OY, gebied
from paden import SITE
from shapely.geometry import LineString, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import split
from shapely.strtree import STRtree
from uitbreiden import daken

NAAM = MAP / "panden3d.json.gz"
STAP = 256


def tegel(q):
    x, y = q
    f = MAP / f"pand3d_{x}_{y}.json.gz"
    if not f.exists():
        a, b = x + OX, y + OY
        for poging in range(4):
            try:
                L = daken([a, b, a + STAP, b + STAP], set())
                break
            except Exception as e:
                print("Poging", poging, q, e, flush=True)
                if poging == 3:
                    raise
        f.write_bytes(gzip.compress(json.dumps(L).encode(), 2, mtime=0))
        print(q, len(L), flush=True)
    return json.loads(gzip.decompress(f.read_bytes()))


def haal():
    land = gebied()
    x0, y0, x1, y1 = (int(v // STAP * STAP) for v in land.bounds)
    vak = [
        (x, y)
        for x in range(x0, x1 + 1, STAP)
        for y in range(y0, y1 + 1, STAP)
        if land.intersects(box(x, y, x + STAP, y + STAP))
    ]
    print(len(vak), "stukken", flush=True)
    with ThreadPoolExecutor(6) as pool:
        P = {p[0]: p[1:] for L in pool.map(tegel, vak) for p in L}
    NAAM.write_bytes(gzip.compress(json.dumps([P[k] for k in sorted(P)]).encode(), 6, mtime=0))
    print(len(P), "panden")


FIJN = 4  # vakjes per meter van de hoogtekaart
STATION = [(1354, -3122), (1410, -3102)]  # dat maakt eilandperron.js
WIT, GEEL, LICHT = (0.50, 0.485, 0.45), (0.30, 0.215, 0.125), (0.36, 0.33, 0.28)
ROOD, BRUIN, ORANJE, PAARS, ZWART = (
    (0.185, 0.092, 0.062),
    (0.15, 0.08, 0.058),
    (0.21, 0.135, 0.09),
    (0.135, 0.085, 0.066),
    (0.085, 0.066, 0.06),
)
# welke steen er in welke tijd veel gebruikt werd
STEEN = (
    (1945, (ROOD, BRUIN, PAARS, WIT), (0.35, 0.25, 0.15, 0.25)),
    (1970, (ROOD, BRUIN, GEEL, ORANJE), (0.35, 0.25, 0.25, 0.15)),
    (1990, (BRUIN, ORANJE, GEEL, LICHT, ROOD), (0.35, 0.25, 0.2, 0.1, 0.1)),
    (9999, (ROOD, ORANJE, GEEL, ZWART, WIT), (0.35, 0.2, 0.2, 0.1, 0.15)),
)


def frac(v):
    return v % 1


def zaden():
    """in de shader volgen het kozijn en de roedes uit het zaadje: welke zaadjes geven hetzelfde uiterlijk?"""
    uit = {}
    for z in range(256):
        v = z / 255
        t, oud = frac(v * 5.7), frac(v * 9.3) < 0.42
        luik = frac(v * 21) < 0.6 if oud and frac(v * 15.1) < 0.55 else None
        uit.setdefault((oud, luik, 0 if t < 0.55 else 1 if t < 0.75 else 2 if t < 0.88 else 3), []).append(z)
    return uit


class Eigen:
    """hoe een pand eruitziet en wat ervoor staat, voor buiten.huizen()"""

    def __init__(self, steen, zaad, dak, hoog, straat):
        self.steen, self.zaad, self.dak, self.hoog, self.straat = steen, zaad, dak, hoog, straat
        self.klein = steen is None
        self.al = set()

    def voet(self, a, b, m):
        """zo hoog staat er iets tegen deze muur aan"""
        return min(self.hoog(a + (b - a) * t + m * 0.35) for t in (0.08, 0.35, 0.65, 0.92))

    def deur(self, a, b, m):
        """-127 altijd een deur, 127 nooit: een voordeur naar de straat en een achterdeur aan de andere kant"""
        if self.steen is None or self.straat is None:
            return 0
        l = np.hypot(*(b - a)[:2])
        kant = m[:2] @ self.straat
        if l < 2.2 or abs(kant) < 0.75 or (kant > 0) in self.al:
            return 127
        self.al.add(kant > 0)
        return -127


class Hoogte:
    """de hoogte van alle daken in een vak, met een rand eromheen"""

    def __init__(self, x, y, panden):
        self.x, self.y = x - 20, y + 20
        n = (bilt.N + 40) * FIJN
        self.h = np.zeros((n, n), np.float32)
        for _, p in panden:
            for f in p[2]:
                V = np.reshape(f[0], (-1, 3)) / 100
                n_ = np.zeros(3)
                for a, b in zip(V, np.roll(V, -1, 0)):
                    n_ += np.cross(a - V[0], b - V[0])
                if n_[2] < 1e-3:
                    continue
                q = (V[:, :2] - (self.x, self.y)) * (FIJN, -FIJN) - 0.5
                i0, j0 = np.maximum(np.floor(q.min(0)).astype(int), 0)
                i1, j1 = np.minimum(np.ceil(q.max(0)).astype(int) + 1, n)
                if i1 <= i0 or j1 <= j0:
                    continue
                m = np.zeros((j1 - j0, i1 - i0), np.uint8)
                ringen = [(np.reshape(r, (-1, 3))[:, :2] / 100 - (self.x, self.y)) * (FIJN, -FIJN) - 0.5 for r in f]
                cv2.fillPoly(m, [np.round((r - (i0, j0)) * 16).astype(np.int32) for r in ringen], 1, cv2.LINE_8, 4)
                J, I = np.nonzero(m)
                X, Y = self.x + (I + i0 + 0.5) / FIJN, self.y - (J + j0 + 0.5) / FIJN
                Z = V[0][2] - ((X - V[0][0]) * n_[0] + (Y - V[0][1]) * n_[1]) / n_[2]
                Z = np.clip(Z, V[:, 2].min(), V[:, 2].max())
                self.h[J + j0, I + i0] = np.maximum(self.h[J + j0, I + i0], Z)

    def __call__(self, p):
        i, j = int((p[0] - self.x) * FIJN), int((self.y - p[1]) * FIJN)
        return float(self.h[j, i]) if 0 <= i < self.h.shape[1] and 0 <= j < self.h.shape[0] else 0.0


def lijst():
    """alle panden als [omtrek, [jaar, oppervlak, dakvlakken], hoogte]; die van de winkelstraten vooraan en onveranderd"""
    land = gebied()
    shapely.prepare(land)
    echt = [(g, p) for g, p in bilt.daken() if land.covers(g)]
    dek = shapely.union_all([g for g, _ in echt])
    shapely.prepare(dek)
    for p in json.loads(gzip.decompress(NAAM.read_bytes())):
        jaar, _, _, opp, F = p
        g = shapely.union_all([shapely.make_valid(Polygon(np.reshape(f[0], (-1, 3))[:, :2] / 100)) for f in F])
        if g.area < 6 or not land.covers(g) or g.intersection(dek).area > g.area * 0.1:
            continue
        if any(g.distance(shapely.Point(s)) < 2 for s in STATION):
            continue
        echt.append((g, [jaar, min(max(opp, g.area), 250), F]))
    print(len(echt), "panden", flush=True)
    return [(g, p, max(max(r[2::3]) for f in p[2] for r in f) / 100) for g, p in echt]


def rijen(P):
    """panden die aan elkaar vast zitten, uit hetzelfde jaar en even hoog, zijn een rij"""
    G = np.array([g for g, *_ in P])
    baas = list(range(len(P)))

    def van(i):
        while baas[i] != i:
            baas[i] = i = baas[baas[i]]
        return i

    for i, j in STRtree(G).query(G, "dwithin", 0.15).T:
        if i < j and P[i][1][0] == P[j][1][0] and abs(P[i][2] - P[j][2]) < 0.8:
            if 0.6 < G[i].area / G[j].area < 1.7:
                baas[van(i)] = van(j)
    return [van(i) for i in range(len(P))]


def straatkant(D, P):
    """per pand de richting naar de dichtstbijzijnde straat, of None"""
    L = [shapely.LineString(np.array(q[5]) / 100) for q in D["net"] if q[1] in ("RB", "NRB", "ERF")]
    boom = STRtree(L)
    uit = [None] * len(P)
    M = shapely.centroid([g for g, *_ in P])
    for i, j in boom.query_nearest(M, max_distance=70, all_matches=False).T:
        q = L[j].interpolate(L[j].project(M[i]))
        v = np.array([q.x - M[i].x, q.y - M[i].y])
        uit[i] = v / max(np.hypot(*v), 1e-6)
    return uit


def aankleden(P, D, rij):
    """steen, kozijnen en dak horen bij een rij; een schuurtje houdt zijn hout"""
    Z, straat = zaden(), straatkant(D, P)
    uit = []
    for i, (g, (jaar, opp, _), hoog) in enumerate(P):
        schuur = opp < 45 and hoog < 4.2
        rng = np.random.default_rng([311, rij[i]])
        _, kleuren, kans = next(q for q in STEEN if jaar < q[0])
        steen = np.array(kleuren[rng.choice(len(kleuren), p=kans)]) * rng.uniform(0.85, 1.12)
        oud = jaar < 1940 or jaar < 1955 and rng.random() < 0.5
        soort = [q for k, q in Z.items() if k[0] == oud]
        keus = soort[rng.choice(len(soort), p=np.array([len(q) for q in soort]) / sum(map(len, soort)))]
        zaad = keus[np.random.default_rng([312, i]).integers(len(keus))]
        uit.append([None if schuur else steen, zaad, None, straat[i]])
    return uit


def blokken(P, K, rij):
    """van ver is een rij huizen een blok met een zadeldak: per rij [pand voor buiten.huizen(), middelpunt]"""
    groep = {}
    for i, b in enumerate(rij):
        if K[i][0] is not None:
            groep.setdefault(b, []).append(i)
    uit = []
    for L in groep.values():
        g = shapely.union_all([P[i][0].buffer(0.3, join_style="mitre") for i in L])
        g = max(shapely.get_parts(g), key=lambda d: d.area).simplify(1.8)
        if g.geom_type != "Polygon" or g.area < 30:
            continue
        g = orient(Polygon(g.exterior))
        # hoe hoog zijn de nok en de goot, en is het dak plat?
        Z = np.concatenate([np.reshape(f[0], (-1, 3))[:, 2] for i in L for f in P[i][1][2]]) / 100
        nok, goot = np.percentile(Z, 92), np.percentile(Z, 35)
        q = np.array(g.minimum_rotated_rectangle.exterior.coords)
        d = np.diff(q, axis=0)
        l = np.hypot(*d.T)
        c, langs = (q[0] + q[2]) / 2, d[l.argmax()]
        dwars = np.array([-langs[1], langs[0]]) / l.max()
        schuin = nok - goot > 1.2 and 5 < l.min() < 18
        F = []
        for d in split(g, LineString([c - langs, c + langs])).geoms if schuin else [g]:
            if d.area < 1:
                continue
            p = np.array(orient(d).exterior.coords)[:-1]
            af = np.abs((p - c) @ dwars) / (l.min() / 2)
            z = goot + (nok - goot) * np.maximum(0, 1 - af) if schuin else np.full(len(p), nok)
            F.append([np.rint(np.column_stack([p, z]) * 100).astype(int).ravel().tolist()])
        steen, zaad, dak, _ = K[L[0]]
        uit.append([[P[L[0]][1][0], 100, F, Eigen(steen, zaad, dak, lambda p: 0, None)], c])
    return uit


def grond(vak, P):
    """waar je tegenaan loopt: de oude huizen eruit, de nieuwe erin. Een boom op de plek van een huis gaat weg"""
    x, y, u, v, b, h, *_ = vak
    naam = f"{SITE}/bilt/{x}_{y}.bin"
    data = biltstraat.grond(x, y)
    a = np.frombuffer(data, np.uint8, b * h).reshape(h, b).copy()
    west, noord = x + u, y - v
    a[(a >= bilt.HUIS) & (a < bilt.ASFALT)] = bilt.GRAS
    grens = a == 0
    for g, _, hoog in P:
        q = np.array(g.bounds)
        if q[2] < west or q[0] > west + b or q[3] < noord - h or q[1] > noord:
            continue
        for d in shapely.get_parts(g):
            if d.geom_type == "Polygon":
                r = [
                    np.floor((np.array(r.coords) - (west, noord)) * (1, -1)).astype(np.int32)
                    for r in (d.exterior, *d.interiors)
                ]
                cv2.fillPoly(a, r, int(bilt.HUIS + min(90, max(1, round(hoog)))))
    a[grens] = 0
    B = biltstraat.bomen(data[b * h :])
    j, i = (noord - B["y"] / 4).astype(int).clip(0, h - 1), (B["x"] / 4 - west).astype(int).clip(0, b - 1)
    blijft = ~((a[j, i] >= bilt.HUIS) & (a[j, i] < bilt.ASFALT))
    print("bomen", len(B), "weg", int((~blijft).sum()))
    with open(naam, "wb") as f:
        f.write(gzip.compress(a.tobytes() + B[blijft].tobytes(), 9, mtime=0))


def maak():
    D, _, _ = biltstraat.lees()
    P = lijst()
    rij = rijen(P)
    K = aankleden(P, D, rij)
    ver = blokken(P, K, rij)
    with open(f"{SITE}/bilt/land.json") as f:
        land = json.load(f)
    M = np.array([g.centroid.coords[0] for g, *_ in P])
    hoek = lambda a, b: (int(a // bilt.N * bilt.N), int(-(-b // bilt.N) * bilt.N))
    eigenaar = [hoek(a, b) for a, b in M]
    for vak in land["vakken"]:
        x, y = vak[:2]
        om = box(x - 20, y - bilt.N - 20, x + bilt.N + 20, y + 20)
        hoogte = Hoogte(x, y, [(g, p) for g, p, _ in P if om.intersects(g)])
        L = [i for i, k in enumerate(eigenaar) if k == (x, y)]
        buiten.zet(x - bilt.N // 2, y + bilt.N // 2)
        beeld = np.zeros((2 * bilt.N, 2 * bilt.N, 3), np.float32)
        foto = cv2.imread(str(MAP / f"{x}_{y}/Actueel_ortho25_0_0.jpg"))
        beeld[bilt.N // 2 : bilt.N * 3 // 2, bilt.N // 2 : bilt.N * 3 // 2] = omgeving.kleur(foto)
        V = buiten.huizen([[*P[i][1], Eigen(*K[i][:3], hoogte, K[i][3])] for i in L], beeld, [], [])
        if vak[7]:
            # de puien en het straatprofiel; wat er staat blijft zoals het was
            lijnen = [
                (q[0], g)
                for q, g in bilt.lokaal(x, y, "wegvakken")
                if q[0] in ("Hessenweg", "Julianalaan") and q[1] == "RB"
            ]
            nep = np.full((bilt.N, bilt.N), bilt.GRAS, np.uint8)
            winkelstraat.richt(
                V, x, y, [(P[i][0], P[i][1], min(90, round(P[i][2]))) for i in L], lijnen, nep, bytearray()
            )
        grof = buiten.huizen([p for p, c in ver if hoek(*c) == (x, y)], beeld, [], [])
        V |= {(buiten.GROF + a, b): q for (a, b), q in grof.items() if a < buiten.DETAIL}
        V = {k: q for k, q in V.items() if q[0]}
        buiten.schrijf(f"bilt/{x}_{y}_huizen.bin", V, klein=True)
        vak[6] = len(L)
        grond(vak, P)
    with open(f"{SITE}/bilt/land.json", "w") as f:
        f.write(json.dumps(land, separators=(",", ":")))


if __name__ == "__main__":
    haal() if "haal" in sys.argv else maak()
