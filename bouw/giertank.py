"""De giertank met zodenbemester achter je eigen trekker, en de zuil bij de mestsilo waar je hem vult. Eigen ontwerp, zonder
merk en zonder kenteken.

python bouw/giertank.py         maakt public/data/giertank.bin en giertank.json

x = vooruit, y = links, z = omhoog, meters. Het midden tussen de twee assen staat op x = 0. Delen die bewegen hebben hun draaipunt
op nul: een hefarm wijst recht naar achteren, de middelste balk hangt om het eind van die armen, en een vleugel ligt vanaf zijn
scharnier recht opzij. src/giertank.js beweegt ze. lak = de ketel, lak2 = het onderstel en de bemester.
"""

from balen import balk, omwenteling_op
from trekker import blok, licht, omwenteling, pijp, wiel
from voertuig import *

RK, BK, YK = 0.62, 0.29, 0.95  # wiel: straal, halve breedte, plek opzij
AS = 0.74  # de assen liggen zover voor en achter het midden
DISSEL = 4.90  # oog van de dissel
HAAK = 0.60  # en zijn hoogte
X0, X1, RT, ZT = -2.45, 3.00, 0.93, 1.94  # ketel: achter, voor, straal, hart
BOL = 0.24  # zo ver staat een bodem bol
KRAAN = (1.72, 1.02, 0.98)  # aansluiting voor de zuigslang, aan allebei de kanten
ARM = (-2.42, 0.42, 0.80, 0.72)  # draaipunt van de onderste hefarmen (x, y, z) en hun lengte
BOVEN = 0.30  # de bovenste armen zitten zoveel hoger
DIEP = 0.50  # van het hart van de balk tot de grond
LIFT = 0.50  # zoveel gaat hij omhoog
STEEK = 0.25  # afstand tussen twee sleuven
MIDDEN, OPZIJ = 7, 8  # kouters op het midden en op elke vleugel
SCHARNIER = (0.875, 0.05)  # hier klapt een vleugel omhoog (y, z), vanaf het hart van de balk
SCHIJF = 0.17  # straal van een schijfkouter
UIT = (X0 - BOL + 0.04, 0.0, 1.22)  # hier komt de mest uit de ketel
IN = (-0.02, 0.0, 0.62)  # en hier gaat hij de verdeler in, vanaf het hart van de balk
PEIL = [(X1 + BOL - 0.03, 0.52), (X0 - BOL + 0.03, 0.58)]  # peilglas voor en achter (x, y)
PEIL_Z = (1.24, 2.64)  # onderkant en bovenkant
D = "tank"


def ring(M, deel, x, r0, r1, half, mat, n=30, ao=0.9):
    """band om de ketel"""
    V, T, N = draai([(r0, x - half), (r1, x - half), (r1, x + half), (r0, x + half)], n, "x")
    # scherpe randen: per driehoek een eigen richting
    V, N = V[T].reshape(-1, 3), np.zeros((T.size, 3))
    T = np.arange(len(V)).reshape(-1, 3)
    q = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    q /= np.linalg.norm(q, axis=1, keepdims=True) + 1e-9
    c = V[T].mean(1)
    uit = np.column_stack([np.sign(c[:, 0] - x) * (abs(q[:, 0]) > 0.7), c[:, 1], c[:, 2]])
    om = (q * uit).sum(1) < 0
    T[om] = T[om][:, ::-1]
    q[om] *= -1
    N[T.ravel()] = np.repeat(q, 3, 0)
    V[:, 2] += ZT
    M.bij(deel, V, T, N, mat, ao=licht_rond(V, ao))


def licht_rond(V, hoog=0.95):
    """onder de ketel is het donker"""
    return np.clip(0.42 + 0.55 * (V[:, 2] - ZT + RT) / (1.1 * RT), 0.36, hoog)


