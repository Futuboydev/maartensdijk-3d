"""Wat alle grote trekkers met elkaar delen: onderstel, trekhaak, stoel, stuur, spiegels en de maten van de cabine.

De buitenkant staat in bouw/trekkervormen.py, dat ook het model maakt. Zonder merk en zonder kenteken.
x = vooruit, y = links, z = omhoog, meters. De achteras staat op x = 0. De maten zijn die van een trekker van 300 pk.
Losse vormen komen uit trekker.py, de bestuurder zet src/trekker.js op de stoel.
"""

from leven import stel
from trekker import blok, omwenteling_op, pijp
from voertuig import *

RA, BA, YA = 1.02, 0.34, 0.92  # achterwiel: straal, halve breedte, plek opzij
RV, BV, YV = 0.79, 0.27, 0.95
AS = 2.90  # voorwielen zoveel meter voor de achterwielen
HAAK = -1.25  # trekhaak achter de achteras
VLOER = 1.42
D = "trekker"


def ruit(M, onder, boven, n=1):
    """gebogen ruit tussen twee lijnen met evenveel punten"""
    A, B = np.array(onder, float), np.array(boven, float)
    k = len(A)
    V = np.vstack([A + (B - A) * t for t in np.linspace(0, 1, n + 1)])
    langs = np.gradient(A + (B - A) * 0.5, axis=0)
    N = np.cross(langs, B - A)
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    N = np.vstack([N] * (n + 1))
    uit = V * [1, 1, 0] - [0.3, 0, 0]
    if (N * uit).sum() < 0:
        N = -N
    T = [
        t
        for j in range(n)
        for i in range(k - 1)
        for q in [j * k + i]
        for t in ((q, q + 1, q + k + 1), (q, q + k + 1, q + k))
    ]
    T = np.array(T)
    e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    fout = (e * N[T[:, 0]]).sum(1) < 0
    T[fout] = T[fout][:, ::-1]
    return V, T, N


def frontgewicht(M, lak="kunststof"):
    """met trekpen, rond afgewerkt"""
    R = Rooster((3.66, 0, 0.55), (4.42, 0.56, 1.14), 0.016)
    g = doos(R, (4.08, 0, 0.84), (0.27, 0.48, 0.23), 0.09)
    g = smax(g, R.x + 0.5 * R.y**2 - 4.32, 0.05)
    stel(M, D, R, g, 220, lak)
    blok(M, D, (3.62, 0.16, 0.76), (3.86, 0.26, 0.92), "metaal", True)
    blok(M, D, (4.305, -0.30, 0.86), (4.33, 0.30, 0.885), "remklauw")


def onderstel(M, gewicht=frontgewicht):
    blok(M, D, (1.0, -0.30, 0.78), (3.72, 0.30, 1.14), "kunststof")
    blok(M, D, (-0.62, -0.36, 0.72), (1.1, 0.36, 1.30), "kunststof")
    pijp(M, D, [(0, -0.70, RA), (0, 0.70, RA)], 0.21, "kunststof", 14)
    pijp(M, D, [(AS, -0.80, RV), (AS, 0.80, RV)], 0.11, "kunststof", 12)
    blok(M, D, (AS - 0.24, -0.26, 0.62), (AS + 0.24, 0.26, 1.02), "kunststof")
    # veerpoten van de vooras
    pijp(M, D, [(AS - 0.05, 0.40, 0.80), (AS - 0.30, 0.31, 1.16)], 0.045, "chroom", 8, True)
    gewicht(M)
    # tank links en accubak rechts, met treden links
    R = Rooster((1.05, 0.28, 0.55), (2.00, 0.88, 1.36), 0.018)
    stel(M, "half", R, doos(R, (1.55, 0.55, 0.95), (0.36, 0.27, 0.34), 0.10), 130, "kunststof")
    for i, h in enumerate((0.52, 0.84, 1.14)):
        blok(M, D, (1.20, 0.80 - 0.02 * i, h), (1.62, 1.06 - i * 0.06, h + 0.035), "metaal", True)
    for x in (1.19, 1.61):
        blok(M, D, (x, 0.98, 0.50), (x + 0.025, 1.03, 1.18), "kunststof", True)
    # luchtketels
    pijp(M, D, [(0.92, 0.42, 0.66), (1.78, 0.42, 0.66)], 0.095, "metaal", 12, True)
    # hefinrichting, topstang, trekhaak en aftakas
    pijp(M, D, [(-0.30, 0.34, 0.74), (-1.28, 0.46, 0.68)], 0.042, "kunststof", 8, True)
    pijp(M, D, [(-0.72, 0.36, 1.32), (-0.98, 0.42, 0.72)], 0.030, "chroom", 7, True)
    pijp(M, D, [(-0.55, 0, 1.18), (-1.05, 0, 1.12)], 0.034, "metaal", 7)
    blok(M, D, (HAAK - 0.05, -0.09, 0.50), (-0.50, 0.09, 0.59), "metaal")
    blok(M, D, (-0.72, -0.16, 0.50), (-0.58, 0.16, 1.00), "kunststof")
    # snelkoppelingen
    for i in range(4):
        for h, m in ((1.12, "remklauw"), (1.21, "metaal")):
            pijp(M, D, [(-0.60, 0.14 + i * 0.055, h), (-0.70, 0.14 + i * 0.055, h)], 0.020, m, 7, True)


