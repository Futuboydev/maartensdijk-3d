"""De Akkerpro en de Ultra: twee grote trekkers met elk een eigen gezicht. Eigen ontwerp, zonder merk en zonder kenteken.

python bouw/trekkervormen.py          maakt public/data/akkerpro.* en public/data/ultratrekker.*

Onderstel, cabinevloer, stoel en trekhaak zijn die van bouw/grotetrekker.py, want alle werktuigen passen daarop.
Kap, dak en spatborden zijn gladde platen uit gladvorm.py. De Akkerpro is hoog en strak, de Ultra laag en rond van neus.
"""

from gladvorm import vlies
from grotetrekker import AS, BA, BV, D, DAK, RA, RV, YV, binnen, frontgewicht, onderstel, ruiten, schrijf, spiegels
from trekker import blok, omwenteling_op, pijp
from trekkerwiel import trekkerwiel
from voertuig import *

RU = 0.85  # de Ultra staat hoger op zijn voorwielen
X0 = 1.38  # hier begint de kap
glad = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


class Kap:
    """motorkap: een doorsnede die naar voren verandert, met een bolle neus die hem dichtmaakt"""

    def __init__(s, x1, top, wijd, rond, onder, bol, schuin, kroon):
        s.x1, s.top, s.wijd, s.rond, s.onder, s.bol, s.schuin, s.kroon = x1, top, wijd, rond, onder, bol, schuin, kroon
        s.zm = (top(x1) + onder(x1)) / 2

    def snee(s, x, v):
        """punt v (0 = bovenop in het midden, 1 = onderrand) van de doorsnede bij x"""
        zt, w, r, zo = s.top(x), s.wijd(x), s.rond(x), s.onder(x)
        a, b, c = np.clip(v / 0.36, 0, 1), np.clip((v - 0.36) / 0.30, 0, 1), np.clip((v - 0.66) / 0.34, 0, 1)
        h = b * np.pi / 2
        y = a * (w - r) + np.sin(h) * r + 0.012 * np.sin(c * np.pi)
        z = zt - s.kroon * a**2 - (1 - np.cos(h)) * r
        return y, z + (zo - z) * c * (v > 0.66)

    def plaat(s, u, v):
        x = X0 + (s.x1 - X0) * u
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
        hart = (2.6, 0, 1.5)
        vlies(M, D, s.plaat, 30, 20, "lak", hart, mat2="kunststof", vlak=lambda V: -zij(V), naad=lambda V: naad(V))
        vlies(M, D, s.neus, 9, 20, "lak", hart, mat2="pianolak", vlak=lambda V: afst(rooster, V[:, 1:]))
        # omgezette onderrand en een donkere binnenkant, zodat de kap dikte heeft
        rand = lambda u, v: (lambda p: (p[0], p[1] - 0.03 * v, p[2] + 0.004 * v))(s.plaat(u, np.full_like(u, 1.0)))
        vlies(M, D, rand, 24, 1, "kunststof", lambda V: np.tile([0, 0, -1.0], (len(V), 1)))


def lens(M, k, y, z, r):
    """ronde led-lens in een donker huis"""
    x = float(k.op(y, z))
    pijp(M, D, [(x - 0.03, y, z), (x + 0.010, y, z)], r * 1.25, "pianolak", 12, True)
    pijp(M, D, [(x, y, z), (x + 0.013, y, z)], r, "chroom", 12, True)
    pijp(M, D, [(x, y, z), (x + 0.016, y, z)], r * 0.72, "koplamp", 12, True)


def lichtlijn(M, k, punten, r):
    """smalle strook dagrijlicht over de neus"""
    P = kromme([(float(k.op(y, z, 0.004)), y, z) for y, z in punten], 4)
    pijp(M, D, [tuple(p) for p in P], r, "koplamp", 6, True)


def motorblok(M, k, hoog):
    """wat er onder de kap te zien is: blok, leidingen, filter en ventilatorkast"""
    blok(M, D, (1.42, -0.33, 1.02), (k.x1 - 0.10, 0.33, hoog), "kunststof")
    blok(M, D, (k.x1 - 0.42, -0.40, 1.02), (k.x1 - 0.06, 0.40, 1.36), "kunststof")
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
    omwenteling_op(M, D, (1.72, 0.60, 1.285), [(0.0, 0.055), (0.030, 0.052), (0.036, 0.0)], "pianolak")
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
    for z in (0.68,):
        omwenteling_op(M, D, (-1.28, 0.46, z - 0.05), [(0.0, 0.05), (0.10, 0.05), (0.105, 0.0)], "metaal")
        omwenteling_op(M, D, (-1.28, -0.46, z - 0.05), [(0.0, 0.05), (0.10, 0.05), (0.105, 0.0)], "metaal")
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