def ketel(M):
    # omtrek van achter naar voren: bolle bodems met een ronde rand
    h = np.linspace(0, np.pi / 2, 8)
    rand = [(np.sin(a) ** 0.72 * RT, X0 - np.cos(a) * BOL) for a in h]
    voor = [(r, X0 + X1 - x) for r, x in rand[::-1]]
    P = [(max(r, 1e-4), x) for r, x in rand + voor]
    V, T, N = draai(P, 38, "x")
    e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    if (e * (V[T].mean(1) * [0, 1, 1])).sum() < 0:
        T = T[:, ::-1]
    if (N * V * [0, 1, 1]).sum() < 0:
        N = -N
    V[:, 2] += ZT
    M.bij(D, V, T, N, "lak", ao=licht_rond(V))
    # verstevigingsbanden, en de lasnaad van de bodems
    for x in (-2.02, -0.98, 0.06, 1.10, 2.14):
        ring(M, D, x, RT - 0.01, RT + 0.035, 0.035, "lak")
    for x in (X0 + 0.02, X1 - 0.02):
        ring(M, D, x, RT - 0.01, RT + 0.012, 0.02, "metaal")
    # mangat bovenop met een deksel, en een ontluchting
    omwenteling_op(M, D, (2.02, 0, ZT + RT - 0.05), [(0.27, 0), (0.27, 0.15), (0.31, 0.15), (0.31, 0.19)], "lak")
    omwenteling_op(M, D, (2.02, 0, ZT + RT + 0.14), [(0.31, 0), (0.29, 0.035), (0.12, 0.055), (0.0, 0.06)], "metaal")
    for a in np.arange(6) * np.pi / 3:
        c, s = np.cos(a) * 0.29, np.sin(a) * 0.29
        pijp(M, D, [(2.02 + c, s, ZT + RT + 0.10), (2.02 + c, s, ZT + RT + 0.20)], 0.016, "metaal", 4)
    pijp(
        M,
        D,
        kromme([(0.60, 0, ZT + RT - 0.03), (0.60, 0, ZT + RT + 0.10), (0.72, 0, ZT + RT + 0.10)], 4),
        0.03,
        "metaal",
        8,
    )
    # loopplank met antislip en een lage leuning langs het mangat
    blok(M, D, (1.42, -0.34, ZT + RT - 0.005), (1.66, 0.34, ZT + RT + 0.02), "metaal")
    # grote ronde deur achter, met bouten
    x = X0 - BOL + 0.02
    V, T, N = draai([(0.0, 0.055), (0.40, 0.055), (0.44, 0.02), (0.44, 0.0)], 26, "x")
    V, N = V * [-1, 1, 1], N * [-1, 1, 1]
    e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    if e[:, 0].sum() > 0:
        T = T[:, ::-1]
    if N[:, 0].sum() > 0:
        N = -N
    M.bij(D, V + [x, 0, ZT + 0.16], T, N, "lak", ao=0.85)
    for a in np.arange(12) * np.pi / 6:
        c, s = np.cos(a) * 0.40, np.sin(a) * 0.40
        pijp(M, D, [(x - 0.04, c, ZT + 0.16 + s), (x - 0.085, c, ZT + 0.16 + s)], 0.018, "metaal", 5)


def peil(M):
    """twee peilglazen met een witte plaat erachter; de kolom zelf is een los deel dat src/giertank.js langer maakt"""
    a, b = PEIL_Z
    for (x, y), s in zip(PEIL, (1, -1)):
        blok(M, D, (min(x, x + 0.012 * s), y - 0.085, a - 0.06), (max(x, x + 0.012 * s), y + 0.085, b + 0.06), "veer")
        for i in range(11):
            h, l = a + (b - a) * i / 10, 0.075 if i % 5 == 0 else 0.045
            u, w = x + 0.013 * s, x + 0.018 * s
            blok(M, D, (min(u, w), y - 0.080, h - 0.006), (max(u, w), y - 0.080 + l, h + 0.006), "kunststof")
        for h in (a - 0.05, b + 0.01):
            blok(M, D, (min(x, x + 0.075 * s), y - 0.005, h), (max(x, x + 0.075 * s), y + 0.065, h + 0.04), "metaal")
        # steunen naar de bolle bodem
        for h in (a + 0.12, b - 0.12):
            pijp(M, D, [(x, y, h), (x - 0.22 * s, y * 0.92, h)], 0.018, "metaal", 6)
    pijp(M, "peil", [(0, 0, 0), (0, 0, 1)], 0.024, "bruin", 10)


