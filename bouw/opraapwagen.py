"""Opraapwagen op twee assen: raapt de rijen gras op, snijdt ze en duwt ze achter elkaar de bak in. Eigen ontwerp, zonder naam,
logo en kenteken. De maten zijn die van een gewone grote opraapwagen: ruim 10 meter lang, 2,55 breed en 3,7 hoog.

python bouw/opraapwagen.py          maakt public/data/opraapwagen.bin en opraapwagen.json

x = vooruit, y = links, z = omhoog, meters. Midden tussen de twee assen staat op x = 0. lak = groen, lak2 = geel.
Losse delen: de opraper (draait om zijn ophanging omhoog) met zijn haspel, de achterklep, de latten van de bodemketting, de
steunpoot, de wielen, de lading en de hoop op de grond.
"""

import gelekipper as G
from gelekipper import balk, vlakje
from trekker import blok, hoop, licht, omwenteling, pijp
from voertuig import *

RK, BK, YK = 0.605, 0.35, 0.92  # wiel: straal, halve breedte, plek opzij
AS = 0.80  # de assen liggen zover voor en achter het midden
DISSEL = 6.72  # oog van de dissel
X0, X1 = -3.55, 3.25  # bak: achter en voor
Y1 = 1.20  # halve breedte van de bak
Z0, Z1, Z2 = 1.36, 2.62, 3.62  # vloer, bovenkant van de dichte wand, bovenrand
OPHANG = [3.38, 0.98]  # hieraan hangt de opraper
HASPEL = [4.16, 0.36]  # as van de haspel als hij op de grond staat
RAAPT = 2.0  # werkbreedte
KLEP = [X0 + 0.02, Z2 - 0.05]
LAT = 0.34  # afstand tussen de latten van de bodemketting
POOT = [4.75, 0.34]
D = "wagen"


def zijwand(M):
    """onderaan dicht met staanders, daarboven open met liggers, zodat je het gras ziet liggen"""
    blok(M, D, (X0, -Y1, Z0 - 0.14), (X1, Y1, Z0 - 0.04), "lak")
    vlakje(M, D, [(X0, -1.12, Z0), (X1, -1.12, Z0), (X1, 1.12, Z0), (X0, 1.12, Z0)], "metaal", 0.7, naar_=(0, 0, 9))
    # dichte wand: buiten groen met een langsvouw, binnen kaal gereden staal
    H = [(1.155, Z0 - 0.10), (1.178, Z0 + 0.36), (1.158, Z0 + 0.52), (1.17, Z1)]
    for (ya, za), (yb, zb) in zip(H[:-1], H[1:]):
        P = [(X0, ya, za), (X1, ya, za), (X1, yb, zb), (X0, yb, zb)]
        vlakje(M, D, P, "lak", 0.84 + 0.1 * (zb - Z0), False, True, (0, 9, 2))
    vlakje(
        M, D, [(X0, 1.12, Z0), (X1, 1.12, Z0), (X1, 1.12, Z1), (X0, 1.12, Z1)], "metaal", 0.7, False, True, (0, 0, 2)
    )
    # staanders lopen door tot de bovenrand
    S = np.linspace(X0 + 0.05, X1 - 0.05, 8)
    for i, x in enumerate(S):
        w = 0.11 if i in (0, 7) else 0.075
        balk(M, D, (x, 1.205, Z0 - 0.12), (x, 1.215, Z2), w, 0.075, "lak", True, (1, 0, 0))
    balk(M, D, (X0, 1.205, Z1), (X1, 1.205, Z1), 0.09, 0.10, "lak", True)
    balk(M, D, (X0, 1.215, Z2), (X1, 1.215, Z2), 0.10, 0.09, "lak", True)
    balk(M, D, (X0, 1.185, Z0 - 0.09), (X1, 1.185, Z0 - 0.09), 0.10, 0.13, "lak", True)
    for z in np.linspace(Z1, Z2, 5)[1:-1]:
        balk(M, D, (X0, 1.185, z), (X1, 1.185, z), 0.03, 0.055, "lak", True)
    # gele streep, en een zwarte strook eronder tegen het spatten
    vlakje(
        M,
        D,
        [
            (X0 + 0.1, 1.182, Z1 - 0.30),
            (X1 - 0.1, 1.182, Z1 - 0.30),
            (X1 - 0.1, 1.186, Z1 - 0.18),
            (X0 + 0.1, 1.186, Z1 - 0.18),
        ],
        "lak2",
        1.0,
        False,
        True,
        (0, 9, 2),
    )
    # oranje lampjes opzij
    for x in (-2.35, -0.1, 2.1):
        blok(M, D, (x - 0.05, 1.23, Z0 - 0.12), (x + 0.05, 1.243, Z0 - 0.06), "knipper", True)


