"""De Bilt en Bilthoven. Eerst python bouw/gemeentebron.py, dan python bouw/bilt.py.

Een vak beslaat 2048 m. Dezelfde uitsnede levert de kaart, botsingen en ondergrond.
Het terrein is één byte per meter, nul buiten de woonplaatsen. In de winkelstraten
gebruiken we 3D BAG. Elders krijgen TOP10NL-contouren een geschatte kap en hoogte;
bilthuizen.py zet daar de echte panden voor in de plaats.
"""

import gzip
import json
import struct
from pathlib import Path

import cv2
import numpy as np
import shapely
from shapely import Polygon, LineString
from shapely.geometry.polygon import orient
from shapely.ops import split

import buiten
import omgeving
import winkelstraat
from paden import SITE
from gemeentebron import MAP, CENTRA, MAAT, OX, OY, bron, gebied, vakken

UIT = Path(SITE, "bilt")
WATER, GRAS, BOS, STAM, HUIS, ASFALT, KLINKER, STOEP = 16, 48, 50, 52, 64, 160, 200, 240
N = MAAT


def delen(g, soort):
    if g.geom_type == soort:
        if not g.is_empty:
            yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from delen(p, soort)


def lokaal(x, y, laag):
    for p, g in bron(x, y, laag):
        a = shapely.transform(shapely.geometry.shape(g), lambda v: v - [OX, OY])
        if not a.is_valid:
            a = shapely.make_valid(a)
        yield p, a


def kap(g, hoog):
    """Snij een zadeldak over de lange as. Brede panden houden een plat dak."""
    g = g.simplify(0.55)
    q = np.array(g.minimum_rotated_rectangle.exterior.coords)
    d = np.diff(q, axis=0)
    l = np.linalg.norm(d, axis=1)
    aslijn = d[l.argmax()]
    dwars = np.array([-aslijn[1], aslijn[0]]) / l.max()
    c = (q[0] + q[2]) / 2
    h = 19 if hoog else 3 if g.area < 45 else 8.6 if g.area > 900 else 5.7
    schuin = not hoog and 45 <= g.area < 900 and 5 < l.min() < 18
    stukken = split(g, LineString([c - aslijn, c + aslijn])).geoms if schuin else [g]
    vlakken = []
    for stuk in stukken:
        if stuk.area < 0.1:
            continue
        stuk = orient(stuk)
        vlak = []
        for r in [stuk.exterior, *stuk.interiors]:
            p = np.array(r.coords)[:-1]
            z = np.full(len(p), h, dtype=float)
            if schuin:
                z += np.maximum(0, l.min() * 0.5 - np.abs((p - c) @ dwars)) * 0.56
            vlak.append(np.rint(np.column_stack([p, z]) * 100).astype(int).ravel().tolist())
        vlakken.append(vlak)
    return [1975, min(g.area, 250), vlakken]


def daken():
    for x, _ in CENTRA:
        for jaar, opp, F in json.loads(gzip.decompress((MAP / f"daken_{x}.gz").read_bytes())):
            vorm = shapely.union_all([shapely.make_valid(Polygon(np.reshape(f[0], (-1, 3))[:, :2] / 100)) for f in F])
            if vorm.area > 3:
                yield vorm, [jaar, min(opp, 250), F]