def onderstel(M):
    # twee langsbalken onder de ketel, dwarsbalken en zadels
    for x0, x1 in ((X0 + 0.02, X1 + 0.10),):
        blok(M, D, (x0, 0.40, 0.84), (x1, 0.52, 1.03), "lak2", True)
    for x in (X0 + 0.05, -1.45, 0.0, 1.45, X1 - 0.12):
        blok(M, D, (x - 0.05, -0.46, 0.88), (x + 0.05, 0.46, 1.02), "lak2")
    for x in (-2.02, 0.06, 2.14):
        for s in (1, -1):
            P = [(0.30 * s, 1.02), (0.56 * s, 1.02), (0.70 * s, 1.35), (0.60 * s, 1.27), (0.30 * s, 1.08)]
            V, T, N = plat(P, 0.05, "x", x)
            M.bij(D, V, T, N, "lak2", ao=0.6)
    # dissel: twee balken die naar het oog toe lopen en omlaag knikken
    for s in (1, -1):
        balk(M, D, (X1 - 0.05, 0.46 * s, 0.93), (3.92, 0.17 * s, 0.86), 0.10, 0.17, "lak2")
        balk(M, D, (3.90, 0.17 * s, 0.86), (DISSEL - 0.34, 0.06 * s, HAAK + 0.03), 0.09, 0.16, "lak2", hoog2=0.12)
    blok(M, D, (3.60, -0.24, 0.80), (3.70, 0.24, 0.94), "lak2")
    blok(M, D, (DISSEL - 0.46, -0.075, HAAK - 0.05), (DISSEL - 0.05, 0.075, HAAK + 0.075), "lak2")
    a = np.linspace(0, 2 * np.pi, 15)
    pijp(M, D, [(DISSEL + 0.055 * np.cos(q), 0.055 * np.sin(q), HAAK) for q in a], 0.026, "metaal", 7)
    # houder van de steunpoot
    blok(M, D, (3.74, 0.18, 0.72), (3.90, 0.34, 1.02), "lak2")
    # assen op een wip van veerbladen
    for x in (-AS, AS):
        pijp(M, D, [(x, -YK, RK), (x, YK, RK)], 0.072, "kunststof", 12)
        blok(M, D, (x - 0.09, 0.38, RK), (x + 0.09, 0.54, RK + 0.13), "kunststof", True)
    for i in range(3):
        h, l = RK + 0.135 + i * 0.024, AS + 0.10 - i * 0.18
        P = [(t, h + 0.045 * (1 - (t / l) ** 2)) for t in np.linspace(-l, l, 9)]
        P = P + [(x, z + 0.020) for x, z in P[::-1]]
        V, T, N = plat(P, 0.045, "y", 0.46)
        M.spiegel(D, V, T, N, "kunststof", ao=0.55)
    blok(M, D, (-0.14, 0.39, RK + 0.18), (0.14, 0.53, 0.88), "lak2", True)
    # spatborden over beide wielen, met een plat stuk ertussen
    r = RK + 0.06
    a = np.radians(np.linspace(20, 90, 7))
    K = [(AS + np.cos(q) * r, RK + np.sin(q) * r) for q in a]
    K = K + [(-x, z) for x, z in K[::-1]]
    for p, q in zip(K[:-1], K[1:]):
        P = [p, q, (q[0], q[1] + 0.016), (p[0], p[1] + 0.016)]
        V, T, N = plat(P, BK + 0.015, "y", YK)
        M.spiegel(D, V, T, N, "kunststof", ao=np.where(N[:, 2] < -0.3, 0.35, 0.85))


