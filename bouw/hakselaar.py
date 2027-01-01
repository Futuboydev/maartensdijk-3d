"""Zelfrijdende maïshakselaar. Eigen ontwerp in de vorm van een grote moderne hakselaar, zonder merk en zonder kenteken.

python bouw/hakselaar.py          maakt public/data/hakselaar.bin en hakselaar.json

x = vooruit, y = links, z = omhoog, meters. De vooras, met de grote wielen, staat op x = 0; hij stuurt met de achterwielen.
Losse delen: de maïsbek (draait om zijn ophanging omhoog) met twee vleugels die inklappen, een trommel daarin, de grasbek met zijn haspel en vijzel, de uitwerppijp (draait op zijn voet), de klep
aan het eind van de pijp, het stuur en de wielen.
"""

from balen import balk
from grotetrekker import ruit
from leven import stel
from trekker import blok, licht, omwenteling, omwenteling_op, pijp, wiel
from voertuig import *

RA, BA, YA = 0.98, 0.37, 1.12  # voorwiel: straal, halve breedte, plek opzij
RV, BV, YV = 0.66, 0.25, 1.10  # achterwiel
AS = -3.05  # plek van de achteras
VLOER = 1.86  # vloer van de cabine
VOET = [-1.12, 3.02]  # hier draait de uitwerppijp: x en hoogte
EIND = [-4.55, 2.04]  # het eind van de pijp, gemeten vanaf de voet als hij naar achteren wijst
OPHANG = [1.62, 0.92]  # hieraan hangt de maïsbek
BREED = 6.0  # acht rijen maïs
VLEUGEL = (1.5, 0.46)  # hier scharnieren de vleugels: y en hoogte vanaf de ophanging
TROMMELS = [-2.25, -0.75, 0.75, 2.25]  # de buitenste twee zitten aan de vleugels
GRAS = 3.0  # zo breed raapt de grasbek
HASPEL = (1.02, -0.62)  # as van de haspel met tanden, vanaf de ophanging
VIJZEL = (0.52, -0.34)  # en van de vijzel die het gras naar het midden brengt
D = "hakselaar"


def flank(z):
    """zo ver naar buiten zit de zijkant van de motorkap op deze hoogte"""
    return np.minimum(1.266, 1.21 - 0.30 * (np.asarray(z, float) - 2.25))


def lap(M, onder, boven, mat, uit):
    """strook op de zijkant van de motorkap, tussen twee lijnen (x, z); hij volgt de bolling en ligt er zo ver bovenop"""
    P = np.array([*onder, *boven], float)
    n = len(onder)
    V = np.column_stack([P[:, 0], flank(P[:, 1]) + uit, P[:, 1]])
    i = np.arange(n - 1)
    T = np.vstack([np.column_stack([i, i + n + 1, i + 1]), np.column_stack([i, i + n, i + n + 1])])
    if np.cross(V[T[0, 1]] - V[T[0, 0]], V[T[0, 2]] - V[T[0, 0]])[1] < 0:
        T = T[:, ::-1]
    N = np.tile(np.array([0, 1, 0.12]) / np.hypot(1, 0.12), (len(V), 1))
    M.spiegel(D, V, T, N, mat, ao=0.95)