def bouw(land):
    """Een pand over een tegelnaad heeft één eigenaar, de muren tellen aan beide kanten."""
    lijst = {vak: [] for vak in vakken()}
    echt = list(daken())
    dek = shapely.union_all([v for v, _ in echt])

    def voeg(g, p):
        c = g.centroid
        k = (int(c.x // N * N), int(-(-c.y // N) * N))
        if k not in lijst:
            return
        h = round(max(max(r[2::3]) for f in p[2] for r in f) / 100)
        lijst[k].append((g, p, min(90, h)))

    for g, p in echt:
        if land.covers(g):
            voeg(g, p)
    for x, y in lijst:
        for (_, klasse, _), a in lokaal(x, y, "gebouw_vlak"):
            for g in delen(a, "Polygon"):
                c = g.centroid
                if not (x <= c.x < x + N and y - N < c.y <= y and g.area > 9 and land.covers(g)):
                    continue
                if g.intersects(dek) and g.intersection(dek).area > g.area * 0.1:
                    continue
                voeg(g, kap(g, klasse == "hoogbouw"))
    return lijst


def vak(x, y, land, lijst, wegen):
    def punten(r):
        return np.floor((np.array(r.coords)[:, :2] - [x, y]) * [1, -1]).astype(np.int32)

    def verf(g, n):
        for v in delen(g, "Polygon"):
            cv2.fillPoly(a, [punten(r) for r in [v.exterior, *v.interiors]], n)

    def lijn(g, n, b):
        for v in delen(g, "LineString"):
            cv2.polylines(a, [punten(v)], False, n, b)

    a = np.full((N, N), GRAS, np.uint8)
    for (soort,), g in lokaal(x, y, "terrein_vlak"):
        if (soort or "").startswith("bos"):
            verf(g, BOS)
    for (soort, b), g in lokaal(x, y, "waterdeel_lijn"):
        if soort == "waterloop":
            lijn(g, WATER, 3 if b and b.startswith("3") else 1)
    for _, g in lokaal(x, y, "waterdeel_vlak"):
        verf(g, WATER)
    # Onder het spoor ontbreekt het wegdek op maaiveldniveau. Laat de weg in
    # de vlakke spelwereld over dezelfde as doorlopen als in het NWB.
    onder_spoor = {"Leyenseweg": (551, -3472), "Soestdijkseweg Noord": (1242, -3172)}
    straten = []
    for (naam, soort, _), g in lokaal(x, y, "wegvakken"):
        if soort != "RB":
            continue
        if naam in onder_spoor:
            lijn(g.intersection(shapely.Point(*onder_spoor[naam]).buffer(24)), ASFALT, 6)
        if naam in ("Hessenweg", "Julianalaan"):
            lijn(g, STOEP, 16)
            straten.append((naam, g))
        if naam and naam not in buiten.FOUT:
            for v in delen(g.intersection(land), "LineString"):
                p = np.rint(np.array(v.simplify(0.4).coords)[:, :2] * 10).astype(int)
                if v.length > 2:
                    wegen.add((naam, tuple(np.diff(p, axis=0, prepend=[[0, 0]]).ravel().tolist())))
    for (dek, soort, gebruik), g in lokaal(x, y, "wegdeel_vlak"):
        if dek == "onverhard":
            continue
        verf(g, STOEP if gebruik == "voetgangers" else KLINKER if gebruik == "fietsers, bromfietsers" else ASFALT)
    for naam, g in straten:
        lijn(g, KLINKER if naam == "Julianalaan" else ASFALT, 6)
    for (i, j), L in lijst.items():
        if abs(i - x) > N or abs(j - y) > N:
            continue
        for g, _, h in L:
            if i == x and j == y or g.intersects(shapely.box(x, y - N, x + N, y)):
                verf(g, HUIS + h)
    # Test de middelpunten tegen de echte grens. Zo blijven ook inkepingen en gaten dicht.
    stuk = land.intersection(shapely.box(x, y - N, x + N, y))
    shapely.prepare(stuk)
    a[~shapely.contains_xy(stuk, x + np.arange(N) + 0.5, (y - np.arange(N) - 0.5)[:, None])] = 0
    foto = cv2.imread(str(MAP / f"{x}_{y}/Actueel_ortho25_0_0.jpg"))
    kroon, _ = omgeving.bomen(foto)
    vrij = cv2.erode(((a == GRAS) | (a == BOS)).astype(np.uint8), np.ones((4, 4), np.uint8))
    rng = np.random.default_rng(311)
    bomen = bytearray()
    for j in range(0, N - 9, 9):
        for i in range(0, N - 9, 9):
            u, v = i + int(rng.integers(1, 8)), j + int(rng.integers(1, 8))
            if not vrij[v, u] or not (kroon[v, u] or a[v, u] == BOS):
                continue
            bos = a[v, u] == BOS
            a[v, u] = STAM
            bomen += struct.pack(
                "<hhBBBB",
                4 * (x + u) + 2,
                4 * (y - v) - 2,
                rng.integers(110, 194) if bos else rng.integers(75, 148),
                rng.choice([2, 2, 3]) if bos else 1,
                rng.integers(55, 102),
                rng.integers(256),
            )
    kleur = np.zeros((256, 4), np.uint8)
    for n, rgb in [
        (GRAS, (211, 231, 206)),
        (BOS, (157, 198, 150)),
        (STAM, (137, 178, 132)),
        (WATER, (154, 200, 232)),
        (ASFALT, (255, 255, 255)),
        (KLINKER, (255, 241, 222)),
        (STOEP, (239, 235, 227)),
    ]:
        kleur[n] = [*rgb[::-1], 255]
    kleur[HUIS:ASFALT] = [129, 133, 203, 255]
    kaart = cv2.resize(kleur[a], (N // 2, N // 2), interpolation=cv2.INTER_AREA)
    return a, bomen, kaart, foto, straten


def maak():
    UIT.mkdir(exist_ok=True)
    land = gebied()
    shapely.prepare(land)
    lijst = bouw(land)
    wegen = set()
    info = []
    kaart = np.zeros((5 * N // 2, 3 * N // 2, 4), np.uint8)
    for (x, y), p in lijst.items():
        print("vak", x, y, len(p), flush=True)
        a, bomen, k, foto, straten = vak(x, y, land, lijst, wegen)
        i, j = (x + N) // 2, (N - y) // 2
        kaart[j : j + N // 2, i : i + N // 2] = k
        u, v, w, h = cv2.boundingRect(a)
        naam = f"{x}_{y}"
        extra = None
        if p:
            buiten.zet(x - N // 2, y + N // 2)
            beeld = np.zeros((2 * N, 2 * N, 3), np.float32)
            beeld[N // 2 : N * 3 // 2, N // 2 : N * 3 // 2] = omgeving.kleur(foto)
            huizen = buiten.huizen([q for _, q, _ in p], beeld, [], [])
            extra = winkelstraat.richt(huizen, x, y, p, straten, a, bomen)
            buiten.schrijf(f"bilt/{naam}_huizen.bin", huizen)
        inhoud = a[v : v + h, u : u + w].tobytes() + bomen
        (UIT / f"{naam}.bin").write_bytes(gzip.compress(inhoud, 7, mtime=0))
        info.append([x, y, u, v, w, h, len(p), extra])
    namen = sorted(set(n for n, _ in wegen))
    net = [[namen.index(n) + 1, 0, 31, -2 * i - 1, -2 * i - 2, d, 2, True] for i, (n, d) in enumerate(sorted(wegen))]
    (UIT / "land.json").write_text(json.dumps(dict(vakken=info, namen=namen, wegen=net), separators=(",", ":")))
    cv2.imwrite(str(UIT / "kaart.webp"), kaart, [cv2.IMWRITE_WEBP_QUALITY, 78])
    print(len(namen), "namen", sum(len(p) for p in lijst.values()), "panden")


if __name__ == "__main__":
    maak()
