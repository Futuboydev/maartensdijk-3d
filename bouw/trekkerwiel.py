"""Trekkerwiel met een bolle wang, diepe gebogen noppen en een velg met bouten en handgaten. De buitenkant wijst naar +y."""

from trekker import draai, omwenteling
from voertuig import *


def noppen(M, deel, r, b, n, diep, schuin):
    """visgraat: elke nop loopt van het midden gebogen naar achteren, en over de schouder naar de wang"""
    # per station: y als deel van de halve breedte, straal, hoek en halve dikte in de looprichting
    S = [(-0.06, r, 0.0, 0.030), (0.50, r - 0.003, 0.46, 0.034), (0.97, r - 0.030, 1.0, 0.044)]
    S.append((1.045, r - 0.20, 1.06, 0.030))
    for i in range(n):
        for s in (1, -1):
            a0 = (i + (0.5 if s < 0 else 0)) * 2 * np.pi / n
            top, voet = [], []
            for y, h, q, d in S:
                for t in (-1, 1):
                    a = a0 + q * schuin + t * d / r
                    top.append((np.cos(a) * h, y * b * s, np.sin(a) * h))
                    a = a0 + q * schuin + t * d * 1.45 / r
                    h2 = h - diep if y < 1 else h - 0.02
                    voet.append((np.cos(a) * h2, (y if y < 1 else 0.95) * b * s, np.sin(a) * h2))
            top, voet = np.array(top), np.array(voet)
            hart = (top.mean(0) + voet.mean(0)) / 2
            vlak = []
            for k in range(len(S) - 1):
                p = 2 * k
                vlak.append(top[[p, p + 1, p + 3, p + 2]])
                vlak.append(np.array([top[p], top[p + 2], voet[p + 2], voet[p]]))
                vlak.append(np.array([top[p + 1], top[p + 3], voet[p + 3], voet[p + 1]]))
            vlak.append(np.array([top[0], top[1], voet[1], voet[0]]))
            for j, P in enumerate(vlak):
                N = np.cross(P[2] - P[0], P[3] - P[1])
                N /= np.linalg.norm(N) + 1e-12
                T = np.array([(0, 1, 2), (0, 2, 3)])
                if N @ (P.mean(0) - hart) < 0:
                    N, T = -N, T[:, ::-1]
                zij = j % 3 or j == len(vlak) - 1
                M.bij(deel, P, T, np.tile(N, (4, 1)), "rubber", ao=np.array([0.9, 0.9, 0.3, 0.3]) if zij else 1.0)


def trekkerwiel(M, deel, r, b, rand, n=20, velg="diep", diep=0.055, gaten=8):
    """r = straal, b = halve breedte, rand = straal van de velg, n = noppen per kant; velg: diep of vlak"""
    k = r - diep
    P = [(rand - 0.01, -b * 0.80), (rand + 0.03, -b * 0.93), ((rand + k) / 2, -b * 1.06), (k - 0.07, -b * 0.99)]
    P += [(k - 0.015, -b * 0.86), (k, -b * 0.45), (k, b * 0.45), (k - 0.015, b * 0.86), (k - 0.07, b * 0.99)]
    P += [((rand + k) / 2, b * 1.06), (rand + 0.03, b * 0.93), (rand - 0.01, b * 0.80)]
    for Q in (P[:4], P[8:][::-1]):
        # de wang: naad loopt van velg naar schouder, daar tekent src/voertuig.js de ribbels en het opschrift mee
        q = np.array(Q)
        R_ = kromme([(c, d, 0) for c, d in q], 3)[:, :2]
        V, T, N = draai([tuple(c) for c in R_], 36)
        e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        if (e * N[T[:, 0]]).sum() < 0:
            T = T[:, ::-1]
        if (N[:, 1] * np.sign(q[1, 1])).sum() < 0:
            N, T = -N, T[:, ::-1]
        h = np.clip((np.hypot(V[:, 0], V[:, 2]) - rand) / (k - 0.07 - rand), 0, 1)
        M.bij(deel, V, T, N, "rubber", naad=0.05 + 0.40 * h, ao=0.95)
    omwenteling(M, deel, P[3:9], 30, "rubber", 0.45)
    noppen(M, deel, r, b, n, diep, 0.62 * b / r * 1.15)
    # velg: omgezette rand, trommel naar binnen, schotel en naaf met eindvertraging
    d = -0.10 if velg == "diep" else 0.34  # hoe ver naar buiten de schotel zit
    omwenteling(
        M, deel, [(rand + 0.012, b * 0.88), (rand + 0.004, b * 0.93), (rand - 0.018, b * 0.93)], 28, "lak2", 1.0
    )
    omwenteling(
        M, deel, [(rand - 0.018, b * 0.93), (rand - 0.035, b * 0.72), (rand - 0.075, b * 0.55)], 28, "lak2", 0.8
    )
    omwenteling(M, deel, [(rand - 0.075, b * 0.55), (rand - 0.085, b * d)], 28, "lak2", 0.55)
    omwenteling(
        M, deel, [(rand - 0.085, b * d), (rand * 0.66, b * (d + 0.10)), (rand * 0.42, b * (d + 0.24))], 28, "lak2", 0.7
    )
    omwenteling(M, deel, [(rand * 0.42, b * (d + 0.24)), (0.0, b * (d + 0.24))], 16, "lak2", 0.75)
    omwenteling(M, deel, [(0.0, -b * 0.5), (rand, -b * 0.82)], 14, "kunststof", 0.4)
    y = b * (d + 0.24)
    h = b * 0.34 if velg == "diep" else b * 0.22
    naaf = [
        (rand * 0.29, y),
        (rand * 0.28, y + h * 0.8),
        (rand * 0.24, y + h),
        (0.055, y + h * 1.04),
        (0.05, y + h * 1.3),
    ]
    omwenteling(M, deel, naaf + [(0.0, y + h * 1.34)], 24, "lak2", 0.9)
    for i in range(10):
        a = (i + 0.5) * np.pi / 5
        c, s = np.cos(a) * rand * 0.35, np.sin(a) * rand * 0.35
        V, T, N = buis([(c, y - 0.01, s), (c, y + 0.028, s)], 0.013, 5)
        M.bij(deel, V, T, N, "metaal")
    # handgaten in de schotel, met een randje
    q = rand * 0.66
    for i in range(gaten):
        a = i * 2 * np.pi / gaten
        t = np.linspace(0, 2 * np.pi, 9)[:-1]
        kl = rand * 0.085
        hoek = a + np.cos(t) * kl * 1.5 / q
        rr = q + np.sin(t) * kl
        helling = lambda R_: b * (d + 0.10) + (rand * 0.66 - R_) / (rand * 0.24) * b * 0.14
        V = np.stack(
            [
                np.cos(hoek) * rr,
                np.where(rr < q, helling(rr), b * (d + 0.10) - (rr - q) * 0.32) + 0.004,
                np.sin(hoek) * rr,
            ],
            1,
        )
        V = np.vstack([V, V.mean(0)])
        T = np.array([(j, 8, (j + 1) % 8) for j in range(8)])
        e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        if e[:, 1].sum() < 0:
            T = T[:, ::-1]
        M.bij(deel, V, T, np.tile([0, 1.0, 0], (9, 1)), "stof", ao=0.35)
    # ventiel
    V, T, N = buis([(rand - 0.05, b * 0.5, 0.0), (rand - 0.06, b * 0.78, 0.0)], 0.006, 5)
    M.bij(deel, V, T, N, "metaal")