def romp(M):
    # motorkap: hoog en breed, naar achteren aflopend, met een vouw opzij
    R = Rooster((-4.45, 0, 1.10), (-0.42, 1.42, 3.12), 0.022)
    k = doos(R, (-2.42, 0, 2.06), (1.86, 1.27, 0.86), 0.16)
    k = smax(k, R.z - 0.20 * np.clip(R.x + 4.3, -1, 1.6) + 0.10 * R.y**2 - 2.56, 0.10)
    k = smax(k, np.abs(R.y) + 0.30 * (R.z - 2.25) - 1.21, 0.05)
    k = smax(k, 1.42 + 0.10 * np.clip(-R.x - 2.0, 0, 9) - R.z, 0.05)
    k = smax(k, -R.x - 0.30 * (R.z - 2.0) - 4.16, 0.06)
    # uitsparing boven de voorwielen
    k = smax(k, RA + 0.16 - np.sqrt(R.x**2 + (R.z - RA) ** 2), 0.05)
    stel(M, D, R, recht(k, R.h), 1500, "lak")
    # groot zwart zijpaneel met een schuine voorkant en luchtsleuven erin
    voor = lambda z: -1.62 - 0.62 * (z - 1.50)  # hier begint het paneel op deze hoogte
    boven = lambda x: 2.20 + 0.055 * (x + 4.0)
    X = np.linspace(-3.93, -1.62, 12)
    lap(M, [(x, 1.50) for x in X], [(min(x, voor(2.26)), boven(x)) for x in X], "pianolak", 0.026)
    for i in range(9):
        z = 1.60 + i * 0.066
        y = flank(z) + 0.030
        blok(M, D, (-3.80, y - 0.016, z), (voor(z) - 0.22, y + 0.012, z + 0.024), "metaal", True)
    # gele streep die van de achterlamp naar de cabine omhoog zwaait en daar uitloopt
    X = np.linspace(-3.96, -0.98, 15)
    u = (X + 3.96) / 2.98
    onder = 2.225 + 0.10 * u + 0.17 * u**3
    lap(M, list(zip(X, onder)), list(zip(X, onder + 0.045 + 0.085 * np.sin(np.pi * u**1.6) ** 0.8)), "lak2", 0.028)
    # naden en grepen van de luiken
    for x in (-1.42,):
        blok(M, D, (x - 0.006, 1.205, 1.52), (x + 0.006, 1.270, 2.04), "kunststof", True)
    blok(M, D, (-1.36, 1.215, 1.74), (-1.20, 1.285, 1.78), "chroom", True)
    # achterkant: rooster, lampen en trekhaak
    for i in range(11):
        z = 1.62 + i * 0.062
        x = -4.12 + 0.30 * (z - 2.0) - 0.075
        blok(M, D, (x - 0.02, -0.72, z), (x + 0.05, 0.72, z + 0.026), "kunststof")
    for y0, y1, m in ((0.86, 0.95, "achterlicht"), (0.97, 1.05, "knipper")):
        blok(M, D, (-4.30, y0, 1.70), (-4.16, y1, 1.98), m, True)
    blok(M, D, (-4.32, -0.62, 1.12), (-4.02, 0.62, 1.36), "kunststof")
    blok(M, D, (-4.52, -0.07, 0.72), (-3.9, 0.07, 0.80), "metaal")
    # leuning op het dak, langs de loopplank
    for s in (1, -1):
        P = [(-3.55, s * 0.92, 2.64), (-3.55, s * 0.92, 3.02), (-1.72, s * 0.92, 3.10), (-1.72, s * 0.92, 2.76)]
        pijp(M, D, P, 0.017, "metaal", 7)
        pijp(M, D, [(-2.64, s * 0.92, 2.70), (-2.64, s * 0.92, 3.06)], 0.014, "metaal", 6)
    # uitlaat en luchtinlaat bovenop
    pijp(M, D, [(-3.05, -0.48, 2.60), (-3.05, -0.48, 2.94), (-3.16, -0.48, 3.10)], 0.085, "chroom", 14)
    omwenteling_op(M, D, (-3.05, 0.46, 2.62), [(0.0, 0.25), (0.13, 0.24), (0.2, 0.16), (0.2, 0.0)], "kunststof")


