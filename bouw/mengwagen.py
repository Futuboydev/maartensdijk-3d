"""Getrokken voermengwagen die zichzelf laadt: een kuip met een staande vijzel, messen, een weegbalk en achterop een snijbord.
Eigen ontwerp, zonder merk en zonder kenteken. De maten zijn die van een gewone wagen van acht kuub: 4,55 m lang, 3,25 m van
trekoog tot as, 2,25 m breed en 2,44 m hoog.

python bouw/mengwagen.py          maakt public/data/mengwagen.bin en mengwagen.json

x = vooruit, y = links, z = omhoog, meters. De as staat op x = 0.
"""

from gelekipper import balk
from trekker import blok, licht, omwenteling, pijp, wiel
from voertuig import *

RK, BK, YK = 0.42, 0.17, 0.72  # wiel: straal, halve breedte, plek opzij
DISSEL = 3.25  # oog van de dissel
Z0, Z1 = 0.80, 2.44  # bodem en rand van de kuip
ONDER, BOVEN = (0.86, 0.80), (1.27, 1.10)  # halve lengte en breedte van de kuip, onder en boven
SCHILD = [-1.16, 2.36]  # hierom draait het snijbord
LOS = 1.02  # zo ver vooruit zit de band waar het voer uitkomt
D = "mengwagen"


def maat(z):
    k = (z - Z0) / (Z1 - Z0)
    return [a + (b - a) * k for a, b in zip(ONDER, BOVEN)]


def ringwand(M, deel, lagen, mat, n=56, binnen=False, ao=None):
    """wand door ovale ringen (halve lengte, halve breedte, hoogte)"""
    h = np.linspace(0, 2 * np.pi, n + 1)
    V = np.array([[(a * np.cos(q), b * np.sin(q), z) for q in h] for a, b, z in lagen])
    m = len(lagen)
    dz = np.gradient(V, axis=0) if m > 2 else np.stack([V[1] - V[0]] * 2)
    dh = np.stack([[(-a * np.sin(q), b * np.cos(q), 0) for q in h] for a, b, z in lagen])
    N = np.cross(dh, dz)
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing="ij")
    q = (i * (n + 1) + j).ravel()
    T = np.vstack([np.stack([q, q + 1, q + n + 2], 1), np.stack([q, q + n + 2, q + n + 1], 1)])
    if binnen:
        N, T = -N, T[:, ::-1]
    licht_ = np.repeat(ao if ao is not None else np.linspace(0.62, 1, m), n + 1)
    M.bij(deel, V.reshape(-1, 3), T, N.reshape(-1, 3), mat, ao=licht_)


def kuip(M):
    z = np.linspace(Z0, Z1, 9)
    ringwand(M, D, [(*maat(h), h) for h in z], "lak")
    ringwand(
        M,
        D,
        [(maat(h)[0] - 0.03, maat(h)[1] - 0.03, h) for h in z],
        "metaal",
        binnen=True,
        ao=np.linspace(0.3, 0.95, 9),
    )
    # bodem van binnen, en de dikke rand waar alles aan vastzit
    h = np.linspace(0, 2 * np.pi, 41)
    V = np.array([(0, 0, Z0 + 0.015)] + [(ONDER[0] * np.cos(q), ONDER[1] * np.sin(q), Z0 + 0.015) for q in h])
    T = np.array([(0, i, i + 1) for i in range(1, 41)])
    M.bij(D, V, T, np.tile([0, 0, 1.0], (len(V), 1)), "metaal", ao=0.35)
    M.bij(D, V - [0, 0, 0.03], T[:, ::-1], np.tile([0, 0, -1.0], (len(V), 1)), "lak", ao=0.4)
    for hoog, dik in ((Z0 + 0.06, 0.035), (1.62, 0.028), (Z1 - 0.03, 0.045)):
        a, b = maat(hoog)
        P = [((a + 0.01) * np.cos(q), (b + 0.01) * np.sin(q), hoog) for q in np.linspace(0, 2 * np.pi, 49)]
        pijp(M, D, P, dik, "lak2" if hoog > 2 else "lak", 7)
    # staande ribben
    for q in np.radians([28, 62, 118, 152, 208, 242, 298, 332]):
        P = [
            ((maat(h)[0] + 0.012) * np.cos(q), (maat(h)[1] + 0.012) * np.sin(q), h) for h in (Z0 + 0.05, 1.6, Z1 - 0.04)
        ]
        pijp(M, D, P, 0.03, "lak", 6)
    # tegenmessen: twee platen die je de kuip in draait
    for s in (1, -1):
        blok(M, D, (-0.5, s * 1.00 - 0.10, 1.38), (-0.12, s * 1.00 + 0.12, 1.47), "lak2")
        pijp(M, D, [(-0.31, s * 1.08, 1.43), (-0.31, s * 1.22, 1.43)], 0.03, "metaal", 8)
    # rubber rand tegen morsen
    a, b = BOVEN
    ringwand(M, D, [(a, b, Z1 - 0.01), (a - 0.02, b - 0.02, Z1 + 0.10)], "rubber", ao=np.array([0.9, 1]))
    ringwand(M, D, [(a - 0.015, b - 0.015, Z1 - 0.01), (a - 0.03, b - 0.03, Z1 + 0.10)], "rubber", binnen=True)


