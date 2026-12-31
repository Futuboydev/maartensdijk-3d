"""Leest terug wat er op de grond ligt uit de gebouwde bestanden in public/data, voor scripts die er later iets bij zetten.

Zo hoeft het land zelf niet opnieuw gebouwd te worden, en klopt het met wat het spel gebruikt. Alles met twee vakjes per meter.
"""

import functools
import gzip
import json
import struct
from dataclasses import dataclass

import numpy as np
import shapely
from paden import SITE

GRAS, WEG, WATER, HUIS = range(4)
OUD = {"buiten": (-2324, 1770), "noord": (-1250, 5826)}  # west en noord
MAAT, NAAD = 4096, 1730  # vanaf NAAD meter noord geldt het land van noord.py


@dataclass
class Grond:
    west: int
    noord: int
    vast: np.ndarray  # staat er iets waar je tegenaan loopt
    soort: np.ndarray  # GRAS, WEG, WATER of HUIS
    terrein: np.ndarray  # wat er naast de weg ligt, met de nummers van TERREIN uit wegsoort.py


def pak(naam):
    with open(f"{SITE}/{naam}", "rb") as f:
        return gzip.decompress(f.read())


def bewaar(naam, data):
    with open(f"{SITE}/{naam}", "wb") as f:
        f.write(gzip.compress(data, 9, mtime=0))


def dubbel(a):
    return a.repeat(2, 0).repeat(2, 1)


def soorten(b, n):
    q = np.frombuffer(b, np.uint8).reshape(n, n // 4)
    return np.stack([q >> s & 3 for s in (0, 2, 4, 6)], -1).reshape(n, n)


def bits(b, n):
    return np.unpackbits(np.frombuffer(b, np.uint8).reshape(n * 2, n // 4), axis=1, bitorder="little")


@functools.cache
def heel(naam):
    """een heel land van buiten.py of noord.py"""
    b, n = pak(naam + "_grond.bin"), MAAT
    stof = np.frombuffer(pak(naam + "_soort.bin"), np.uint8)[: n * n].reshape(n, n) >> 4
    return bits(b[: n * n // 2], n), soorten(b[n * n // 2 :], n), stof


def oud(west, noord, maat):
    """een vierkant uit het oude land; wat er niet in ligt is vast"""
    n = maat * 2
    g = Grond(west, noord, np.ones((n, n), np.uint8), np.zeros((n, n), np.uint8), np.zeros((n, n), np.uint8))
    for naam, (w, h) in OUD.items():
        # rijen en kolommen in meters die in dit land vallen, en aan de goede kant van de naad
        onder, boven = (h - MAAT, NAAD) if naam == "buiten" else (NAAD, h)
        x0, x1 = max(west, w), min(west + maat, w + MAAT)
        y0, y1 = max(noord - maat, onder), min(noord, boven)
        if x0 >= x1 or y0 >= y1:
            continue
        uit = np.s_[(noord - y1) * 2 : (noord - y0) * 2, (x0 - west) * 2 : (x1 - west) * 2]
        uit_ = np.s_[h - y1 : h - y0, x0 - w : x1 - w]
        vast, soort, stof = heel(naam)
        g.vast[uit] = vast[(h - y1) * 2 : (h - y0) * 2, (x0 - w) * 2 : (x1 - w) * 2]
        g.soort[uit], g.terrein[uit] = dubbel(soort[uit_]), dubbel(stof[uit_])
    return g


def leg_terug(g, plaats):
    """waar je tegenaan loopt terug in de bestanden van het oude land, alleen binnen plaats"""
    n = len(g.vast)
    x, y = g.west + (np.arange(n) + 0.5) / 2, g.noord - (np.arange(n) + 0.5) / 2
    m = shapely.contains_xy(plaats, *np.meshgrid(x, y))
    for naam, (w, h) in OUD.items():
        b = pak(naam + "_grond.bin")
        vast = bits(b[: MAAT * MAAT // 2], MAAT).copy()
        J, I = np.nonzero(m)
        i, j = I + (g.west - w) * 2, J + (h - g.noord) * 2
        k = (i >= 0) & (j >= 0) & (i < MAAT * 2) & (j < MAAT * 2)
        vast[j[k], i[k]] = g.vast[J[k], I[k]]
        bewaar(naam + "_grond.bin", np.packbits(vast, axis=1, bitorder="little").tobytes() + b[MAAT * MAAT // 2 :])


def heggen():
    """alle heggen van de kaart in het oude land, in meters: [x0, y0, x1, y1, hoogte, dikte]"""
    uit = []
    for naam in OUD:
        with open(f"{SITE}/{naam}_ding.json") as f:
            uit += (np.reshape(json.load(f)["heg"], (-1, 6)) / (10, 10, 10, 10, 100, 100)).tolist()
    return uit


class Kernvak:
    """een vak van kernland.py: kern/l_<i>_<j>.bin"""

    def __init__(self, i, j, west, noord, maat):
        self.naam, self.maat = f"kern/l_{i}_{j}.bin", maat
        self.b, n = pak(self.naam), maat
        (pm,) = struct.unpack_from("<I", self.b)
        o = 20 + n * n // 2
        vast = bits(self.b[20:o], n)
        soort = soorten(self.b[o : o + n * n // 4], n)
        o += n * n // 4 + (n // 4) ** 2
        stof = np.frombuffer(self.b, np.uint8, (n * pm) ** 2, o).reshape(n * pm, n * pm) >> 4
        self.g = Grond(west, noord, vast, dubbel(soort), stof if pm == 2 else dubbel(stof))

    def schrijf(self):
        """alleen waar je tegenaan loopt is veranderd"""
        n = self.maat
        v = np.packbits(self.g.vast, axis=1, bitorder="little").tobytes()
        bewaar(self.naam, self.b[:20] + v + self.b[20 + n * n // 2 :])
