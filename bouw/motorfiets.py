"""De motorfiets waar je zelf op rijdt: een open tweecilinder met een buizenframe, met de rijder als los deel. Zonder merk of logo.

python bouw/motorfiets.py          maakt public/data/motorfiets.bin en motorfiets.json

x = vooruit, y = links, z = omhoog, meters. Midden tussen de wielen op x = 0. lak = tank, kont en voorspatbord.
Delen: romp, vork (alles wat met het stuur meedraait, om het punt BALHOOFD), wiel, rijder en helm.
"""

from leven import stel
from trekker import blok, licht, omwenteling, pijp
from voertuig import *
from vrachtwagen import lagen

R0, BAND = 0.32, 0.068  # wiel: straal en halve breedte van de band
VOOR, ACHTER = 0.76, -0.76
BALHOOFD = 0.45  # hierom draait het stuur
HAND = (0.40, 0.355, 1.045)
STEP = (-0.13, 0.215, 0.375)


def rol(M, deel, plek, P, n, mat, ao=0.9, s=-1):
    """omwenteling om een as van links naar rechts; P = [(straal, y)]. Een dop van het midden naar buiten wijst naar kant s"""
    P = P[::-1] if s > 0 else P
    omwenteling(M, deel, P, n, mat, ao)
    M.delen[deel][-1]["V"] += np.array([plek[0], 0, plek[1]])


def veld(M, deel, lo, hi, f, doel, mat, h=0.008, zacht=0.7):
    R = Rooster(lo, hi, h)
    return stel(M, deel, R, f(R), doel, mat, zacht)


