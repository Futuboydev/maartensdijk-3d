"""Vormen voor een los gebouw buiten het dorp: muren met echte gaten, ramen, luiken, lijsten, zuilen en daken.

landhuis.py gebruikt dit. Alles gaat in het stelsel van het gebouw: u loopt langs de voorgevel naar rechts, v van de weg af en z
omhoog, in meters. Het resultaat is een blok in hetzelfde formaat als het dorp (bak.py), dus de site tekent het met hetzelfde
materiaal. Aan het eind rekent licht() per hoekpunt uit hoeveel hemel er te zien is: onder een afdak en in een hoek is het donkerder.
"""

import gzip
import json
import math
import os
import tempfile

import numpy as np
import shapely
from bak import Bak, earcut
from basis import LAAGPLEK, LI, RAAM
from shapely.geometry import Polygon, box

Bak.PLEK = LAAGPLEK
BK = Bak()
VAK = 1.1  # een muur wordt in vakken van deze maat geknipt, dan kan het licht verlopen
GLAS = 84  # kale ruit: de enige die de shader niet naar voren haalt, dus er kan een echt kozijn voor staan (wereld.js)
BRANDT = (6.375, 6.375)  # de grootste maat die past: in src/wereld.js het teken dat er achter deze ruit licht brandt


def maal(stof, f):
    """dezelfde stof, lichter of donkerder"""
    return stof[0], tuple(np.array(stof[1]) * f)


