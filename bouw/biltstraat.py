"""De straten van De Bilt en Bilthoven zoals ze in de open basiskaart (BGT) staan: bestrating, parkeervakken, lantaarns, borden,
bankjes en wat er verder langs de straat staat.

python bouw/biltstraat.py haal     haalt alles op naar bronnen/biltstraat.json.gz, vijf minuten
python bouw/erven.py               zet het in het spel, samen met de auto's bij de huizen

De twee winkelstraten (winkelstraat.py) en de tunnels onder het spoor (tunnels.py) blijven zoals ze zijn. Plek en bestrating zijn
echt. Welk bord er aan een paal hangt, welk speeltoestel er staat en welke auto ergens geparkeerd is, staat niet in de kaart.
"""

import functools
import gzip
import json
import math
import sys
from concurrent.futures import ThreadPoolExecutor

import buiten
import buitendingen
import cv2
import numpy as np
import parkeren
import shapely
from naamborden import BILT
from paden import BRON, SITE
from scipy.spatial import cKDTree
from wegsoort import GEWOON, LOS, PLUS, WEG

NAAM = BRON + "/biltstraat.json.gz"
SOORT = ("functie", "fysiek_voorkomen", "plus_fysiek_voorkomen", "relatieve_hoogteligging")
LAGEN = dict(
    wegdeel=SOORT,
    ondersteunendwegdeel=SOORT,
    onbegroeidterreindeel=(None, *SOORT[1:]),
    paal=("plus_type",),
    straatmeubilair=("plus_type",),
    bak=("plus_type",),
)
# een erf is de grond bij een huis: wat daar verhard is weet alleen de grovere kaart van bilt.py
FUNCTIE = ("erf", "terrein", "heuvel", "voet", "fiets", "rijbaan", "inrit", "parkeer")
LANGS = {
    "voetpad": "voet",
    "voetgangersgebied": "voet",
    "fietspad": "fiets",
    "ruiterpad": "voet",
    "inrit": "inrit",
    "parkeervlak": "parkeer",
    "verkeerseiland": "heuvel",
    "berm": "heuvel",
}
OVER = ("spoorbaan", "voetpad op trap", "transitie")
DING = {
    "bank": "bank",
    "picknicktafel": "bank",
    "fietsenrek": "fietsenrek",
    "abri": "abri",
    "speelvoorziening": "speel",
    "brievenbus": "brievenbus",
    "afvalbak": "bak",
}
TEGEL = 512
# zo staan ze in de bestanden van bilt.py, zie biltgrond.js
WATER, GRAS, BOS, STAM, HUIS, ASFALT, GRIJS, KLINKER, PAD, STOEP = 16, 48, 50, 52, 64, 160, 180, 200, 220, 240
KLEUR = dict(
    asfalt=ASFALT,
    beton=ASFALT,
    klinkers_grijs=GRIJS,
    klinkers_rood=KLINKER,
    asfalt_rood=KLINKER,
    tegels=STOEP,
    grind=PAD,
    aarde=PAD,
)


# in deze volgorde: wat er tussen twee soorten in ligt is dan nooit felrood
STEEN = {ASFALT: 0, PAD: 0, GRIJS: 85, STOEP: 170, KLINKER: 250}
FIJN = 4  # vakjes per meter voor de randen


def tint(f, k):
    """wat er op de kaart komt; van een erf weten we het niet"""
    return 0 if f == 0 else KLINKER if FUNCTIE[f] == "fiets" else KLEUR[WEG[k]]


def info():
    with open(f"{SITE}/bilt/land.json") as f:
        return json.load(f)["vakken"]


def grond(x, y):
    with open(f"{SITE}/bilt/{x}_{y}.bin", "rb") as f:
        return gzip.decompress(f.read())