def frame(M):
    D = "romp"

    # tank: breed bij je knieen vandaan, met een deuk waar ze zitten
    def tank(R):
        g = bol(R, (0.17, 0, 0.845), (0.34, 0.155, 0.150))
        g = smin(g, bol(R, (0.02, 0, 0.83), (0.26, 0.115, 0.115)), 0.06)
        g = smax(g, 0.765 + 0.10 * (R.x - 0.1) - R.z, 0.03)
        return smax(g, -(bol(R, (-0.06, 0.205, 0.85), (0.20, 0.085, 0.12))), 0.035)

    veld(M, D, (-0.30, 0, 0.68), (0.56, 0.20, 1.02), tank, 1500, "lak", 0.007)
    rol_ = [(0.0, 0.993), (0.030, 0.993), (0.036, 0.988), (0.036, 0.975)]
    V, T, N = draai(rol_, 20, "z")
    N = np.where((N[:, 2:3] < -0.2), -N, N)
    e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    T = T[:, ::-1] if (e * N[T[:, 0]]).sum() < 0 else T
    M.bij(D, V + [0.17, 0, 0.003], T, N, "chroom")

    # zadel en kont
    def zadel(R):
        z = 0.835 + 0.9 * np.clip(-0.42 - R.x, 0, 1) ** 1.3 + 0.10 * np.clip(R.x + 0.18, 0, 1)
        b = 0.135 - 0.18 * np.clip(R.x + 0.24, 0, 1) - 0.10 * np.clip(-0.42 - R.x, 0, 1)
        g = m_(m_(np.abs(R.y) - b, np.abs(R.x + 0.40) - 0.33), np.abs(R.z - z + 0.045) - 0.045)
        return smax(smax(np.abs(R.y) - b, np.abs(R.z - z + 0.045) - 0.045, 0.035), np.abs(R.x + 0.40) - 0.33, 0.03)

    veld(M, D, (-0.78, 0, 0.72), (0.0, 0.17, 1.02), zadel, 700, "leer")

    def kont(R):
        z = 0.78 + 0.32 * np.clip(-0.30 - R.x, 0, 1)
        g = smax(np.abs(R.y) - 0.112 + 0.10 * np.clip(-0.35 - R.x, 0, 1), np.abs(R.z - z) - 0.052, 0.03)
        return smax(g, np.abs(R.x + 0.555) - 0.30, 0.03)

    veld(M, D, (-0.90, 0, 0.68), (-0.22, 0.15, 1.04), kont, 700, "lak")
    blok(M, D, (-0.872, -0.055, 0.925), (-0.846, 0.055, 0.962), "achterlicht")
    # kentekenplaathouder met knipperlichten
    pijp(M, D, [(-0.80, 0, 0.90), (-0.92, 0, 0.74), (-0.945, 0, 0.62)], 0.014, "kunststof", 7)
    blok(M, D, (-0.966, -0.105, 0.575), (-0.958, 0.105, 0.715), "snavel")
    for s in (1,):
        pijp(M, D, [(-0.90, 0.0, 0.775), (-0.90, 0.13, 0.785)], 0.007, "kunststof", 6, True)
        q = veld(
            M,
            "half",
            (-0.96, 0.10, 0.74),
            (-0.84, 0.21, 0.83),
            lambda R: bol(R, (-0.90, 0.150, 0.786), (0.026, 0.036, 0.020)),
            90,
            "knipper",
        )
    # buizenframe
    bol_ = (0.445, 0, 0.93)
    for P in (
        [(0.44, 0.030, 0.96), (0.16, 0.145, 0.745), (-0.16, 0.125, 0.70), (-0.22, 0.13, 0.44)],
        [(0.47, 0.030, 0.86), (0.26, 0.150, 0.60), (-0.02, 0.150, 0.56), (-0.20, 0.13, 0.52)],
        [(0.16, 0.145, 0.745), (0.26, 0.150, 0.60)],
        [(0.16, 0.145, 0.745), (-0.02, 0.150, 0.56)],
        [(-0.16, 0.125, 0.70), (-0.02, 0.150, 0.56)],
        [(-0.16, 0.115, 0.70), (-0.50, 0.085, 0.80), (-0.72, 0.055, 0.86)],
        [(-0.20, 0.125, 0.50), (-0.52, 0.085, 0.79)],
    ):
        pijp(M, D, P, 0.0145, "lak", 9, True)
    pijp(M, D, [(0.475, 0, 0.83), (0.43, 0, 0.985)], 0.034, "lak", 14)
    motorblok(M)
    # achterbrug, schokdemper met veer, ketting en spatbord
    pijp(
        M, D, [(-0.17, 0.095, 0.46), (-0.40, 0.105, 0.42), (ACHTER, 0.105, R0)], [0.034, 0.030, 0.022], "velg", 10, True
    )
    pijp(M, D, [(-0.36, -0.10, 0.43), (-0.36, 0.10, 0.43)], 0.024, "velg", 9)
    a, c = np.array([-0.20, 0, 0.66]), np.array([-0.40, 0, 0.47])
    pijp(M, D, [tuple(a), tuple(c)], 0.016, "chroom", 8)
    t = np.linspace(0, 1, 100)
    u = np.cross((c - a) / np.linalg.norm(c - a), [0, 1, 0])
    P = [
        tuple(a + (c - a) * (0.12 + 0.76 * q) + 0.034 * (np.cos(q * 40) * u + np.sin(q * 40) * np.array([0, 1, 0])))
        for q in t
    ]
    pijp(M, D, P, 0.0055, "remklauw", 5)
    for z0, z1 in ((0.505, 0.385), (0.415, 0.268)):
        pijp(M, D, [(-0.16, 0.128, z0), (ACHTER, 0.128, z1 if z0 < 0.45 else 0.378)], 0.0065, "metaal", 5)
    rol(
        M,
        D,
        (ACHTER, 0.323),
        [(0.040, 0.132), (0.085, 0.132), (0.090, 0.128), (0.085, 0.124), (0.040, 0.124)],
        28,
        "metaal",
    )
    veld(M, D, (-1.12, 0, 0.28), (-0.52, 0.10, 0.72), lambda R: spat(R, ACHTER, 0.050, 40, 118), 260, "kunststof")
    rem(M, D, ACHTER, 0.110, -0.112, 150)
    # voetsteunen en pedalen
    x, y, z = STEP
    pijp(M, D, [(x, 0.13, z - 0.012), (x, 0.265, z - 0.012)], 0.012, "metaal", 8, True)
    pijp(M, D, [(-0.20, 0.13, 0.44), (x, 0.145, z - 0.012), (-0.46, 0.135, 0.50)], 0.010, "velg", 7, True)
    pijp(M, D, [(x, 0.15, z + 0.01), (0.07, 0.165, 0.37), (0.08, 0.215, 0.375)], 0.008, "metaal", 6, True)
    # jiffy, opgeklapt
    pijp(M, D, [(-0.05, 0.12, 0.27), (-0.32, 0.135, 0.255)], 0.010, "metaal", 7)


m_ = np.maximum