class Huis:
    def __init__(s, nr, midden, langs):
        s.k = (90, nr)
        s.o, u = np.array(midden, float), np.array(langs, float)
        s.u = u / np.hypot(*u)
        s.v = np.array([-s.u[1], s.u[0]])
        BK.C[s.k] = tuple(s.o)

    def wereld(s, P):
        P = np.atleast_2d(np.array(P, float))
        return np.column_stack([s.o + P[:, :1] * s.u + P[:, 1:2] * s.v, P[:, 2]])

    def richting(s, N):
        N = np.atleast_2d(np.array(N, float))
        return np.column_stack([N[:, :1] * s.u + N[:, 1:2] * s.v, N[:, 2]])

    # ---------- vlakken ----------
    def vlak(s, P, stof, ao=1.0, uv=None, fijn=False, par=(0, 0), cel=0, laag=None):
        """een plat vlak, tegen de klok in van buiten gezien. De tekening loopt door over vlakken die in elkaars verlengde liggen"""
        P = np.array(P, float)
        n = np.zeros(3)
        for a, b in zip(P - P[0], np.roll(P, -1, 0) - P[0]):
            n += np.cross(a, b)
        if np.linalg.norm(n) < 1e-7:  # een plek waar niets van het vlak over is
            return
        n /= np.linalg.norm(n)
        if uv is None:
            if abs(n[2]) > 0.995:
                uv = P[:, :2]
            else:
                e = np.array([-n[1], n[0], 0]) / np.hypot(n[0], n[1])
                uv = np.stack([P @ e, P @ np.cross(n, e)], 1)
        laag = LI[stof[0]] if laag is None else laag
        N = s.richting(n)[0]
        if len(P) == 4:
            Q = [tuple(p) for p in s.wereld(P)]
            BK.quad(Q, [tuple(q) for q in uv], laag, stof[1], n=tuple(N), par=par, ao=(ao,) * 4, cel=cel, k=s.k)
            return
        e = np.cross((0, 0, 1.0), n) if abs(n[2]) < 0.9 else np.array([1.0, 0, 0])
        e /= np.linalg.norm(e)
        q = np.stack([P @ e, P @ np.cross(n, e)], 1)
        T, I = earcut([q])
        BK.poly(s.wereld(P), I, N, uv, laag, stof[1], ao=np.full(len(P), ao), k=s.k, fijn=fijn)

    def doos(s, u, v, z, stof, weg="o", ao=1.0):
        """blok van u[0] tot u[1], enzovoort. weg = zijden die niemand ziet: v(oor), a(chter), l(inks), r(echts), b(oven), o(nder)"""
        (a, b), (c, d), (e, f) = u, v, z
        Z = dict(
            v=((a, c, e), (b, c, e), (b, c, f), (a, c, f)),
            r=((b, c, e), (b, d, e), (b, d, f), (b, c, f)),
            a=((b, d, e), (a, d, e), (a, d, f), (b, d, f)),
            l=((a, d, e), (a, c, e), (a, c, f), (a, d, f)),
            b=((a, c, f), (b, c, f), (b, d, f), (a, d, f)),
            o=((a, d, e), (b, d, e), (b, c, e), (a, c, e)),
        )
        for k, P in Z.items():
            if k not in weg:
                s.vlak(P, stof, ao)

    def balk(s, A, B, b, h, stof, op=(0, 0, 1), eind=True, ao=1.0):
        """rechthoekige staaf van A naar B, b breed en h hoog; op = welke kant de hoogte op wijst"""
        A, B = np.array(A, float), np.array(B, float)
        d = (B - A) / np.linalg.norm(B - A)
        w = np.cross(d, op)
        w /= np.linalg.norm(w)
        o = np.cross(w, d)
        H = [w * x * b / 2 + o * y * h / 2 for x, y in ((1, -1), (1, 1), (-1, 1), (-1, -1))]
        for i in range(4):
            p, q = H[i], H[(i + 1) % 4]
            s.vlak((A + p, B + p, B + q, A + q), stof, ao)
        if eind:
            s.vlak([A + h_ for h_ in H[::-1]], stof, ao)
            s.vlak([B + h_ for h_ in H], stof, ao)

    # ---------- ronde vormen ----------
    def draai(s, c, profiel, stof, n=20, van=0.0, tot=2 * math.pi, glad=True, ao=1.0, fijn=False):
        """omwentelingslichaam om een staande as door c = (u, v). profiel = (straal, hoogte) van onder naar boven; niet glad = een
        veelhoek met platte kanten"""
        A = np.linspace(van, tot, n + 1)
        R = [(math.cos(a), math.sin(a)) for a in A]
        c = np.array(c, float)
        l = 0.0
        for (r0, z0), (r1, z1) in zip(profiel[:-1], profiel[1:]):
            h = math.hypot(r1 - r0, z1 - z0)
            if h < 1e-6:
                continue
            nr, nz = (z1 - z0) / h, (r0 - r1) / h
            if not glad:
                for (x0, y0), (x1, y1) in zip(R[:-1], R[1:]):
                    P = [
                        (c[0] + x0 * r0, c[1] + y0 * r0, z0),
                        (c[0] + x1 * r0, c[1] + y1 * r0, z0),
                        (c[0] + x1 * r1, c[1] + y1 * r1, z1),
                        (c[0] + x0 * r1, c[1] + y0 * r1, z1),
                    ]
                    P = [p for i, p in enumerate(P) if i == 0 or math.dist(p, P[i - 1]) > 1e-4]
                    s.vlak(P[:-1] if math.dist(P[0], P[-1]) < 1e-4 else P, stof, ao)
                continue
            V = [(c[0] + x * r, c[1] + y * r, z) for r, z in ((r0, z0), (r1, z1)) for x, y in R]
            N = [(x * nr, y * nr, nz) for _ in (0, 1) for x, y in R]
            m, q = n + 1, max(r0, r1)
            U = [(a * q, t) for t in (l, l + h) for a in A]
            I = [t for i in range(n) for t in ((i, i + 1, m + i + 1), (i, m + i + 1, m + i))]
            BK.poly(
                s.wereld(V),
                I,
                s.richting(N),
                U,
                LI[stof[0]],
                stof[1],
                ao=np.full(len(V), ao),
                k=s.k,
                fijn=fijn or q < 0.1,
            )
            l += h

    def buis(s, A, B, r, stof, n=8, r1=None):
        """ronde staaf van A naar B"""
        A, B = np.array(A, float), np.array(B, float)
        l = np.linalg.norm(B - A)
        d = (B - A) / l
        p = np.cross(d, (0, 0, 1.0) if abs(d[2]) < 0.9 else (1.0, 0, 0))
        p /= np.linalg.norm(p)
        q = np.cross(d, p)
        r1 = r if r1 is None else r1
        R = [p * math.cos(a) + q * math.sin(a) for a in np.linspace(0, 2 * math.pi, n + 1)]
        V = [A + x * r for x in R] + [B + x * r1 for x in R]
        I = [t for i in range(n) for t in ((i, i + 1, n + 2 + i), (i, n + 2 + i, n + 1 + i))]
        U = [(i * r * 6.28 / n, t) for t in (0, l) for i in range(n + 1)]
        BK.poly(s.wereld(V), I, s.richting(R * 2), U, LI[stof[0]], stof[1], k=s.k, fijn=r < 0.1)

    def bol(s, c, r, stof, n=12, m=8, kijk=0.0, knik=0.0, ao=1.0):
        """bol, of een ei als r drie maten heeft (lang, breed, hoog); kijk draait hem om de staande as, knik voorover"""
        r = np.array((r, r, r) if np.isscalar(r) else r, float)
        V, N = [], []
        ck, sk, ca, sa = math.cos(knik), math.sin(knik), math.cos(kijk), math.sin(kijk)
        D = np.array([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]]) @ np.array([[ck, 0, -sk], [0, 1, 0], [sk, 0, ck]])
        U = []
        for j in range(m + 1):
            f = math.pi * j / m
            for i in range(n + 1):  # op de naad twee punten, dan loopt de textuur door
                a = 2 * math.pi * i / n
                U.append((a * max(r[:2]), f * r.mean()))
                e = np.array([math.sin(f) * math.cos(a), math.sin(f) * math.sin(a), -math.cos(f)])
                w = e / r
                N.append(D @ (w / np.linalg.norm(w)))
                V.append(np.array(c) + D @ (e * r))
        I = []
        for j in range(m):
            for i in range(n):
                a, b = j * (n + 1) + i, j * (n + 1) + i + 1
                I += [(a, b, b + n + 1)] * (j > 0) + [(a, b + n + 1, a + n + 1)] * (j < m - 1)
        BK.poly(
            s.wereld(V), I, s.richting(N), U, LI[stof[0]], stof[1], ao=np.full(len(V), ao), k=s.k, fijn=r.max() < 0.1
        )

    # ---------- lijsten en daken ----------
    def lijst(s, P, profiel, stof, rond=False, ao=1.0, kop=True):
        """profiel (uitstek, hoogte) van onder naar boven langs de lijn P = (u, v), met de hoeken in verstek. De lijn loopt van buiten
        gezien van links naar rechts; rond = helemaal om het gebouw"""
        P = [np.array(p, float) for p in P]
        n = len(P)
        m = n if rond else n - 1
        E = [P[(i + 1) % n] - P[i] for i in range(m)]
        N = [np.array([e[1], -e[0]]) / np.hypot(*e) for e in E]
        V = []
        for i in range(n):
            a = N[(i - 1) % m] if rond or i > 0 else N[0]
            b = N[i % m] if rond or i < n - 1 else N[-1]
            V.append((a + b) / (1 + a @ b))
        for i in range(m):
            j = (i + 1) % n
            for (d0, z0), (d1, z1) in zip(profiel[:-1], profiel[1:]):
                if math.hypot(d1 - d0, z1 - z0) > 1e-6:
                    s.vlak(
                        (
                            (*(P[i] + V[i] * d0), z0),
                            (*(P[j] + V[j] * d0), z0),
                            (*(P[j] + V[j] * d1), z1),
                            (*(P[i] + V[i] * d1), z1),
                        ),
                        stof,
                        ao,
                    )
        if rond or not kop:
            return
        for i, om in ((0, 1), (n - 1, 0)):
            r = [(d, z) for d, z in [*profiel, (0, profiel[-1][1]), (0, profiel[0][1])]]
            r = [q for a, q in enumerate(r) if a == 0 or math.dist(q, r[a - 1]) > 1e-3]
            r = r[:-1] if math.dist(r[0], r[-1]) < 1e-3 else r
            if Polygon(r).exterior.is_ccw != bool(om):
                r = r[::-1]
            s.vlak([(*(P[i] + V[i] * x), z) for x, z in (r[::-1] if om else r[::-1])], stof, ao)

    def dak(s, P, stof, dik=0.0, rand=None):
        """een dakvlak met de tekening recht op de goot; dik = ook een rand van die dikte eronder, van stof rand"""
        s.vlak(P, stof)
        if dik:
            for a, b in zip(P, [*P[1:], P[0]]):
                s.vlak(((*a[:2], a[2] - dik), (*b[:2], b[2] - dik), b, a), rand or stof)

    def schild(s, u, v, z, nok, stof, lood=None, op="u"):
        """schilddak op een rechthoek: nok = (van, tot, hoogte) langs u, of langs v met op='v'"""
        (a, b), (c, d) = u, v
        n0, n1, h = nok
        m = (c + d) / 2 if op == "u" else (a + b) / 2
        A, B, C, D = (a, c, z), (b, c, z), (b, d, z), (a, d, z)
        if op == "u":
            L, R = (n0, m, h), (n1, m, h)
            V = [(A, B, R, L), (C, D, L, R), (B, C, R), (D, A, L)]
            K = [(A, L), (D, L), (B, R), (C, R)]
        else:
            L, R = (m, n0, h), (m, n1, h)
            V = [(D, A, L, R), (B, C, R, L), (A, B, L), (C, D, R)]
            K = [(A, L), (B, L), (C, R), (D, R)]
        for P in V:
            s.vlak(P, stof)
        if lood:
            for p, q in [*K, (L, R)]:
                if math.dist(p, q) > 0.1:
                    s.nok(p, q, lood)

    def nok(s, A, B, stof, b=0.16, h=0.05):
        """strook lood of een rij vorsten over een nok of hoek van het dak"""
        A, B = np.array(A, float), np.array(B, float)
        d = (B - A) / np.linalg.norm(B - A)
        w = np.cross(d, (0, 0, 1.0))
        w /= np.linalg.norm(w)
        t = np.cross(w, d)
        for q in (1, -1):
            P = [A + w * q * b - t * b * 0.45 + t * 0.02, B + w * q * b - t * b * 0.45 + t * 0.02, B + t * h, A + t * h]
            s.vlak(P if q > 0 else P[::-1], stof)