def onderstel(M):
    # raam onder de weegcellen
    for y in (0.40,):
        blok(M, D, (-1.05, y - 0.05, 0.56), (1.30, y + 0.05, 0.70), "lak2", True)
    for x in (-1.0, -0.35, 0.35, 1.15):
        blok(M, D, (x, -0.42, 0.57), (x + 0.10, 0.42, 0.69), "lak2")
    for x, y in ((-0.72, 0.40), (0.72, 0.40)):
        blok(M, D, (x - 0.07, y - 0.06, 0.70), (x + 0.07, y + 0.06, 0.79), "metaal", True)
    # de as, met spatborden vlak over de wielen
    pijp(M, D, [(0, -YK, RK), (0, YK, RK)], 0.06, "kunststof", 12)
    blok(M, D, (-0.09, 0.33, RK), (0.09, 0.47, 0.58), "lak2", True)
    # dissel: twee kokers naar het oog
    for s in (1, -1):
        P = [(1.15, 0.36), (DISSEL - 0.45, 0.05), (DISSEL - 0.45, 0.15), (1.15, 0.46)]
        V, T, N = plat(P, 0.07, "z", 0.0)
        V[:, 2] += 0.63 - 0.05 * (V[:, 0] - 1.15) / 1.6
        V, N = V * [1, s, 1], N * [1, s, 1]
        M.bij(D, V, T if s > 0 else T[:, ::-1], N, "lak2", ao=licht(V, N, 0.3, 1.0))
    blok(M, D, (DISSEL - 0.55, -0.17, 0.52), (DISSEL - 0.40, 0.17, 0.68), "lak2")
    blok(M, D, (DISSEL - 0.42, -0.055, 0.55), (DISSEL - 0.05, 0.055, 0.66), "lak2")
    pijp(
        M,
        D,
        [(DISSEL + 0.055 * np.cos(q), 0.055 * np.sin(q), 0.60) for q in np.linspace(0, 2 * np.pi, 15)],
        0.026,
        "metaal",
        7,
    )
    # steunpoot, opgetrokken
    pijp(M, D, [(2.35, 0.40, 0.44), (2.35, 0.40, 1.02)], 0.045, "lak2", 10)
    pijp(M, D, [(2.35, 0.40, 0.30), (2.35, 0.40, 0.48)], 0.033, "metaal", 9)
    blok(M, D, (2.25, 0.30, 0.27), (2.45, 0.50, 0.30), "lak2")
    blok(M, D, (2.29, 0.18, 0.56), (2.41, 0.38, 0.68), "lak2")
    pijp(M, D, [(2.35, 0.40, 1.02), (2.35, 0.40, 1.06), (2.35, 0.53, 1.06), (2.35, 0.55, 1.14)], 0.011, "metaal", 6)
    # aftakas in een gele kap, naar de haakse kast onder de kuip
    pijp(M, D, [(1.30, 0, 0.80), (2.15, 0, 0.79), (3.55, 0, 0.84)], 0.055, "plaat", 12)
    blok(M, D, (1.02, -0.16, 0.66), (1.34, 0.16, 0.94), "kunststof")
    pijp(M, D, [(0, 0, 0.52), (0, 0, 0.80)], 0.26, "kunststof", 18)
    # slangen
    for i in range(3):
        y = -0.10 + i * 0.10
        P = [
            (1.2, y + 0.2, 0.74),
            (1.9, y + 0.12, 0.74),
            (2.7, y * 0.6, 0.78),
            (3.1, y * 0.6, 0.95),
            (3.35, y * 0.7, 1.0),
        ]
        pijp(M, D, kromme(P, 5), 0.012, "rubber", 6)
    # weegkast op een paal, met het scherm naar de trekker
    pijp(M, D, [(1.62, -0.42, 0.64), (1.62, -0.42, 1.72)], 0.025, "metaal", 8)
    blok(M, D, (1.57, -0.60, 1.62), (1.68, -0.24, 1.88), "kunststof")
    blok(M, D, (1.68, -0.57, 1.68), (1.686, -0.27, 1.84), "groen")
    # trapje met een bordes om in de kuip te kijken
    for x in (1.30, 1.62):
        pijp(M, D, [(x, 0.62, 0.62), (x, 0.62, 2.62)], 0.017, "metaal", 6)
    for h in np.arange(0.85, 1.75, 0.28):
        pijp(M, D, [(1.30, 0.62, h), (1.62, 0.62, h)], 0.015, "metaal", 6)
    blok(M, D, (1.24, 0.12, 1.72), (1.68, 0.64, 1.755), "metaal")
    pijp(M, D, [(1.62, 0.62, 2.62), (1.62, 0.12, 2.62), (1.62, 0.12, 1.74)], 0.017, "metaal", 6)
    # dwarsband voorlangs, met een gootje aan elke kant
    blok(M, D, (LOS - 0.26, -1.06, 0.72), (LOS + 0.26, 1.06, 0.79), "rubber")
    for x in (LOS - 0.30, LOS + 0.26):
        blok(M, D, (x, -1.10, 0.68), (x + 0.04, 1.10, 0.92), "lak2")
    for s in (1, -1):
        pijp(M, D, [(LOS - 0.27, s * 1.07, 0.755), (LOS + 0.27, s * 1.07, 0.755)], 0.045, "metaal", 10)
        # omlijsting van de losdeur, tegen de kuip
        balk(M, D, (LOS - 0.33, 0.92), (LOS - 0.33, 1.62), 0.06, 0.10, "lak2", s * 0.74)
        balk(M, D, (LOS + 0.20, 0.92), (LOS + 0.20, 1.62), 0.06, 0.10, "lak2", s * 0.62)
    # verlichting en borden achter
    blok(M, D, (-1.10, -1.02, 0.60), (-1.02, 1.02, 0.72), "lak2")
    blok(M, D, (-1.135, 0.72, 0.615), (-1.10, 0.98, 0.705), "achterlicht", True)
    blok(M, D, (-1.135, 0.62, 0.615), (-1.10, 0.71, 0.705), "knipper", True)
    # stoelen waar het snijbord in draait
    for s in (1, -1):
        blok(
            M,
            D,
            (SCHILD[0] - 0.05, s * 0.86 - 0.05, 1.95),
            (SCHILD[0] + 0.16, s * 0.86 + 0.05, SCHILD[1] + 0.07),
            "lak2",
        )
        pijp(M, D, [(SCHILD[0], s * 0.78, SCHILD[1]), (SCHILD[0], s * 1.02, SCHILD[1])], 0.05, "metaal", 12)