def spat(R, x, b, van, tot):
    """smal spatbord dicht om de band; hoeken in graden, 0 = naar voren"""
    r = np.sqrt((R.x - x) ** 2 + (R.z - R0) ** 2)
    h = np.degrees(np.arctan2(R.z - R0, R.x - x))
    g = np.abs(r - 0.352 + 0.9 * R.y**2 * 3) - 0.0065
    g = smax(g, np.abs(R.y) - b - 0.02, 0.01)
    return smax(g, (np.abs(h - (van + tot) / 2) - (tot - van) / 2) * np.pi / 180 * 0.35, 0.02)


def rem(M, deel, x, r, y, hoek, z=R0):
    """remschijf met gaatjes en een klauw; y = plek opzij"""
    s = np.sign(y)
    rol(
        M,
        deel,
        (x, z),
        [(r * 0.55, y - 0.0025), (r, y - 0.0025), (r, y + 0.0025), (r * 0.55, y + 0.0025)],
        40,
        "schijf",
    )
    rol(
        M,
        deel,
        (x, z),
        [(0.030, y - 0.004), (r * 0.58, y - 0.004), (r * 0.58, y + 0.004), (0.030, y + 0.004)],
        24,
        "kunststof",
    )
    for i in range(18):
        a = i * np.pi / 9
        q = r * (0.72 if i % 2 else 0.87)
        c = (x + np.cos(a) * q, z + np.sin(a) * q)
        V, T, N = buis([(c[0], y - 0.0032, c[1]), (c[0], y + 0.0032, c[1])], 0.0045, 6)
        M.bij(deel, V, T, N, "pianolak", ao=0.3)
    a = np.radians(hoek)
    c = np.array([x + np.cos(a) * r * 0.86, y, z + np.sin(a) * r * 0.86])
    R = Rooster(tuple(c - 0.075), tuple(c + 0.075), 0.006)
    u = (R.x - c[0]) * np.cos(a) + (R.z - c[2]) * np.sin(a)
    w = -(R.x - c[0]) * np.sin(a) + (R.z - c[2]) * np.cos(a)
    k = smax(smax(np.abs(u) - 0.030, np.abs(w) - 0.052, 0.02), np.abs(R.y - c[1]) - 0.026, 0.012)
    stel(M, deel, R, k, 160, "remklauw")