def voorkant(M):
    """schuine wand boven de invoer, met een rooster waar de boer doorheen kijkt"""
    nx = lambda z: X1 + 0.10 + 0.30 * np.clip((z - Z1) / (Z2 - Z1), 0, 1)
    P = [(nx(Z0 + 0.5), -Y1, Z0 + 0.45), (nx(Z0), Y1, Z0 + 0.45), (nx(Z1), Y1, Z1), (nx(Z1), -Y1, Z1)]
    vlakje(M, D, P, "lak", 0.9, True, naar_=(9, 0, 2))
    for y in np.linspace(-1.02, 1.02, 13):
        balk(M, D, (nx(Z1), y, Z1), (nx(Z2), y, Z2), 0.022, 0.022, "lak")
    for z in (Z1, (Z1 + Z2) / 2, Z2):
        balk(M, D, (nx(z), -Y1, z), (nx(z), Y1, z), 0.08, 0.07, "lak", kant=(0, 0, 1))
    for y in (-1.17, 1.17):
        balk(M, D, (nx(Z1), y, Z1), (nx(Z2), y, Z2), 0.09, 0.08, "lak")
        balk(M, D, (X1 - 0.02, y, Z2), (nx(Z2), y, Z2), 0.08, 0.08, "lak")
        balk(M, D, (X1 + 0.03, y, Z0 - 0.1), (X1 + 0.10, y, Z1), 0.09, 0.08, "lak")
    # het huis van de snijrotor: een dichte koker schuin omhoog naar de bodem
    Q = [
        (3.20, Z0 - 0.02),
        (2.98, 0.66),
        (3.42, 0.48),
        (3.86, 0.62),
        (3.92, 1.02),
        (3.62, 1.66),
        (3.36, 1.84),
        (3.20, 1.84),
    ]
    V, T, N = plat(rond(Q, 0.07, 4), 1.02, "y")
    M.bij(D, V, T, N, "lak", ao=licht(V, N, 0.4, 1.5))
    # aandrijving opzij, onder een ronde gele kap
    for s in (1, -1):
        pijp(M, D, [(3.46, s * 1.02, 0.92), (3.46, s * 1.12, 0.92)], 0.27, "kunststof", 22)
        pijp(M, D, [(3.46, s * 1.12, 0.92), (3.46, s * 1.135, 0.92)], 0.17, "lak2", 18)
        blok(M, D, (3.30, min(s * 1.03, s * 1.10), 0.92), (3.62, max(s * 1.03, s * 1.10), 1.72), "kunststof")
    # messenbalk onder de rotor
    for i in range(20):
        y = -0.93 + i * 1.86 / 19
        blok(M, D, (3.05, y - 0.006, 0.56), (3.34, y + 0.006, 0.66), "metaal")