def vijzel(M):
    """staande schroef, onder breed en boven smal, met messen langs de rand"""
    d = "vijzel"
    pijp(M, d, [(0, 0, Z0), (0, 0, 2.16)], 0.13, "metaal", 16)
    omwenteling(M, d, [(0.13, 2.16), (0.0, 2.24)], 16, "metaal")
    n = 72
    t = np.linspace(0, 1, n)
    h, r = t * 2 * np.pi * 2.15, 0.74 - 0.44 * t**0.8
    z = Z0 + 0.05 + 1.24 * t
    A = np.stack([0.11 * np.cos(h), 0.11 * np.sin(h), z + 0.05], 1)
    B = np.stack([r * np.cos(h), r * np.sin(h), z], 1)
    V = np.vstack([A, B])
    q = np.arange(n - 1)
    T = np.vstack([np.stack([q, q + n, q + n + 1], 1), np.stack([q, q + n + 1, q + 1], 1)])
    N = np.tile([0, 0, 1.0], (2 * n, 1))
    for s in (1, -1):
        M.bij(d, V + [0, 0, 0.006 * s], T if s > 0 else T[:, ::-1], N * s, "metaal", ao=np.tile(0.55 + 0.45 * t, 2))
    for i in range(6, n - 6, 9):
        c, k = np.cos(h[i]), np.sin(h[i])
        P = np.array([(r[i] - 0.10, -0.07), (r[i] + 0.10, -0.02), (r[i] + 0.10, 0.05), (r[i] - 0.10, 0.07)])
        V, T, N = plat(P, 0.008, "z", 0.0)
        R = np.array([[c, -k, 0], [k, c, 0], [0, 0, 1]])
        M.bij(d, V @ R.T + [0, 0, z[i] + 0.02], T, N @ R.T, "chroom")