def motorblok(M):
    D = "romp"

    def carter(R):
        g = doos(R, (0.03, 0, 0.42), (0.20, 0.115, 0.115), 0.05)
        g = smin(g, cilinder(R, "y", (-0.09, 0, 0.44), 0.105, 0.120, 0.02), 0.03)
        return smin(g, cilinder(R, "y", (0.13, 0, 0.385), 0.092, 0.135, 0.02), 0.03)

    veld(M, D, (-0.25, 0, 0.26), (0.30, 0.19, 0.60), carter, 900, "velg")
    # deksels opzij
    for x, z, r in ((0.13, 0.385, 0.080), (-0.09, 0.44, 0.066)):
        for s in (1, -1):
            y = 0.135 if x > 0 else 0.120
            rol(
                M,
                D,
                (x, z),
                [(0.0, s * (y + 0.018)), (r * 0.7, s * (y + 0.017)), (r, s * (y + 0.008)), (r, s * (y - 0.01))],
                26,
                "kunststof" if x > 0 else "metaal",
                s=s,
            )
            for i in range(6):
                a = i * np.pi / 3 + 0.3
                c = (x + np.cos(a) * r * 0.88, z + np.sin(a) * r * 0.88)
                pijp(M, D, [(c[0], s * (y + 0.004), c[1]), (c[0], s * (y + 0.017), c[1])], 0.0055, "chroom", 6)
    # twee cilinders in een v, met koelribben
    for hoek, voet in ((38, (0.09, 0.50)), (-14, (-0.05, 0.52))):
        a = np.radians(hoek)
        as_ = np.array([np.sin(a), 0, np.cos(a)])
        dw = np.array([np.cos(a), 0, -np.sin(a)])
        o = np.array([voet[0], 0, voet[1]])
        for i in range(9):
            c = o + as_ * (0.012 + i * 0.0165)
            w, b = 0.078 - 0.004 * abs(i - 5) / 4, 0.088
            P = rond([(-w, -b), (w, -b), (w, b), (-w, b)], 0.03, 3)
            V, T, N = plat(P, 0.0038, "z")
            B = np.stack([dw, [0, 1, 0], as_])
            M.bij(D, V @ B + c, T, N @ B, "kunststof", ao=0.5 + 0.05 * i)
        for h0, h1, r in ((0.0, 0.150, 0.060),):
            pijp(M, D, [tuple(o), tuple(o + as_ * h1)], r, "kunststof", 14)
        R = Rooster(
            tuple(np.minimum(o, o + as_ * 0.24) - [0.13, 0.12, 0.10]), tuple(o + as_ * 0.24 + [0.13, 0.12, 0.10]), 0.009
        )
        p, q = R.x - o[0], R.z - o[2]
        u, w = p * dw[0] + q * dw[2], p * as_[0] + q * as_[2]
        stel(
            M,
            D,
            R,
            smax(smax(np.abs(u) - 0.080, np.abs(R.y) - 0.092, 0.03), np.abs(w - 0.182) - 0.026, 0.025),
            300,
            "metaal",
        )
        c = o + as_ * 0.182
        for s in (1, -1):
            rol(M, D, (c[0], c[2]), [(0.0, s * 0.102), (0.018, s * 0.101), (0.022, s * 0.090)], 14, "chroom", s=s)
    # uitlaat: twee bochten komen onderaan bij elkaar en lopen naar een demper rechts
    A = kromme(
        [
            (0.245, -0.03, 0.60),
            (0.32, -0.045, 0.545),
            (0.335, -0.06, 0.42),
            (0.26, -0.085, 0.285),
            (0.05, -0.115, 0.245),
            (-0.18, -0.150, 0.265),
            (-0.34, -0.180, 0.33),
        ],
        6,
    )
    B = kromme(
        [
            (-0.16, -0.04, 0.66),
            (-0.235, -0.10, 0.62),
            (-0.225, -0.150, 0.48),
            (-0.17, -0.160, 0.34),
            (-0.20, -0.152, 0.275),
        ],
        6,
    )
    pijp(M, D, [tuple(p) for p in A], 0.0215, "chroom", 12)
    pijp(M, D, [tuple(p) for p in B], 0.0205, "chroom", 12)
    a, c = np.array([-0.33, -0.180, 0.325]), np.array([-0.80, -0.205, 0.505])
    pijp(
        M,
        D,
        [tuple(a + (c - a) * q) for q in (0, 0.04, 0.12, 0.90, 0.97, 1.0)],
        [0.024, 0.040, 0.052, 0.052, 0.047, 0.036],
        "metaal",
        18,
    )
    pijp(M, D, [tuple(a + (c - a) * q) for q in (0.99, 1.012)], 0.026, "pianolak", 14)
    pijp(M, D, [tuple(a + (c - a) * q) for q in (0.60, 0.63)], 0.055, "chroom", 18)
    pijp(M, D, [(-0.56, -0.10, 0.74), (-0.60, -0.17, 0.46)], 0.008, "kunststof", 6)
    # radiateur voor het blok, met slangen
    B = np.radians(16)
    for i in range(9):
        z = 0.50 + i * 0.022
        blok(M, D, (0.340 - (z - 0.5) * 0.25, -0.115, z), (0.368 - (z - 0.5) * 0.25, 0.115, z + 0.013), "kunststof")
    blok(M, D, (0.318, -0.112, 0.495), (0.335, 0.112, 0.70), "pianolak")
    for s in (1, -1):
        pijp(M, D, [(0.352, s * 0.120, 0.49), (0.300, s * 0.120, 0.70)], 0.016, "metaal", 8)
    pijp(M, D, [(0.31, -0.115, 0.68), (0.20, -0.125, 0.68), (0.10, -0.10, 0.62)], 0.013, "rubber", 8)