# omtrek van de cabine aan een kant, van voor naar achter: onderkant volgt het spatbord
ONDER = [(1.40, 0.0, 2.03), (1.385, 0.24, 2.02), (1.32, 0.48, 1.92), (1.20, 0.68, 1.62), (1.14, 0.74, 1.50)]
ZIJ = [(1.14, 0.74, 1.50), (0.98, 0.755, 1.68), (0.72, 0.77, 1.93), (0.40, 0.785, 2.10), (0.02, 0.79, 2.17)]
ZIJ2 = [(0.02, 0.79, 2.17), (-0.36, 0.78, 2.11), (-0.72, 0.74, 1.93)]
ACHTER = [(-0.72, 0.74, 1.93), (-0.80, 0.60, 1.62), (-0.84, 0.30, 1.60), (-0.85, 0.0, 1.60)]
DAK = 2.99


def binnen(M):
    # stoel met kuip, hoofdsteun en armleuning
    R = Rooster((-0.46, 0, VLOER), (0.46, 0.40, 2.72), 0.018)
    s = doos(R, (0.15, 0, 1.70), (0.26, 0.26, 0.065), 0.055)
    s = smin(s, doos(R, (0.15, 0.235, 1.735), (0.24, 0.045, 0.07), 0.04), 0.05)
    rug = R.x + 0.16 * (R.z - 1.72)
    s = smin(
        s,
        doos(R, (0, 0, 2.05), (0.06, 0.24, 0.36), 0.055) * 0 + staaf(R, (-0.13, 0, 1.76), (-0.20, 0, 2.30), 0.10),
        0.02,
    )
    s = smin(s, smax(np.abs(rug + 0.14) - 0.055, doos(R, (-0.18, 0, 2.03), (0.3, 0.25, 0.34), 0.10), 0.05), 0.04)
    s = np.minimum(s, doos(R, (-0.235, 0, 2.52), (0.05, 0.14, 0.10), 0.045))
    s = np.minimum(s, doos(R, (0.13, 0, 1.54), (0.17, 0.17, 0.12), 0.03))
    leer = lambda v, n: np.where(
        v[:, 2] < 1.62, MAT["kunststof"], np.where(abs(v[:, 1]) > 0.19, MAT["leer"], MAT["stof"])
    )
    stel(M, D, R, s, 260, leer)
    # rechts de armleuning met rijhendel en scherm
    blok(M, D, (0.02, -0.43, 1.88), (0.52, -0.31, 1.95), "kunststof")
    blok(M, D, (0.05, -0.41, 1.66), (0.15, -0.33, 1.88), "kunststof")
    pijp(M, D, [(0.44, -0.37, 1.95), (0.47, -0.37, 2.06)], [0.018, 0.034], "remklauw", 9)
    pijp(M, D, [(0.52, -0.40, 1.93), (0.66, -0.46, 2.06)], 0.014, "kunststof", 6)
    scherm(M, (0.68, -0.47, 2.16), 0.27, 0.15, 0.45, 1)
    # stuurkolom en dashboard
    pijp(M, D, [(1.00, 0, VLOER), (0.86, 0, 1.78), (0.68, 0, 1.96)], 0.045, "kunststof", 9)
    blok(M, D, (0.98, -0.30, 1.72), (1.16, 0.30, 1.92), "kunststof")
    scherm(M, (0.93, 0, 1.99), 0.25, 0.125, 0.0, 0)
    # pedalen
    for y in (-0.16, -0.27):
        blok(M, D, (0.92, y - 0.04, VLOER + 0.03), (0.95, y + 0.04, VLOER + 0.20), "metaal")
    # tweede stoel links achterin
    blok(M, D, (-0.18, 0.42, 1.78), (0.14, 0.66, 1.84), "stof")
    blok(M, D, (-0.24, 0.42, 1.80), (-0.18, 0.66, 2.22), "stof")
    # het stuur draait mee
    a = np.linspace(0, 2 * np.pi, 25)
    pijp(M, "stuur", [(0.20 * np.cos(q), 0.20 * np.sin(q), 0) for q in a], 0.015, "leer", 7)
    for q in (0.5, 2.64, 4.71):
        pijp(M, "stuur", [(0, 0, -0.02), (0.195 * np.sin(q), 0.195 * np.cos(q), 0)], 0.012, "metaal", 6)
    omwenteling_op(M, "stuur", (0, 0, -0.03), [(0.0, 0.05), (0.05, 0.045), (0.06, 0.02), (0.05, 0.0)], "kunststof")


