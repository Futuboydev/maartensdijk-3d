"""Struiken uit de weg. Op de luchtfoto steekt een struik vaak over het tuinpad of de stoep. Liep je daar, dan liep je er dwars
doorheen, en bij de deur zag je soms alleen blad. Hier schuift zo'n struik eerst een stukje de tuin in. Past hij dan nog niet, dan
wordt hij kleiner, en wie midden op de stenen blijft staan gaat weg."""

import numpy as np
import shapely

HARD = (1, 2, 3, 4, 5, 7)  # weg, parkeervak, stoep, fietspad, plein en inrit; nummers uit CODE in bodem.py
HALF = 0.5  # een struik is ongeveer zo breed als hij hoog is
MARGE = 0.12  # een paar blaadjes over de rand mag
SCHUIF = 0.8  # verder gaat hij niet van zijn gemeten plek
LAAGST = 0.3


def snoei(struiken, vast, is_hard, paden, vrij):
    """geeft de nieuwe lijst en de telling; vast = plekken (x, y) die blijven, zoals de plantenbakken voor een winkel"""
    A = np.array([o[:4] for o in struiken], float)
    hoek = np.linspace(0, 2 * np.pi, 16, endpoint=False)
    c, s = np.cos(hoek), np.sin(hoek)
    boom = shapely.STRtree(paden)

    def raak(x, y):
        p = boom.query(shapely.points(x, y), predicate="within")
        q = is_hard(x, y).copy()
        q[np.unique(p[0])] = True
        return q

    def ruimte(x, y, tot):
        """hoe ver het is tot de eerste steen, hooguit tot"""
        uit = np.where(raak(x, y), 0.0, tot)
        for r in np.arange(0.1, tot.max() + 0.1, 0.1):
            k = np.flatnonzero((uit >= tot) & (r <= tot + 0.1))
            if not len(k):
                break
            m = raak(np.ravel(x[k, None] + r * c), np.ravel(y[k, None] + r * s)).reshape(len(k), -1).any(1)
            uit[k[m]] = r - 0.1
        return uit

    wil = np.maximum(A[:, 3] * HALF - MARGE, 0.05)
    blijft = np.array([(round(x, 2), round(y, 2)) in vast for x, y in A[:, :2]])
    nu = ruimte(A[:, 0], A[:, 1], wil)
    mis = np.flatnonzero((nu < wil - 0.05) & ~blijft)
    uit = list(struiken)
    tel = {"opzij": 0, "kleiner": 0, "weg": 0}
    # alle plekken in de buurt tegelijk nakijken
    R = np.repeat(np.arange(0.2, SCHUIF + 0.01, 0.2), len(c))
    DX, DY = R * np.tile(c, len(R) // len(c)), R * np.tile(s, len(R) // len(s))
    X, Y = A[mis, 0, None] + DX, A[mis, 1, None] + DY
    V = ruimte(X.ravel(), Y.ravel(), np.repeat(wil[mis], len(R))).reshape(X.shape)
    for j, i in enumerate(mis):
        x, y, ro, h, *rest = struiken[i]
        beste, plek = nu[i], (x, y)
        # liefst dichtbij: elke decimeter schuiven moet meer dan een halve decimeter ruimte opleveren
        for k in np.argsort(-(V[j] - 0.5 * R)):
            if V[j][k] - 0.5 * R[k] <= beste:
                break
            if vrij(X[j][k], Y[j][k], 0.15):
                beste, plek = V[j][k], (X[j][k], Y[j][k])
                break
        mag = (beste + MARGE) / HALF
        if beste <= 0 or mag < LAAGST:
            uit[i] = None
            tel["weg"] += 1
            continue
        tel["opzij"] += plek != (x, y)
        tel["kleiner"] += mag < h - 0.05
        uit[i] = (*plek, ro, min(h, mag), *rest)
    return [o for o in uit if o], tel