def vork(M):
    """draait om het balhoofd, op de grond: x is hier nul bij BALHOOFD"""
    D = "vork"
    o = np.array([BALHOOFD, 0, 0])
    p = lambda x, y, z: (x - BALHOOFD, y, z)
    voet, top = np.array([VOOR - 0.022, 0.098, R0]), np.array([0.435, 0.098, 1.035])
    op = lambda t: tuple(voet + (top - voet) * t - o)
    pijp(M, D, [op(0.30), op(1.0)], 0.0235, "chroom", 14, True)
    pijp(M, D, [op(-0.03), op(0.42), op(0.44)], [0.031, 0.031, 0.027], "metaal", 14, True)
    pijp(M, D, [p(VOOR, -0.115, R0), p(VOOR, 0.115, R0)], 0.013, "metaal", 10)
    # kroonplaten
    for t, d in ((0.76, 0.018), (0.965, 0.013)):
        c = voet + (top - voet) * t
        P = rond([(-0.13, -0.028), (0.13, -0.028), (0.13, 0.028), (0.05, 0.05), (-0.05, 0.05), (-0.13, 0.028)], 0.02, 4)
        V, T, N = plat(P, d, "z")
        V, N = V[:, [1, 0, 2]] * [-1, 1, 1], N[:, [1, 0, 2]] * [-1, 1, 1]
        M.bij(D, V + [c[0] - BALHOOFD - 0.012, 0, c[2]], T, N, "metaal")
    # stuur met handvatten, hendels en spiegels
    x, y, z = HAND
    P = [p(0.445, 0.0, 1.072), p(0.445, 0.07, 1.072), p(0.440, 0.16, 1.085), p(0.415, 0.27, 1.065), p(x, y + 0.055, z)]
    pijp(M, D, [tuple(q) for q in kromme(P, 5)], 0.0112, "kunststof", 9, True)
    pijp(M, D, [p(x + 0.014, y - 0.065, z + 0.006), p(x - 0.001, y + 0.056, z)], 0.0168, "rubber", 11, True)
    pijp(M, D, [p(0.455, 0.24, 1.080), p(0.475, 0.29, 1.070), p(0.462, 0.40, 1.052)], 0.0065, "metaal", 6, True)
    blok(M, D, p(0.415, 0.222, 1.050), p(0.450, 0.262, 1.100), "kunststof", True)
    pijp(M, D, [p(0.435, 0.235, 1.09), p(0.425, 0.285, 1.18), p(0.430, 0.330, 1.225)], 0.006, "kunststof", 6, True)
    veld(
        M,
        "halfv",
        p(0.40, 0.25, 1.18),
        p(0.48, 0.42, 1.31),
        lambda R: smax(bol(R, p(0.440, 0.335, 1.245), (0.040, 0.070, 0.044)), -0.0 + p(0.428, 0, 0)[0] - R.x, 0.004),
        200,
        "kunststof",
        0.006,
    )
    V, T, N = plat(
        [(0.335 + 0.060 * np.cos(a), 1.245 + 0.036 * np.sin(a)) for a in np.arange(20) * np.pi / 10],
        0.0015,
        "x",
        0.427 - BALHOOFD,
    )
    M.spiegel(D, V, T, N, "spiegel")
    # teller
    veld(
        M,
        D,
        p(0.44, 0, 1.06),
        p(0.56, 0.10, 1.17),
        lambda R: doos(R, p(0.495, 0, 1.115), (0.022, 0.072, 0.040), 0.018, None),
        200,
        "kunststof",
        0.006,
    )
    V, T, N = plat(
        rond([(-0.058, 1.088), (0.058, 1.088), (0.058, 1.143), (-0.058, 1.143)], 0.01, 3), 0.002, "x", 0.471 - BALHOOFD
    )
    M.bij(D, V, T, N, "pianolak")
    # ronde koplamp in een kap in de kleur van de tank
    c = p(0.60, 0, 0.955)

    def kap(R):
        g = bol(R, c, (0.115, 0.105, 0.115))
        g = smin(g, bol(R, p(0.575, 0, 1.055), (0.060, 0.090, 0.075)), 0.05)
        return smax(g, R.x - p(0.648, 0, 0)[0] + 0.12 * (R.z - 0.955), 0.012)

    veld(M, D, p(0.46, 0, 0.82), p(0.74, 0.13, 1.16), kap, 700, "lak", 0.007)
    for P, mat in (
        ([(0.082, 0.0), (0.094, 0.0), (0.096, 0.012), (0.082, 0.016)], "chroom"),
        ([(0.0, 0.026), (0.050, 0.021), (0.083, 0.008)], "koplamp"),
    ):
        V, T, N = draai(P, 30, "x")
        N = np.where((N[:, :1] < 0) & (mat == "koplamp"), -N, N)
        e = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        T = T[:, ::-1] if (e * N[T[:, 0]]).sum() < 0 else T
        k = np.radians(6)
        B = np.array([[np.cos(k), 0, np.sin(k)], [0, 1, 0], [-np.sin(k), 0, np.cos(k)]])
        M.bij(D, V + p(0.640, 0, 0.950), T, N, mat)
    pijp(M, D, [p(0.53, 0.05, 0.93), p(0.54, 0.155, 0.93)], 0.007, "kunststof", 6, True)
    veld(
        M,
        "halfv",
        p(0.48, 0.13, 0.89),
        p(0.60, 0.23, 0.98),
        lambda R: bol(R, p(0.545, 0.172, 0.932), (0.028, 0.034, 0.020)),
        90,
        "knipper",
        0.006,
    )
    # voorspatbord, remmen en leidingen
    veld(M, D, p(0.36, 0, 0.36), p(1.06, 0.10, 0.72), lambda R: spat(R, VOOR - BALHOOFD, 0.052, 42, 150), 420, "lak")
    pijp(M, D, [op(0.40)[:1] + (0.075,) + op(0.40)[2:], p(0.70, 0.066, 0.655)], 0.010, "metaal", 6, True)
    for s in (1, -1):
        rem(M, D, VOOR - BALHOOFD, 0.148, s * 0.072, 148)
        pijp(
            M,
            D,
            [p(0.64, s * 0.085, 0.42), p(0.60, s * 0.11, 0.60), p(0.50, s * 0.10, 0.84), p(0.45, s * 0.20, 1.06)],
            0.0045,
            "rubber",
            5,
        )


