"""Heggen in de tuinen van Westbroek, Groenekan en Egelshoek, afgelezen van de luchtfoto.

De kaart kent alleen een paar grote heggen. Op de voorjaarsfoto zie je er veel meer: een rechte, smalle, donkere streep langs de
stoep of tussen twee tuinen. Schaduw is ook donker, maar op die foto blauw, en telt niet mee. Dit bestand zoekt die strepen op
elk erf en maakt er geknipte heggen van. Op een oprit, een pad, water of een huis komt niets.
"""

import math

import cv2
import kernbron
import kernfoto
import numpy as np
from shapely.geometry import MultiPoint, Point
from shapely.strtree import STRtree
from wegsoort import TERREIN

LANG, BREED, NAAST = (
    6.0,
    1.0,
    2.2,
)  # meter: hier wordt over gemiddeld, zo breed is een heg, en zover ernaast is het lichter
HOEKEN = 24
DREMPEL = 0.30
HARD = [TERREIN[k] for k in ("tegels", "klinkers_rood", "klinkers_grijs", "grind", "asfalt", "beton", "zand")]
DIK = 0.65


def _balk(hoek, lang, breed, opzij):
    """een gewogen streep van lang bij breed meter onder deze hoek, met twee beeldpunten per meter"""
    n = 2 * int(lang + abs(opzij) + breed) + 1
    y, x = np.mgrid[0:n, 0:n] - n // 2
    a = (x * math.cos(hoek) - y * math.sin(hoek)) / 2
    b = (x * math.sin(hoek) + y * math.cos(hoek)) / 2 - opzij
    m = np.clip(lang / 2 - abs(a) + 0.5, 0, 1) * np.clip((breed / 2 - abs(b)) * 2 + 0.5, 0, 1)
    return (m / m.sum()).astype(np.float32)