def onderstel(M):
    blok(M, D, (-4.0, 0.42, 1.00), (0.75, 0.56, 1.26), "kunststof", True)
    blok(M, D, (-3.2, -0.45, 1.06), (-0.3, 0.45, 1.46), "kunststof")
    pijp(M, D, [(0, -YA + 0.1, RA), (0, YA - 0.1, RA)], 0.19, "kunststof", 14)
    blok(M, D, (-0.30, 0.50, RA - 0.26), (0.30, 0.74, RA + 0.28), "kunststof", True)
    pijp(M, D, [(AS, -YV + 0.1, RV), (AS, YV - 0.1, RV)], 0.10, "kunststof", 12)
    blok(M, D, (AS - 0.16, -0.30, RV - 0.10), (AS + 0.16, 0.30, 1.06), "kunststof")
    for s in (1, -1):
        pijp(M, D, [(AS + 0.18, s * 0.25, RV + 0.04), (AS + 0.18, s * 0.78, RV + 0.02)], 0.035, "chroom", 8)
    # het huis van de messentrommel, met de invoer naar de maïsbek toe
    P = [
        (0.42, 0.58),
        (1.55, 0.50),
        (1.66, 0.62),
        (1.66, 1.24),
        (1.42, 1.40),
        (0.42, 1.74),
        (-0.30, 1.74),
        (-0.30, 0.86),
    ]
    V, T, N = plat(rond(P, 0.07, 4), 0.47, "y")
    M.bij(D, V, T, N, "lak", ao=licht(V, N, 0.4, 1.4))
    for x in (0.62, 1.02, 1.42):
        blok(M, D, (x, 0.47, 0.68), (x + 0.06, 0.50, 1.36), "lak", True)
    for z in (0.74, 1.04):
        pijp(M, D, [(1.67, -0.40, z), (1.67, 0.40, z)], 0.09, "metaal", 12)
    # riemschijf met beschermkap, links
    V, T, N = plat(rond([(0.10, 1.02), (1.18, 0.78), (1.18, 1.16), (0.10, 1.60)], 0.12, 5), 0.05, "y", 0.56)
    M.bij(D, V, T, N, "kunststof", ao=0.85)
    # hefcilinders voor de bek
    for s in (1, -1):
        pijp(M, D, [(0.50, s * 0.60, 0.72), (1.05, s * 0.60, 0.66)], 0.055, "kunststof", 10)
        pijp(M, D, [(1.0, s * 0.60, 0.665), (1.60, s * 0.60, 0.60)], 0.032, "chroom", 9)
    # de koker van het huis naar de voet van de pijp
    P = [(-0.36, 1.60), (-0.20, 1.60), (-0.86, 3.00), (-1.36, 3.00), (-1.10, 2.20)]
    V, T, N = plat(P, 0.20, "y")
    M.bij(D, V, T, N, "lak", ao=0.8)
    omwenteling_op(
        M, D, (VOET[0], 0, 2.70), [(0.0, 0.32), (0.38, 0.32), (0.38, 0.25), (0.34, 0.22), (0.34, 0.0)], "kunststof"
    )
    # spatborden achter de voorwielen
    a = np.radians(np.linspace(78, 165, 11))
    r = RA + 0.09
    for p, q in zip(a[:-1], a[1:]):
        P = [(np.cos(t) * k, RA + np.sin(t) * k) for t, k in ((p, r), (q, r), (q, r + 0.022), (p, r + 0.022))]
        V, T, N = plat(P, 0.36, "y", YA)
        M.spiegel(D, V, T, N, "kunststof", ao=np.where(N[:, 0] * V[:, 0] > 0, 0.9, 0.5))
    # platform en trap links, met leuningen
    blok(M, D, (-0.40, 0.72, VLOER - 0.07), (1.18, 1.52, VLOER - 0.02), "metaal")
    blok(M, D, (-0.40, -1.10, VLOER - 0.07), (1.18, 0.72, VLOER - 0.02), "kunststof")
    for i in range(5):
        z = 0.50 + i * 0.28
        blok(M, D, (1.12 + 0.03 * (4 - i), 1.06, z), (1.34 + 0.03 * (4 - i), 1.52, z + 0.03), "metaal")
    for y in (1.05, 1.53):
        pijp(M, D, [(1.38, y, 0.44), (1.25, y, 1.70), (1.17, y, VLOER), (1.17, y, VLOER + 0.85)], 0.020, "metaal", 7)
    P = [
        (-0.38, 1.50, VLOER - 0.03),
        (-0.38, 1.50, VLOER + 0.92),
        (0.70, 1.50, VLOER + 0.92),
        (0.70, 1.50, VLOER - 0.03),
    ]
    pijp(M, D, P, 0.020, "metaal", 7)
    pijp(M, D, [(-0.38, 1.50, VLOER + 0.46), (0.70, 1.50, VLOER + 0.46)], 0.014, "metaal", 6)
    # tank onder het platform
    R = Rooster((-1.95, 0.55, 0.92), (-0.98, 1.24, 1.60), 0.02)
    stel(M, "half", R, doos(R, (-1.46, 0.90, 1.24), (0.40, 0.28, 0.26), 0.09), 150, "kunststof")


# omtrek van de cabine van voor naar achter, onderkant van het glas
KANT = 0.80
ONDER = [(1.74, 0.0, 1.70), (1.72, 0.30, 1.71), (1.63, 0.58, 1.76), (1.44, KANT, 1.90)]
ZIJ = [(1.44, KANT, 1.90), (0.92, KANT + 0.02, 1.90), (0.42, KANT + 0.02, 1.98)]
ZIJ2 = [(0.42, KANT + 0.02, 1.98), (-0.02, KANT, 2.20), (-0.34, KANT - 0.05, 2.34)]
ACHTER = [(-0.34, KANT - 0.05, 2.34), (-0.42, 0.45, 2.36), (-0.44, 0.0, 2.36)]
DAK = 3.44


def boven(P):
    return [(x - 0.16 * np.clip((x - 0.2) / 1.3, 0, 1), y * 1.05, DAK) for x, y, _ in P]