def wiel(M):
    """gegoten velg met vijf dubbele spaken en een ronde band met een profiel"""
    d = "wiel"
    a = np.linspace(-1.32, 1.32, 15)
    P = [(R0 - BAND * 0.92 + BAND * 0.92 * np.cos(q), BAND * np.sin(q)) for q in a]
    P = [(0.232, -0.050), *P, (0.232, 0.050)]
    omwenteling(M, d, P, 52, "rubber", 0.95)
    for i in range(34):
        # schuine groeven, om en om links en rechts
        s, h = (1 if i % 2 else -1), i * 2 * np.pi / 34
        Q = []
        for t in np.linspace(0.10, 1.0, 5):
            q = t * 1.0 * s
            r = R0 - BAND * 0.92 + BAND * 0.92 * np.cos(q) + 0.0004
            w = h + t * 0.22
            Q.append((np.cos(w) * r, BAND * np.sin(q), np.sin(w) * r))
        pijp(M, d, Q, 0.0028, "pianolak", 4)
    for s in (1, -1):
        V_ = [(0.238, s * 0.052), (0.226, s * 0.057), (0.210, s * 0.050), (0.200, s * 0.020), (0.198, 0)]
        omwenteling(M, d, V_[::s], 52, "velg", 0.9)
        V_ = [(0.0, s * 0.078), (0.020, s * 0.078), (0.036, s * 0.066), (0.042, s * 0.030), (0.042, 0)]
        omwenteling(M, d, V_[::-s], 24, "metaal", 0.9)
    for i in range(5):
        h = i * 2 * np.pi / 5
        for e in (0.13, -0.13):
            c = [(0.036, h + e * 0.4), (0.12, h + e * 1.1), (0.210, h + e * 1.5)]
            pijp(M, d, [(np.cos(w) * r, 0.0, np.sin(w) * r) for r, w in c], [0.017, 0.012, 0.014], "metaal", 8)