def voorkant(M):
    """pomp met aftakas, het glazen potje van de overloop, slangen naar de trekker en een trap naar het mangat"""
    blok(M, D, (3.16, -0.30, 0.98), (3.58, 0.06, 1.32), "lak2")
    pijp(M, D, [(3.10, -0.12, 1.15), (3.66, -0.12, 1.15)], 0.13, "kunststof", 14)
    for i in range(5):
        blok(M, D, (3.20 + i * 0.075, -0.31, 1.30), (3.225 + i * 0.075, 0.07, 1.35), "lak2")
    A, B = np.array([3.62, -0.12, 1.12]), np.array([DISSEL - 0.10, 0, HAAK + 0.24])
    pijp(M, D, [A + (B - A) * 0.12, A + (B - A) * 0.90], 0.050, "knipper", 10)
    for t0, t1 in ((0.0, 0.13), (0.89, 1.0)):
        pijp(M, D, [A + (B - A) * t0, A + (B - A) * t1], 0.066, "kunststof", 10)
    # overloopvat en de luchtleiding naar boven op de ketel
    omwenteling_op(
        M, D, (3.40, -0.50, 1.02), [(0.0, 0), (0.13, 0.02), (0.13, 0.50), (0.05, 0.58), (0.0, 0.58)], "metaal"
    )
    P = kromme(
        [(3.40, -0.50, 1.58), (3.40, -0.52, 2.30), (3.24, -0.40, 2.86), (2.60, -0.18, 2.98), (2.24, -0.06, 2.94)], 6
    )
    pijp(M, D, P, 0.042, "metaal", 8)
    pijp(M, D, kromme([(3.36, -0.42, 1.10), (3.34, -0.30, 1.16), (3.30, -0.22, 1.16)], 4), 0.04, "rubber", 8)
    for i in range(3):
        y = 0.10 + i * 0.07
        P = [(3.05, y, 1.08), (3.45, y * 1.2, 1.00), (4.0, y * 0.9, 0.98), (4.45, y * 0.6, 1.02), (4.74, y * 0.6, 1.06)]
        pijp(M, D, kromme(P, 3), 0.013, "rubber", 5)
        pijp(M, D, [(4.72, y * 0.6, 1.055), (4.82, y * 0.6, 1.07)], 0.02, "remklauw", 7)
    # trap links voor
    for y in (0.62, 0.92):
        P = [(X1 + 0.30, y, 0.84), (X1 + 0.30, y, 2.20), (X1 + 0.10, y * 0.86, 2.74), (X1 - 0.35, y * 0.70, 3.02)]
        pijp(M, D, kromme(P, 3), 0.018, "metaal", 6)
    for i, h in enumerate(np.arange(0.95, 2.6, 0.27)):
        dx = 0.30 if h < 2.25 else 0.30 - (h - 2.25) * 0.45
        pijp(M, D, [(X1 + dx, 0.62, h), (X1 + dx, 0.92, h)], 0.015, "metaal", 5)


def opzij(M):
    """aansluitingen voor de zuigslang met een kraan, een gereedschapskist en zijlampjes"""
    x, y, z = KRAAN
    for s in (1, -1):
        P = kromme([(x, 0.30 * s, 1.12), (x, 0.62 * s, 1.06), (x, (y - 0.12) * s, z)], 5)
        pijp(M, D, P, 0.078, "metaal", 12)
        pijp(M, D, [(x, (y - 0.14) * s, z), (x, (y - 0.02) * s, z)], 0.115, "lak2", 14)
        pijp(M, D, [(x, (y - 0.02) * s, z), (x, y * s, z)], 0.090, "remklauw", 14)
        pijp(M, D, [(x, (y - 0.10) * s, z + 0.10), (x, (y - 0.10) * s, z + 0.24)], 0.02, "metaal", 7)
        pijp(M, D, [(x - 0.10, (y - 0.10) * s, z + 0.24), (x + 0.10, (y - 0.10) * s, z + 0.24)], 0.016, "remklauw", 7)
    blok(M, D, (2.10, 0.56, 0.72), (2.86, 0.92, 1.06), "kunststof", True)
    blok(M, D, (2.40, 0.92, 0.90), (2.56, 0.935, 0.95), "metaal", True)
    for t in (-1.75, 1.45, 2.95):
        blok(M, D, (t - 0.05, 0.52, 0.91), (t + 0.05, 0.532, 0.96), "knipper", True)