def scherm(M, c, b, h, draai, helft):
    """beeldscherm naar de bestuurder toe; draai = hoeveel het naar links kijkt, helft = welk stuk van het
    doek uit src/klokken.js erop staat: 0 de meters, 1 de kaart"""
    P = np.array([(-b / 2, -h / 2), (b / 2, -h / 2), (b / 2, h / 2), (-b / 2, h / 2)])
    co, si = np.cos(draai), np.sin(draai)

    def zet(V, N):
        # het vlak kijkt naar achteren (-x) en iets omhoog
        X = np.stack([V[:, 0] + 0.35 * V[:, 2], V[:, 1], V[:, 2]], 1)
        d = np.array([[co, si, 0], [-si, co, 0], [0, 0, 1]])
        return X @ d.T + c, N @ d.T

    V, T, N = plat(rond(P + np.sign(P) * 0.012, 0.015, 3), 0.012, "x", 0.012)
    M.bij(D, *(lambda q: (q[0], T, q[1]))(zet(V, N)), "pianolak")
    V = np.array([(-0.003, y, z) for y, z in P])
    N = np.tile([-0.94, 0, 0.33], (4, 1))
    T = np.array([(0, 2, 1), (0, 3, 2)])
    v = helft / 2
    uv = [(1, v), (0, v), (0, v + 0.5), (1, v + 0.5)]
    W, N = zet(V, N)
    e = np.cross(W[1] - W[0], W[2] - W[0])
    M.bij(D, W, T if -e @ N[0] > 0 else T[:, ::-1], N, "scherm", uv=uv)


def spiegels(M):
    # aan een stevige arm, en de ruitenwisser
    pijp(M, D, [(1.00, 0.80, 2.86), (1.16, 1.12, 2.84), (1.16, 1.18, 2.70)], 0.017, "pianolak", 6, True)
    V, T, N = plat(rond([(1.06, 2.28), (1.30, 2.28), (1.30, 2.74), (1.06, 2.74)], 0.05, 4), 0.03, "x", 1.18)
    M.spiegel(D, V, T, N, "pianolak")
    V, T, N = plat(rond([(1.08, 2.30), (1.28, 2.30), (1.28, 2.72), (1.08, 2.72)], 0.04, 4), 0.004, "x", 1.147)
    M.spiegel(D, V, T, N, "spiegel")
    pijp(M, D, [(1.43, 0.02, 2.04), (1.33, -0.34, 2.42)], 0.008, "kunststof", 5)


def schrijf(M, naam, rv=RV):
    for q in M.delen.pop("half"):
        M.spiegel(D, q["V"], q["T"], q["N"], q["m1"], ao=q["ao"], binnen=q["bin"])
    M.schrijf(
        naam,
        dict(
            wielen=dict(achter=[0, YA, RA], voor=[AS, YV, rv]),
            haak=HAAK,
            voor=4.35,
            stoel=[0.15, 1.80],
            stuur=[0.66, 0, 1.98],
            stuurhoek=0.68,
        ),
    )