def haal():
    from uitbreiden import BGT, OX, OY, RD, cm, laag, lees, urllib

    vakken = set()
    for x, y, u, v, b, h, *_ in info():
        for i in range((x + u) // TEGEL, (x + u + b - 1) // TEGEL + 1):
            for j in range((y - v - h) // TEGEL, (y - v - 1) // TEGEL + 1):
                vakken.add((i * TEGEL + OX, j * TEGEL + OY, (i + 1) * TEGEL + OX, (j + 1) * TEGEL + OY))
    vakken = sorted(vakken)

    def stuk(q):
        naam, vak = q
        for poging in range(4):
            try:
                return naam, laag(BGT, naam, LAGEN[naam], vak)
            except OSError:
                if poging == 3:
                    raise

    uit = {k: {} for k in LAGEN}
    with ThreadPoolExecutor(6) as pool:
        for n, L in pool.map(stuk, [(n, v) for n in LAGEN for v in vakken]):
            for q in L:
                uit[n][json.dumps(q)] = q
    U = "https://api.pdok.nl/rws/nationaal-wegenbestand-wegen/ogc/v1/collections/wegvakken/items?"
    net = {}
    for vak in vakken:
        vraag = {"f": "json", "limit": 1000, "crs": RD, "bbox-crs": RD, "bbox": ",".join(map(str, vak))}
        for f in lees(U + urllib.parse.urlencode(vraag)):
            p, g = f["properties"], f["geometry"]
            c = g["coordinates"][0] if g["type"] == "MultiLineString" else g["coordinates"]
            soort = "snelweg" if p["wegbehsrt"] == "R" else p["bst_code"]
            net[p["wvk_id"]] = [p["stt_naam"], soort, p["rijrichtng"], p["jte_id_beg"], p["jte_id_end"], cm(c)]
    D = {n: [L[k] for k in sorted(L)] for n, L in uit.items()}
    bewaar(D | {"net": [net[k] for k in sorted(net)]})


def midden(t, c):
    return c if t == "Point" else shapely.Polygon(c[0]).centroid.coords[0]


def bewaar(D):
    """alleen wat in dit land ligt, op een decimeter, zonder wat we niet gebruiken"""
    land = shapely.union_all([shapely.box(x + u, y - v - h, x + u + b, y - v) for x, y, u, v, b, h, *_ in info()])
    shapely.prepare(land)
    vlak = []
    for laag in ("onbegroeidterreindeel", "ondersteunendwegdeel", "wegdeel"):
        for (functie, soort, plus, hoog), t, c in D[laag]:
            if (hoog or 0) < 0 or functie in OVER or soort in ("transitie", "groenvoorziening"):
                continue
            f = (
                "erf"
                if soort == "erf"
                else LANGS.get(functie, "rijbaan") if laag != "onbegroeidterreindeel" else "terrein"
            )
            k = PLUS.get(plus) or GEWOON.get(soort, LOS)
            for p in [c] if t == "Polygon" else c:
                g = shapely.make_valid(shapely.Polygon(p[0], p[1:])).simplify(12)
                for g in shapely.get_parts(g):
                    if (
                        g.geom_type != "Polygon"
                        or g.area < 8000
                        or not land.intersects(shapely.box(*np.array(g.bounds) / 100))
                    ):
                        continue
                    ringen = [np.rint(np.array(r.coords)[:-1] / 10).astype(int) for r in [g.exterior, *g.interiors]]
                    vlak.append(
                        [hoog or 0, FUNCTIE.index(f), WEG.index(k)]
                        + [np.diff(r, axis=0, prepend=[[0, 0]]).ravel().tolist() for r in ringen]
                    )
    punt = [[q, *midden(t, c)] for (q,), t, c in D["paal"] if q in buitendingen.PAAL]
    punt += [[q, *midden(t, c)] for n in ("straatmeubilair", "bak") for (q,), t, c in D[n] if q in DING]
    punt = [[q, round(x), round(y)] for q, x, y in punt if land.contains(shapely.Point(x / 100, y / 100))]
    with open(NAAM, "wb") as f:
        b = json.dumps(dict(vlak=sorted(vlak), punt=sorted(punt), net=D["net"]), separators=(",", ":"))
        f.write(gzip.compress(b.encode(), 9, mtime=0))
    print(len(vlak), "vlakken", len(punt), "dingen", len(D["net"]), "stukken weg")


def lees():
    with gzip.open(NAAM, "rt", encoding="utf-8") as f:
        D = json.load(f)
    V = [(f, k, [np.cumsum(np.reshape(r, (-1, 2)), 0) / 10 for r in ringen]) for _, f, k, *ringen in D["vlak"]]
    return D, V, np.array([[*r[0].min(0), *r[0].max(0)] for _, _, r in V])


def vrijhouden():
    """hier verandert niets: de twee winkelstraten en de tunnels"""
    from gemeentebron import CENTRA

    L = [shapely.Point(c).buffer(160) for c in CENTRA]
    with open(f"{SITE}/tunnels.json") as f:
        for t in json.load(f):
            g = np.array([p[:2] for p in t["P"]], float)
            L.append(shapely.LineString(g * [1, -1]).buffer(30))
    return shapely.union_all(L)


@functools.cache
def spoor():
    """de sporen door Bilthoven, met vier meter ruimte: daar staat niets"""
    with open(f"{SITE}/spoorlijn.json") as f:
        S = json.load(f)
    L = [shapely.LineString(np.cumsum(np.reshape(r, (-1, 2)), 0) / 100) for r in S["sporen"] + S["los"]]
    g = shapely.union_all(L).buffer(4)
    shapely.prepare(g)
    return g


def bomen(data):
    return np.frombuffer(data, np.dtype([("x", "<i2"), ("y", "<i2"), ("r", "u1", 4)])).copy()


def randen(a, west, noord, dicht, plein, L, erbij=()):
    """Hoeveel van elk vakje bestraat is en waarmee: daarmee tekent bilt.js een rechte stoeprand.

    erbij = [soort, hoekpunten] van de paden uit bilttuin.py. Twee keer een byte per vakje: eerst 0 voor water, 128 voor land tot 255 voor straat, daarna de soort uit STEEN.
    """
    h, b = a.shape
    groot = lambda m: cv2.resize(m, (b * FIJN, h * FIJN), interpolation=cv2.INTER_NEAREST)
    punten = lambda r: np.round(((r - (west, noord)) * (FIJN, -FIJN) - 0.5) * 16).astype(np.int32)
    steen = np.full((h * FIJN, b * FIJN), 255, np.uint8)
    for f, k, ringen in L:
        cv2.fillPoly(steen, [punten(r) for r in ringen], 254 if f == 0 else STEEN[tint(f, k)], cv2.LINE_8, 4)
    tabel = np.full(256, 255, np.uint8)
    for k, n in STEEN.items():
        tabel[k] = tabel[k + 1] = n
    # op een erf telt alleen een plein: een vakje van de stoep ernaast mag de tuin niet in steken
    eigen = groot(tabel[a])
    steen[(steen == 254) & (groot(plein.astype(np.uint8)) == 0)] = 255
    m = (steen == 254) | (groot(((a == WATER) | dicht).astype(np.uint8)) > 0)
    steen[m] = eigen[m]
    # eerst alle paden samen, want ze mogen niet over de stoep heen
    tuin = np.full_like(steen, 255)
    for k, r in erbij:
        cv2.fillPoly(tuin, [punten(r)], STEEN[k], cv2.LINE_8, 4)
    m = (steen >= 254) & (groot((a == WATER).astype(np.uint8)) == 0)
    steen[m] = tuin[m]
    # bij de winkelstraten en de tunnels is er alleen een meter per vakje: daar wordt de trap een vloeiende lijn
    J, I = np.nonzero(dicht)
    if len(J):
        r = np.s_[max(0, J.min() - 4) * FIJN : (J.max() + 5) * FIJN, max(0, I.min() - 4) * FIJN : (I.max() + 5) * FIJN]
        hier = groot(dicht.astype(np.uint8))[r] > 0
        oud, beste, kies = steen[r].copy(), None, None
        for n in np.unique(oud):
            w = cv2.GaussianBlur((oud == n).astype(np.float32), (0, 0), 1.4 * FIJN)
            if beste is None:
                beste, kies = w, np.full(oud.shape, n, np.uint8)
            else:
                kies[w > beste] = n
                beste = np.maximum(beste, w)
        nat = groot((a == WATER).astype(np.uint8))[r] > 0
        steen[r][hier & ~nat] = kies[hier & ~nat]
    per = lambda m: m.reshape(h, FIJN, b, FIJN).sum((1, 3), dtype=np.float32)
    straat = per((steen < 254).astype(np.uint8))
    som = per(np.where(steen < 254, steen, 0))
    n = straat / FIJN**2
    dek = np.round(np.where(a == WATER, 0, 128 + 127 * n)).astype(np.uint8)
    # naast de straat telt de soort van de buren, anders krijgt elke rand een andere kleur
    doos = lambda q: cv2.boxFilter(q, -1, (3, 3), normalize=False)
    soort = np.where(straat > 0, som / np.maximum(straat, 1), doos(som) / np.maximum(doos(straat), 1))
    return np.stack([dek, np.round(soort / 5).astype(np.uint8) * 5])


def verf(a, west, noord, B, D):
    """Legt de bestrating in een vak van een meter per vakje. Geeft de functie per vakje, waar niets veranderde, de bomen die blijven
    staan en wat randen() nodig heeft."""
    _, V, om = D
    h, b = a.shape
    punten = lambda r: np.round(((r - (west, noord)) * (1, -1) - 0.5) * 16).astype(np.int32)
    dicht = cv2.fillPoly(
        np.zeros_like(a),
        [punten(np.array(g.exterior.coords)) for g in shapely.get_parts(vrijhouden())],
        1,
        cv2.LINE_8,
        4,
    )
    j, i = (noord - B["y"] / 4).astype(int), (B["x"] / 4 - west).astype(int)
    boom = np.zeros(a.shape, bool)
    boom[j.clip(0, h - 1), i.clip(0, b - 1)] = True
    oud = a.copy()
    # wat hier eerder is neergezet weer weg; een boom blijft
    vast = (a >= ASFALT) & (a % 2 == 1)
    a[vast] -= 1
    a[(a == STAM) & ~boom] = GRAS
    functie, nieuw = np.full(a.shape, -1, np.int8), np.zeros_like(a)
    L = [
        V[n]
        for n in np.flatnonzero((om[:, 0] < west + b) & (om[:, 2] > west) & (om[:, 1] < noord) & (om[:, 3] > noord - h))
    ]
    for f, k, ringen in L:
        m = [punten(r) for r in ringen]
        cv2.fillPoly(functie, m, f, cv2.LINE_8, 4)
        cv2.fillPoly(nieuw, m, tint(f, k), cv2.LINE_8, 4)
    grond = (a == GRAS) | (a == BOS) | (a == STAM) | (a >= ASFALT)
    # volgens de basiskaart ligt hier groen
    a[(a >= ASFALT) & (functie < 0)] = GRAS
    # op een erf telt de grovere kaart van bilt.py, maar alleen voor pleinen: smalle resten langs de stoep zijn meetverschil
    erf = ((a >= ASFALT) & (functie == 0)).astype(np.uint8)
    plein = cv2.morphologyEx(erf, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    a[(erf > 0) & (plein == 0)] = GRAS
    rijdt = np.isin(functie, [FUNCTIE.index(f) for f in ("fiets", "rijbaan", "inrit", "parkeer")])
    m = (nieuw > 0) & grond & (rijdt | ~boom)
    a[m] = nieuw[m]
    a[dicht > 0] = oud[dicht > 0]
    functie[dicht > 0] = -1
    weg = (rijdt & (dicht == 0))[j.clip(0, h - 1), i.clip(0, b - 1)]
    return functie, dicht > 0, B[~weg], (dicht > 0, plein > 0, L)


class Straat(buitendingen.Dingen):
    """lantaarns, borden en paaltjes met de regels van het land rond Maartensdijk"""

    def __init__(self, D, vak, *a):
        ruim = shapely.box(*vak).buffer(200)
        net = [q for q in D["net"] if ruim.intersects(shapely.LineString(np.array(q[5]) / 100))]
        ding = [
            [buitendingen.PAAL[s], x, y]
            for s, x, y in D["punt"]
            if s in buitendingen.PAAL and vak[0] <= x / 100 < vak[2] and vak[1] <= y / 100 < vak[3]
        ]
        ver = (9e5, 9e5, 9e5 + 1, 9e5 + 1)
        super().__init__(dict(net=net, ding=ding), *a[:2], 1, vak[0], vak[3], ver, buiten.FOUT, a[2])


def zet(a, west, noord, functie, dicht, B, D, namen):
    """wat er op straat staat: per soort een lijst [x, y in dm, richting in 256sten, uitvoering]"""
    h, b = a.shape
    rijdt = np.isin(functie, [FUNCTIE.index(f) for f in ("fiets", "rijbaan", "parkeer")]).astype(np.uint8)
    huis = ((a >= HUIS) & (a < ASFALT)).astype(np.uint8)
    vak = (west, noord - h, west + b, noord)
    cel = lambda x, y: (min(h - 1, int(noord - y)), min(b - 1, int(x - west)))
    # afgerond op een decimeter, want zo komt het in het bestand
    af = lambda x, y: cel(round(x * 10) / 10, round(y * 10) / 10)
    op = lambda c: a[c] and not dicht[c] and a[c] != WATER and not huis[c]
    mag = (
        lambda x, y: vak[0] + 0.1 < x < vak[2] - 0.1
        and vak[1] + 0.1 < y < vak[3] - 0.1
        and op(cel(x, y))
        and op(af(x, y))
    )
    s = Straat(D[0], vak, rijdt, huis, (a == WATER).astype(np.uint8))
    uit = {n: [q for q in getattr(s, n) if mag(*q[:2])] for n in ("lamp", "bord", "paaltje")}
    # het nummer van een straatnaam telt in namen, die hier wordt aangevuld; zie naamborden.bilt()
    teksten = s.namen.dorp + s.namen.erbij
    for x, y, ro, k in s.namen.naam:
        if mag(x, y):
            uit.setdefault("naambord", []).append((x, y, ro, BILT + namen.setdefault(teksten[k], len(namen))))
    _, nr = cv2.distanceTransformWithLabels(
        (functie != FUNCTIE.index("rijbaan")).astype(np.uint8), cv2.DIST_L2, 5, labelType=1
    )
    plek = np.zeros((nr.max() + 1, 2))
    J, I = np.nonzero(functie == FUNCTIE.index("rijbaan"))
    plek[nr[J, I]] = np.stack([west + I + 0.5, noord - J - 0.5], 1)
    for q, x, y in D[0]["punt"]:
        x, y = x / 100, y / 100
        if q not in DING or not mag(x, y) or functie[cel(x, y)] in (FUNCTIE.index("rijbaan"), FUNCTIE.index("parkeer")):
            continue
        r = np.random.default_rng(abs(int(x * 10) * 7919 + int(y * 10)))
        naar = plek[nr[cel(x, y)]] - (x, y)
        n = DING[q]
        ro = r.uniform(0, 6.28) if n == "speel" else math.atan2(naar[1], naar[0])
        uit.setdefault(n, []).append((x, y, ro, int(r.integers(0, 4)) if n == "speel" else 0))
    staat = [q[:2] for L in uit.values() for q in L] + np.stack([B["x"] / 4, B["y"] / 4], 1).tolist()
    boom = cKDTree(np.array(staat).reshape(-1, 2)) if staat else None
    vlakken = [
        shapely.Polygon(r[0], r[1:])
        for (f, _, r), o in zip(D[1], D[2])
        if FUNCTIE[f] == "parkeer" and o[0] < vak[2] and o[2] > vak[0] and o[1] < vak[3] and o[3] > vak[1]
    ]
    bezet = lambda x, y: not mag(x, y) or boom is not None and boom.query((x, y))[0] < 1.3
    uit["auto"] = parkeren.autos([shapely.make_valid(v) for v in vlakken], bezet)
    rond = lambda q: [round(q[0] * 10), round(q[1] * 10), round(q[2] / math.pi * 128) % 256, int(q[3])]
    uit = {n: [rond(q) for q in L] for n, L in uit.items()}
    for n in ("lamp", "bord", "naambord", "bank", "abri", "speel", "fietsenrek", "bak"):
        for q in uit.get(n, ()):
            dik(a, [cel(q[0] / 10, q[1] / 10)])
    return uit


def dik(a, cellen):
    """hier loop je tegenaan, maar de grond blijft te zien zoals hij is"""
    for c in cellen:
        if a[c] >= ASFALT:
            a[c] |= 1
        elif a[c] in (GRAS, BOS):
            a[c] = STAM


def kaart(vakken):
    """de kaart van het menu opnieuw inkleuren; vakken = {(x, y): (links, boven, vakje)}"""
    N = 2048
    kleur = np.zeros((256, 3), np.uint8)
    for n, rgb in [
        (GRAS, (211, 231, 206)),
        (BOS, (157, 198, 150)),
        (STAM, (137, 178, 132)),
        (WATER, (154, 200, 232)),
        (ASFALT, (255, 255, 255)),
        (GRIJS, (255, 255, 255)),
        (KLINKER, (255, 241, 222)),
        (PAD, (245, 238, 222)),
        (STOEP, (239, 235, 227)),
    ]:
        kleur[n] = kleur[n + 1] = rgb[::-1]
    kleur[HUIS:ASFALT] = (129, 133, 203)
    plaat = np.zeros((5 * N // 2, 3 * N // 2, 4), np.uint8)
    for (x, y), (u, v, a) in vakken.items():
        heel = np.zeros((N, N), np.uint8)
        heel[v : v + a.shape[0], u : u + a.shape[1]] = a
        k = np.dstack([kleur[heel], (heel > 0).astype(np.uint8) * 255])
        i, j = (x + N) // 2, (N - y) // 2
        plaat[j : j + N // 2, i : i + N // 2] = cv2.resize(k, (N // 2, N // 2), interpolation=cv2.INTER_AREA)
    # de sporen erop, zoals in spoorlijn.py
    with open(f"{SITE}/spoorlijn.json") as f:
        sporen = json.load(f)
    oud = plaat.copy()
    for l in sporen["sporen"] + sporen["los"]:
        P = (np.cumsum(np.reshape(l, (-1, 2)), 0) / 100 + [N, 0]) * [1, -1] + [0, N]
        cv2.polylines(plaat, [np.round(P / 2 * 16).astype(np.int32)], False, (106, 108, 110, 255), 1, cv2.LINE_AA, 4)
    plaat[oud[:, :, 3] == 0] = oud[oud[:, :, 3] == 0]
    cv2.imwrite(f"{SITE}/bilt/kaart.webp", plaat, [cv2.IMWRITE_WEBP_QUALITY, 78])


if __name__ == "__main__" and sys.argv[1:] == ["haal"]:
    haal()