def onderstel(M):
    for s in (1, -1):
        balk(M, D, (X0 + 0.12, s * 0.44, 1.12), (3.2, s * 0.44, 1.12), 0.11, 0.22, "kunststof")
    for x in (X0 + 0.2, -1.7, 0.0, 1.6, 2.7):
        blok(M, D, (x - 0.05, -0.42, 1.04), (x + 0.05, 0.42, 1.18), "kunststof")
    for x in (AS, -AS):
        pijp(M, D, [(x, -YK + 0.05, RK), (x, YK - 0.05, RK)], 0.07, "kunststof", 12)
        for s in (1, -1):
            # bladveren
            for k in range(3):
                w = 0.52 - k * 0.13
                balk(
                    M, D, (x - w, s * 0.44, 0.86 - k * 0.035), (x + w, s * 0.44, 0.86 - k * 0.035), 0.09, 0.03, "metaal"
                )
    # spatborden over beide wielen, zwart
    for s in (1, -1):
        P = [
            (1.62, 0.80),
            (1.44, 1.24),
            (-1.44, 1.24),
            (-1.62, 0.80),
            (-1.59, 0.80),
            (-1.42, 1.21),
            (1.42, 1.21),
            (1.59, 0.80),
        ]
        for i in range(3):
            q = [P[i], P[i + 1], P[6 - i], P[7 - i]]
            V, T, N = plat(q, 0.33, "y", s * YK)
            M.bij(D, V, T, N, "kunststof", ao=0.8)
    # dissel: omhoog over de opraper heen, met twee cilinders, en dan omlaag naar het oog
    for s in (1, -1):
        balk(M, D, (2.9, s * 0.44, 1.14), (4.55, s * 0.36, 1.42), 0.14, 0.22, "lak")
        balk(M, D, (4.45, s * 0.36, 1.42), (DISSEL - 0.62, s * 0.10, 0.80), 0.13, 0.20, "lak")
        pijp(M, D, [(3.70, s * 0.36, 1.72), (4.24, s * 0.30, 1.62)], 0.055, "kunststof", 10)
        pijp(M, D, [(4.20, s * 0.30, 1.63), (4.86, s * 0.27, 1.36)], 0.032, "chroom", 9)
    blok(M, D, (4.40, -0.40, 1.30), (4.62, 0.40, 1.50), "lak")
    blok(M, D, (DISSEL - 0.72, -0.18, 0.64), (DISSEL - 0.34, 0.18, 0.90), "lak")
    pijp(M, D, [(DISSEL - 0.38, 0, 0.72), (DISSEL - 0.06, 0, 0.66)], 0.055, "metaal", 9)
    a = np.linspace(0, 2 * np.pi, 15)
    pijp(M, D, [(DISSEL + 0.055 * np.cos(q), 0.055 * np.sin(q), 0.64) for q in a], 0.026, "metaal", 7)
    # aftakas onder de dissel door, en de slangen erboven
    pijp(M, D, [(3.86, 0.0, 0.94), (4.75, 0.0, 0.98)], 0.055, "kunststof", 10)
    pijp(M, D, [(4.75, 0.0, 0.98), (DISSEL + 0.10, 0.0, 0.92)], 0.05, "knipper", 10)
    for i in range(4):
        y = -0.12 + i * 0.08
        P = [(3.9, y, 1.60), (4.6, y, 1.58), (5.5, y * 0.9, 1.36), (6.1, y * 0.8, 1.05), (DISSEL + 0.05, y * 0.7, 1.12)]
        pijp(M, D, kromme(P, 4), 0.013, "rubber", 5)
    # stootbalk, lampen en gevarendriehoeken
    d = X0 + 0.06
    pijp(M, D, [(d, -1.2, 0.58), (d, 1.2, 0.58)], 0.055, "kunststof", 10)
    balk(M, D, (d + 0.05, 0.46, 1.10), (d, 0.46, 0.58), 0.09, 0.08, "kunststof", True)
    blok(M, D, (d + 0.02, -1.18, 0.92), (d + 0.10, 1.18, 1.14), "kunststof")
    blok(M, D, (d - 0.02, 0.90, 0.95), (d + 0.02, 1.14, 1.11), "achterlicht", True)
    blok(M, D, (d - 0.02, 0.76, 0.95), (d + 0.02, 0.89, 1.11), "knipper", True)
    V, T, N = plat([(0.52, 0.95), (0.68, 0.95), (0.60, 1.09)], 0.012, "x", d + 0.005)
    M.spiegel(D, V, T, N, "remklauw")


def achterklep(M):
    """een grote klep die bovenaan scharniert, met kokers erop"""
    d, z0, z1 = X0 - 0.02, Z0 - 0.04, Z2 - 0.02
    for a, b in ((z0, Z1), (Z1, z1)):
        P = [(d, -1.18, a), (d, 1.18, a), (d, 1.18, b), (d, -1.18, b)]
        if a == z0:
            vlakje(M, "klep", P, "lak", 0.92, naar_=(-99, 0, 2))
            vlakje(M, "klep", [(x + 0.012, y, z) for x, y, z in P], "metaal", 0.6, naar_=(99, 0, 2))
    for y in np.linspace(-0.95, 0.95, 11):
        balk(M, "klep", (d, y, Z1), (d, y, z1), 0.022, 0.022, "lak")
    for y in (-1.19, -0.4, 0.4, 1.19):
        balk(M, "klep", (d - 0.045, y, z0), (d - 0.045, y, z1), 0.09, 0.08, "lak")
    for z in (z0 + 0.05, Z0 + 0.62, Z1, z1 - 0.03):
        balk(M, "klep", (d - 0.04, -1.22, z), (d - 0.04, 1.22, z), 0.09, 0.085, "lak", kant=(0, 0, 1))
    # borden met schuine strepen, en de armen van de klep
    for i in range(5):
        z = Z0 + 0.14 + i * 0.085
        blok(M, "klep", (d - 0.105, 0.92, z), (d - 0.088, 1.17, z + 0.085), "remklauw" if i % 2 else "wit", True)
    vlakje(
        M,
        "klep",
        [
            (d - 0.004, -0.36, Z1 - 0.32),
            (d - 0.004, 0.36, Z1 - 0.32),
            (d - 0.004, 0.36, Z1 - 0.18),
            (d - 0.004, -0.36, Z1 - 0.18),
        ],
        "lak2",
        1.0,
        naar_=(-99, 0, 2),
    )
    for s in (1, -1):
        balk(M, "klep", (X0 + 0.10, s * 1.29, Z2 + 0.01), (d, s * 1.25, Z2 - 0.06), 0.06, 0.10, "lak")


