"""Drie werktuigen voor de akker, in de hef van je eigen trekker: een vijfschaar wentelploeg, een rotorkopeg en een
vierrijige maïszaaier. Eigen ontwerp, zonder merk en kenteken. De maten zijn gewone maten: 95 cm tussen de scharen en 80 cm
onder het frame, een kopeg van drie meter met twaalf rotoren en een rol van 57 cm, en rijen op 75 cm.

python bouw/ploeg.py          maakt public/data/ploeg.*, kopeg.* en zaaier.*

x = vooruit, y = links, z = omhoog, meters. De trekhaak zit op x = LANG, de grond is z = 0 als het werktuig aan het werk is.
"""

from balen import balk, omwenteling_op
from maaier import plaat
from trekker import blok, licht, pijp, wiel
from voertuig import *

PLOEG = dict(breed=2.5, lang=2.9, as_=0.62, stap=0.95, diep=0.20)
KOPEG = dict(breed=3.0, lang=1.35, tanden=12, rol=[-0.62, 0.285])
ZAAIER = dict(breed=3.0, lang=1.75, rij=0.75, wiel=[0.28, 0.375, 0.32])


def bok(M, D, x, hoog=1.12, half=0.42, mat="lak"):
    """driepunts: hefarmen van de trekker, topstang en het frame waar ze aan vastzitten"""
    for s in (1, -1):
        balk(M, D, (x, half * s, 0.46), (x, 0.10 * s, hoog), 0.07, 0.10, mat)
        pijp(M, D, [(x, (half - 0.09) * s, 0.50), (x, (half + 0.09) * s, 0.50)], 0.03, "metaal", 10)
        # hefarm en hefstang van de trekker
        balk(M, D, (x, half * s, 0.50), (x + 0.86, 0.30 * s, 0.56), 0.035, 0.09, "kunststof")
        pijp(M, D, [(x + 0.42, 0.37 * s, 0.55), (x + 0.66, 0.35 * s, 1.02)], 0.022, "metaal", 8)
    balk(M, D, (x, -half, 0.50), (x, half, 0.50), 0.08, 0.10, mat)
    balk(M, D, (x, -0.13, hoog), (x, 0.13, hoog), 0.09, 0.12, mat)
    pijp(M, D, [(x + 0.02, 0, hoog + 0.02), (x + 0.30, 0, hoog)], 0.022, "chroom", 8)
    pijp(M, D, [(x + 0.26, 0, hoog), (x + 0.86, 0, hoog - 0.06)], 0.034, "kunststof", 8)
    for i in range(3):
        y = -0.09 + 0.09 * i
        P = [(x - 0.1, y * 1.6, hoog - 0.1), (x + 0.2, y * 1.8, hoog + 0.12), (x + 0.6, y, hoog - 0.02)]
        pijp(M, D, kromme([*P, (x + 0.86, y, hoog - 0.12)], 5), 0.011, "rubber", 5)


def borden(M, D, x, y, z):
    """rood-witte borden met lampen"""
    for i in range(4):
        q = z + i * 0.07
        V, T, N = plat([(y - 0.10, q), (y + 0.10, q + 0.04), (y + 0.10, q + 0.11), (y - 0.10, q + 0.07)], 0.006, "x", x)
        M.spiegel(D, V, T, N, "wit" if i % 2 else "remklauw", ao=0.9)
    blok(M, D, (x - 0.03, y - 0.09, z - 0.10), (x + 0.02, y + 0.02, z - 0.02), "achterlicht", True)
    blok(M, D, (x - 0.03, y + 0.02, z - 0.10), (x + 0.02, y + 0.09, z - 0.02), "knipper", True)