def cabine(M):
    for P, n in ((ONDER, 6), (ZIJ, 1), (ZIJ2, 1), (ACHTER, 1)):
        P = kromme(P, 4)
        V, T, N = ruit(M, P, boven([tuple(p) for p in P]), n)
        M.spiegel("glas", V, T, N, "kunststof")
        pijp(M, D, [tuple(p) for p in P], 0.02, "pianolak", 6, True)
    for p, r in ((ONDER[-1], 0.034), (ZIJ[-1], 0.028), (ZIJ2[-1], 0.045)):
        pijp(M, D, [p, *boven([p])], r, "pianolak", 8, True)
    blok(M, D, (0.52, KANT + 0.02, 2.16), (0.56, KANT + 0.05, 2.40), "chroom", True)
    # onderkant van de cabine: vloer, voorkant en zijkanten
    P = [
        (-0.44, VLOER - 0.02),
        (1.55, VLOER - 0.20),
        (1.72, 1.70),
        (1.60, 1.80),
        (1.44, 1.90),
        (0.42, 1.98),
        (-0.02, 2.20),
        (-0.34, 2.34),
        (-0.44, 2.36),
    ]
    V, T, N = plat(P, 0.012, "y", KANT)
    M.spiegel(D, V, T, N, np.where(N[:, 1] < -0.5, MAT["stof"], MAT["lak"]), ao=0.85)
    blok(M, D, (-0.44, -KANT, VLOER - 0.05), (1.50, KANT, VLOER), "tapijt")
    blok(M, D, (-0.46, -KANT, VLOER - 0.02), (-0.42, KANT, 2.36), "kunststof")
    # dak: dikke rand met lampen rondom
    R = Rooster((-0.80, 0, 3.34), (1.90, 1.08, 3.84), 0.018)
    dak = doos(R, (0.52, 0, 3.56), (1.16, 0.94, 0.17), 0.12)
    dak = smax(dak, R.z + 0.08 * R.y**2 + 0.05 * (R.x - 0.4) ** 2 - 3.71, 0.05)
    dak = smax(dak, R.x + 0.24 * R.y**2 - 1.70, 0.05)
    # onder een zwarte rand voor de lampen, daarboven de kap
    stel(M, D, R, smax(dak + 0.012, R.z - 3.545, 0.004), 320, "pianolak")
    stel(M, D, R, smax(dak, 3.545 - R.z, 0.012), 420, "lak")
    for y in (0.12, 0.36, 0.60):
        x = 1.70 - 0.24 * (y + 0.08) ** 2
        blok(M, D, (x - 0.05, y, 3.455), (x + 0.008, y + 0.17, 3.525), "wit", True)
        blok(M, D, (-0.652, y, 3.455), (-0.60, y + 0.14, 3.52), "wit", True)
    for y in (0.70, -0.70):
        omwenteling_op(
            M, D, (-0.36, y, 3.64), [(0.0, 0.135), (0.03, 0.13), (0.065, 0.1), (0.07, 0.0), (0.0, 0.0)], "knipper"
        )
    omwenteling_op(M, D, (1.05, 0, 3.66), [(0.0, 0.11), (0.03, 0.11), (0.09, 0.08), (0.1, 0.0), (0.0, 0.0)], "lak2")
    # koplampen onder de voorruit
    for y in (0.40, 0.62):
        blok(M, D, (1.60 - 0.20 * (y - 0.40), y, 1.56), (1.70 - 0.30 * (y - 0.40), y + 0.17, 1.66), "koplamp", True)
    blok(M, D, (1.30, -0.84, 1.54), (1.62, 0.84, 1.69), "kunststof")
    # spiegels en ruitenwisser
    pijp(M, D, [(1.34, 0.86, 3.40), (1.72, 1.26, 3.36), (1.74, 1.30, 3.18)], 0.018, "pianolak", 6, True)
    for q, dik, x, m in ((0.0, 0.03, 1.76, "pianolak"), (0.02, 0.004, 1.727, "spiegel")):
        V, T, N = plat(
            rond([(1.17 + q, 2.62 + q), (1.43 - q, 2.62 + q), (1.43 - q, 3.18 - q), (1.17 + q, 3.18 - q)], 0.05, 4),
            dik,
            "x",
            x,
        )
        M.spiegel(D, V, T, N, m)
    pijp(M, D, [(1.76, 0.05, 1.74), (1.68, -0.30, 2.42)], 0.009, "kunststof", 5)


def binnen(M):
    R = Rooster((-0.36, 0, VLOER), (0.60, 0.36, 3.10), 0.02)
    s = doos(R, (0.30, 0, 2.28), (0.25, 0.25, 0.07), 0.05)
    s = smin(
        s,
        smax(np.abs(R.x + 0.14 * (R.z - 2.3) - 0.03) - 0.06, doos(R, (0, 0, 2.62), (0.3, 0.24, 0.36), 0.09), 0.05),
        0.04,
    )
    s = np.minimum(s, doos(R, (0.28, 0, 2.05), (0.17, 0.17, 0.20), 0.03))
    stel(
        M,
        D,
        R,
        s,
        200,
        lambda v, n: np.where(v[:, 2] < 2.2, MAT["kunststof"], np.where(abs(v[:, 1]) > 0.18, MAT["leer"], MAT["stof"])),
    )
    # armleuning met joystick, en een kast met een scherm
    blok(M, D, (0.20, -0.42, 2.42), (0.74, -0.30, 2.49), "kunststof")
    pijp(M, D, [(0.66, -0.36, 2.49), (0.70, -0.36, 2.62)], [0.018, 0.036], "remklauw", 9)
    pijp(M, D, [(0.72, -0.42, 2.46), (0.92, -0.52, 2.66)], 0.014, "kunststof", 6)
    V, T, N = plat(rond([(-0.66, 2.62), (-0.40, 2.62), (-0.40, 2.82), (-0.66, 2.82)], 0.015, 3), 0.014, "x", 0.96)
    M.bij(D, V, T, N, "pianolak")
    pijp(M, D, [(1.36, 0, VLOER), (1.20, 0, 2.30), (1.00, 0, 2.52)], 0.042, "kunststof", 9)
    a = np.linspace(0, 2 * np.pi, 25)
    pijp(M, "stuur", [(0.19 * np.cos(q), 0.19 * np.sin(q), 0) for q in a], 0.015, "leer", 7)
    for q in (0.5, 2.64, 4.71):
        pijp(M, "stuur", [(0, 0, -0.02), (0.185 * np.sin(q), 0.185 * np.cos(q), 0)], 0.012, "metaal", 6)