def werklamp(M, x, y, z, kant, r=0.050):
    """ronde werklamp die naar voren (kant 1) of naar achteren (kant -1) kijkt"""
    pijp(M, D, [(x - 0.05 * kant, y, z), (x + 0.014 * kant, y, z)], r * 1.2, "kunststof", 10, True)
    pijp(M, D, [(x, y, z), (x + 0.018 * kant, y, z)], r, "chroom", 10, True)
    pijp(M, D, [(x, y, z), (x + 0.021 * kant, y, z)], r * 0.55, "wit", 8, True)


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


# ---- Akkerpro ----
def akkerpro():
    M = Model()
    k = Kap(
        3.86,
        top=lambda x: 2.215 - 0.045 * (x - X0) - 0.030 * (x - X0) ** 2 - 0.05 * glad(3.60, 3.86, x),
        wijd=lambda x: 0.485 - 0.035 * glad(1.4, 2.6, x) - 0.02 * glad(3.5, 3.86, x),
        rond=lambda x: 0.085 + 0.02 * glad(3.4, 3.86, x),
        onder=lambda x: 1.66 - 0.40 * glad(1.7, 3.5, x),
        bol=0.075,
        schuin=0.16,
        kroon=0.022,
    )
    # zwart vlak opzij dat naar voren in een punt uitloopt
    vlek = np.array([(1.2, 1.97), (2.30, 1.80), (3.15, 1.62), (2.75, 1.40), (1.2, 1.40)])
    rooster = np.array([(-1, 1.10), (0.245, 1.10), (0.30, 1.60), (0.395, 1.66), (0.38, 1.86), (0.26, 1.92), (-1, 1.94)])
    zij = lambda V: np.where(V[:, 1] > 0.3, -afst(vlek, V[:, [0, 2]]), -1)
    # kier waar de kap opengaat
    k.maak(M, zij, rooster, lambda V: V[:, 0] - 1.56)
    motorblok(M, k, 1.72)
    for i in range(7):
        z = 1.34 + i * 0.075
        P = [(float(k.op(y, z, 0.002)), y, z) for y in np.linspace(-0.235, 0.235, 7)]
        pijp(M, D, P, 0.008, "metaal" if i % 3 == 1 else "kunststof", 5)
    for y, z, r in ((0.335, 1.79, 0.040), (0.245, 1.80, 0.034), (0.345, 1.70, 0.022)):
        lens(M, k, y, z, r)
    lichtlijn(M, k, [(0.16, 1.865), (0.27, 1.868), (0.372, 1.845), (0.392, 1.74)], 0.0065)
    # lager deel van de neus onder het rooster
    blok(M, D, (3.60, -0.30, 1.06), (3.88, 0.30, 1.32), "kunststof")
    onderstel(M, kopgewicht)
    techniek(M)
    spatbord(M, (0, RA), RA + 0.13, 14, 158, 0.79, 1.30, "lak", 0.42, 0.10, 26, hoekig=0.55)
    spatbord(M, (AS, RV), RV + 0.10, 36, 152, 0.72, 1.22, "kunststof", 0.10, 0.06, 14, hoekig=0.3)
    pijp(M, D, [(AS - 0.05, 0.62, RV + 0.05), (AS - 0.05, 0.74, RV + 0.86)], 0.022, "kunststof", 6, True)
    achterlicht(M, -1.155, 1.13, 1.36)
    # rechtop en naar boven breder
    ruiten(M, lambda P: [(x - 0.13 * np.clip((x - 0.2) / 1.2, 0, 1), y * 1.09, DAK) for x, y, _ in P])
    dakplaat(M, (0.20, 3.09), 1.25, 0.93, 0.19, 7, 0.045, "veer", 0.115)
    for y in (0.20, 0.42, 0.68):
        werklamp(M, 1.395, y, 3.035, 1)
        werklamp(M, -0.995, y, 3.035, -1)
    binnen(M)
    spiegels(M)
    uitlaat(M, 1.50, -0.60, 1.66, 2.52, 0.085, [(1.49, -0.60, 2.96), (1.42, -0.60, 3.06)])
    omwenteling_op(M, D, (-0.60, 0.60, 3.25), [(0.0, 0.065), (0.10, 0.06), (0.13, 0.03), (0.135, 0.0)], "knipper")
    omwenteling_op(M, D, (0.90, 0, 3.26), [(0.0, 0.10), (0.05, 0.09), (0.08, 0.04), (0.085, 0.0)], "veer")
    trekkerwiel(M, "achterwiel", RA, BA, 0.56, 20, "diep")
    trekkerwiel(M, "voorwiel", RV, BV, 0.41, 18, "vlak", 0.048)
    schrijf(M, "akkerpro")


