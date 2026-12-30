"""De naad tussen het land van kernland.py en het land dat er al lag, van buiten.py en noord.py.

De luchtfoto's zijn van een ander jaar. Een weiland dat over de naad doorloopt, heeft dan aan twee kanten een ander groen.
Langs de naad meten we per plek het verschil. Dat loopt het weiland in tot aan een sloot of een weg, en wordt over een paar
honderd meter kleiner tot er niets van over is. Aan het oude land verandert niets.
"""

import functools
import os

import cv2
import numpy as np
import omgeving
import scipy.sparse as sp
from paden import SITE
from scipy import ndimage
from scipy.sparse.linalg import splu

# foto, west, noord, breedte in meters, en of de schaduw er al in zit
OUD = (("omg_binnen.webp", -2324, 1770, 4096, False), ("noord.webp", -1250, 5826, 4096, True))
STAP = 2  # meter tussen twee punten van het net
VER = 260  # zo ver van de naad is er niets meer van over
LENGTE = 110  # en na zoveel meter nog ruim een derde
VAK = 9  # over zo veel meter vergelijken we de kleur
MEEST = 0.9  # groter verschil (log) is geen gras


@functools.cache
def foto(naam):
    im = cv2.imread(os.path.join(SITE, naam), cv2.IMREAD_UNCHANGED)[..., 2::-1]
    return omgeving.lin(im.astype(np.float32) / 255).astype(np.float32)


def oud(west, noord, maat):
    """welk deel van dit vierkant bij het oude land hoort: 0 is niets, anders het nummer in OUD plus een"""
    m = np.zeros((maat, maat), np.uint8)
    for k, (_, w, n, b, _) in enumerate(OUD, 1):
        a, c = max(0, w - west), max(0, noord - n)
        d, e = min(maat, w + b - west), min(maat, noord - n + b)
        if a < d and c < e:
            m[c:e, a:d] = k
    return m


def oude_kleur(west, noord, maat, m):
    c = np.zeros((maat, maat, 3), np.float32)
    for k, (naam, w, n, b, _) in enumerate(OUD, 1):
        if (m == k).any():
            f = foto(naam)
            s = f.shape[0] / b
            M = np.float32([[s, 0, (west - w) * s + s / 2 - 0.5], [0, s, (n - noord) * s + s / 2 - 0.5]])
            q = cv2.warpAffine(
                f, M, (maat, maat), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE
            )
            c[m == k] = q[m == k]
    return c


def spiegel(beelden, m):
    """vult de foto's binnen het oude land met het spiegelbeeld van wat ernaast ligt: dan houdt niets op bij de naad"""
    if not m.any() or m.all():
        return beelden
    n = m.shape[0]
    j, i = ndimage.distance_transform_edt(m > 0, return_distances=False, return_indices=True)
    y, x = np.mgrid[:n, :n]
    a, b = (2 * j - y).clip(0, n - 1), (2 * i - x).clip(0, n - 1)
    fout = m[a, b] > 0
    a[fout], b[fout] = j[fout], i[fout]
    uit = []
    for im in beelden:
        leeg = (m > 0) & (im.max(2) == 0)
        im = im.copy()
        im[leeg] = im[a[leeg], b[leeg]]
        uit.append(im)
    return uit


def groen(c):
    """hoe groen een kleur is, net als in de shader van omgeving.js"""
    t = np.clip((c[..., 1] - np.maximum(c[..., 0], c[..., 2])) / np.maximum(c[..., 1], 1e-4) / 0.25, 0, 1)
    return t * t * (3 - 2 * t)


def gelijk(c, zon, m, west, noord, dicht):
    """c = de kleur per meter zonder schaduw, zon = hoeveel licht er valt, dicht = per meter waar een sloot of weg ligt"""
    if not m.any() or m.all():
        return c
    maat = c.shape[0]
    o = oude_kleur(west, noord, maat, m)
    metzon = np.isin(m, [k for k, q in enumerate(OUD, 1) if q[4]])
    # het licht aan de overkant van de naad telt mee als dat in de oude foto zit
    j, i = ndimage.distance_transform_edt(m == 0, return_distances=False, return_indices=True)
    eigen = c * np.where(metzon[j, i], zon, 1)[..., None]
    veeg = lambda q: cv2.blur(q, (VAK, VAK))
    g = groen(c)
    wn, wo = np.float32(g * (m == 0) * (dicht == 0)), np.float32(groen(o) * (m > 0))
    vn, vo = veeg(wn), veeg(wo)
    kn, ko = (veeg(q * w[..., None]) / np.maximum(v, 1e-4)[..., None] for q, w, v in ((eigen, wn, vn), (o, wo, vo)))
    doel = np.log(np.maximum(ko, 1e-3) / np.maximum(kn, 1e-3))
    goed = (np.minimum(vn, vo) > 0.12) & (abs(doel).max(2) < MEEST)

    # het net: punten om de twee meter buiten het oude land
    n = maat // STAP
    klein = lambda q, f: f(q.reshape(n, STAP, n, STAP, *q.shape[2:]), (1, 3))
    ver = ndimage.distance_transform_edt(m == 0)
    ver = klein(ver, np.max)
    doet = (klein(m, np.max) == 0) & (ver < VER)
    muur = klein(dicht, np.max) > 0
    nr = np.full((n, n), -1)
    nr[doet] = np.arange(doet.sum())
    # aan de naad trekt het net naar het gemeten verschil
    bron = (ver <= STAP * 1.5) & klein(goed, np.any) & doet & ~muur
    w = klein(goed.astype(np.float32), np.sum)
    d = klein(doel * goed[..., None], np.sum) / np.maximum(w, 1)[..., None]
    vast = np.where(bron, 6.0, 0) + np.where(ver > VER - 3 * STAP, 4.0, 0) + (STAP / LENGTE) ** 2
    recht = np.where(bron[..., None], 6.0 * d, 0)
    rij, kol, val = [], [], []
    diag = vast.astype(float)
    for a, b in ((np.s_[:, :-1], np.s_[:, 1:]), (np.s_[:-1], np.s_[1:])):
        k = doet[a] & doet[b]
        h = np.where(muur[a] | muur[b], 0.002, 1.0)
        diag[a] += h * k
        diag[b] += h * k
        rij += [nr[a][k], nr[b][k]]
        kol += [nr[b][k], nr[a][k]]
        val += [-h[k], -h[k]]
    rij.append(nr[doet])
    kol.append(nr[doet])
    val.append(diag[doet])
    A = sp.csc_matrix((np.concatenate(val), (np.concatenate(rij), np.concatenate(kol))), shape=(doet.sum(),) * 2)
    f = np.zeros((n, n, 3), np.float32)
    f[doet] = splu(A).solve(recht[doet].astype(float))
    # binnen het oude land loopt het door, anders vervaagt het vlak voor de naad
    j, i = ndimage.distance_transform_edt(klein(m, np.max) > 0, return_distances=False, return_indices=True)
    f = cv2.resize(f[j, i], (maat, maat), interpolation=cv2.INTER_LINEAR)
    return c * np.exp(f * g[..., None])
