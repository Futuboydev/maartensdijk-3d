"""De grote trekker, de Akkerpro en de Ultra, elk met een eigen gezicht. Eigen ontwerp, zonder merk en zonder kenteken.

python bouw/trekkervormen.py          maakt public/data/grotetrekker.*, akkerpro.* en ultratrekker.*

Onderstel, cabinevloer, stoel en trekhaak zijn die van bouw/grotetrekker.py, want alle werktuigen passen daarop.
Kap, dak en spatborden zijn gladde platen uit gladvorm.py. De Akkerpro is hoog en strak, de Ultra laag en rond van neus.
"""

from gladvorm import vlies
from grotetrekker import (
    ACHTER,
    AS,
    BA,
    BV,
    D,
    DAK,
    ONDER,
    RA,
    RV,
    VLOER,
    ZIJ,
    ZIJ2,
    binnen,
    frontgewicht,
    onderstel,
    schrijf,
    spiegels,
)
from trekker import blok, omwenteling_op, pijp
from trekkerwiel import trekkerwiel
from voertuig import *

RU = 0.85  # de Ultra staat hoger op zijn voorwielen
X0 = 1.38  # hier begint de kap
glad = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


class Kap:
    """motorkap: een doorsnede die naar voren verandert, met een bolle neus die hem dichtmaakt"""

    def __init__(s, x1, top, wijd, rond, onder, bol, schuin, kroon, x0=X0):
        s.x1, s.top, s.wijd, s.rond, s.onder, s.bol, s.schuin, s.kroon = x1, top, wijd, rond, onder, bol, schuin, kroon
        s.x0 = x0
        s.zm = (top(x1) + onder(x1)) / 2

    def snee(s, x, v):
        """punt v (0 = bovenop in het midden, 1 = onderrand) van de doorsnede bij x"""
        zt, w, r, zo = s.top(x), s.wijd(x), s.rond(x), s.onder(x)
        a, b, c = np.clip(v / 0.36, 0, 1), np.clip((v - 0.36) / 0.30, 0, 1), np.clip((v - 0.66) / 0.34, 0, 1)
        h = b * np.pi / 2
        y = a * (w - r) + np.sin(h) * r + 0.012 * np.sin(c * np.pi)
        z = zt - s.kroon * a**2 - (1 - np.cos(h)) * r
        return y, z + (zo - z) * c * (v > 0.66)

    def zij(s, x, z):
        """y van de zijkant bij (x, z), met de schuine neus meegerekend"""
        x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float))
        v = np.linspace(0.30, 1, 60)
        uit = []
        for a, b in zip(x.ravel(), z.ravel()):
            for _ in range(3):
                x0 = np.clip(a + s.schuin * (b - s.zm) * glad(0.45, 1, (a - s.x0) / (s.x1 - s.x0)), s.x0, s.x1)
            y, h = s.snee(np.full(60, x0), v)
            uit.append(np.interp(-b, -h, y))
        return np.array(uit).reshape(x.shape)

    def plaat(s, u, v):
        x = s.x0 + (s.x1 - s.x0) * u
        y, z = s.snee(x, v)
        return x - s.schuin * (z - s.zm) * glad(0.45, 1, u), y, z

    def neus(s, u, v):
        """u = 0 midden van de neus, 1 = de rand van de kap"""
        y, z = s.snee(np.full_like(v, s.x1), v)
        zc = s.zm
        Y, Z = y * u, zc + (z - zc) * u
        return s.voor(u) - s.schuin * (Z - zc), Y, Z

    def voor(s, rho):
        return s.x1 + s.bol * (1 - np.clip(rho, 0, 1) ** 3.2)

    def op(s, y, z, uit=0.0):
        """x van de neus op plek (y, z)"""
        half = (s.top(s.x1) - s.onder(s.x1)) / 2
        rho = np.maximum(np.abs(y) / s.wijd(s.x1), np.abs(z - s.zm) / half)
        return s.voor(rho) - s.schuin * (z - s.zm) + uit

    def maak(s, M, zij, rooster, naad):
        hart = ((s.x0 + s.x1) / 2, 0, s.zm)
        vlies(M, D, s.plaat, 22, 20, "lak", hart, mat2="kunststof", vlak=lambda V: -zij(V), naad=lambda V: naad(V))
        vlies(M, D, s.neus, 14, 32, "lak", hart, mat2="gaas", vlak=lambda V: afst(rooster, V[:, 1:]))
        # achterkant dicht, anders kijk je vanaf de stoel in de lege kap
        schot = lambda u, v: (lambda q: (np.full_like(u, s.x0), q[0] * u, s.zm + (q[1] - s.zm) * u))(
            s.snee(np.full_like(v, s.x0), v)
        )
        vlies(M, D, schot, 1, 16, "kunststof", lambda V: np.tile([-1.0, 0, 0], (len(V), 1)), ao=0.6)
        # omgezette onderrand en een donkere binnenkant, zodat de kap dikte heeft
        rand = lambda u, v: (lambda p: (p[0], p[1] - 0.03 * v, p[2] + 0.004 * v))(s.plaat(u, np.full_like(u, 1.0)))
        vlies(M, D, rand, 24, 1, "kunststof", lambda V: np.tile([0, 0, -1.0], (len(V), 1)))