def achterkant(M):
    """uitloop met schuif, de stoelen van de hefarmen, lampen en borden"""
    x, y, z, _ = ARM
    for s in (1, -1):
        blok(M, D, (x - 0.09, y * s - 0.085, z - 0.10), (x + 0.10, y * s + 0.085, z + BOVEN + 0.12), "lak2")
        for h in (z, z + BOVEN):
            pijp(M, D, [(x, y * s - 0.12, h), (x, y * s + 0.12, h)], 0.035, "metaal", 9)
    X, _, Z = UIT
    pijp(M, D, [(X + 0.30, 0, Z), (X + 0.02, 0, Z)], 0.10, "metaal", 14)
    blok(M, D, (X + 0.10, -0.15, Z - 0.16), (X + 0.15, 0.15, Z + 0.34), "lak2")
    pijp(M, D, [(X + 0.125, 0, Z + 0.30), (X + 0.125, 0, Z + 0.50)], 0.022, "chroom", 8)
    # lampen op beugels aan de spatborden
    for s in (1,):
        blok(M, D, (-1.62, 0.70, 0.98), (-1.40, 1.20, 1.04), "lak2", True)
        blok(M, D, (-1.66, 0.88, 0.93), (-1.62, 1.18, 1.09), "kunststof", True)
        blok(M, D, (-1.685, 1.02, 0.95), (-1.66, 1.16, 1.07), "achterlicht", True)
        blok(M, D, (-1.685, 0.90, 0.95), (-1.66, 1.00, 1.07), "knipper", True)


def element(M, deel, y):
    """een kouter: arm met veer, een schijf die de zode opensnijdt en daarachter de voet waar de mest de sleuf in loopt"""
    g = -DIEP
    balk(M, deel, (-0.05, y, -0.02), (-0.30, y, g + 0.23), 0.035, 0.055, "lak2")
    # schijf, een paar centimeter in de grond
    n, z = 16, g + SCHIJF - 0.045
    a = np.arange(n) * 2 * np.pi / n
    for k in (1, -1):
        V = np.vstack([np.column_stack([np.cos(a) * SCHIJF, 0 * a, np.sin(a) * SCHIJF]), [0, 0.012 * k, 0]])
        T = np.array([(i, (i + 1) % n, n)[::-k] for i in range(n)])
        M.bij(deel, V + [-0.30, y, z], T, np.tile([0.0, k, 0], (n + 1, 1)), "schijf", ao=0.8)
    pijp(M, deel, [(-0.30, y - 0.035, z), (-0.30, y + 0.035, z)], 0.035, "kunststof", 6)
    # injectievoet: smal, met de punt in de sleuf
    balk(M, deel, (-0.12, y, -0.03), (-0.52, y, g + 0.24), 0.028, 0.045, "lak2")
    P = [(-0.44, g + 0.27), (-0.60, g + 0.27), (-0.66, g - 0.02), (-0.52, g - 0.035), (-0.47, g + 0.06)]
    V, T, N = plat(P, 0.013, "y", y)
    M.bij(deel, V, T, N, "kunststof", ao=0.75)


def slang(M, deel, van, naar, bocht):
    P = kromme([van, bocht, (naar[0] - 0.03, naar[1], naar[2] + 0.20), naar], 3)
    pijp(M, deel, P, 0.021, "rubber", 5)


