"""De luchtfoto van de drie dorpen uit kernbron.py, voor de kleur van daken, tuinen en land.

De foto zelf zit niet in de repo (te groot). Hij komt uit de open luchtfoto van PDOK (Beeldmateriaal Nederland, CC BY 4.0,
https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0) en staat in werk/kernen, in vakken van 512 meter:
  lente*.bak   laag Actueel_orthoHR, voorjaar 2026, een halve meter per beeldpunt
  zomer*.bak   laag Actueel_ortho25, een meter per beeldpunt
  soort.bak    wat er op elke halve meter ligt, zie kernland.py
Een .bak begint met de lengte van een lijst (4 bytes), dan de lijst [naam, aantal bytes] als JSON en dan alle vakken achter
elkaar. De naam is west_zuid van het vak, in meters vanaf het nulpunt van het dorp.
"""

import functools
import glob
import gzip
import json
import os
import struct

import cv2
import numpy as np
from paden import WERK

MAP = os.path.join(WERK, "kernen")
VAK = 512


@functools.cache
def bak(naam):
    uit = {}
    for f in sorted(glob.glob(os.path.join(MAP, naam + "*.bak"))):
        with open(f, "rb") as h:
            b = h.read()
        p = 4 + struct.unpack("<I", b[:4])[0]
        for k, l in json.loads(b[4:p]):
            uit[tuple(map(int, k.split("_")))] = b[p : p + l]
            p += l
    return uit


@functools.lru_cache(400)
def vak(naam, x, y):
    """het vak met deze hoek (west, zuid) als BGR, of None"""
    b = bak(naam).get((x, y))
    return None if b is None else cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)


def beeld(naam, west, noord, maat, fijn):
    """een vierkant van maat meter met linksboven west, noord, met fijn beeldpunten per meter; wat er niet is blijft nul"""
    n = round(maat * fijn)
    uit = np.zeros((n, n, 3), np.uint8)
    hoek = min(bak(naam))
    x0 = hoek[0] + int(np.floor((west - hoek[0]) / VAK)) * VAK
    y0 = hoek[1] + int(np.floor((noord - maat - hoek[1]) / VAK)) * VAK
    s = round(VAK * fijn)
    for y in range(y0, int(noord), VAK):
        for x in range(x0, int(west + maat), VAK):
            b = vak(naam, x, y)
            if b is None:
                continue
            if b.shape[0] != s:
                b = cv2.resize(b, (s, s), interpolation=cv2.INTER_AREA if b.shape[0] > s else cv2.INTER_CUBIC)
            i, j = round((x - west) * fijn), round((noord - y - VAK) * fijn)
            a, c, d, e = max(0, i), max(0, j), min(n, i + s), min(n, j + s)
            if a < d and c < e:
                uit[c:e, a:d] = b[c - j : e - j, a - i : d - i]
    return uit


def kleur(x, y, naam="lente"):
    """kleur (0..1, rood groen blauw) op punten; 0.4 waar geen foto is"""
    x, y = np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(y, float))
    uit = np.full((len(x), 3), 0.4)
    hoek = min(bak(naam))
    i = (hoek[0] + np.floor((x - hoek[0]) / VAK) * VAK).astype(int)
    j = (hoek[1] + np.floor((y - hoek[1]) / VAK) * VAK).astype(int)
    for a, b in set(zip(i.tolist(), j.tolist())):
        im = vak(naam, a, b)
        if im is None:
            continue
        k = (i == a) & (j == b)
        f = im.shape[0] / VAK
        u = np.clip((x[k] - a) * f, 0, im.shape[1] - 1).astype(int)
        v = np.clip((b + VAK - y[k]) * f, 0, im.shape[0] - 1).astype(int)
        uit[k] = im[v, u, ::-1] / 255.0
    return uit


def soort(west, noord, maat):
    """wat er op elke halve meter ligt, met de nummers van TERREIN in wegsoort.py; 0 waar de foto het niet zegt"""
    n = maat * 2
    uit = np.zeros((n, n), np.uint8)
    hoek, s = min(bak("soort")), VAK * 2
    x0 = hoek[0] + (west - hoek[0]) // VAK * VAK
    y0 = hoek[1] + (noord - maat - hoek[1]) // VAK * VAK
    for y in range(y0, noord, VAK):
        for x in range(x0, west + maat, VAK):
            b = bak("soort").get((x, y))
            if b is None:
                continue
            q = np.frombuffer(gzip.decompress(b), np.uint8)
            b = np.empty(q.size * 2, np.uint8)
            b[::2], b[1::2] = q & 15, q >> 4
            b = b.reshape(s, s)
            i, j = (x - west) * 2, (noord - y - VAK) * 2
            a, c, d, e = max(0, i), max(0, j), min(n, i + s), min(n, j + s)
            if a < d and c < e:
                uit[c:e, a:d] = b[c - j : e - j, a - i : d - i]
    return uit