def motorblok(M, k, hoog):
    """wat er onder de kap te zien is: blok, leidingen, filter en ventilatorkast"""
    blok(M, D, (1.42, -0.33, 1.02), (k.x1 - 0.45, 0.33, hoog), "kunststof")
    blok(M, D, (k.x1 - 0.50, -0.38, 1.02), (k.x1 - 0.22, 0.38, 1.36), "kunststof")
    for x, h, r in ((1.62, 1.22, 0.085), (2.02, 1.18, 0.060)):
        pijp(M, D, [(x, 0.36, h), (x + 0.30, 0.36, h)], r, "metaal", 10, True)
    for i in range(4):
        x = 1.60 + i * 0.16
        pijp(M, D, [(x, 0.34, 1.40), (x + 0.10, 0.385, 1.28), (x + 0.34, 0.37, 1.16)], 0.014, "rubber", 6, True)
    pijp(
        M, D, [(2.52, 0.34, 1.36), (2.70, 0.39, 1.26), (3.10, 0.37, 1.24), (3.40, 0.33, 1.30)], 0.030, "rubber", 8, True
    )


def techniek(M):
    """vooras met stuurcilinders, leidingen naar de trekhaak, tankdop en gereedschapskist"""
    pijp(M, D, [(AS - 0.20, 0.10, 0.72), (AS - 0.20, 0.50, 0.72)], 0.040, "kunststof", 9, True)
    pijp(M, D, [(AS - 0.20, 0.48, 0.72), (AS - 0.16, 0.66, 0.74)], 0.019, "chroom", 8, True)
    pijp(M, D, [(0.85, 0, 0.78), (AS - 0.20, 0, 0.70)], 0.050, "metaal", 9)
    omwenteling_op(M, D, (1.72, 0.60, 1.285), [(0.055, 0.0), (0.052, 0.030), (0.0, 0.036)], "pianolak")
    for i in range(4):
        y = 0.14 + i * 0.055
        pijp(
            M,
            D,
            [(-0.68, y, 1.21), (-0.86, y + 0.01, 1.17), (-0.96, y * 0.8, 0.98), (-0.90, y * 0.6, 0.80)],
            0.013,
            "rubber",
            6,
        )
    # beugels van de hef en de kogels aan de armen
    z = 0.68
    omwenteling_op(M, D, (-1.23, 0.46, z - 0.05), [(0.05, 0.0), (0.05, 0.10), (0.0, 0.105)], "metaal")
    omwenteling_op(M, D, (-1.23, -0.46, z - 0.05), [(0.05, 0.0), (0.05, 0.10), (0.0, 0.105)], "metaal")
    # kappen om de vooras heen
    pijp(M, D, [(AS, 0.62, RV), (AS, 0.74, RV)], 0.17, "kunststof", 14, True)