def opraper(M):
    """op de grond gezet; hangt aan OPHANG"""
    d = "opraper"
    hx, hz = HASPEL
    b = RAAPT / 2
    for s in (1, -1):
        P = [(3.36, 0.84), (3.52, 1.10), (4.02, 0.80), (4.42, 0.52), (4.42, 0.24), (4.10, 0.12), (3.72, 0.26)]
        V, T, N = plat(rond(P, 0.05, 3), 0.02, "y", s * (b + 0.04))
        M.bij(d, V, T, N, "lak", ao=licht(V, N, 0.0, 0.8))
        # tastwiel naast de opraper
        balk(M, d, (3.72, s * (b + 0.09), 0.60), (4.02, s * (b + 0.12), 0.24), 0.05, 0.06, "kunststof")
        pijp(M, d, [(4.02, s * (b + 0.10), 0.225), (4.02, s * (b + 0.25), 0.225)], 0.225, "rubber", 20)
        pijp(M, d, [(4.02, s * (b + 0.095), 0.225), (4.02, s * (b + 0.258), 0.225)], 0.125, "lak2", 14)
        # arm van de rol die het gras laag houdt
        balk(M, d, (3.62, s * (b - 0.02), 1.02), (4.62, s * (b - 0.02), 0.70), 0.03, 0.06, "lak")
    # goot van de haspel naar de rotor
    P = [(3.94, -b, 0.16), (3.94, b, 0.16), (3.60, b, 0.44), (3.60, -b, 0.44)]
    vlakje(M, d, P, "metaal", 0.7, True, naar_=(0, 0, 9))
    # banden waar de tanden tussendoor komen
    n = 15
    a = np.linspace(-0.40 * np.pi, 0.86 * np.pi, 6)
    for i in range(n):
        y = -b + (i + 0.5) * RAAPT / n
        P = [(hx + 0.205 * np.cos(q), y, hz + 0.205 * np.sin(q)) for q in a]
        for p, q in zip(P[:-1], P[1:]):
            m = (np.array(p) + q) / 2
            k = np.array((0, 0.052, 0))
            vlakje(M, d, [p - k, p + k, q + k, q - k], "metaal", 0.9, naar_=m * 2 - (hx, y, hz))
    pijp(M, d, [(4.60, -b + 0.04, 0.70), (4.60, b - 0.04, 0.70)], 0.075, "kunststof", 12)
    pijp(M, d, [(4.36, -b + 0.04, 0.80), (4.36, b - 0.04, 0.80)], 0.03, "lak", 8)
    for i in range(13):
        y = (i - 6) * 0.15
        pijp(M, d, [(4.36, y, 0.80), (4.16, y, 0.70), (3.80, y, 0.74)], 0.008, "metaal", 4)
    # haspel: vier rijen verende tanden
    d = "haspel"
    pijp(M, d, [(0, -b + 0.01, 0), (0, b - 0.01, 0)], 0.075, "kunststof", 10)
    for k in range(4):
        q = k * np.pi / 2
        u, v = np.array((np.cos(q), 0, np.sin(q))), np.array((-np.sin(q), 0, np.cos(q)))
        pijp(M, d, [u * 0.14 + (0, -b + 0.02, 0), u * 0.14 + (0, b - 0.02, 0)], 0.016, "metaal", 5)
        for i in range(n + 1):
            y = np.array((0, (i / n - 0.5) * (RAAPT - 0.06), 0))
            pijp(M, d, [u * 0.14 + y, u * 0.21 + v * 0.02 + y, u * 0.285 + v * 0.07 + y], 0.007, "knipper", 3)


def bodem(M):
    """latten van de bodemketting; src/opraapwagen.js schuift ze steeds een lat naar achteren"""
    n = int((X1 - X0 - 0.2) / LAT)
    for i in range(n):
        x = X0 + 0.42 + i * LAT
        for s in (1, -1):
            y0, y1 = (0.05, 1.05) if s > 0 else (-1.05, -0.05)
            blok(M, "bodem", (x - 0.022, y0, Z0 + 0.004), (x + 0.022, y1, Z0 + 0.035), "metaal")