# ---------- openingen ----------
def ring(c, z, b, h, vorm="recht", n=12):
    """rand van een opening, tegen de klok in. vorm: recht, rond (halve cirkel), toog (flauwe boog) of oog (rond raampje)"""
    if vorm == "oog":
        return [(c + b / 2 * math.cos(a), z + h / 2 + h / 2 * math.sin(a)) for a in np.arange(20) / 20 * 2 * math.pi]
    P = [(c - b / 2, z), (c + b / 2, z)]
    if vorm == "recht":
        return [*P, (c + b / 2, z + h), (c - b / 2, z + h)]
    f = b / 2 if vorm == "rond" else b * 0.14
    R = (b * b / 4 + f * f) / (2 * f)
    a = math.asin(min(1, b / 2 / R))
    return [*P, *[(c + R * math.sin(q), z + h - R + R * math.cos(q)) for q in np.linspace(a, -a, n + 1)]]


class Wand:
    """een muur van a naar b = (u, v), van buiten gezien van links naar rechts. Een plek erop is (s, z), met d meters naar buiten"""

    def __init__(w, huis, a, b, z=(0, 0)):
        w.h, w.a, w.z = huis, np.array(a, float), z
        e = np.array(b, float) - w.a
        w.L = float(np.hypot(*e))
        w.t = e / w.L
        w.n = np.array([w.t[1], -w.t[0]])
        w.gaten = []

    def p(w, s, z, d=0.0):
        return (*(w.a + w.t * s + w.n * d), z)

    def vul(w, stof, rand=None, d=0.0, gaten=None, ao=1.0):
        """de muur zelf, met de gaten eruit; in vakken, zodat het licht kan verlopen"""
        rand = rand or [(0, w.z[0]), (w.L, w.z[0]), (w.L, w.z[1]), (0, w.z[1])]
        g = Polygon(rand)
        for q in w.gaten if gaten is None else gaten:
            g = g.difference(Polygon(q))
        x0, z0, x1, z1 = g.bounds
        nx, nz = max(1, round((x1 - x0) / VAK)), max(1, round((z1 - z0) / VAK))
        X, Z = np.linspace(x0, x1, nx + 1), np.linspace(z0, z1, nz + 1)
        P, I = [], []
        for i in range(nx):
            for j in range(nz):
                q = g.intersection(box(X[i], Z[j], X[i + 1], Z[j + 1]))
                for f in getattr(q, "geoms", [q]):
                    if f.geom_type != "Polygon" or f.area < 1e-4:
                        continue
                    f = shapely.remove_repeated_points(f, 1e-4)
                    r, t = earcut([np.array(x.coords)[:-1] for x in (f.exterior, *f.interiors)])
                    I.append(t + sum(len(p) for p in P))
                    P.append(r)
        P, I = np.concatenate(P), np.concatenate(I)
        # hoekpunten op de rand van twee vakken zijn hetzelfde punt
        _, een, om = np.unique(np.round(P, 4), axis=0, return_index=True, return_inverse=True)
        P, I = P[een], om.ravel()[I]
        N = w.h.richting((*w.n, 0))[0]
        e = w.a @ w.t
        BK.poly(
            w.h.wereld([w.p(x, y, d) for x, y in P]),
            I,
            N,
            P + (e, 0),
            LI[stof[0]],
            stof[1],
            ao=np.full(len(P), ao),
            k=w.h.k,
        )

    def vel(w, P, d, stof, ao=1.0, **m):
        """een vlak op de muur"""
        w.h.vlak([w.p(x, y, d) for x, y in P], stof, ao, **m)

    def kist(w, s, z, d, stof, weg="", ao=1.0):
        """een blok op de muur: s, z en d van en tot. weg: l(inks), r(echts), b(oven), o(nder), v(oor)"""
        (a, b), (c, e), (d0, d1) = s, z, d
        p = w.p
        Z = dict(
            v=(p(a, c, d1), p(b, c, d1), p(b, e, d1), p(a, e, d1)),
            r=(p(b, c, d1), p(b, c, d0), p(b, e, d0), p(b, e, d1)),
            l=(p(a, c, d0), p(a, c, d1), p(a, e, d1), p(a, e, d0)),
            b=(p(a, e, d1), p(b, e, d1), p(b, e, d0), p(a, e, d0)),
            o=(p(a, c, d0), p(b, c, d0), p(b, c, d1), p(a, c, d1)),
        )
        for k, P in Z.items():
            if k not in weg:
                w.h.vlak(P, stof, ao)

    def lat(w, P, b, d, stof, dicht=False, dik=0.0):
        """een lat van breedte b langs punten op de muur, naar links van de looprichting; dik = zover steekt hij uit d omhoog"""
        P = [np.array(p, float) for p in P]
        P = [p for i, p in enumerate(P) if (i == 0 and not dicht) or np.hypot(*(p - P[i - 1])) > 1e-5]
        m = len(P) if dicht else len(P) - 1
        E = [P[(i + 1) % len(P)] - P[i] for i in range(m)]
        N = [np.array([-e[1], e[0]]) / np.hypot(*e) for e in E]
        V = []
        for i in range(len(P)):
            a = N[(i - 1) % m] if dicht or i > 0 else N[0]
            c = N[i % m] if dicht or i < len(P) - 1 else N[-1]
            V.append((a + c) / max(0.3, 1 + a @ c))
        for i in range(m):
            j = (i + 1) % len(P)
            A = [P[i], P[j], P[j] + V[j] * b, P[i] + V[i] * b]
            w.vel(A, d + dik, stof)
            if dik:
                for q, r in ((A[0], A[1]), (A[2], A[3])):
                    w.h.vlak((w.p(*q, d), w.p(*r, d), w.p(*r, d + dik), w.p(*q, d + dik)), stof)

    def dag(w, R, d0, d1, stof):
        """de zijkanten van een gat met rand R, van diepte d0 naar d1"""
        for a, b in zip(R, [*R[1:], R[0]]):
            w.h.vlak((w.p(*a, d0), w.p(*b, d0), w.p(*b, d1), w.p(*a, d1)), stof)

    def glas(w, c, z, b, h, vorm, d, licht=False):
        """een kale ruit met gordijnen en een donkere kamer erachter, of een kamer waar licht brandt. Het kozijn staat er los voor"""
        f = {"recht": 0, "rond": 1, "toog": 1, "oog": 1}[vorm]
        if vorm == "oog":
            S = [(b / 2 * math.sin(a), h / 2 - h / 2 * math.cos(a)) for a in np.linspace(0.02, math.pi - 0.02, 10)]
        else:
            R = ring(c, z, b, h, vorm)
            S = [(b / 2, 0)] + [(max(x - c, 0.004), y - z) for x, y in R[2 : 3 + f * (len(R) - 2) // 2]]
        for (x0, y0), (x1, y1) in zip(S[:-1], S[1:]):
            P = [w.p(c - x0, z + y0, d), w.p(c + x0, z + y0, d), w.p(c + x1, z + y1, d), w.p(c - x1, z + y1, d)]
            uv = [(0.5 - x0 / b, y0 / h), (0.5 + x0 / b, y0 / h), (0.5 + x1 / b, y1 / h), (0.5 - x1 / b, y1 / h)]
            w.h.vlak(P, ("", (1, 1, 1)), uv=uv, laag=GLAS, par=BRANDT if licht else (0, 0))

    def raam(w, c, z, b, h, kozijn, vorm="recht", diep=0.16, dag=None, roeden=(), breed=0.075, licht=False):
        """een raam in een echt gat, met het kozijn als balkjes. roeden: ('h', hoogte) of ('v', plek, van, tot) als deel van de maat"""
        R = ring(c, z, b, h, vorm)
        w.gaten.append(R)
        if diep:
            w.dag(R, 0, -diep, dag or kozijn)
        w.glas(c, z, b, h, vorm, -diep, licht)
        w.lat(R, breed, -diep, kozijn, dicht=True, dik=0.05)
        for q in roeden:
            if q[0] == "h":
                y, d = z + h * q[1], breed * 0.8
                w.kist((c - b / 2 + d, c + b / 2 - d), (y - 0.03, y + 0.03), (-diep, -diep + 0.045), kozijn, "lr")
            else:
                x = c - b / 2 + b * q[1]
                y0, y1 = z + h * q[2] + breed * 0.8 * (q[2] == 0), z + h * q[3] - breed * 0.8 * (q[3] == 1)
                w.kist((x - 0.022, x + 0.022), (y0, y1), (-diep, -diep + 0.035), kozijn, "ob")

    def ruitjes(w, c, z, b, h, soort, tint, d=0.012):
        """een raam met kleine ruiten, gelijk met de muur. Kozijn en roeden tekent de shader, zoals in het dorp"""
        la, ce = RAAM[soort]
        P = ring(c, z, b, h)
        w.h.vlak(
            [w.p(x, y, d) for x, y in P], ("", tint), uv=[(0, 0), (b, 0), (b, h), (0, h)], par=(b, h), cel=ce, laag=la
        )

    def plaat(w, P, d0, d1, stof):
        """een plank met de omtrek P op de muur, van diepte d0 tot d1"""
        w.vel(P, d1, stof)
        for a, b in zip(P, [*P[1:], P[0]]):
            w.h.vlak((w.p(*a, d0), w.p(*b, d0), w.p(*b, d1), w.p(*a, d1)), stof)

    def luik(w, s, z, b, h, kant, stof, hoek=0.12, los=0.05, delen=(0.62,), stap=0.062):
        """een open luik met schuine latjes, met de scharnieren op s; kant -1 = naar links open, 1 = naar rechts. hoek = zover staat het
        van de muur af, in radialen"""
        t = w.t * kant * math.cos(hoek) + w.n * math.sin(hoek)
        n = w.n * math.cos(hoek) - w.t * kant * math.sin(hoek)
        a = w.a + w.t * s + w.n * los
        H = Wand(w.h, a, a + t * b) if kant > 0 else Wand(w.h, a + t * b, a)
        assert H.n @ n > 0.99
        dik, r = 0.036, 0.065
        H.vel([(0, z), (b, z), (b, z + h), (0, z + h)], 0.004, maal(stof, 0.5))
        for x in (0, b - r):
            H.kist((x, x + r), (z, z + h), (-dik * 0.2, dik), stof, "ob" if x else "ob")
        Y = [0, *delen, 1]
        for y in Y:
            q = z + (h - r * 1.3) * y
            H.kist((r, b - r), (q, q + r * 1.3), (0.004, dik * 0.9), stof, "lr")
        for y0, y1 in zip(Y[:-1], Y[1:]):
            q0, q1 = z + (h - r * 1.3) * y0 + r * 1.3, z + (h - r * 1.3) * y1
            m = max(1, round((q1 - q0) / stap))
            for i in range(m):
                q = q0 + (q1 - q0) * i / m
                e = (q1 - q0) / m
                w.h.vlak(
                    (
                        H.p(r, q + e * 0.1, dik * 0.95),
                        H.p(b - r, q + e * 0.1, dik * 0.95),
                        H.p(b - r, q + e, 0.006),
                        H.p(r, q + e, 0.006),
                    ),
                    stof,
                )
        # de dunne buitenrand
        for x, om in ((0, 1), (b, 0)):
            P = (H.p(x, z, -dik * 0.2), H.p(x, z, dik), H.p(x, z + h, dik), H.p(x, z + h, -dik * 0.2))
            w.h.vlak(P if om else P[::-1], stof)

    def strek(w, c, z, b, stof, h=0.33, uit=0.17):
        """gemetselde platte boog boven een raam: staande stenen, een kwartslag gedraaid"""
        P = [(c - b / 2, z), (c + b / 2, z), (c + b / 2 + uit, z + h), (c - b / 2 - uit, z + h)]
        w.h.vlak([w.p(x, y, 0.012) for x, y in P], stof, uv=[(y, x) for x, y in P])


# ---------- licht ----------
def licht(k, cel=0.25, ver=9.0, richtingen=44):
    """hoeveel van de hemel en de omgeving elk hoekpunt ziet. Het gebouw wordt in blokjes van cel meter geteld en vanuit elk punt
    gaan er stralen naar buiten"""
    Q, P = BK.Q.get(k, []), BK.P.get(k, [])
    T = [np.array(q[:12], float).reshape(4, 3)[[0, 1, 2, 0, 2, 3]].reshape(2, 3, 3) for q in Q]
    T += [p[0][p[1]] for p in P if not p[7]]
    T = np.concatenate(T)
    laag, hoog = T.min((0, 1)) - 1, T.max((0, 1)) + 1
    laag[2] = -cel
    maat = np.ceil((hoog - laag) / cel).astype(int)
    vol = np.zeros(maat, bool)
    e1, e2 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]
    groot = np.linalg.norm(np.cross(e1, e2), axis=1) / 2 > 0.012
    for t, a, b in zip(T[groot], e1[groot], e2[groot]):
        n = max(1, int(np.ceil(max(np.linalg.norm(a), np.linalg.norm(b), np.linalg.norm(b - a)) / (cel * 0.45))))
        i, j = np.meshgrid(np.arange(n + 1), np.arange(n + 1))
        m = i + j <= n
        q = t[0] + (i[m][:, None] * a + j[m][:, None] * b) / n
        c = ((q - laag) / cel).astype(int)
        vol[c[:, 0], c[:, 1], c[:, 2]] = True
    # richtingen gelijk verdeeld over de halve bol, naar de cosinus
    g = (np.arange(richtingen) + 0.5) / richtingen
    f = np.arange(richtingen) * math.pi * (3 - math.sqrt(5))
    D = np.stack([np.sqrt(g) * np.cos(f), np.sqrt(g) * np.sin(f), np.sqrt(1 - g)], 1)

    def kijk(V, N):
        N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        a = np.where(abs(N[:, 2:]) < 0.9, (0, 0, 1.0), (1.0, 0, 0))
        x = np.cross(a, N)
        x /= np.linalg.norm(x, axis=1, keepdims=True)
        y = np.cross(N, x)
        S = V + N * cel * 1.5
        uit = np.zeros(len(V))
        for d in D:
            r = x * d[0] + y * d[1] + N * d[2]
            vrij, dicht = np.ones(len(V), bool), np.zeros(len(V))
            los = np.zeros(
                len(V), bool
            )  # het punt zelf zit vaak nog in het blokje van de muur: pas tellen als de straal daaruit is
            for t in np.arange(0, ver, cel * 0.8):
                c = ((S + r * t - laag) / cel).astype(int)
                in_ = ((c >= 0) & (c < maat)).all(1) & vrij
                if not in_.any():
                    break
                h = np.zeros(len(V), bool)
                h[in_] = vol[c[in_, 0], c[in_, 1], c[in_, 2]]
                los |= ~h | (t > 0.9)
                h &= los
                dicht[h] = 1 - 0.55 * t / ver
                vrij &= ~h
            uit += dicht
        return np.clip(1 - 0.93 * uit / richtingen, 0.12, 1)

    if Q:
        q = np.array(Q, float)
        A = kijk(q[:, :12].reshape(-1, 3), np.repeat(q[:, 12:15], 4, 0)).reshape(-1, 4) * q[:, 29:33]
        BK.Q[k] = [(*r[:29], *a) for r, a in zip(map(tuple, q), A)]
    for i, p in enumerate(P):
        P[i] = (*p[:6], p[6] * kijk(np.asarray(p[0], float), np.asarray(p[2], float)), p[7])


def schrijf(naam, site, **meer):
    """alle gebouwen in een bestand; in het json-bestand staat per gebouw waar het begint, hoe lang het is en hoeveel er grof is"""
    for k in sorted(set(BK.Q) | set(BK.P)):
        licht(k)
    with tempfile.TemporaryDirectory() as t:
        info = BK.schrijf(t)
        data, delen = b"", []
        for q in info:
            b = open(os.path.join(t, q[0]), "rb").read()
            delen.append([len(data), len(b), q[7]])
            data += b
    with open(f"{site}/{naam}.bin", "wb") as f:
        f.write(data)
    with open(f"{site}/{naam}.json", "w") as f:
        json.dump(dict(delen=delen, **meer), f, separators=(",", ":"), ensure_ascii=False)
    print(naam, "driehoeken", [q[5] for q in info], "grof", [q[7] // 3 for q in info], len(data) // 1000, "kB")


__all__ = ["BK", "Huis", "Wand", "ring", "maal", "schrijf", "gzip"]