# ---- Ultra ----
def ultra():
    M = Model()
    k = Kap(
        3.84,
        top=lambda x: 2.205 - 0.02 * (x - X0) - 0.062 * (x - X0) ** 2 - 0.05 * glad(3.45, 3.84, x),
        wijd=lambda x: 0.50 - 0.055 * np.sin(np.clip((x - 1.4) / 2.0, 0, 1) * np.pi / 2) - 0.045 * glad(3.2, 3.84, x),
        rond=lambda x: 0.16 + 0.05 * glad(2.4, 3.84, x),
        onder=lambda x: 1.60 - 0.18 * np.sin(np.clip((x - 1.5) / 2.3, 0, 1) * np.pi) - 0.28 * glad(2.9, 3.84, x),
        bol=0.13,
        schuin=0.34,
        kroon=0.045,
    )
    vlek = np.array([(1.2, 1.80), (1.9, 1.80), (2.55, 1.70), (3.25, 1.50), (3.1, 1.2), (1.2, 1.2)])
    rooster = np.array([(-1, 1.10), (0.24, 1.10), (0.27, 1.44), (0.39, 1.62), (0.37, 1.70), (0.13, 1.585), (-1, 1.57)])
    zij = lambda V: np.where(V[:, 1] > 0.3, -afst(vlek, V[:, [0, 2]]), -1)
    k.maak(M, zij, rooster, lambda V: V[:, 0] - 1.56)
    motorblok(M, k, 1.58)
    for i in range(6):
        z = 1.24 + i * 0.052
        P = [(float(k.op(y, z, 0.002)), y, z) for y in np.linspace(-0.22, 0.22, 9)]
        pijp(M, D, P, 0.009, "kunststof", 5)
    for y, z, r in ((0.330, 1.620, 0.032), (0.255, 1.575, 0.032), (0.190, 1.535, 0.024)):
        lens(M, k, y, z, r)
    onderstel(M, lambda M: frontgewicht(M, "kunststof"))
    techniek(M)
    spatbord(M, (0, RA), RA + 0.12, 8, 166, 0.79, 1.31, "lak", 0.42, 0.13, 28)
    spatbord(M, (AS, RU), RU + 0.09, 30, 156, 0.70, 1.22, "lak", 0.10, 0.07, 16)
    pijp(M, D, [(AS - 0.05, 0.62, RU), (AS - 0.05, 0.74, RU * 2 + 0.06)], 0.024, "kunststof", 6, True)
    achterlicht(M, -1.15, 1.13, 1.28)
    # voorruit verder achterover, en naar boven iets smaller
    ruiten(M, lambda P: [(x - 0.32 * np.clip((x - 0.2) / 1.2, 0, 1) - 0.02, y * 0.985, DAK) for x, y, _ in P])
    dakplaat(M, (0.10, 3.07), 1.18, 0.90, 0.20, 3.6, 0.085, "lak", 0.085, neus=0.14)
    for y in (0.16, 0.36, 0.56):
        werklamp(M, 1.40 - 0.62 * y * y, y, 3.03, 1, 0.046)
        werklamp(M, -1.03 + 0.28 * y * y, y, 3.03, -1, 0.046)
    binnen(M)
    spiegels(M)
    uitlaat(M, 1.58, -0.62, 1.78, 2.50, 0.10, [(1.56, -0.62, 2.95), (1.42, -0.64, 3.06)])
    omwenteling_op(M, D, (-0.50, 0.55, 3.20), [(0.0, 0.065), (0.10, 0.06), (0.13, 0.03), (0.135, 0.0)], "knipper")
    omwenteling_op(M, D, (0.80, 0, 3.24), [(0.0, 0.10), (0.05, 0.09), (0.08, 0.04), (0.085, 0.0)], "veer")
    trekkerwiel(M, "achterwiel", RA, BA, 0.54, 22, "diep", gaten=6)
    trekkerwiel(M, "voorwiel", RU, BV, 0.43, 20, "vlak", 0.048, gaten=6)
    schrijf(M, "ultratrekker", RU)


if __name__ == "__main__":
    akkerpro()
    ultra()