def spatbord(M, c, r, van, tot, y0, y1, mat, diep, lip, n=24, hoekig=0.0):
    """spatbord met een wand aan de binnenkant, een ronde schouder en een omgezette buitenrand. hoekig maakt de boog vierkanter"""
    x, z = c
    P = [(-diep, y0), (-0.06, y0), (-0.012, y0 + 0.018), (0.0, y0 + 0.07), (0.004, (y0 + y1) / 2), (0.0, y1 - 0.07)]
    P = np.array(P + [(-0.014, y1 - 0.016), (-0.045, y1), (-lip, y1 + 0.002)])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    s /= s[-1]

    def f(u, v, dik=0.0):
        a = np.radians(van + (tot - van) * u)
        q = (np.abs(np.cos(a)) ** (2 + hoekig) + np.abs(np.sin(a)) ** (2 + hoekig)) ** (-1 / (2 + hoekig))
        R = r * q + np.interp(v, s, P[:, 0]) - dik
        return x + np.cos(a) * R, np.interp(v, s, P[:, 1]), z + np.sin(a) * R

    buiten = lambda V: np.stack([V[:, 0] - x, 0 * V[:, 0], V[:, 2] - z], 1)
    fijn = np.unique(np.r_[s, (s[2] + s[3]) / 2])
    vlies(M, D, f, n, 0, mat, buiten, v=fijn[fijn >= s[1] - 1e-9])
    vlies(M, D, f, n, 0, "kunststof", lambda V: np.tile([0, -1.0, 0], (len(V), 1)), v=s[:2])
    vlies(M, D, lambda u, v: f(u, v, 0.022), n // 2, 0, "kunststof", lambda V: -buiten(V), v=s[[1, 3, 5, 8]], ao=0.35)


def dakplaat(M, c, a, b, hoog, macht, bolling, mat, onder, neus=0.0, n=14):
    """bol dak met een afgeronde rand, en een donkere bak eronder; neus = hoeveel de luifel in het midden naar voren steekt"""
    cx, z0 = c

    def rand(v, k):
        h = np.pi * v
        e = 2 / macht
        co, si = np.cos(h), np.sin(h)
        x = np.sign(co) * np.abs(co) ** e * a * k
        y = np.abs(si) ** e * b * k
        return cx + x + neus * np.clip(x / a, 0, 1) ** 2 * (1 - (y / b) ** 2), y

    top = lambda u, v: (
        *rand(v, u),
        z0 + hoog - bolling * u**2 - (hoog - bolling) * (1 - np.sqrt(1 - np.clip(u, 0, 1) ** 9)),
    )
    ringen = np.array([0.0, 0.35, 0.65, 0.82, 0.90, 0.945, 0.972, 0.99, 1.0])
    hart = (cx, 0, z0 - 0.3)
    vlies(M, D, top, 0, n * 2, mat, hart, u=ringen)
    zijde = lambda u, v: (*rand(v, 1 - 0.045 * u**2), z0 - onder * u)
    vlies(M, D, zijde, 3, n * 2, "pianolak", hart)
    bodem = lambda u, v: (*rand(v, 0.955 * u), np.full_like(u, z0 - onder))
    vlies(M, D, bodem, 1, n * 2, "stof", lambda V: np.tile([0, 0, -1.0], (len(V), 1)), ao=0.5)
    return rand


def achterlicht(M, x, y, z):
    """lichtbak: zwart huis met rem-, knipper- en achteruitrijlicht"""
    V, T, N = plat(rond([(y, z), (y + 0.12, z), (y + 0.12, z + 0.30), (y, z + 0.30)], 0.02, 3), 0.045, "x", x + 0.03)
    M.spiegel(D, V, T, N, "kunststof")
    for h, d, m in ((0.02, 0.12, "achterlicht"), (0.15, 0.07, "knipper"), (0.23, 0.05, "chroom")):
        P = rond([(y + 0.015, z + h), (y + 0.105, z + h), (y + 0.105, z + h + d), (y + 0.015, z + h + d)], 0.012, 3)
        V, T, N = plat(P, 0.008, "x", x - 0.018)
        M.spiegel(D, V, T, N, m)


def kopgewicht(M):
    """een rij losse gewichten aan een rek, zoals koffers naast elkaar"""
    blok(M, D, (3.62, -0.30, 0.74), (3.96, 0.30, 0.94), "kunststof")
    for i in range(10):
        P = [(3.93, 0.62), (4.18, 0.60), (4.30, 0.70), (4.33, 0.90), (4.29, 1.06), (4.20, 1.10), (3.93, 1.10)]
        V, T, N = plat(rond(P, 0.03, 3), 0.040, "y", -0.405 + i * 0.090)
        M.bij(D, V, T, N, "kunststof", ao=0.9)
    pijp(M, D, [(4.26, -0.47, 1.00), (4.26, 0.47, 1.00)], 0.016, "metaal", 8)


def uitlaat(M, x, y, z0, z1, r, bocht):
    """zwarte demper met een hitteschild vol sleuven en een blanke pijp"""
    pijp(M, D, [(x, y * 0.72, z0 - 0.16), (x, y * 0.94, z0 - 0.05), (x, y, z0 + 0.06)], r * 0.7, "metaal", 10)
    V = [(x, y, z0), (x, y, z0 + 0.03), (x, y, z1 - 0.05), (x, y, z1)]
    pijp(M, D, V, [r * 0.8, r, r, r * 0.66], "kunststof", 16)
    for h in np.arange(z0 + 0.10, z1 - 0.10, 0.075):
        for a in np.radians([70, 120, 170]):
            p = (x + np.cos(a) * (r + 0.001), y - np.abs(np.sin(a)) * (r + 0.001) * np.sign(np.sin(a)), h)
            q = (p[0], p[1], h + 0.045)
            pijp(M, D, [p, q], 0.006, "stof", 4)
    pijp(M, D, [(x, y, z1 - 0.02), (x, y, z1 + 0.34), *bocht], r * 0.50, "chroom", 14)


def lap(M, k, P, mat, uit=0.004, nu=10, nv=4, kant=True):
    """stuk plaat of gaas op de zijkant van de kap; P = vier hoeken (x, z): onder achter, onder voor, boven voor, boven achter"""
    P = np.array(P, float)

    def f(u, v):
        q = (P[0] * (1 - u)[:, None] + P[1] * u[:, None]) * (1 - v)[:, None]
        q = q + (P[3] * (1 - u)[:, None] + P[2] * u[:, None]) * v[:, None]
        return q[:, 0], k.zij(q[:, 0], q[:, 1]) + uit, q[:, 1]

    vlies(M, D, f, nu, nv, mat, lambda V: np.tile([0, 1.0, 0], (len(V), 1)), spiegel=kant, ao=0.9)
    return lambda u, v: np.stack(f(np.atleast_1d(np.asarray(u, float)), np.atleast_1d(np.asarray(v, float))), 1)


def omlijst(M, f, r, mat="kunststof", n=8):
    """rand om een lap"""
    t, o, e = np.linspace(0, 1, n), np.zeros(n), np.ones(n)
    L = np.vstack([f(t, o), f(e[:3], t[[0, 4, -1]])[1:], f(t[::-1], e)[1:], f(o[:3], t[[-1, 4, 0]])[1:]])
    pijp(M, D, [tuple(p) for p in L], r, mat, 5, True)


STREEP = {  # cijfers uit streken, in een vak van 0..1 breed en 0..1 hoog
    "0": "abcdef",
    "1": "bc",
    "2": "abged",
    "3": "abgcd",
    "4": "fgbc",
    "5": "afgcd",
    "6": "afgedc",
    "7": "abc",
    "8": "abcdefg",
    "9": "abcdfg",
}


def opschrift(M, k, tekst, x, z, h, mat="veer"):
    """typenummer op de kap, aan beide kanten leesbaar"""
    d, b = h * 0.17, h * 0.56
    V = dict(a=(0, h - d, b, h), d=(0, 0, b, d), g=(0, (h - d) / 2, b, (h + d) / 2), b=(b - d, h / 2, b, h))
    V |= dict(c=(b - d, 0, b, h / 2), f=(0, h / 2, d, h), e=(0, 0, d, h / 2))
    lang = len(tekst) * h * 0.74
    for s in (1, -1):
        for i, t in enumerate(tekst):
            for n in STREEP[t]:
                u0, z0, u1, z1 = V[n]
                P = np.array([(u0, z0), (u1, z0), (u1, z1), (u0, z1)], float)
                P[:, 0] += i * h * 0.74 - (b * 0.4 if t == "1" else 0) + P[:, 1] * 0.22
                # links leest van voor naar achter, rechts andersom
                X = x + lang / 2 - P[:, 0] if s > 0 else x - lang / 2 + P[:, 0]
                W = np.stack([X, s * (k.zij(X, z + P[:, 1]) + 0.003), z + P[:, 1]], 1)
                T = np.array([(0, 1, 2), (0, 2, 3)])
                e = np.cross(W[1] - W[0], W[2] - W[0])
                e /= np.linalg.norm(e)
                if e[1] * s < 0:
                    e, T = -e, T[:, ::-1]
                M.bij(D, W, T, np.tile(e, (4, 1)), mat)


def glaswerk(M, lijnen, boven, hart, bol=0.035):
    """bolle ruiten met een zwarte rand, en stijlen ertussen; lijnen = de onderkant van voorruit, deur, zijruit en achterruit"""
    for P, n, rondom in zip(lijnen, (6, 5, 5, 3), (1, 0, 0, 1)):
        P = kromme(P, 5)
        B = np.array(boven([tuple(p) for p in P]))
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        t /= t[-1]
        # ruit iets bol naar buiten
        uitw = np.stack([np.gradient(P[:, 1]), -np.gradient(P[:, 0]), 0 * t], 1)
        uitw /= np.linalg.norm(uitw, axis=1, keepdims=True)
        if (uitw * (P - [hart[0], 0, 0])).sum() < 0:
            uitw = -uitw

        def f(u, v, los=0.0):
            p = np.stack([np.interp(u, t, P[:, i]) for i in range(3)], 1)
            q = np.stack([np.interp(u, t, B[:, i]) for i in range(3)], 1)
            w = np.stack([np.interp(u, t, uitw[:, i]) for i in range(3)], 1)
            w /= np.linalg.norm(w, axis=1, keepdims=True)
            return tuple((p + (q - p) * v[:, None] + w * (bol * np.sin(np.pi * v) + los)[:, None]).T)

        vlies(M, "glas", f, len(t) - 1, n, "kunststof", hart, u=t, ao=1.0)
        rand = lambda u, v, a, b: vlies(M, D, lambda p, q: f(p, q, 0.006), a, b, "pianolak", hart, u=u, v=v, ao=1.0)
        rand((0, 1), (0, 0.045), 12, 1)
        rand((0, 1), (0.90, 1), 12, 1)
        if not rondom:
            rand((0, 0.055), (0, 1), 1, 6)
            rand((0.93, 1), (0, 1), 1, 6)
        pijp(M, D, [tuple(p) for p in P], 0.022, "rubber", 6, True)
    # stijlen: plat en diep, met de bolling van het glas mee
    for p, r in ((lijnen[0][-1], 0.050), (lijnen[1][-1], 0.034), (lijnen[2][-1], 0.060)):
        q = np.array(boven([p])[0])
        L = [np.array(p) + (q - p) * v + [0, bol * np.sin(np.pi * v) - 0.012, 0] for v in np.linspace(0, 1, 6)]
        pijp(M, D, [tuple(a) for a in L], r, "kunststof", 10, True)


def cabine(M, boven):
    """de cabine van de gewone maat: glas, deur, en een dichte voorwand tot aan de kap"""
    glaswerk(M, (ONDER, ZIJ, ZIJ2, ACHTER), boven, (0.3, 0, 2.3))
    # deurgreep, scharnieren en handgreep
    blok(M, D, (0.10, 0.80, 2.20), (0.26, 0.845, 2.235), "kunststof", True)
    for z in (1.98, 2.62):
        blok(M, D, (1.03, 0.77, z), (1.15, 0.835, z + 0.055), "kunststof", True)
    pijp(
        M,
        D,
        [(1.19, 0.80, 1.72), (1.23, 0.86, 1.80), (1.17, 0.86, 2.35), (1.11, 0.80, 2.44)],
        0.016,
        "kunststof",
        7,
        True,
    )
    # dichte voorwand onder de voorruit, tot aan de kap
    P = kromme(ONDER, 4)
    t = np.linspace(0, 1, len(P))
    wand = lambda u, v: (
        np.interp(u, t, P[:, 0]),
        np.interp(u, t, P[:, 1]) * (1 - 0.10 * v),
        np.interp(u, t, P[:, 2]) * (1 - v) + 1.24 * v,
    )
    vlies(M, D, wand, len(P) - 1, 3, "kunststof", (0.3, 0, 1.6), ao=0.7)
    blok(M, D, (1.30, -0.44, 1.20), (1.50, 0.44, 2.08), "kunststof")
    # vloer, wanden en achterwand onder het glas
    blok(M, D, (-0.80, -0.56, VLOER - 0.12), (1.16, 0.56, VLOER), "tapijt")
    blok(M, D, (-0.82, -0.60, VLOER - 0.10), (-0.77, 0.60, 1.62), "kunststof")
    P = [(1.14, VLOER - 0.1), (1.14, 1.50), (0.98, 1.68), (0.72, 1.93), (0.40, 2.10), (0.02, 2.17)]
    V, T, N = plat(P + [(-0.36, 2.11), (-0.72, 1.93), (-0.80, 1.62), (-0.80, VLOER - 0.1)], 0.012, "y", 0.0)
    dicht = N[:, 1] < -0.5
    V[:, 1] += 0.565 + 0.21 * np.clip((V[:, 2] - 1.5) / 0.45, 0, 1)
    M.spiegel(D, V, T, N, np.where(dicht, MAT["stof"], MAT["kunststof"]), ao=0.75)


def ledlamp(M, x, y, z, kant, b=0.075, h=0.040):
    """rechthoekige werklamp met zes ledjes in een zwart huis met koelribben"""
    blok(
        M,
        D,
        (min(x, x - 0.07 * kant), y - b - 0.008, z - h - 0.008),
        (max(x, x - 0.07 * kant), y + b + 0.008, z + h + 0.008),
        "kunststof",
        True,
    )
    blok(M, D, (min(x, x + 0.004 * kant), y - b, z - h), (max(x, x + 0.004 * kant), y + b, z + h), "chroom", True)
    for i in (-0.6, 0, 0.6):
        for j in (-0.45, 0.45):
            P = (x + 0.006 * kant, y + i * b, z + j * h)
            blok(
                M,
                D,
                (min(x, P[0]), P[1] - 0.011, P[2] - 0.011),
                (max(x, P[0]), P[1] + 0.011, P[2] + 0.011),
                "wit",
                True,
            )


def koplamp(M, k, y, z, b, h, schuin=0.0):
    """hoekig lamphuis in de neus: zwarte bak, blanke spiegel en twee kleine lenzen"""

    def vlak(r, uit, mat, n=6):
        P = np.array([(-b, -h), (b, -h + schuin), (b, h + schuin), (-b, h)]) * r
        f = lambda u, v: (lambda Y, Z: (k.op(Y, Z, uit), Y, Z))(
            y + (P[0, 0] * (1 - u) + P[1, 0] * u),
            z + (P[0, 1] * (1 - u) + P[1, 1] * u) * (1 - v) + (P[3, 1] * (1 - u) + P[2, 1] * u) * v,
        )
        vlies(M, D, f, n, 2, mat, lambda V: np.tile([1.0, 0, 0], (len(V), 1)), ao=1.0)

    vlak(1.14, 0.005, "pianolak")
    vlak(1.0, 0.008, "chroom")
    for q in (-0.48, 0.48):
        Y, Z = y + q * b, z + schuin * (q + 1) / 2
        x = float(k.op(Y, Z))
        pijp(M, D, [(x, Y, Z), (x + 0.016, Y, Z)], h * 0.78, "pianolak", 14, True)
        pijp(M, D, [(x, Y, Z), (x + 0.019, Y, Z)], h * 0.56, "koplamp", 12, True)


def dak(M, c, a, b, macht, neus, mat, kap, lampen, hoog=0.20, luik=True):
    """dak in twee lagen: een donkere bak met de werklampen erin en een gekleurde kap erop; kap = (korter, smaller, macht)"""
    x, z = c
    dakplaat(M, (x, z), a, b, 0.045, macht, 0.01, "kunststof", 0.120, neus)
    dakplaat(M, (x - 0.01, z + 0.040), a - kap[0], b - kap[1], hoog, kap[2], 0.055, mat, 0.01, neus * 0.9, 18)
    voor = lambda y: x + a * (1 - (y / b) ** macht) ** (1 / macht) + neus * (1 - (y / b) ** 2)
    achter = lambda y: x - a * (1 - (y / b) ** macht) ** (1 / macht)
    for y in lampen:
        ledlamp(M, float(voor(y - 0.08)) + 0.012, y, z - 0.045, 1)
        ledlamp(M, float(achter(y - 0.08)) - 0.012, y, z - 0.045, -1)
    # zijlampen, luchtroosters en het dakluik
    for i in range(6):
        blok(
            M,
            D,
            (x - 0.62 + i * 0.05, b - 0.012, z - 0.080),
            (x - 0.60 + i * 0.05, b + 0.006, z - 0.020),
            "pianolak",
            True,
        )
    if luik:
        dakplaat(M, (x - 0.15, z + hoog + 0.020), 0.42, 0.36, 0.045, 6, 0.01, "kunststof", 0.03)
    omwenteling_op(
        M, D, (x - a + 0.24, b - 0.26, z + hoog), [(0.055, 0.0), (0.055, 0.12), (0.035, 0.155), (0.0, 0.16)], "knipper"
    )
    omwenteling_op(M, D, (x + a * 0.62, 0, z + hoog), [(0.10, 0.0), (0.095, 0.05), (0.05, 0.075), (0.0, 0.08)], "veer")
    pijp(M, D, [(x - a + 0.20, 0.25, z + hoog - 0.03), (x - a + 0.05, 0.25, z + hoog + 0.55)], 0.005, "rubber", 4)


def achterspatbord(M, r, van, tot, hoekig, mat="lak"):
    """gekleurd spatbord met een zwarte verbreder eraan, en grepen erop"""
    spatbord(M, (0, RA), r, van, tot, 0.76, 1.10, mat, 0.42, 0.03, 26, hoekig)
    spatbord(M, (0, RA), r - 0.018, van + 2, tot - 2, 0.98, 1.31, "kunststof", 0.05, 0.10, 22, hoekig)


def bouw(
    naam, k, zij, rooster, *, lak_neus=(), ru=RV, macht_achter=0.5, gewicht=kopgewicht, bovenkant, dak_, velg, nr, uitl
):
    """alles wat de trekkers met elkaar delen; de vorm zelf komt binnen via de argumenten"""
    M = Model()
    k.maak(M, zij, rooster, lambda V: V[:, 0] - 1.56)
    motorblok(M, k, 1.45)
    for q in lak_neus:
        q(M, k)
    opschrift(M, k, nr[0], *nr[1:])
    for i in range(3):
        # luchtsleuven bovenop de kap, achteraan
        y, h = k.snee(np.full(1, 1.72 + i * 0.07), np.full(1, 0.30))
        blok(
            M,
            D,
            (1.72 + i * 0.07, y[0] - 0.16, h[0] - 0.02),
            (1.755 + i * 0.07, y[0] - 0.02, h[0] + 0.004),
            "kunststof",
            True,
        )
    onderstel(M, gewicht)
    techniek(M)
    achterspatbord(M, RA + 0.13, 20, 160, macht_achter)
    spatbord(M, (AS, ru), ru + 0.095, 34, 152, 0.72, 1.23, "kunststof", 0.10, 0.06, 18, 0.25)
    pijp(M, D, [(AS - 0.05, 0.62, ru + 0.05), (AS - 0.05, 0.74, ru * 2 + 0.06)], 0.024, "kunststof", 6, True)
    achterlicht(M, -1.155, 1.13, 1.34)
    cabine(M, bovenkant)
    dak(M, *dak_)
    binnen(M)
    spiegels(M)
    uitlaat(M, *uitl)
    trekkerwiel(M, "achterwiel", RA, BA, velg[0], velg[1], "diep", gaten=velg[3])
    trekkerwiel(M, "voorwiel", ru, BV, velg[0] - 0.14, velg[2], "vlak", 0.048, gaten=velg[3])
    schrijf(M, naam, ru)


def akkerpro():
    """hoekig: rechte kap met een vouw, hoge neus van gaas met vier lampen, plat dak"""
    k = Kap(
        3.88,
        top=lambda x: 2.215 - 0.040 * (x - X0) - 0.030 * (x - X0) ** 2 - 0.06 * glad(3.55, 3.88, x),
        wijd=lambda x: 0.475 - 0.03 * glad(1.4, 2.6, x) - 0.03 * glad(3.4, 3.88, x),
        rond=lambda x: 0.075 + 0.02 * glad(3.4, 3.88, x),
        onder=lambda x: 1.52 - 0.26 * glad(1.9, 3.5, x),
        bol=0.065,
        schuin=0.14,
        kroon=0.020,
    )
    lijn = lambda x: 1.93 - 0.115 * (x - 1.4) - 0.55 * glad(2.75, 3.65, x)
    zij = lambda V: np.where(V[:, 1] > 0.3, lijn(V[:, 0]) - V[:, 2], -1)
    rooster = np.array([(-1, 1.0), (0.30, 1.0), (0.335, 1.60), (0.37, 1.66), (0.37, 1.90), (0.28, 1.955), (-1, 1.965)])
    bouw(
        "akkerpro",
        k,
        zij,
        rooster,
        lak_neus=(akker_neus,),
        bovenkant=lambda P: [(x - 0.13 * np.clip((x - 0.2) / 1.2, 0, 1), y * 1.09, DAK) for x, y, _ in P],
        dak_=((0.20, 3.07), 1.25, 0.93, 8, 0.0, "veer", (0.05, 0.05, 7), (0.14, 0.38, 0.62)),
        velg=(0.56, 20, 18, 8),
        nr=("240", 2.10, 1.955, 0.115),
        uitl=(1.50, -0.60, 1.66, 2.52, 0.085, [(1.49, -0.60, 2.96), (1.42, -0.60, 3.06)]),
    )


def akker_neus(M, k):
    koplamp(M, k, 0.245, 1.79, 0.105, 0.052, 0.012)
    koplamp(M, k, 0.285, 1.655, 0.045, 0.030)
    for z in (1.34, 1.46, 1.58):
        P = [(float(k.op(y, z, 0.006)), y, z) for y in np.linspace(-0.30, 0.30, 7)]
        pijp(M, D, P, 0.013, "kunststof", 6)
    P = [(float(k.op(y, z, 0.004)), y, z) for y, z in ((0, 1.875), (0.2, 1.875), (0.355, 1.865), (0.362, 1.70))]
    pijp(M, D, P, 0.010, "pianolak", 6, True)
    # gaas in de zijkant, met een lijst eromheen
    f = lap(M, k, [(1.66, 1.58), (2.50, 1.48), (2.58, 1.72), (1.66, 1.83)], "gaas", 0.005)
    omlijst(M, f, 0.011)
    blok(M, D, (3.56, -0.30, 1.02), (3.80, 0.30, 1.24), "kunststof")


def ultra():
    """rond: kap die naar voren wegduikt, platte lampen schuin omhoog, dak met een luifel"""
    k = Kap(
        3.86,
        top=lambda x: 2.205 - 0.02 * (x - X0) - 0.055 * (x - X0) ** 2 - 0.05 * glad(3.45, 3.86, x),
        wijd=lambda x: 0.485 - 0.04 * np.sin(np.clip((x - 1.4) / 2.0, 0, 1) * np.pi / 2) - 0.045 * glad(3.2, 3.86, x),
        rond=lambda x: 0.13 + 0.07 * glad(2.4, 3.86, x),
        onder=lambda x: 1.52 - 0.33 * glad(2.2, 3.84, x),
        bol=0.12,
        schuin=0.30,
        kroon=0.040,
    )
    lijn = lambda x: 1.88 - 0.13 * (x - 1.4) - 0.07 * (x - 1.4) ** 2 - 0.30 * glad(3.0, 3.7, x)
    zij = lambda V: np.where(V[:, 1] > 0.3, lijn(V[:, 0]) - V[:, 2], -1)
    rooster = np.array([(-1, 1.0), (0.30, 1.0), (0.32, 1.42), (0.39, 1.58), (0.38, 1.72), (0.12, 1.64), (-1, 1.63)])
    bouw(
        "ultratrekker",
        k,
        zij,
        rooster,
        lak_neus=(ultra_neus,),
        ru=RU,
        macht_achter=0.15,
        gewicht=lambda M: frontgewicht(M, "kunststof"),
        bovenkant=lambda P: [(x - 0.32 * np.clip((x - 0.2) / 1.2, 0, 1) - 0.02, y * 0.985, DAK) for x, y, _ in P],
        dak_=((0.08, 3.06), 1.16, 0.90, 4.5, 0.15, "lak", (0.03, 0.05, 3.4), (0.12, 0.33, 0.53), 0.215),
        velg=(0.57, 21, 19, 6),
        nr=("310", 2.15, 1.945, 0.10),
        uitl=(1.56, -0.62, 1.78, 2.50, 0.095, [(1.54, -0.62, 2.95), (1.42, -0.64, 3.06)]),
    )


def ultra_neus(M, k):
    koplamp(M, k, 0.245, 1.600, 0.110, 0.034, 0.050)
    for z in (1.20, 1.31, 1.42):
        P = [(float(k.op(y, z, 0.006)), y, z) for y in np.linspace(-0.27, 0.27, 9)]
        pijp(M, D, P, 0.014, "kunststof", 6)
    f = lap(M, k, [(1.66, 1.57), (2.60, 1.46), (2.75, 1.56), (1.66, 1.78)], "gaas", 0.005)
    omlijst(M, f, 0.010)
    blok(M, D, (3.56, -0.28, 1.00), (3.78, 0.28, 1.18), "kunststof")


def groot():
    """de gewone grote trekker: lange kap met een scherpe neus, lampen als twee smalle ogen, gekleurd dak"""
    k = Kap(
        3.90,
        top=lambda x: 2.200 - 0.060 * (x - X0) - 0.026 * (x - X0) ** 2 - 0.05 * glad(3.55, 3.90, x),
        wijd=lambda x: 0.465 - 0.045 * glad(1.4, 3.0, x) - 0.03 * glad(3.4, 3.90, x),
        rond=lambda x: 0.10 + 0.03 * glad(3.2, 3.90, x),
        onder=lambda x: 1.50 - 0.30 * glad(2.0, 3.6, x),
        bol=0.085,
        schuin=0.24,
        kroon=0.030,
    )
    lijn = lambda x: 1.86 - 0.085 * (x - 1.4) - 0.10 * glad(2.9, 3.8, x)
    zij = lambda V: np.where(V[:, 1] > 0.3, lijn(V[:, 0]) - V[:, 2], -1)
    rooster = np.array([(-1, 1.0), (0.5, 1.0), (0.5, 1.60), (0.36, 1.755), (0.20, 1.72), (0.05, 1.70), (-1, 1.70)])
    bouw(
        "grotetrekker",
        k,
        zij,
        rooster,
        lak_neus=(groot_neus,),
        macht_achter=0.3,
        gewicht=frontgewicht,
        bovenkant=lambda P: [(x - 0.24 * np.clip((x - 0.2) / 1.2, 0, 1) - 0.02, y * 1.055, DAK) for x, y, _ in P],
        dak_=((0.14, 3.07), 1.20, 0.91, 6, 0.06, "lak", (0.05, 0.06, 5), (0.13, 0.36, 0.58), 0.185),
        velg=(0.57, 20, 18, 8),
        nr=("280", 2.10, 1.925, 0.11),
        uitl=(1.50, -0.61, 1.70, 2.50, 0.088, [(1.48, -0.61, 2.95), (1.40, -0.62, 3.06)]),
    )


def groot_neus(M, k):
    koplamp(M, k, 0.235, 1.650, 0.115, 0.030, 0.028)
    koplamp(M, k, 0.260, 1.545, 0.060, 0.022, 0.010)
    for z in np.arange(1.24, 1.50, 0.075):
        P = [(float(k.op(y, z, 0.006)), y, z) for y in np.linspace(-0.31, 0.31, 9)]
        pijp(M, D, P, 0.010, "kunststof", 6)
    for i in range(3):
        x = 1.68 + i * 0.36
        f = lap(
            M,
            k,
            [(x, 1.52), (x + 0.28, 1.50), (x + 0.33, 1.735 - i * 0.028), (x + 0.05, 1.76 - i * 0.028)],
            "gaas",
            0.005,
            4,
        )
        omlijst(M, f, 0.008)
    blok(M, D, (3.56, -0.28, 1.00), (3.80, 0.28, 1.20), "kunststof")


if __name__ == "__main__":
    akkerpro()
    ultra()
    groot()