def lading(M):
    """gras: een blok met een bobbelige bovenkant; staat op de vloer, achterkant op nul, een meter hoog en een meter lang"""
    lang, hoog = X1 - X0 - 0.12, Z2 - Z0 - 0.10
    nx, ny = 34, 14
    X, Y = np.meshgrid(np.linspace(0, lang, nx), np.linspace(-1.135, 1.135, ny), indexing="ij")
    los = np.random.default_rng(5)
    ruw = lambda s, k: gaussian_filter(los.normal(size=X.shape), s) * k
    Z = hoog - 0.10 + ruw(1.6, 0.22) + ruw(0.6, 0.05) - 0.10 * (abs(Y) / 1.135) ** 4
    gx, gy = np.gradient(Z, X[1, 0] - X[0, 0], Y[0, 1] - Y[0, 0])
    N = np.stack([-gx, -gy, np.ones_like(Z)], -1).reshape(-1, 3)
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    i, j = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), indexing="ij")
    q = (i * ny + j).ravel()
    T = np.vstack([np.stack([q, q + ny, q + ny + 1], 1), np.stack([q, q + ny + 1, q + 1], 1)])
    M.bij("vracht", np.stack([X, Y, Z], -1).reshape(-1, 3), T, N, "gras", ao=0.95)
    # de zijkanten, met wat bobbels zodat ze niet als een plank tussen de liggers staan
    for P, n in (
        ([(x, 1.135, z) for x, z in zip(X[:, -1], Z[:, -1])], (0, 1, 0)),
        ([(x, -1.135, z) for x, z in zip(X[:, 0], Z[:, 0])], (0, -1, 0)),
        ([(0, y, z) for y, z in zip(Y[0], Z[0])], (-1, 0, 0)),
        ([(lang, y, z) for y, z in zip(Y[-1], Z[-1])], (1, 0, 0)),
    ):
        P = np.array(P)
        n = np.array(n, float)
        k = 7
        t = np.linspace(0, 1, k)[:, None]
        V = np.stack([P * (1, 1, 0) + P * (0, 0, 1) * h for h in t])  # rijen van onder naar boven
        bult = gaussian_filter(los.normal(size=V.shape[:2]), 0.9) * 0.10
        bult[-1] = 0
        V = V - n * np.abs(bult)[..., None]
        m = len(P)
        i, j = np.meshgrid(np.arange(k - 1), np.arange(m - 1), indexing="ij")
        q = (i * m + j).ravel()
        T = np.vstack([np.stack([q, q + 1, q + m + 1], 1), np.stack([q, q + m + 1, q + m], 1)])
        V = V.reshape(-1, 3)
        if np.cross(V[T[0, 1]] - V[T[0, 0]], V[T[0, 2]] - V[T[0, 0]]) @ n < 0:
            T = T[:, ::-1]
        W = np.tile(n, (len(V), 1)) + los.normal(size=V.shape) * 0.22 + (0, 0, 0.25)
        W /= np.linalg.norm(W, axis=1, keepdims=True)
        M.bij("vracht", V, T, W, "gras", ao=np.repeat(0.62 + 0.33 * t[:, 0], m))


def wiel(M):
    """de brede band van de gele kipper op een gele velg"""
    G.RK, G.BK = RK, BK
    G.wiel(M)
    for q in M.delen["karwiel"]:
        m = np.asarray(q["m1"])
        q["m1"] = np.where((m == MAT["chroom"]) | (m == MAT["velg"]), MAT["lak2"], m)


def poot(M):
    x, y = POOT
    pijp(M, "poot", [(0, 0, 0.05), (0, 0, 0.95)], 0.035, "chroom", 9)
    blok(M, "poot", (-0.12, -0.10, 0.0), (0.12, 0.10, 0.04), "kunststof")
    pijp(M, D, [(x, y, 0.72), (x, y, 1.34)], 0.055, "lak", 10)


if __name__ == "__main__":
    M = Model()
    onderstel(M)
    zijwand(M)
    voorkant(M)
    achterklep(M)
    opraper(M)
    bodem(M)
    lading(M)
    hoop(M)
    wiel(M)
    poot(M)
    M.schrijf(
        "opraapwagen",
        dict(
            wielen=dict(kar=[0, YK, RK]),
            assen=[AS, -AS],
            dissel=DISSEL,
            ophang=OPHANG,
            haspel=HASPEL,
            breed=RAAPT,
            klep=KLEP,
            vloer=Z0,
            lat=LAT,
            poot=POOT,
            bak=[X0, X1, Y1, Z2],
        ),
    )