def schuif(M):
    """de losdeur, een gebogen plaat voor het gat; src/mengwagen.js schuift hem omhoog"""
    for i in range(3):
        blok(M, "schuif", (LOS - 0.30, 0.70 - i * 0.004, 0.93 + i * 0.22), (LOS + 0.20, 0.745, 1.14 + i * 0.22), "lak2")
    pijp(M, "schuif", [(LOS - 0.05, 0.76, 1.30), (LOS - 0.05, 0.80, 1.78)], 0.022, "chroom", 8)


def schild(M):
    """snijbord met messen, om SCHILD; hangt recht omlaag"""
    d = "schild"
    x, z = SCHILD
    for s in (1, -1):
        pijp(M, d, [(x, s * 0.94, z), (x - 0.30, s * 0.94, z - 0.45), (x - 0.40, s * 0.90, z - 1.0)], 0.05, "lak2", 10)
        # zijplaat, met een schuine snijkant
        P = [(x - 0.42, z - 0.72), (x - 0.42, z - 1.50), (x - 0.02, z - 1.50), (x + 0.02, z - 1.02)]
        V, T, N = plat(P, 0.012, "y", s * 0.93)
        M.bij(d, V, T, N, "lak", ao=0.9)
    # rugplaat met kokers
    blok(M, d, (x - 0.44, -0.94, z - 1.50), (x - 0.41, 0.94, z - 0.70), "lak")
    for h in (0.74, 1.08, 1.42):
        blok(M, d, (x - 0.50, -0.94, z - h - 0.04), (x - 0.44, 0.94, z - h + 0.04), "lak2")
    # tanden langs de onderkant en de zijkanten
    for y in np.linspace(-0.88, 0.88, 17):
        V, T, N = plat([(y - 0.05, z - 1.50), (y + 0.05, z - 1.50), (y, z - 1.60)], 0.008, "x", x - 0.425)
        M.bij(d, V, T, N, "chroom")
    for s in (1, -1):
        for i in range(5):
            h = z - 1.45 + i * 0.10
            V, T, N = plat([(x - 0.02, h - 0.04), (x + 0.07, h), (x - 0.02, h + 0.04)], 0.007, "y", s * 0.93)
            M.bij(d, V, T, N, "chroom")
        # cilinder
        pijp(M, d, [(x - 0.06, s * 0.80, z - 0.10), (x - 0.30, s * 0.80, z - 0.62)], 0.035, "chroom", 9)


def bult(M, deel, a, b, hoogte, zaad, nr=22):
    """ruw oppervlak van voer, een ovaal van a bij b"""
    los = np.random.default_rng(zaad)
    V, T = [(0, 0, hoogte)], []
    n = 40
    for i in range(1, nr + 1):
        r = i / nr
        for j in range(n):
            q = 2 * np.pi * j / n
            ruis = 0.035 * np.sin(q * 3 + r * 9) + 0.03 * np.sin(q * 7 - r * 14) + los.normal() * 0.012
            V.append((a * r * np.cos(q), b * r * np.sin(q), hoogte * (1 - r**2) + ruis * (1 - r**6)))
    k = lambda i, j: 1 + (i - 1) * n + j % n
    for j in range(n):
        T.append((0, k(1, j), k(1, j + 1)))
        for i in range(1, nr):
            T += [(k(i, j), k(i + 1, j), k(i + 1, j + 1)), (k(i, j), k(i + 1, j + 1), k(i, j + 1))]
    V, T = np.array(V, float), np.array(T)
    N = np.zeros_like(V)
    e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for c in range(3):
        np.add.at(N, T[:, c], e)
    M.bij(deel, V, T, N / np.linalg.norm(N, axis=1, keepdims=True), "gras", ao=0.9)


def hap(M):
    """het blok kuil in het snijbord"""
    x, z = SCHILD
    los = np.random.default_rng(4)
    for i in range(6):
        for j in range(3):
            y = -0.90 + i * 0.30
            h = z - 1.47 + j * 0.24
            d = los.uniform(0, 0.07, 3)
            blok(M, "hap", (x - 0.40, y, h), (x - 0.02 - d[0], y + 0.30, h + 0.24 + d[1] * 0.4), "gras")


if __name__ == "__main__":
    M = Model()
    onderstel(M)
    kuip(M)
    vijzel(M)
    schuif(M)
    schild(M)
    hap(M)
    bult(M, "vracht", BOVEN[0] - 0.05, BOVEN[1] - 0.05, 0.16, 9)
    wiel(M, "karwiel", RK, BK, 20, 0.23)
    M.schrijf(
        "mengwagen",
        dict(wielen=dict(kar=[0, YK, RK]), dissel=DISSEL, kuip=[Z0, Z1, *ONDER, *BOVEN], schild=SCHILD, los=LOS),
    )