def koker(M, deel, P, W, H, mat, dicht=0.0):
    """rechthoekige koker langs punten (x, z) in het vlak y = 0; W en H per punt. dicht: zo donker is de onderkant"""
    P = np.array(P, float)
    n = len(P)
    W, H = np.broadcast_to(W, n), np.broadcast_to(H, n)
    t = np.gradient(P, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    u = np.stack([-t[:, 1], t[:, 0]], 1)
    u = u * np.where(u[:, 1:2] < 0, -1, 1) if (u[:, 1] < 0).mean() > 0.5 else u
    o = lambda a, b: np.column_stack([P[:, 0] + u[:, 0] * H / 2 * b, W / 2 * a, P[:, 1] + u[:, 1] * H / 2 * b])
    op, zij = np.column_stack([u[:, 0], 0 * W, u[:, 1]]), np.tile([0.0, 1, 0], (n, 1))
    for (a, b), N, ao in (
        ((o(-1, 1), o(1, 1)), op, 0.95),
        ((o(-1, -1), o(1, -1)), -op, 0.55 - dicht),
        ((o(1, -1), o(1, 1)), zij, 0.85),
        ((o(-1, -1), o(-1, 1)), -zij, 0.85),
    ):
        V = np.vstack([a, b])
        i = np.arange(n - 1)
        T = np.vstack([np.stack([i, i + 1, i + n + 1], 1), np.stack([i, i + n + 1, i + n], 1)])
        e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        N = np.vstack([N, N])
        if (e * N[T[:, 0]]).sum() < 0:
            T = T[:, ::-1]
        M.bij(deel, V, T, N, mat, ao=ao)


def uitwerppijp(M):
    """de voet staat op nul; hij wijst naar achteren (-x) en buigt aan het eind naar beneden"""
    omwenteling_op(M, "pijp", (0, 0, 0), [(0.0, 0.12), (0.3, 0.12), (0.33, 0.1), (0.33, 0.0), (0.0, 0.0)], "metaal")
    P = kromme(
        [
            (0.02, 0.05),
            (-0.02, 0.50),
            (-0.28, 1.08),
            (-0.90, 1.62),
            (-1.9, 2.02),
            (-3.0, 2.25),
            (-3.9, 2.25),
            (-4.35, 2.15),
            EIND,
        ],
        5,
    )
    n = len(P)
    s = np.linspace(0, 1, n)
    koker(M, "pijp", P, 0.40 - 0.10 * s, 0.36 - 0.12 * s, "lak")
    # rug en flenzen
    t = np.gradient(P, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    for i in (6, 14, 22, 30, 37):
        b, h = 0.40 - 0.10 * s[i] + 0.06, 0.36 - 0.12 * s[i] + 0.06
        koker(M, "pijp", [P[i] - t[i] * 0.025, P[i], P[i] + t[i] * 0.025], b, h, "kunststof")
    # de cilinder die hem optilt, en een stang voor de klep
    pijp(M, "pijp", [(-0.20, 0, 0.12), (-0.62, 0, 0.72)], 0.048, "kunststof", 9)
    pijp(M, "pijp", [(-0.58, 0, 0.66), (-0.94, 0, 1.38)], 0.028, "chroom", 8)
    q = np.stack([-t[:, 1], t[:, 0]], 1)
    q *= np.sign(q[:, 1:2])
    pijp(
        M,
        "pijp",
        [(a[0], 0, a[1]) for a in (P[i] + q[i] * (0.215 - 0.06 * s[i]) for i in range(24, n - 1, 3))],
        0.014,
        "metaal",
        6,
    )
    # werklamp en camera bij het eind
    blok(M, "pijp", (-4.02, 0.16, 2.06), (-3.92, 0.26, 2.14), "wit")
    # de klep aan het eind stuurt de straal omlaag; hij draait om zijn bovenrand
    Q = [(0.0, 0.0), (-0.16, -0.05), (-0.30, -0.15), (-0.40, -0.28)]
    koker(M, "uitwerpklep", kromme(Q, 4), 0.33, 0.03, "lak")
    for y in (0.165, -0.165):
        V, T, N = plat(
            [(0.02, 0.0), (-0.16, -0.05), (-0.30, -0.15), (-0.40, -0.28), (-0.22, -0.24), (0.0, -0.16)], 0.008, "y", y
        )
        M.bij("uitwerpklep", V, T, N, "lak", ao=0.8)


def neuspunt(M, d, y, secties, mat="lak", punt=0.30, n=9):
    """spitse verdeler tussen de rijen: doorsneden (x, halve breedte, onderkant, hoogte) van voor naar achter, rond van boven"""
    S = np.array(kromme([tuple(q) for q in secties], 4), float)
    a = np.linspace(0, np.pi, n)
    V = np.stack(
        [
            np.broadcast_to(S[:, :1], (len(S), n)),
            y + S[:, 1:2] * np.cos(a),
            S[:, 2:3] + S[:, 3:4] * np.sin(a) ** 0.8,
        ],
        -1,
    )
    N = np.cross(np.gradient(V, axis=1), np.gradient(V, axis=0))
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
    if (N[..., 2] * np.sin(a)).sum() < 0:
        N = -N
    i, k = np.meshgrid(np.arange(len(S) - 1), np.arange(n - 1), indexing="ij")
    o = (i * n + k).ravel()
    T = np.vstack([np.column_stack([o, o + 1, o + n + 1]), np.column_stack([o, o + n + 1, o + n])])
    V, N = V.reshape(-1, 3), N.reshape(-1, 3)
    e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    if (e * N[T[:, 0]]).sum() < 0:
        T = T[:, ::-1]
    voor = V[:, 0] > S[0, 0] - punt
    M.bij(d, V, T, N, np.where(voor, MAT["kunststof"], MAT[mat]), ao=np.clip(0.62 + (V[:, 2] + 0.9) * 0.5, 0.5, 1))


GROOT = [(2.36, 0.03, -0.90, 0.05), (1.95, 0.13, -0.88, 0.24), (1.45, 0.20, -0.84, 0.52), (0.80, 0.21, -0.70, 0.84)]
GROOT = [*GROOT, (0.30, 0.17, -0.40, 0.76), (0.16, 0.14, -0.20, 0.60)]
KLEIN = [(2.12, 0.025, -0.90, 0.04), (1.82, 0.085, -0.88, 0.14), (1.54, 0.11, -0.86, 0.23), (1.36, 0.06, -0.84, 0.20)]


def deelbek(M, d, a, b, trommels):
    """een stuk van de bek van y = a tot b: achterwand met kap, vloer, kleine verdelers en de beugel die de maïs vooroverduwt"""
    m, h = (a + b) / 2, (b - a) / 2
    gat = a < 0 < b
    wand = [(0.02, -0.76), (0.10, -0.76), (0.12, 0.02), (0.30, 0.28), (0.24, 0.40), (0.02, 0.40)]
    for y, k in ((a + (h - 0.45) / 2, (h - 0.45) / 2), (b - (h - 0.45) / 2, (h - 0.45) / 2)) if gat else ((m, h),):
        V, T, N = plat(rond(wand, 0.05, 4), k, "y", y)
        M.bij(d, V, T, N, "lak", ao=licht(V, N, -0.8, 0.3))
    if gat:
        # boven het gat naar het invoerhuis loopt de kap door
        V, T, N = plat(rond([(0.02, 0.12), (0.18, 0.12), (0.30, 0.28), (0.24, 0.40), (0.02, 0.40)], 0.05, 4), 0.46, "y")
        M.bij(d, V, T, N, "lak")
        blok(M, d, (-0.05, 0.38, 0.16), (0.06, 0.48, 0.44), "metaal", True)
        # twee staande rollen voor de mond trekken de stengels naar binnen
        for y in (-0.33, 0.33):
            V, T, N = draai([(0, -0.74), (0.13, -0.74), (0.13, 0.06), (0, 0.06)], 12, "z")
            M.bij(d, V + [0.15, y, 0], T, N, "metaal", ao=0.7)
    # profielen op de achterkant
    blok(M, d, (-0.04, a + 0.02, -0.72), (0.03, b - 0.02, -0.60), "kunststof")
    for y in np.arange(a + 0.25, b - 0.1, 0.5):
        if abs(y) > 0.55:
            blok(M, d, (-0.02, y - 0.03, -0.60), (0.03, y + 0.03, 0.34), "lak")
    # vloer met slepen eronder
    blok(M, d, (0.08, a, -0.86), (1.30, b, -0.82), "metaal")
    for y in trommels:
        blok(M, d, (0.40, y - 0.16, -0.90), (1.34, y + 0.16, -0.86), "kunststof")
        neuspunt(M, d, y, KLEIN)
    # beugel, met steunen naar de kap
    pijp(M, d, [(1.28, a + 0.03, 0.72), (1.28, b - 0.03, 0.72)], 0.030, "kunststof", 9)
    for y in (a + 0.12, b - 0.12):
        pijp(
            M, d, kromme([(0.22, y, 0.36), (0.62, y, 0.70), (1.0, y, 0.78), (1.28, y, 0.72)], 4), 0.024, "kunststof", 8
        )
    # gele lijn over de kap
    balk(M, d, (0.276, a + 0.02, 0.345), (0.276, b - 0.02, 0.345), 0.012, 0.03, "lak2")


def maisbek(M):
    """acht rijen, zes meter breed; de ophanging staat op nul en de bek steekt naar voren. Het midden is drie meter, aan beide
    kanten hangt een vleugel van anderhalve meter die voor de weg naar binnen klapt"""
    deelbek(M, "bek", -1.5, 1.5, [-0.75, 0.75])
    for y in (-1.5, 0.0, 1.5):
        neuspunt(M, "bek", y, GROOT)
    hy, hz = VLEUGEL
    for s, d in ((1, "vleugell"), (-1, "vleugelr")):
        a, b = sorted((1.5 * s, 3.0 * s))
        deelbek(M, d, a, b, [2.25 * s])
        neuspunt(M, d, 2.86 * s, GROOT)
        # zijbord met rood-wit erop
        P = [(0.0, -0.84), (1.00, -0.86), (0.92, -0.35), (0.34, 0.30), (0.0, 0.42)]
        V, T, N = plat(rond(P, 0.05, 3), 0.018, "y", 3.0 * s)
        M.bij(d, V, T, N, "lak", ao=licht(V, N, -0.8, 0.4))
        for i in range(4):
            z = -0.52 + i * 0.13
            V, T, N = plat([(0.26, z), (0.58, z + 0.07), (0.58, z + 0.20), (0.26, z + 0.13)], 0.005, "y", 3.022 * s)
            M.bij(d, V, T, N, "wit" if i % 2 else "remklauw", ao=0.95)
        # scharnier en de cilinder die hem opklapt
        for x in (0.10, 0.34):
            pijp(M, d, [(x - 0.05, hy * s, hz), (x + 0.05, hy * s, hz)], 0.06, "metaal", 10)
        pijp(M, d, [(0.12, 1.62 * s, 0.50), (0.12, 2.25 * s, 0.46)], 0.040, "chroom", 8)
        for q in M.delen[d]:
            q["V"] = q["V"] - [0, hy * s, hz]
    pijp(M, "bek", [(0.12, 0.62, 0.52), (0.12, 1.42, 0.52)], 0.055, "kunststof", 9, True)


def trommel(M):
    """grote staande trommel: vier kransen met haken boven elkaar en onderaan een snel mes; x en y vanaf zijn as"""
    V, T, N = draai([(0, -0.80), (0.42, -0.80), (0.44, -0.30), (0.30, -0.10), (0.20, -0.02), (0, -0.02)], 20, "z")
    M.bij("trommel", V, T, N, "kunststof", ao=np.clip(0.95 + V[:, 2] * 0.35, 0.55, 1))
    V, T, N = draai([(0, -0.02), (0.17, -0.02), (0.15, 0.05), (0, 0.06)], 16, "z")
    M.bij("trommel", V, T, N, "lak2")
    for z, r, k, mat in (
        (-0.79, 0.69, 30, "metaal"),
        (-0.66, 0.66, 20, "metaal"),
        (-0.50, 0.64, 20, "metaal"),
        (-0.33, 0.60, 20, "metaal"),
    ):
        # elke haak loopt schuin op en valt steil terug
        P = []
        for i in range(k):
            a, da = (i + z) * 2 * np.pi / k, 2 * np.pi / k
            for f, q in ((0.0, r - 0.115), (0.72, r), (0.86, r - 0.02)):
                P.append((np.cos(a + f * da) * q, np.sin(a + f * da) * q))
        V, T, N = plat(P, 0.013, "z", z)
        M.bij("trommel", V, T, N, mat, ao=np.where(np.hypot(V[:, 0], V[:, 1]) < r - 0.1, 0.6, 0.95))


def grasbek(M):
    """raapt een zwad op; de ophanging staat op nul, de grond op -0.92"""
    d = "grasbek"
    b = GRAS / 2
    hx, hz = HASPEL
    # achterwand met een opening naar het invoerhuis, en een zware buis erboven
    blok(M, d, (0.04, 0.48, -0.66), (0.10, b, 0.10), "lak", True)
    blok(M, d, (0.0, -b - 0.02, 0.08), (0.16, b + 0.02, 0.22), "lak")
    blok(M, d, (0.02, -b, -0.72), (0.14, b, -0.62), "kunststof")
    blok(M, d, (-0.02, 0.35, 0.10), (0.06, 0.45, 0.40), "metaal", True)
    for y in (0.75, 1.05, 1.32):
        blok(M, d, (0.0, y - 0.025, -0.62), (0.045, y + 0.025, 0.08), "lak", True)
    # de bak waar de vijzel in draait
    a = np.radians(np.linspace(185, 318, 9))
    P = [(VIJZEL[0] + 0.33 * np.cos(q), VIJZEL[1] + 0.33 * np.sin(q)) for q in a]
    for p, q in zip(P[:-1], P[1:]):
        balk(M, d, (p[0], 0, p[1]), (q[0], 0, q[1]), GRAS, 0.012, "metaal")
    # zijborden
    P = [(0.0, -0.74), (0.86, -0.86), (1.26, -0.74), (1.22, -0.40), (0.72, 0.02), (0.16, 0.22), (0.0, 0.22)]
    for s in (1, -1):
        V, T, N = plat(rond(P, 0.05, 3), 0.022, "y", s * (b + 0.03))
        M.bij(d, V, T, N, "lak", ao=licht(V, N, -0.8, 0.3))
        blok(M, d, (0.30, s * (b + 0.056) - 0.004, -0.36), (0.58, s * (b + 0.056) + 0.004, -0.08), "remklauw")
        for i in range(2):
            z = -0.34 + i * 0.14
            blok(M, d, (0.31, s * (b + 0.061) - 0.004, z), (0.57, s * (b + 0.061) + 0.004, z + 0.05), "lak2")
        # loopwiel aan een arm
        balk(M, d, (0.30, s * (b + 0.10), -0.30), (0.62, s * (b + 0.10), -0.62), 0.05, 0.07, "metaal")
        pijp(M, d, [(0.62, s * (b + 0.06), -0.64), (0.62, s * (b + 0.26), -0.64)], 0.27, "rubber", 18)
        pijp(M, d, [(0.62, s * (b + 0.055), -0.64), (0.62, s * (b + 0.265), -0.64)], 0.14, "lak2", 12)
        # de armen van de rol
        balk(M, d, (0.30, s * (b - 0.06), 0.16), (1.24, s * (b - 0.06), -0.12), 0.03, 0.05, "lak2")
    # banden waar de tanden tussendoor komen
    a = np.linspace(-0.35 * np.pi, 0.90 * np.pi, 7)
    n = 20
    for i in range(n):
        y = -b + (i + 0.5) * GRAS / n
        P = [(hx + 0.21 * np.cos(q), y, hz + 0.21 * np.sin(q)) for q in a]
        for p, q in zip(P[:-1], P[1:]):
            balk(M, d, p, q, 0.11, 0.008, "metaal")
    # rol met vingers die het gras laag houdt
    pijp(M, d, [(1.24, -b + 0.05, -0.14), (1.24, b - 0.05, -0.14)], 0.07, "kunststof", 10)
    for i in range(15):
        y = (i - 7) * 0.20
        pijp(M, d, [(1.20, y, -0.20), (0.98, y, -0.26), (0.72, y, -0.10)], 0.009, "metaal", 4)
    # haspel: vier rijen verende tanden
    d = "grashaspel"
    pijp(M, d, [(0, -b + 0.02, 0), (0, b - 0.02, 0)], 0.08, "kunststof", 10)
    for k in range(4):
        q = k * np.pi / 2
        u, v = np.array((np.cos(q), 0, np.sin(q))), np.array((-np.sin(q), 0, np.cos(q)))
        pijp(M, d, [u * 0.14 + (0, -b + 0.02, 0), u * 0.14 + (0, b - 0.02, 0)], 0.018, "metaal", 5)
        for i in range(n + 1):
            y = np.array((0, (i / n - 0.5) * (GRAS - 0.06), 0))
            pijp(M, d, [u * 0.14 + y, u * 0.22 + v * 0.02 + y, u * 0.285 + v * 0.07 + y], 0.007, "knipper", 3)
    # vijzel: van beide kanten naar het midden
    d = "vijzel"
    pijp(M, d, [(0, -b + 0.02, 0), (0, b - 0.02, 0)], 0.12, "lak2", 14)
    q = np.linspace(0, 2 * np.pi * 2.25, 46)
    y = np.linspace(b - 0.04, 0.42, 46)
    for s in (1, -1):
        for r0, r1 in ((0.11, 0.28),):
            V = np.vstack([np.column_stack([r * np.cos(q), s * y, r * np.sin(q)]) for r in (r0, r1)])
            i = np.arange(45)
            T = np.vstack([np.column_stack([i, i + 1, i + 47]), np.column_stack([i, i + 47, i + 46])])
            N = np.tile([0.0, 1.0, 0.0], (len(V), 1))
            e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
            if e[:, 1].sum() < 0:
                T = T[:, ::-1]
            M.bij(d, V, T, N, "metaal", ao=0.9)
            M.bij(d, V, T[:, ::-1], -N, "metaal", ao=0.9)


if __name__ == "__main__":
    M = Model()
    romp(M)
    onderstel(M)
    cabine(M)
    binnen(M)
    uitwerppijp(M)
    maisbek(M)
    trommel(M)
    grasbek(M)
    for q in M.delen.pop("half"):
        M.spiegel(D, q["V"], q["T"], q["N"], q["m1"], ao=q["ao"], binnen=q["bin"])
    wiel(M, "voorwiel", RA, BA, 20, 0.56)
    wiel(M, "achterwiel", RV, BV, 18, 0.36)
    M.schrijf(
        "hakselaar",
        dict(
            wielen=dict(voor=[0, YA, RA], achter=[AS, YV, RV]),
            voet=VOET,
            eind=EIND,
            ophang=OPHANG,
            trommels=[[0.84, y] for y in TROMMELS],
            vleugel=list(VLEUGEL),
            breed=BREED,
            gras=dict(breed=GRAS, haspel=list(HASPEL), vijzel=list(VIJZEL), voor=OPHANG[0] + 1.32),
            voor=OPHANG[0] + 2.36,
            achter=-4.52,
            stoel=[0.30, 2.36],
            stuur=[0.98, 0, 2.54],
            stuurhoek=0.7,
        ),
    )