# ---- ploeg ----
def rister(M, D, x, y, om):
    """een schaar met risterplaat, onder (om = 1) of boven (om = -1) de as; gooit de grond naar links"""
    nu, nv = 15, 8
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing="ij")
    voet = -(PLOEG["as_"] + PLOEG["diep"])
    # voorop snijdt hij recht af, naar achteren krult hij om en over
    X = x + 0.34 - 0.98 * u - 0.10 * v
    Y = y - 0.26 + 0.50 * u**1.25 + (0.05 + 0.30 * u**1.5) * v**2.2 - 0.05 * np.sin(np.pi * v) * (1 - u)
    Z = voet + (0.04 + 0.42 * (1 - 0.35 * (1 - u) ** 3)) * v + 0.05 * u + 0.015
    V = np.stack([X, Y, Z], -1)
    N = np.cross(np.gradient(V, axis=0), np.gradient(V, axis=1))
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing="ij")
    q = (i * nv + j).ravel()
    T = np.vstack([np.stack([q, q + nv, q + nv + 1], 1), np.stack([q, q + nv + 1, q + 1], 1)])
    e = np.cross(
        V.reshape(-1, 3)[T[:, 1]] - V.reshape(-1, 3)[T[:, 0]], V.reshape(-1, 3)[T[:, 2]] - V.reshape(-1, 3)[T[:, 0]]
    )
    if (e * N.reshape(-1, 3)[T[:, 0]]).sum() < 0:
        T = T[:, ::-1]

    def zet(V, T, N, mat, ao=0.9):
        k = np.array([1, 1, om])
        M.bij(D, V * k, T if om > 0 else T[:, ::-1], N * k, mat, ao=ao)

    V, N = V.reshape(-1, 3), N.reshape(-1, 3)
    zet(V + N * 0.006, T, N, "chroom")
    zet(V - N * 0.006, T[:, ::-1], -N, "lak2", 0.7)
    # schaar: een dik mes langs de onderkant
    P = np.array([(x + 0.52, y - 0.30), (x + 0.36, y - 0.32), (x - 0.24, y + 0.08), (x - 0.14, y + 0.14)])
    Va, Ta, Na = plat(P, 0.012, "z", 0.0)
    Va[:, 2] += voet + 0.025
    zet(Va, Ta, Na, "metaal")
    # zool en ondergrondse stijl
    Va, Ta, Na = plat(
        [(x + 0.30, voet), (x + 0.30, voet + 0.13), (x - 0.42, voet + 0.13), (x - 0.42, voet)], 0.012, "y", y - 0.29
    )
    zet(Va, Ta, Na, "metaal", 0.8)
    H = [
        (x + 0.14, voet + 0.10),
        (x - 0.10, voet + 0.10),
        (x - 0.16, -0.34),
        (x - 0.02, -0.02),
        (x + 0.22, -0.02),
        (x + 0.06, -0.36),
    ]
    Va, Ta, Na = plat(rond(H, 0.08), 0.022, "y", y - 0.22)
    zet(Va, Ta, Na, "lak")
    # voorschaartje
    Va, Ta, Na = plat(
        [(x + 0.56, voet + 0.42), (x + 0.56, voet + 0.24), (x + 0.36, voet + 0.22), (x + 0.32, voet + 0.40)],
        0.008,
        "y",
        y - 0.20,
    )
    zet(Va, Ta, Na, "chroom")
    pijp(M, D, [(x + 0.44, y - 0.21, om * (voet + 0.34)), (x + 0.40, y - 0.22, -0.03 * om)], 0.022, "metaal", 7)


def ploeg(M):
    x0 = PLOEG["lang"] - 0.86
    bok(M, "bok", x0, 1.18)
    z = PLOEG["as_"]
    # draaikop, en de wentelcilinder
    pijp(M, "bok", [(x0 - 0.42, 0, z), (x0 + 0.05, 0, z)], 0.13, "lak2", 16)
    balk(M, "bok", (x0 - 0.05, 0, z), (x0 - 0.05, 0, 1.14), 0.16, 0.14, "lak")
    pijp(M, "bok", [(x0 - 0.15, 0.03, 1.10), (x0 - 0.30, 0.17, z + 0.10)], 0.036, "chroom", 9)
    # vanaf hier draait alles om de as: z = 0 is de as
    D = "ploeg"
    X = [x0 - 0.72 - i * PLOEG["stap"] for i in range(5)]
    Y = [1.0 - 0.5 * i for i in range(5)]
    pijp(M, D, [(x0 - 0.62, 0, 0), (x0 - 0.38, 0, 0)], 0.10, "metaal", 14)
    balk(M, D, (x0 - 0.52, -0.1, 0), (x0 - 0.52, 1.0, 0), 0.12, 0.12, "lak")
    a, b = np.array((X[0] + 0.42, Y[0] + 0.02, 0.0)), np.array((X[4] - 0.40, Y[4] - 0.20, 0.0))
    balk(M, D, tuple(a), tuple(b), 0.13, 0.15, "lak")
    # schoor
    balk(M, D, (x0 - 0.50, 0, 0), (X[1] - 0.2, Y[1] - 0.05, 0), 0.07, 0.09, "lak")
    for x, y in zip(X, Y):
        blok(M, D, (x - 0.16, y - 0.27, -0.11), (x + 0.24, y - 0.05, 0.11), "lak2")
        for dx in (-0.09, 0.05, 0.17):
            for s in (1, -1):
                pijp(M, D, [(x + dx, y - 0.16, 0.10 * s), (x + dx, y - 0.16, 0.13 * s)], 0.018, "metaal", 6)
        for om in (1, -1):
            rister(M, D, x, y, om)
    # schijfkouters bij de laatste schaar
    for om in (1, -1):
        x, y = X[4] + 0.55, Y[4] - 0.31
        pijp(M, D, [(x, y - 0.008, -0.52 * om), (x, y + 0.008, -0.52 * om)], 0.25, "chroom", 26)
        balk(M, D, (x, y + 0.05, -0.52 * om), (x + 0.02, y + 0.10, -0.02 * om), 0.03, 0.06, "metaal")
        pijp(M, D, [(x, y - 0.03, -0.52 * om), (x, y + 0.07, -0.52 * om)], 0.05, "kunststof", 10)
    # arm van het steunwiel, achter
    balk(M, D, (X[4] + 0.10, Y[4] + 0.30, 0), (X[4] - 0.30, Y[4] + 0.98, 0), 0.08, 0.10, "lak2")
    wiel(M, "steunwiel", 0.33, 0.11, 16, 0.18)
    return dict(steun=[X[4] - 0.30, Y[4] + 1.10, 0.33])


