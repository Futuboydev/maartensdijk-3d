"""De spoorlijn van Utrecht naar Den Dolder, voor zover hij door de gemeente De Bilt loopt.

python bouw/spoorlijn.py     maakt public/data/spoorlijn.json en maakt public/data/bilt/ vrij voor het spoor

De ligging van elk spoor komt van ProRail (service.pdok.nl, spooras, CC BY 4.0). In Nederland rijdt een trein rechts: het
noordelijke spoor gaat naar het westen, het zuidelijke naar het oosten.
sporen: per spoor [x, y, dx, dy, ...] in cm, in de rijrichting. los: sporen waar geen trein rijdt.
Draai dit opnieuw na bilt.py: die weet niet van de rails.
"""

import gzip
import json
import os
import urllib.request
from pathlib import Path

import cv2
import numpy as np
import shapely
from shapely.geometry import LineString

from paden import SITE, WERK

OX, OY = 141150, 463360
BRON = (
    "https://service.pdok.nl/prorail/spoorwegen/wfs/v1_0?service=WFS&version=2.0.0&request=GetFeature"
    "&typeNames=spoorwegen:spooras&outputFormat=application/json&srsName=EPSG:28992&bbox=138000,458000,146000,462000"
)
# van west naar oost aan elkaar, zoals de treinen erover rijden
NOORD = ["1007L", "1003AV", "72V", "72L"]
ZUID = ["1005R", "1003BL", "1001AV", "73AV", "73AR"]
LOS = [("1005L", -1850), ("73BV", -2700)]  # het eerste kruist daar de andere twee
WEST, OOST = -2700, 3330  # tot net voorbij de gemeentegrens, daar verdwijnt een trein tussen de bomen
MAAT, GRAS, STAM, HUIS, ASFALT = 2048, 48, 52, 64, 160
VRIJ = 3.4  # zoveel meter uit het hart van een spoor staat geen stam


def bron():
    naam = Path(WERK, "prorail", "spooras.json")
    if not naam.exists():
        naam.parent.mkdir(parents=True, exist_ok=True)
        naam.write_bytes(urllib.request.urlopen(BRON, timeout=60).read())
    uit = {}
    for q in json.loads(naam.read_text())["features"]:
        p = q["properties"]
        if p["levenscyclusStatus"] == "Bestaand":
            P = np.array(q["geometry"]["coordinates"])[:, :2] - [OX, OY]
            uit[p["naam"]] = P if P[0, 0] < P[-1, 0] else P[::-1]
    return uit


def lijn(S, namen, west=WEST):
    """stukken achter elkaar, tussen west en OOST; wissels liggen soms een paar meter over elkaar heen"""
    P = np.zeros((0, 2))
    for n in namen:
        Q = S[n]
        if len(P):
            Q = Q[Q[:, 0] > P[-1, 0] + 2]
        P = np.vstack([P, Q])
    l = LineString(P)
    stap = np.array([l.interpolate(s).coords[0] for s in np.arange(0, l.length, 4)])
    stap = stap[(stap[:, 0] > west) & (stap[:, 0] < OOST)]
    # een wissel wordt een vloeiende boog
    for _ in range(12):
        stap[1:-1] = (stap[:-2] + 2 * stap[1:-1] + stap[2:]) / 4
    return LineString(stap).simplify(0.03)


def inpakken(l, om=False):
    P = np.array(l.coords)[:: -1 if om else 1]
    k = np.round(P * 100).astype(int)
    return np.vstack([k[:1], np.diff(k, axis=0)]).ravel().tolist()


def ruim(lijnen):
    """geen bomen op het spoor"""
    for x, y, u, v, w, h, *_ in json.loads(Path(SITE, "bilt", "land.json").read_text())["vakken"]:
        naam = Path(SITE, "bilt", f"{x}_{y}.bin")
        ruw = gzip.decompress(naam.read_bytes())
        a = np.frombuffer(ruw[: w * h], np.uint8).reshape(h, w).copy()
        B = np.frombuffer(
            ruw[w * h :], [("x", "<i2"), ("y", "<i2"), ("h", "u1"), ("s", "u1"), ("r", "u1"), ("t", "u1")]
        )
        ver = np.min([shapely.distance(l, shapely.points(B["x"] / 4, B["y"] / 4)) for l in lijnen], axis=0)
        weg = ver < VRIJ + B["r"] / 40
        if not weg.any():
            continue
        i = np.floor(B["x"][weg] / 4 - x).astype(int) - u
        j = np.floor(y - B["y"][weg] / 4).astype(int) - v
        assert (a[j, i] == STAM).all()
        a[j, i] = GRAS
        naam.write_bytes(gzip.compress(a.tobytes() + B[~weg].tobytes(), 7, mtime=0))
        print("vak", x, y, "bomen weg", int(weg.sum()), "van", len(B))