def middenbalk(M):
    """het midden van de bemester, gemeten vanaf het eind van de hefarmen; hier staat ook de verdeler op"""
    B = "balk"
    _, _, _, _ = ARM
    h = SCHARNIER[0]
    blok(M, B, (-0.12, -h + 0.03, -0.06), (0.0, h - 0.03, 0.06), "lak2")
    for s in (1, -1):
        y = ARM[1] * s
        blok(M, B, (-0.07, y - 0.04, -0.05), (0.05, y + 0.04, BOVEN + 0.07), "lak2")
        # scharnier van de vleugel
        pijp(M, B, [(-0.14, h * s, SCHARNIER[1]), (0.03, h * s, SCHARNIER[1])], 0.045, "metaal", 10)
        blok(M, B, (-0.12, min(h * s, (h - 0.08) * s), -0.06), (0.0, max(h * s, (h - 0.08) * s), 0.10), "lak2")
    # verdeler: een platte trommel met een uitloop per slang, op een stoel
    x, _, z = IN
    blok(M, B, (x - 0.10, -0.10, 0.05), (x + 0.06, 0.10, z - 0.19), "lak2")
    omwenteling_op(
        M, B, (x - 0.02, 0, z - 0.20), [(0.20, 0), (0.23, 0.03), (0.23, 0.15), (0.12, 0.20), (0.10, 0.20)], "lak2"
    )
    omwenteling_op(M, B, (x - 0.02, 0, z), [(0.10, 0), (0.10, 0.04), (0.0, 0.05)], "metaal")
    plekken = [(i - (MIDDEN - 1) / 2) * STEEK for i in range(MIDDEN)]
    for y in plekken:
        element(M, B, y)
        a = np.pi + (y / h) * 1.15
        van = (x - 0.02 + 0.23 * np.cos(a), -0.23 * np.sin(a), z - 0.11)
        slang(M, B, van, (-0.54, y, -DIEP + 0.24), (van[0] - 0.20, van[1] * 1.3 + y * 0.35, z - 0.12))
    # de slangen voor de vleugels, gebundeld naar het scharnier
    for s in (1, -1):
        for i in range(OPZIJ):
            q = (i - (OPZIJ - 1) / 2) / OPZIJ
            a = np.pi / 2 * s + q * 1.0
            van = (x - 0.02 + 0.23 * np.cos(a), 0.23 * np.sin(a), z - 0.11 + 0.03 * (i % 2))
            eind = (-0.06 + 0.05 * np.cos(i * 0.785), (h - 0.01) * s, 0.20 + 0.05 * np.sin(i * 0.785))
            P = [van, (van[0], 0.45 * s, z - 0.05 + 0.02 * q), (eind[0], (h - 0.16) * s, 0.30 + 0.04 * q), eind]
            pijp(M, B, kromme(P, 2), 0.019, "rubber", 5)
    # rood-witte borden met lampjes, achterop tussen de kouters
    for y in (0.52,):
        blok(M, B, (-0.66, y - 0.15, 0.02), (-0.645, y + 0.15, 0.30), "veer", True)
        for i in range(3):
            P = [
                (y - 0.15, 0.02 + i * 0.10),
                (y + 0.15, 0.10 + i * 0.10),
                (y + 0.15, 0.145 + i * 0.10),
                (y - 0.15, 0.065 + i * 0.10),
            ]
            V, T, N = plat([(p, min(q, 0.30)) for p, q in P], 0.003, "x", -0.664)
            M.spiegel(B, V, T, N, "remklauw", ao=0.95)
        blok(M, B, (-0.68, y - 0.13, 0.31), (-0.64, y + 0.13, 0.38), "achterlicht", True)
        balk(M, B, (-0.06, y, 0.05), (-0.64, y, 0.12), 0.03, 0.03, "lak2", True)