# ---- rotorkopeg ----
def kopeg(M):
    D = "kopeg"
    x0 = KOPEG["lang"] - 0.86
    h = 1.5
    bok(M, D, x0, 1.16)
    # de bak met de tandwielen, met ribben en bouten
    P = [(0.18, 0.30), (0.20, 0.42), (0.13, 0.50), (-0.13, 0.50), (-0.20, 0.42), (-0.18, 0.30)]
    V, T, N = plat(rond(P, 0.02), h - 0.02, "y", 0.0)
    M.bij(D, V, T, N, "lak", ao=licht(V, N, 0.2, 0.5))
    for y in np.linspace(-1.36, 1.36, 13):
        blok(M, D, (-0.21, y - 0.012, 0.30), (0.21, y + 0.012, 0.46), "lak")
    # kast met aftakas, en de schoren van de bok
    blok(M, D, (-0.15, -0.17, 0.48), (0.19, 0.17, 0.80), "kunststof")
    pijp(M, D, [(0.19, 0, 0.66), (0.30, 0, 0.66)], 0.075, "kunststof", 12)
    pijp(M, D, [(0.30, 0, 0.66), (x0 + 0.86, 0, 0.72)], 0.055, "plaat", 10)
    for s in (1, -1):
        balk(M, D, (x0, 0.42 * s, 0.52), (-0.02, 0.66 * s, 0.52), 0.08, 0.08, "lak")
        balk(M, D, (x0 - 0.02, 0.11 * s, 1.12), (-0.12, 0.62 * s, 0.52), 0.05, 0.08, "lak")
        # zijplaten in de grond
        V, T, N = plat([(0.40, 0.03), (0.44, 0.42), (-0.32, 0.42), (-0.40, 0.03)], 0.007, "y", s * (h + 0.01))
        M.bij(D, V, T, N, "lak2", ao=0.85)
        # armen naar de rol, met gaten en pennen voor de diepte
        balk(M, D, (0.04, s * 1.42, 0.46), (KOPEG["rol"][0], s * 1.42, 0.40), 0.05, 0.12, "lak")
        blok(
            M,
            D,
            (KOPEG["rol"][0] - 0.05, s * 1.42 - 0.03, 0.25),
            (KOPEG["rol"][0] + 0.05, s * 1.42 + 0.03, 0.44),
            "lak",
        )
        blok(M, D, (-0.32, s * 1.36 - 0.03, 0.42), (-0.22, s * 1.36 + 0.03, 0.72), "lak2")
    # egalisatiebalk achter de tanden
    blok(M, D, (-0.33, -1.44, 0.05), (-0.30, 1.44, 0.22), "metaal")
    for y in (-1.0, 0, 1.0):
        pijp(M, D, [(-0.315, y, 0.20), (-0.22, y, 0.52)], 0.018, "chroom", 7)
    # schrapers tegen de rol
    balk(M, D, (KOPEG["rol"][0] - 0.34, -1.42, 0.30), (KOPEG["rol"][0] - 0.34, 1.42, 0.30), 0.05, 0.05, "lak")
    for s in (1, -1):
        balk(M, D, (KOPEG["rol"][0], 1.42 * s, 0.38), (KOPEG["rol"][0] - 0.34, 1.42 * s, 0.30), 0.05, 0.06, "lak")
    for y in np.linspace(-1.32, 1.32, 17):
        balk(M, D, (KOPEG["rol"][0] - 0.33, y, 0.29), (KOPEG["rol"][0] - 0.24, y, 0.20), 0.05, 0.012, "metaal")
    borden(M, D, KOPEG["rol"][0] - 0.40, 1.22, 0.62)
    balk(M, D, (KOPEG["rol"][0] - 0.37, -1.3, 0.50), (KOPEG["rol"][0] - 0.37, 1.3, 0.50), 0.04, 0.04, "lak2")
    for s in (1, -1):
        balk(M, D, (KOPEG["rol"][0] - 0.34, 1.1 * s, 0.30), (KOPEG["rol"][0] - 0.37, 1.1 * s, 0.50), 0.03, 0.05, "lak2")
    # een rotor met twee messen, om zijn eigen as; nul op de grond
    pijp(M, "tand", [(0, 0, 0.18), (0, 0, 0.31)], 0.085, "metaal", 12)
    for s in (1, -1):
        V, T, N = plat([(s * 0.13, 0.24), (s * 0.05, 0.24), (s * 0.075, -0.12), (s * 0.115, -0.12)], 0.009, "y", 0.0)
        M.bij("tand", V, T, N, "chroom", ao=0.7)
    blok(M, "tand", (-0.12, -0.03, 0.21), (0.12, 0.03, 0.25), "metaal")
    # de rol: een buis met tanden, om zijn eigen as
    r = KOPEG["rol"][1]
    pijp(M, "rol", [(0, -1.38, 0), (0, 1.38, 0)], 0.20, "metaal", 20)
    pijp(M, "rol", [(0, -1.42, 0), (0, 1.42, 0)], 0.04, "kunststof", 10)
    for i, y in enumerate(np.linspace(-1.34, 1.34, 20)):
        n = 12
        for j in range(n):
            q = 2 * np.pi * (j + 0.5 * (i % 2)) / n
            c, k = np.cos(q), np.sin(q)
            A = np.array([(0.19, -0.035), (r, -0.014), (r, 0.014), (0.19, 0.035)])
            V, T, N = plat([(a * c - b * k, a * k + b * c) for a, b in A], 0.012, "y", y)
            M.bij("rol", V, T, N, "chroom", ao=0.85)
    return dict(tand=[[0.0, float(y)] for y in np.linspace(-1.375, 1.375, KOPEG["tanden"])])