def pand(x, y):
    """haalt het pand op deze plek weg: het oude dak van het station, waar nu eilandperron.js het echte tekent"""
    west, noord = x // MAAT * MAAT, -(-y // MAAT) * MAAT
    (q,) = [q for q in json.loads(Path(SITE, "bilt", "land.json").read_text())["vakken"] if q[:2] == [west, noord]]
    _, _, u, v, w, h, *_ = q
    naam = Path(SITE, "bilt", f"{west}_{noord}.bin")
    ruw = gzip.decompress(naam.read_bytes())
    a = np.frombuffer(ruw[: w * h], np.uint8).reshape(h, w).copy()
    _, nr = cv2.connectedComponents(((a >= HUIS) & (a < ASFALT)).astype(np.uint8))
    hier = nr[noord - y - v, x - west - u]
    if not hier:
        return
    a[nr == hier] = GRAS
    naam.write_bytes(gzip.compress(a.tobytes() + ruw[w * h :], 7, mtime=0))
    # een muur ligt soms net buiten zijn cellen
    dicht = cv2.dilate((nr == hier).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    naam = Path(SITE, "bilt", f"{west}_{noord}_huizen.bin")
    ruw = gzip.decompress(naam.read_bytes())
    n = int.from_bytes(ruw[:4], "little")
    kop = np.frombuffer(ruw, "<u4", 4 * n, 4).reshape(n, 4)
    P = np.frombuffer(ruw, np.uint8, 24 * kop[:, 2].sum(), 4 + 16 * n).reshape(-1, 24)
    I = np.frombuffer(ruw, "<u2", kop[:, 3].sum(), 4 + 16 * n + P.size)
    plek = P[:, :6].copy().view("<i2") / 15.9
    i = np.clip(np.floor(plek[:, 0] + MAAT / 2).astype(int) - u, 0, w - 1)
    j = np.clip(np.floor(plek[:, 2] + MAAT / 2).astype(int) - v, 0, h - 1)
    weg = dicht[j, i]
    delen, pv, pi, p0, i0 = [], b"", b"", 0, 0
    for a_, b_, nv, ni in kop.tolist():
        D = I[i0 : i0 + ni].reshape(-1, 3)
        houd = ~weg[p0 : p0 + nv]
        D = D[houd[D].all(1)]
        nieuw = np.cumsum(houd) - 1
        delen += [a_, b_, int(houd.sum()), D.size]
        pv += P[p0 : p0 + nv][houd].tobytes()
        pi += nieuw[D].astype("<u2").tobytes()
        p0, i0 = p0 + nv, i0 + ni
    naam.write_bytes(gzip.compress(ruw[:4] + np.array(delen, "<u4").tobytes() + pv + pi, 9, mtime=0))
    print("pand weg bij", x, y, int((nr == hier).sum()), "m2,", int(weg.sum()), "punten")


def kaart(lijnen):
    """de sporen op de kaart, in dezelfde kleur als in de andere dorpen"""
    naam = str(Path(SITE, "bilt", "kaart.webp"))
    K = cv2.imread(naam, cv2.IMREAD_UNCHANGED)
    oud = K.copy()
    for l in lijnen:
        P = (np.array(l.coords) + [MAAT, 0]) * [1, -1] + [0, MAAT]
        cv2.polylines(K, [np.round(P / 2 * 16).astype(np.int32)], False, (106, 108, 110, 255), 1, cv2.LINE_AA, 4)
    # buiten de gemeente ligt er geen kaart
    K[oud[:, :, 3] == 0] = oud[oud[:, :, 3] == 0]
    # elke keer opslaan kost scherpte: alleen als ze er nog niet op staan
    p = lijnen[0].interpolate(0.5, normalized=True)
    i, j = int((p.x + MAAT) / 2), int((MAAT - p.y) / 2)
    if oud[j - 2 : j + 3, i - 2 : i + 3, :3].max(2).min() > 150:
        cv2.imwrite(naam, K, [cv2.IMWRITE_WEBP_QUALITY, 82])
        print("kaart", os.path.getsize(naam), "bytes")


if __name__ == "__main__":
    S = bron()
    noord, zuid = [lijn(S, n) for n in (NOORD, ZUID)]
    los = [lijn(S, [n], west) for n, west in LOS]
    uit = dict(sporen=[inpakken(noord, True), inpakken(zuid)], los=[inpakken(l) for l in los])
    naam = Path(SITE, "spoorlijn.json")
    naam.write_text(json.dumps(uit, separators=(",", ":")) + "\n")
    print("sporen", [round(l.length) for l in (noord, zuid, *los)], "m", os.path.getsize(naam), "bytes")
    ruim([noord, zuid, *los])
    pand(1354, -3122)
    kaart([noord, zuid, *los])