def strepen(v, foto=None):
    """per halve meter hoe duidelijk er een smalle donkere streep loopt, en in welke richting"""
    if foto is None:
        foto = kernfoto.beeld("lente", v.west, v.noord, v.weg2.shape[0] // 2, 2)
    foto = foto.astype(np.float32) / 255
    b, g, r = (foto[..., k] for k in range(3))
    licht = foto.mean(2)
    donker = np.clip((0.44 - licht) / 0.12, 0, 1) * np.clip((g - b + 0.045) / 0.05, 0, 1)
    donker[(r > g + 0.03) | (licht < 0.02)] = 0
    beste, hoek = np.zeros_like(licht), np.zeros(licht.shape, np.uint8)
    for i in range(HOEKEN):
        a = math.pi * i / HOEKEN
        hart = cv2.filter2D(donker, -1, _balk(a, LANG, BREED, 0))
        kant = [cv2.filter2D(donker, -1, _balk(a, LANG, BREED, s * NAAST)) for s in (-1, 1)]
        q = hart - np.maximum(*kant)
        m = q > beste
        beste[m], hoek[m] = q[m], i
    return beste, hoek


def hoort(l, scheef, straat):
    """een korte streep is alleen een heg als hij recht voor het huis langs de straat staat, anders is het een struik of schaduw"""
    return l > 10 or l > 5.5 and scheef < 14 or l > 3.2 and scheef < 11 and straat


def tuin(terrein, a, b):
    """ligt er langs de lijn van a naar b aan een van beide kanten gras of een border; midden op een plein staat geen heg"""
    d = (b - a) / max(np.hypot(*(b - a)), 1e-6)
    w = np.array([d[1], -d[0]])
    P = a + (b - a) * np.linspace(0.05, 0.95, 12)[:, None]
    n = len(terrein)
    for s in (-1, 1):
        Q = np.concatenate([P + w * s * k for k in (2.4, 3.6)]).round().astype(int).clip(0, n - 1)
        if (~np.isin(terrein[Q[:, 1], Q[:, 0]], HARD)).mean() > 0.55:
            return True
    return False


def bij_stal(v):
    """geeft een functie die zegt of een plek (x, y) bij een grote stal of loods hoort en niet bij een woonhuis: de donkere strepen
    daar zijn kuilvoer en betonranden"""
    L = {True: [], False: []}
    for jaar, _, opp, F in v.pand:
        if opp > 45:
            punten = np.concatenate([np.reshape(r, (-1, 3))[:, :2] for f in F for r in f]) / 100
            L[opp > 300 and jaar > 1955].append(MultiPoint(punten).convex_hull)
    stal, huis = STRtree(L[True]), STRtree(L[False])

    def zeg(x, y):
        p = Point(x, y)
        return len(stal.query(p, "dwithin", 50)) > 0 and not len(huis.query(p, "dwithin", 12))

    return zeg


def heggen(v, erf, richting, al, terrein, foto=None):
    """[x0, y0, x1, y1, hoogte, dikte] in meters

    v = een vak uit kernland.py, erf = per halve meter waar een erf ligt, richting = per vier meter hoe het huis ernaast staat,
    al = heggen die er al staan, terrein = per halve meter wat er ligt, met de nummers uit wegsoort.py,
    foto = de voorjaarsfoto van dit vak als die niet in werk/kernen zit"""
    sterk, hoek = strepen(v, foto)
    hoek = hoek.astype(int)
    vrij = cv2.dilate(erf, np.ones((3, 3), np.uint8)) > 0
    vrij &= (
        cv2.dilate(v.huis2, np.ones((3, 3), np.uint8)) | v.weg2 | cv2.dilate(v.water2, np.ones((3, 3), np.uint8))
    ) == 0
    bezet = np.zeros(sterk.shape, np.uint8)
    for x0, y0, x1, y1, *_ in al:
        cv2.line(bezet, *[(round((x - v.west) * 2), round((v.noord - y) * 2)) for x, y in ((x0, y0), (x1, y1))], 1, 5)
    sterk = np.where(vrij, sterk, 0)
    uit, stal = [], bij_stal(v)
    J, I = np.nonzero(sterk > DREMPEL + 0.08)
    n = len(sterk)
    for q in np.argsort(-sterk[J, I], kind="stable"):
        j, i = int(J[q]), int(I[q])
        if bezet[j, i]:
            continue
        a = math.pi * hoek[j, i] / HOEKEN
        d = np.array([math.cos(a), -math.sin(a)])  # beeldpunten: rechts, omlaag
        w = np.array([d[1], -d[0]])
        einden = []
        for s in (1, -1):
            # de streep volgen zolang hij duidelijk is; hij mag een beetje opzij schuiven
            p, laatste, mis = np.array([i, j], float), np.array([i, j], float), 0
            while mis < 3:
                p = p + d * s
                kies = [k for k in (p, p - w / 2, p + w / 2) if 1 <= min(k) and max(k) < n - 1]
                if not kies:
                    break
                plek = [(int(k[1] + 0.5), int(k[0] + 0.5)) for k in kies]
                k = max(range(len(kies)), key=lambda m: sterk[plek[m]])
                if bezet[plek[k]] or not vrij[plek[k]]:
                    break
                draai = (hoek[plek[k]] - hoek[j, i]) % HOEKEN
                if sterk[plek[k]] > DREMPEL * 0.75 and min(draai, HOEKEN - draai) <= 2:
                    p, laatste, mis = kies[k], kies[k], 0
                else:
                    mis += 1
            einden.append(laatste)
        a_, b_ = einden[1], einden[0]
        l = np.hypot(*(b_ - a_)) / 2
        m = (a_ + b_) / 2
        x, y = int(m[0]), int(m[1])
        straat = v.weg2[max(0, y - 5) : y + 6, max(0, x - 5) : x + 6].any()
        e = b_ - a_
        scheef = math.degrees(math.atan2(-e[1], e[0]) - richting[y // 8, x // 8]) % 90
        if not hoort(l, min(scheef, 90 - scheef), straat):
            continue
        cv2.line(bezet, tuple(np.round(a_).astype(int).tolist()), tuple(np.round(b_).astype(int).tolist()), 1, 5)
        P = [(v.west + (k[0] + 0.5) / 2, v.noord - (k[1] + 0.5) / 2) for k in (a_, b_)]
        if not tuin(terrein, a_, b_) or stal(*np.mean(P, 0)):
            continue
        rng = np.random.default_rng(int(abs(P[0][0] * 13.7 + P[0][1] * 71.3) * 10) % 2**31)
        # langs de straat een lage heg, tussen twee tuinen vaker een hoge
        uit.append((*P[0], *P[1], float(rng.choice((0.8, 0.95, 1.1, 1.3) if straat else (1.2, 1.6, 1.8))), DIK))
    return uit
