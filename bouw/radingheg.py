"""Heggen in de tuinen van Hollandsche Rading, van de luchtfoto: bronnen/radingheg.json.

python bouw/radingheg.py     een minuut; daarna python bouw/erven.py

Hollandsche Rading ligt in het land van buiten.py en noord.py. Daar komen de heggen alleen van de kaart, en die kent er bijna geen.
Dit zoekt ze met de regels van kerntuin.py, zoals in Westbroek en Groenekan. De foto (Beeldmateriaal Nederland, CC BY 4.0) komt
niet in de repo.
"""

import json
from concurrent.futures import ThreadPoolExecutor

import cv2
import erfland
import grondkaart
import kernbron
import kernland
import kerntuin
import numpy as np
import shapely
from paden import BRON
from wegsoort import TERREIN

NAAM = BRON + "/radingheg.json"
WEST, NOORD, STUK = -2324, 2424, 512
VELD = [0] + [TERREIN[k] for k in ("loofbos", "naaldbos", "heide", "bouwland")]
BIJ = 24  # zover van een huis hoort het nog bij de tuin, in meters
SCHEEF = 11  # graden: een heg staat recht op het huis
OPEN = 0.33  # zo licht is een gazon of terras op de foto; onder bomen is het donkerder


def echt(q, v, richting, foto):
    """onder de bomen ziet de foto overal donkere strepen: een heg staat recht en heeft aan een kant open grond"""
    a, b = (np.array([(x - v.west) * 2, (v.noord - y) * 2]) for x, y in (q[:2], q[2:4]))
    d = b - a
    l = np.hypot(*d)
    m = ((a + b) / 2).astype(int).clip(0, len(foto) - 1)
    hoek = np.degrees(np.arctan2(-d[1], d[0]) - richting[m[1] // 8, m[0] // 8]) % 90
    if min(hoek, 90 - hoek) > SCHEEF or l < 8:
        return False
    w = np.array([d[1], -d[0]]) / l
    P = a + d * np.linspace(0.08, 0.92, 12)[:, None]
    kant = []
    for s in (-1, 1):
        Q = np.concatenate([P + w * s * k for k in (4, 6, 8)]).round().astype(int).clip(0, len(foto) - 1)
        kant.append((foto[Q[:, 1], Q[:, 0]].mean(1) > OPEN * 255).mean())
    return max(kant) > 0.6


class Vak(kernland.Vak):
    """een stuk van het oude land, met wat kerntuin.py ervan wil weten"""

    def __init__(self, g):
        self.west, self.noord = g.west, g.noord
        n = g.vast.shape[0] // 2
        self.mid = np.array([self.west + n / 2, self.noord - n / 2])
        self.weg2, self.water2, self.huis2 = ((g.soort == k).astype(np.uint8) for k in (1, 2, 3))
        xy, P = kernland.panden()
        self.pand = [P[k] for k in np.flatnonzero((abs(xy - self.mid) < n / 2 + 40).all(1))]


def maak():
    plaats = kernbron.rading()
    shapely.prepare(plaats)
    uit = []

    def een(a):
        i, j = a
        west, noord = WEST + i * STUK, NOORD - j * STUK
        if not plaats.intersects(shapely.box(west, noord - STUK, west + STUK, noord)):
            return []
        g = grondkaart.oud(west, noord, STUK)
        v = Vak(g)
        if not v.pand:
            return []
        foto = erfland.tegel("kleur", "rading", WEST, NOORD, i, j)
        foto = cv2.resize(foto[..., ::-1] * 255, (STUK * 2,) * 2, interpolation=cv2.INTER_AREA)
        ver = cv2.distanceTransform(1 - v.huis2, cv2.DIST_L2, 5)
        erf = ((ver < BIJ * 2) & ~np.isin(g.terrein, VELD)).astype(np.uint8)
        kernland.B = STUK  # voor richting()
        richting, glad = v.richting(), cv2.blur(foto, (3, 3))
        L = kerntuin.heggen(v, erf, richting, grondkaart.heggen(), g.terrein, foto)
        return [q for q in L if echt(q, v, richting, glad)]

    with ThreadPoolExecutor(4) as T:
        list(
            T.map(
                lambda a: erfland.tegel("kleur", "rading", WEST, NOORD, *a),
                [(i, j) for i in range(5) for j in range(3)],
            )
        )
    for i in range(5):
        for j in range(3):
            uit += een((i, j))
    uit = [q for q in uit if plaats.contains(shapely.Point((q[0] + q[2]) / 2, (q[1] + q[3]) / 2))]
    # x en y in decimeters, hoogte en dikte in centimeters, zoals in buiten_ding.json
    uit = sorted([round(v * s) for v, s in zip(q, (10, 10, 10, 10, 100, 100))] for q in uit)
    with open(NAAM, "w") as f:
        f.write(json.dumps(uit, separators=(",", ":")))
    print("heggen", len(uit), "samen", round(sum(np.hypot(q[2] - q[0], q[3] - q[1]) for q in uit) / 10), "m")


if __name__ == "__main__":
    maak()