def vleugel(M):
    """een vleugel vanaf zijn scharnier; links en rechts zijn elkaars spiegelbeeld en dus twee delen"""
    L = Model()
    A = "a"
    lang = OPZIJ * STEEK
    zs = -SCHARNIER[1]
    blok(L, A, (-0.12, 0.05, zs - 0.06), (0.0, lang, zs + 0.06), "lak2")
    pijp(L, A, [(-0.13, 0, 0), (0.02, 0, 0)], 0.034, "metaal", 9)
    blok(L, A, (-0.10, -0.02, zs - 0.05), (-0.02, 0.10, 0.03), "lak2")
    # hydraulische cilinder die hem omhoog klapt
    pijp(L, A, [(-0.06, -0.02, 0.10), (-0.06, 0.42, 0.10)], 0.032, "kunststof", 9)
    pijp(L, A, [(-0.06, 0.40, 0.10), (-0.06, 0.66, 0.07)], 0.018, "chroom", 8)
    blok(L, A, (-0.09, 0.62, zs + 0.05), (-0.03, 0.70, 0.11), "lak2")
    for i in range(OPZIJ):
        y = STEEK / 2 + i * STEEK
        o = len(L.delen[A])
        element(L, A, y)
        for q in L.delen[A][o:]:
            q["V"][:, 2] += zs
        # de slang loopt met de bundel mee over de balk en buigt bij zijn eigen voet af
        a = i * 0.785
        van = (-0.06 + 0.05 * np.cos(a), -0.01, 0.15 + 0.05 * np.sin(a))
        ver = max(0.06, y - 0.16)
        P = [
            van,
            (van[0] * 0.8 - 0.02, ver * 0.5, 0.15 + 0.035 * np.sin(a)),
            (-0.12, ver, 0.13),
            (-0.46, y - 0.02, zs - DIEP + 0.55),
        ]
        P += [(-0.55, y, zs - DIEP + 0.42), (-0.54, y, zs - DIEP + 0.24)]
        pijp(L, A, kromme(P, 2), 0.021, "rubber", 5)
    # markeerbord en lampje aan het eind
    blok(L, A, (-0.14, lang, zs - 0.10), (0.02, lang + 0.012, zs + 0.18), "veer")
    for i in range(2):
        P = [(-0.14, -0.08 + i * 0.12), (0.02, 0.0 + i * 0.12), (0.02, 0.05 + i * 0.12), (-0.14, -0.03 + i * 0.12)]
        V, T, N = plat([(p, q + zs) for p, q in P], 0.003, "y", lang + 0.015)
        L.bij(A, V, T, N, "remklauw", ao=0.95)
    blok(L, A, (-0.10, lang - 0.05, zs + 0.19), (-0.02, lang + 0.01, zs + 0.24), "knipper")
    for q in L.delen[A]:
        k = dict(ao=q["ao"], naad=q["s1"], vlak=q["s2"])
        M.bij("vleugell", q["V"], q["T"], q["N"], q["m1"], **k)
        M.bij("vleugelr", q["V"] * [1, -1, 1], q["T"][:, ::-1], q["N"] * [1, -1, 1], q["m1"], **k)


def hefarm(M):
    l = ARM[3]
    balk(M, "arm", (0, 0, 0), (-l, 0, 0), 0.06, 0.09, "lak2")
    for x in (0, -l):
        pijp(M, "arm", [(x, -0.06, 0), (x, 0.06, 0)], 0.05, "metaal", 10)


def voeding(M):
    """dikke slang van de ketel naar de verdeler, een meter lang; src/giertank.js draait en rekt hem"""
    P = [(0.0, 0, 0.0), (0.10, 0, 0.22), (0.06, 0, 0.52), (-0.05, 0, 0.80), (0.0, 0, 1.0)]
    pijp(M, "voeding", kromme(P, 6), 0.082, "rubber", 12)
    for z in (0.03, 0.97):
        pijp(M, "voeding", [(0, 0, z - 0.03), (0, 0, z + 0.03)], 0.098, "metaal", 14)