def rijder(M):
    """in leer, met helm; hij leunt een beetje naar voren"""
    d = "rijder"
    heup, borst, nek = (-0.27, 0, 0.955), (-0.075, 0, 1.315), (0.005, 0, 1.475)

    def jas(R):
        g = smin(
            bol(R, (-0.265, 0, 0.99), (0.125, 0.158, 0.13)),
            staaf(R, (-0.235, 0, 1.03), (-0.10, 0, 1.28), 0.128, 0.140),
            0.07,
        )
        g = smin(g, bol(R, (-0.085, 0.075, 1.345), (0.120, 0.130, 0.125)), 0.06)
        g = smin(g, staaf(R, (-0.07, 0, 1.40), (-0.05, 0.165, 1.405), 0.078, 0.074), 0.05)
        g = smin(g, staaf(R, (-0.03, 0, 1.42), nek, 0.066, 0.062), 0.03)
        # arm: schouder, elleboog, pols; bij de elleboog zit een beschermer
        e = (0.135, 0.335, 1.180)
        g = smin(g, staaf(R, (-0.045, 0.185, 1.400), e, 0.068, 0.054), 0.035)
        g = smin(g, staaf(R, e, (0.335, 0.350, 1.080), 0.054, 0.042), 0.03)
        g = smin(g, bol(R, (0.115, 0.350, 1.172), (0.058, 0.050, 0.058)), 0.02)
        # een paar plooien
        return g + 0.0035 * np.sin(R.z * 62 + R.x * 30 + R.y * 24) * np.exp(-((R.z - 1.10) ** 2) / 0.01)

    # donkere banen om de bovenarm en een riem
    R = Rooster((-0.44, 0, 0.84), (0.42, 0.44, 1.58), 0.009)
    baan = lambda V: np.abs(np.abs(V[:, 1]) - 0.275 - 0.25 * (V[:, 0] - 0.04)) - 0.024
    riem = lambda V: np.abs(V[:, 2] - 0.945 - 0.25 * (V[:, 0] + 0.27)) - 0.018
    lagen(M, d, R, jas(R), 2600, "jas", (baan, "kunststof"), (riem, "pianolak"))

    def hand(R):
        x, y, z = HAND
        g = bol(R, (x - 0.006, y - 0.005, z + 0.004), (0.046, 0.052, 0.040))
        g = smin(g, staaf(R, (x + 0.028, y - 0.035, z - 0.004), (x + 0.022, y + 0.036, z - 0.008), 0.021), 0.016)
        return smin(g, staaf(R, (0.318, 0.350, 1.088), (x - 0.03, y - 0.004, z + 0.012), 0.048, 0.036), 0.015)

    veld(M, "halfr", (0.26, 0.28, 0.98), (0.47, 0.44, 1.16), hand, 300, "kunststof", 0.007)

    def broek(R):
        kn = (0.10, 0.185, 0.795)
        g = smin(
            bol(R, (-0.285, 0, 0.915), (0.135, 0.160, 0.105)), staaf(R, (-0.255, 0.085, 0.905), kn, 0.092, 0.066), 0.04
        )
        g = smin(g, staaf(R, kn, (-0.145, 0.195, 0.505), 0.064, 0.052), 0.02)
        return smin(g, bol(R, (0.125, 0.187, 0.785), (0.050, 0.055, 0.075)), 0.02)

    veld(M, d, (-0.46, 0, 0.42), (0.22, 0.31, 1.04), broek, 1300, "kunststof", 0.009)

    def laars(R):
        g = staaf(R, (-0.105, 0.195, 0.56), (-0.165, 0.200, 0.44), 0.058, 0.052)
        g = smin(g, bol(R, (-0.115, 0.205, 0.415), (0.120, 0.048, 0.042)), 0.035)
        return smin(g, bol(R, (-0.035, 0.208, 0.402), (0.070, 0.046, 0.034)), 0.02)

    veld(M, "halfr", (-0.28, 0.12, 0.34), (0.08, 0.28, 0.64), laars, 400, "kunststof", 0.007)
    # helm met een donker vizier
    c = (0.055, 0, 1.600)

    def helm(R):
        g = bol(R, c, (0.142, 0.124, 0.140))
        g = smin(g, bol(R, (0.095, 0, 1.535), (0.112, 0.094, 0.070)), 0.04)
        return smax(g, 1.488 - R.z + 0.12 * (R.x - 0.05), 0.02)

    vizier = lambda V, r: m_(0.080 - r + 0.35 * np.abs(V[:, 2] - 1.605) - V[:, 0], np.abs(V[:, 2] - 1.607) - 0.050 - r)
    R = Rooster((-0.11, 0, 1.44), (0.24, 0.15, 1.76), 0.0055)
    lagen(
        M,
        "helm",
        R,
        helm(R),
        3200,
        "lak",
        (lambda V: vizier(V, 0), "pianolak"),
        (lambda V: vizier(V, 0.011), "rubber"),
        (lambda V: np.abs(V[:, 1]) - 0.020, "veer"),
    )


if __name__ == "__main__":
    M = Model()
    frame(M)
    vork(M)
    wiel(M)
    rijder(M)
    for van, naar in (("half", "romp"), ("halfv", "vork"), ("halfr", "rijder")):
        for q in M.delen.pop(van):
            M.spiegel(naar, q["V"], q["T"], q["N"], q["m1"], ao=q["ao"], binnen=q["bin"])
    P = M.punten()
    M.schrijf(
        "motorfiets",
        dict(maten=[2.16, 0.85, 1.76], assen=[[VOOR, 0], [ACHTER, 0]], straal=R0, balhoofd=BALHOOFD),
    )
    print(P.min(0).round(2), P.max(0).round(2))