# ---- zaaier ----
def zaaier(M):
    D = "zaaier"
    x0 = ZAAIER["lang"] - 0.86
    bok(M, D, x0, 1.16)
    # dwarsbalk
    balk(M, D, (0.62, -1.36, 0.60), (0.62, 1.36, 0.60), 0.13, 0.13, "lak")
    for s in (1, -1):
        balk(M, D, (x0, 0.42 * s, 0.52), (0.64, 0.42 * s, 0.60), 0.10, 0.10, "lak")
        balk(M, D, (x0, 0.12 * s, 1.12), (0.62, 0.34 * s, 0.66), 0.05, 0.08, "lak")
    # ventilator voor het vacuüm
    pijp(M, D, [(0.70, 0.02, 0.98), (0.70, 0.18, 0.98)], 0.23, "kunststof", 24)
    pijp(M, D, [(0.70, 0.18, 0.98), (0.70, 0.21, 0.98)], 0.09, "metaal", 14)
    blok(M, D, (0.56, -0.10, 0.66), (0.80, 0.12, 0.80), "lak2")
    # kunstmestbak, met schuine onderkant en een deksel
    P = [(0.10, 1.02), (0.34, 1.02), (0.52, 1.30), (0.52, 1.52), (-0.10, 1.52), (-0.10, 1.30)]
    V, T, N = plat(rond(P, 0.03), 1.22, "y", 0.0)
    M.bij(D, V, T, N, "lak", ao=licht(V, N, 0.9, 1.5))
    V, T, N = plat(rond([(-0.13, 1.52), (0.55, 1.52), (0.50, 1.59), (-0.08, 1.59)], 0.02), 1.25, "y", 0.0)
    M.bij(D, V, T, N, "kunststof", ao=0.95)
    for y in (-0.6, 0.6):
        blok(M, D, (0.545, y - 0.09, 1.50), (0.57, y + 0.09, 1.56), "metaal")
        balk(M, D, (0.62, y, 0.66), (0.24, y, 1.04), 0.05, 0.07, "lak2")
    # vier zaaielementen
    rijen = [(i - 1.5) * ZAAIER["rij"] for i in range(4)]
    for y in rijen:
        # parallellogram
        for z in (0.52, 0.68):
            for d in (-0.07, 0.07):
                balk(M, D, (0.56, y + d, z), (0.14, y + d, z - 0.04), 0.018, 0.05, "lak2")
        V, T, N = plat(
            rond([(0.20, 0.30), (0.18, 0.70), (-0.10, 0.72), (-0.66, 0.46), (-0.66, 0.36), (-0.10, 0.28)], 0.04),
            0.045,
            "y",
            y,
        )
        M.bij(D, V, T, N, "lak", ao=licht(V, N, 0.1, 0.8))
        # zaadbak van een kleine vijftig liter
        V, T, N = plat(rond([(0.20, 0.76), (0.27, 1.02), (-0.21, 1.02), (-0.14, 0.76)], 0.04), 0.19, "y", y)
        M.bij(D, V, T, N, "kunststof", ao=licht(V, N, 0.5, 1.0))
        V, T, N = plat(rond([(0.29, 1.02), (0.25, 1.08), (-0.19, 1.08), (-0.23, 1.02)], 0.02), 0.205, "y", y)
        M.bij(D, V, T, N, "geel" if "geel" in MAT else "plaat", ao=0.95)
        # zaaischijf in zijn huis, met een slang naar de ventilator
        pijp(M, D, [(0.02, y + 0.05, 0.62), (0.02, y + 0.13, 0.62)], 0.15, "metaal", 20)
        P = [(0.02, y + 0.14, 0.66), (0.20, y + 0.20, 0.92), (0.45, y * 0.6 + 0.12, 0.90), (0.66, 0.06, 1.0)]
        pijp(M, D, kromme(P, 6), 0.024, "rubber", 7)
        # slang met kunstmest
        pijp(
            M,
            D,
            kromme([(0.22, y, 1.04), (0.36, y - 0.12, 0.76), (0.30, y - 0.10, 0.30), (0.24, y - 0.07, 0.04)], 5),
            0.02,
            "rubber",
            7,
        )
        # twee snijschijven in een V, dieptewielen ernaast en twee drukwielen erachter
        for s in (1, -1):
            pijp(M, D, [(0.05, y + s * 0.022, 0.13), (0.05, y + s * 0.030, 0.13)], 0.19, "chroom", 24)
            pijp(M, D, [(-0.10, y + s * 0.085, 0.20), (-0.10, y + s * 0.15, 0.20)], 0.20, "rubber", 20)
            pijp(M, D, [(-0.10, y + s * 0.150, 0.20), (-0.10, y + s * 0.158, 0.20)], 0.12, "lak2", 16)
            pijp(M, D, [(-0.62, y + s * 0.035, 0.155), (-0.62, y + s * 0.075, 0.175)], 0.165, "rubber", 18)
            pijp(M, D, [(-0.62, y + s * 0.075, 0.175), (-0.62, y + s * 0.083, 0.178)], 0.10, "lak2", 14)
            balk(M, D, (-0.60, y + s * 0.095, 0.18), (-0.52, y + s * 0.05, 0.42), 0.02, 0.05, "lak2")
        # veer en hendel voor de druk
        pijp(M, D, [(0.44, y, 0.72), (0.10, y, 0.60)], 0.026, "metaal", 8)
        pijp(M, D, [(-0.44, y, 0.45), (-0.50, y, 0.60)], 0.012, "metaal", 6)
    # markeurs, rechtop geklapt
    for s in (1, -1):
        balk(M, D, (0.62, 1.42 * s, 0.62), (0.62, 1.42 * s, 1.95), 0.05, 0.05, "lak2")
        balk(M, D, (0.62, 1.42 * s, 1.95), (0.62, 0.72 * s, 2.02), 0.04, 0.04, "lak2")
        pijp(M, D, [(0.61, 0.70 * s, 1.90), (0.63, 0.70 * s, 1.90)], 0.16, "chroom", 20)
        pijp(M, D, [(0.62, 1.36 * s, 0.70), (0.62, 1.40 * s, 1.30)], 0.024, "chroom", 8)
        balk(M, D, (0.62, 0.375 * s, 0.56), (ZAAIER["wiel"][0] + 0.05, 0.375 * s, 0.34), 0.05, 0.07, "lak2")
    borden(M, D, -0.16, 1.02, 1.30)
    wiel(M, "zwiel", ZAAIER["wiel"][2], 0.065, 18, 0.19)
    return dict(rijen=[float(y) for y in rijen])


if __name__ == "__main__":
    for naam, maak, maat in (("ploeg", ploeg, PLOEG), ("kopeg", kopeg, KOPEG), ("zaaier", zaaier, ZAAIER)):
        M = Model()
        erbij = maak(M)
        M.schrijf(naam, {k.rstrip("_"): v for k, v in maat.items()} | erbij)