def poot(M):
    """steunpoot onder de dissel, voor als hij los staat; voet op nul"""
    pijp(M, "poot", [(0, 0, 0.0), (0, 0, 0.86)], 0.040, "metaal", 9)
    blok(M, "poot", (-0.12, -0.12, 0.0), (0.12, 0.12, 0.025), "metaal")


def zuil(M):
    """waar je de tank vult: een standpijp met kraan bij de mestsilo; x wijst van de silo af, de grond is z = 0"""
    Z = "zuil"
    blok(M, Z, (-0.42, -0.42, -0.05), (0.42, 0.42, 0.10), "hemel")
    P = kromme(
        [
            (-1.55, 0, 0.42),
            (-0.70, 0, 0.42),
            (-0.16, 0, 0.46),
            (0.0, 0, 0.72),
            (0.02, 0, 0.96),
            (0.16, 0, 1.10),
            (0.30, 0, 1.10),
        ],
        6,
    )
    pijp(M, Z, P, 0.085, "metaal", 14)
    for x in (-1.30, -0.62):
        pijp(M, Z, [(x - 0.03, 0, 0.42), (x + 0.03, 0, 0.42)], 0.13, "metaal", 14)
    pijp(M, Z, [(0.28, 0, 1.10), (0.33, 0, 1.10)], 0.125, "lak2", 16)
    blok(M, Z, (-0.05, -0.09, 0.62), (0.09, 0.09, 0.80), "lak2")
    # kraan met handwiel
    pijp(M, Z, [(0.02, 0.08, 0.71), (0.02, 0.22, 0.71)], 0.02, "metaal", 7)
    a = np.linspace(0, 2 * np.pi, 19)
    pijp(M, Z, [(0.02 + 0.13 * np.cos(q), 0.23, 0.71 + 0.13 * np.sin(q)) for q in a], 0.014, "remklauw", 6)
    for q in (0, np.pi / 2):
        c, s = 0.13 * np.cos(q), 0.13 * np.sin(q)
        pijp(M, Z, [(0.02 - c, 0.23, 0.71 - s), (0.02 + c, 0.23, 0.71 + s)], 0.010, "remklauw", 5)
    # haak voor de slang
    pijp(M, Z, [(0, -0.09, 0.90), (0, -0.09, 1.72)], 0.032, "lak2", 9)
    pijp(M, Z, kromme([(0, -0.09, 1.68), (0, -0.30, 1.74), (0, -0.46, 1.66), (0, -0.50, 1.76)], 5), 0.024, "lak2", 8)
    # twee geel-zwarte paaltjes, tegen aanrijden
    for y in (0.78, -0.78):
        for i in range(6):
            pijp(
                M,
                Z,
                [(0.46, y, i * 0.16 - 0.02), (0.46, y, i * 0.16 + 0.14)],
                0.065,
                "snavel" if i % 2 else "kunststof",
                12,
            )


if __name__ == "__main__":
    M = Model()
    for f in (onderstel, ketel, peil, voorkant, opzij, achterkant, middenbalk, vleugel, hefarm, voeding, poot, zuil):
        f(M)
    wiel(M, "karwiel", RK, BK, 24, 0.33)
    M.schrijf(
        "giertank",
        dict(
            wielen=dict(kar=[0, YK, RK]),
            assen=[AS, -AS],
            dissel=DISSEL,
            haak=HAAK,
            breed=(MIDDEN + 2 * OPZIJ) * STEEK,
            steek=STEEK,
            ketel=[X0 - BOL, X1 + BOL, RT, ZT],
            kraan=list(KRAAN),
            arm=list(ARM),
            boven=BOVEN,
            diep=DIEP,
            lift=LIFT,
            scharnier=list(SCHARNIER),
            vleugel=OPZIJ * STEEK,
            voet=-0.56,
            uit=list(UIT),
            in_=list(IN),
            peil=[*PEIL, PEIL_Z],
            poot=[3.82, 0.26],
            zuil=[0.33, 1.10],
        ),
    )
