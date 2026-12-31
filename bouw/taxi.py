"""De taxi: een gewone vierdeurs, eigen ontwerp zonder merk. Rechtsachter gaat de deur echt open en achterin staat een bank.

python bouw/taxi.py       maakt public/data/taxi.bin en taxi.json
python bouw/taxi.py snel  hetzelfde, grover, om snel iets te proberen

x = vooruit, y = links, z = omhoog, meters. Het wegdek ligt op z = 0. Stuur en wielen komen uit sportwagen.py.
"""

import sys
import time

from sportwagen import WR, draaiop, rijwerk
from voertuig import *

WX = (1.36, -1.36)  # assen
RA = 0.392  # straal van de wielkasten

# ---- lijnen van de carrosserie ----
B = lijn(
    (2.4, 0.84), (2.0, 0.865), (1.36, 0.895), (0.6, 0.892), (0, 0.890), (-0.8, 0.896), (-1.36, 0.898), (-2.4, 0.84)
)
KAM = lijn(
    (2.4, 0.64),
    (2.1, 0.730),
    (1.7, 0.825),
    (1.2, 0.893),
    (0.8, 0.925),
    (0, 0.948),
    (-1, 0.972),
    (-1.6, 0.985),
    (-2.4, 0.95),
)
DEK = lijn(
    (2.4, 0.68),
    (2.1, 0.775),
    (1.7, 0.875),
    (1.3, 0.942),
    (0.95, 0.985),
    (0, 1.0),
    (-1, 1.01),
    (-1.7, 1.045),
    (-2.4, 1.01),
)
BULT = trap((2.15, 0), (1.7, 0.6), (1.2, 1), (0.9, 0.6), (0.7, 0))
BUIK = lijn((2.4, 0.22), (1.9, 0.18), (1.0, 0.17), (-1.0, 0.17), (-1.8, 0.21), (-2.4, 0.30))
DAK = lijn((0.95, 1.435), (0.2, 1.448), (-0.4, 1.455), (-1.0, 1.445), (-2.3, 1.40))


def romp(x):
    b, k, d, u = float(B(x)), float(KAM(x)), float(DEK(x)), float(BUIK(x))
    bult = 0.016 * float(BULT(x))
    P = [
        (0, d),
        (0.30 * b, d - 0.003),
        (0.60 * b, d * 0.55 + k * 0.45 + bult),
        (0.80 * b, k + 0.016 + bult * 0.4),
        (0.93 * b, k - 0.012),
        (0.995 * b, k - 0.095),
        (1.012 * b, k - 0.250),
        (1.008 * b, 0.480),
        (0.990 * b, 0.340),
        (0.970 * b, 0.245),
        (0.910 * b, u + 0.018),
        (0.700 * b, u),
        (0.350 * b, u),
        (0, u),
    ]
    return bspline(spiegel(P), 6)


def kap(x):
    t = float(DAK(x))
    P = [
        (0, t),
        (0.26, t - 0.004),
        (0.47, t - 0.022),
        (0.575, t - 0.062),
        (0.640, t - 0.160),
        (0.705, 1.130),
        (0.765, 0.960),
        (0.81, 0.86),
        (0.78, 0.70),
        (0.4, 0.62),
        (0, 0.62),
    ]
    return bspline(spiegel(P), 6)


# bovenaanzicht en zijaanzicht ronden de neus en de achterkant af
_plat = [
    (2.265, 0.0),
    (2.255, 0.32),
    (2.20, 0.60),
    (2.07, 0.80),
    (1.80, 0.93),
    (1.2, 1.05),
    (-1.3, 1.05),
    (-1.95, 0.97),
]
_plat += [(-2.20, 0.84), (-2.290, 0.62), (-2.318, 0.30), (-2.322, 0.0)]
PLAT = bspline(_plat + [(a, -b) for a, b in _plat[-2:0:-1]], 8)
ZIJ = bspline(
    [
        (2.17, 0.745),
        (2.262, 0.655),
        (2.280, 0.52),
        (2.268, 0.37),
        (2.225, 0.245),
        (2.10, 0.180),
        (1.6, 0.12),
        (-1.5, 0.12),
        (-2.02, 0.215),
        (-2.20, 0.30),
        (-2.285, 0.43),
        (-2.300, 0.62),
        (-2.305, 0.82),
        (-2.335, 0.985),
        (-2.285, 1.060),
        (-2.10, 1.075),
        (-1.0, 1.25),
        (0.8, 1.20),
        (1.6, 1.01),
        (1.98, 0.86),
    ],
    8,
)
ZKAP = bspline(
    [
        (1.06, 0.88),
        (0.90, 0.985),
        (0.56, 1.200),
        (0.22, 1.392),
        (-0.06, 1.452),
        (-0.50, 1.474),
        (-0.98, 1.452),
        (-1.32, 1.370),
        (-1.62, 1.215),
        (-1.90, 1.050),
        (-2.08, 0.90),
        (-2.0, 0.65),
        (0.95, 0.65),
    ],
    8,
)
VOUW = lijn((1.9, 0.70), (1.0, 0.765), (0, 0.800), (-1.0, 0.825), (-2.1, 0.845))
VOUW_D = trap((1.95, 0), (1.55, 0.010), (-1.8, 0.012), (-2.15, 0))


def velden(h):
    R = Rooster((-2.42, 0, 0.0), (2.36, 1.14, 1.54), h)
    X = R.x.ravel()
    r = recht(R.loft(romp), h)
    r = smax(smax(r, R.vlak(PLAT, "xy"), 0.10), R.vlak(ZIJ, "xz"), 0.075)
    k = recht(R.loft(kap), h)
    # voorruit en achterruit zijn ook van boven gezien gebogen
    G2 = R.vlak(ZKAP, "xz")
    k2 = np.empty(R.n, np.float32)
    for j, y in enumerate(R.y.ravel()):
        a = np.interp(np.where(X > -0.4, X + 0.30 * y * y, X - 0.20 * y * y), X, np.arange(R.n[0]))
        i = np.clip(a.astype(int), 0, R.n[0] - 2)
        w = (a - i)[:, None]
        k2[:, j] = G2[i, 0] * (1 - w) + G2[i + 1, 0] * w
    k = smax(k, k2, 0.045)
    # een vouw over de hele flank: daaronder springt het plaatwerk een beetje terug
    d = R.z - np.array([float(VOUW(x)) for x in X], np.float32).reshape(R.x.shape)
    diep = np.array([float(VOUW_D(x)) for x in X], np.float32).reshape(R.x.shape)
    r = r + diep * 0.5 * (1 - np.tanh(d / 0.008)) * np.exp(np.minimum(d, 0) / 0.13) * (R.y > 0.6)
    g = smin(r, k, 0.030)
    g = smax(g, -bol(R, (0.0, 1.050, 0.42), (1.05, 0.150, 0.12)), 0.08)
    for xw in WX:
        q = np.sqrt((R.x - xw) ** 2 + (R.z - WR) ** 2)
        rand_ = np.maximum(np.abs(q - RA - 0.018) - 0.014, np.abs(R.y - float(B(xw)) + 0.012) - 0.022)
        g = smin(g, smax(rand_, 0.34 - R.z, 0.06), 0.034)
    return R, g.astype(np.float32)


# ---- ruiten, deuren en lampen als omtrek in een aanzicht ----
RUIT_V = rond([(-0.690, 0.99), (0.690, 0.99), (0.500, 1.55), (-0.500, 1.55)], [0.04, 0.04, 0.01, 0.01])  # yz
RUIT_A = rond([(-1.16, -0.50), (-1.16, 0.50), (-1.74, 0.575), (-1.74, -0.575)], 0.07)  # xy
RUIT_1 = rond(
    [(0.70, 1.022), (0.22, 1.300), (0.02, 1.345), (-0.355, 1.358), (-0.355, 1.028)], [0.03, 0.2, 0.2, 0.02, 0.02]
)
RUIT_2 = rond(
    [(-0.455, 1.028), (-0.455, 1.358), (-0.88, 1.335), (-1.21, 1.222), (-1.415, 1.060)], [0.02, 0.02, 0.25, 0.2, 0.05]
)
_boog = [(WX[1] + 0.455 * np.cos(a), WR + 0.455 * np.sin(a)) for a in np.linspace(1.22, 0.16, 8)]
DEUR_1 = rond(
    [
        (0.850, 0.272),
        (0.895, 0.55),
        (0.860, 0.90),
        (0.800, 1.000),
        (0.235, 1.338),
        (0.02, 1.385),
        (-0.398, 1.398),
        (-0.398, 0.272),
    ],
    [0.06, 0.3, 0.1, 0.03, 0.2, 0.2, 0.02, 0.03],
)
DEUR_2 = rond(
    [
        (-0.412, 0.272),
        (-0.412, 1.398),
        (-0.90, 1.374),
        (-1.245, 1.255),
        (-1.475, 1.050),
        (-1.440, 0.90),
        *_boog,
        (-0.905, 0.272),
    ],
    [0.03, 0.02, 0.25, 0.2, 0.05, 0.1, *([0.02] * 8), 0.04],
)
KLEP = rond(
    [(2.10, -0.6), (2.075, 0.42), (1.96, 0.66), (1.40, 0.742), (0.98, 0.760), (0.88, 0.66), (0.955, -0.6)],
    [0.3, 0.3, 0.12, 0.3, 0.06, 0.06, 0.5],
)
BAK = rond([(-1.86, -0.70), (-1.86, 0.70), (-2.45, 0.72), (-2.45, -0.72)], 0.05)  # xy, kofferdeksel van boven
BAK_A = rond(
    [(-0.72, 1.2), (0.72, 1.2), (0.70, 0.80), (0.56, 0.60), (-0.56, 0.60), (-0.70, 0.80)], 0.06
)  # yz, van achteren
LAMP = rond(
    [(0.500, 0.690), (0.70, 0.722), (0.905, 0.775), (0.900, 0.690), (0.80, 0.628), (0.52, 0.610)],
    [0.03, 0.2, 0.02, 0.05, 0.1, 0.03],
)
ROOSTER = rond([(-0.44, 0.690), (0.44, 0.690), (0.415, 0.575), (-0.415, 0.575)], 0.03)  # yz, grille
MOND = rond([(-0.62, 0.430), (0.62, 0.430), (0.56, 0.290), (-0.56, 0.290)], 0.05)
ACHTER = rond(
    [(0.560, 0.880), (0.872, 0.898), (0.872, 0.735), (0.80, 0.722), (0.575, 0.770)], [0.03, 0.03, 0.05, 0.1, 0.03]
)
OOG = (-0.13, 0.37, 1.185)  # ogen van de bestuurder
STUUR = (0.335, 0.37, 0.890)
SCHARNIER = (-0.415, -0.862)  # x, y van de deur die open gaat
BANK = (-1.13, -0.36, 0.545)  # heupen van wie rechtsachter zit


def bouw(h=0.009, hb=0.012):
    t0 = time.time()
    M = Model()
    R, buiten = velden(h)
    zacht = gaussian_filter(buiten, 1.4)
    m = np.maximum
    B2 = lambda P, a: R.vlak(P, a)
    # cabine uithollen, daarna gaten voor ruiten, lampen en grille
    schot = m(m(m(buiten + 0.030, np.abs(R.x + 0.40) - 1.33), 0.215 - R.z), np.abs(R.y) - 0.815)
    g = smax(buiten, -schot, 0.006)
    k2 = lambda a, b_: np.stack([a, b_], 1)
    stijl = lambda x, y, z: 0.742 - 0.46 * (z - 1.0) - 0.34 * np.clip((0.22 - x) / 0.45, 0, 1) - y
    achterstijl = lambda x, y, z: 0.742 - 0.46 * (z - 1.0) - 0.34 * np.clip((x + 1.05) / 0.30, 0, 1) - y
    voorruit = lambda x, y, z: m(m(afst(RUIT_V, k2(y, z)), 0.205 - 0.27 * y * y - x), 0.990 - z)
    zijruit1 = lambda x, y, z: m(m(afst(RUIT_1, k2(x, z)), stijl(x, y, z)), 0.40 - y)
    zijruit2 = lambda x, y, z: m(m(afst(RUIT_2, k2(x, z)), achterstijl(x, y, z)), 0.40 - y)
    achterruit = lambda x, y, z: m(afst(RUIT_A, k2(x, y)), 1.06 - z)
    ruiten = (voorruit, zijruit1, zijruit2, achterruit)
    for fn in ruiten:
        g = smax(g, -opening(R, buiten, zacht, fn), 0.005)
    diep = lambda P, d, v: m(m(B2(P, "yz"), -(buiten + d)), v)
    g = smax(g, -diep(LAMP, 0.075, 1.5 - R.x), 0.004)
    g = smax(g, -diep(ROOSTER, 0.06, 1.8 - R.x), 0.008)
    g = smax(g, -diep(MOND, 0.10, 1.8 - R.x), 0.012)
    g = smax(g, -diep(ACHTER, 0.030, R.x + 1.8), 0.004)
    for xw in WX:
        q = np.sqrt((R.x - xw) ** 2 + (R.z - WR) ** 2)
        g = smax(g, -m(q - RA, 0.575 - R.y), 0.007)
    g = smax(g, 0.115 - R.z, 0.01)
    V, T = heel(*huid(R, g, 15500))
    N = norm(R, gaussian_filter(g, 0.8), V)
    b = R.lees(buiten, V) + 0.020  # groter dan 0 = buitenkant, kleiner = binnenkant of diep in een gat

    def losse_deur(v, f, *A):
        """splitst een net in wat vast zit en wat bij de deur rechtsachter hoort"""
        d = np.where(v[:, 1] < -0.45, afst(DEUR_2, v[:, [0, 2]]), 1.0)
        return (("romp", knip(v, f, -d, *A)), ("deur", knip(v, f, d, *A)))

    # binnenkant: tapijt onder, lichte hemel boven, zwart in de wielkasten
    v, f, n = knip(V, T, b, N)
    for deel, (v_, f_, n_) in losse_deur(v, f, n):
        x, y, z = v_.T
        cab = (x < 0.94) & (x > -1.74) & (z > 0.19) & (np.abs(y) < 0.93)
        if deel == "deur":
            cab[:] = True
        M.bij(
            deel,
            v_,
            f_,
            n_,
            np.where(cab, MAT["tapijt"], MAT["kunststof"]),
            np.where(cab, MAT["hemel"], MAT["kunststof"]),
            vlak=1.02 - z,
            binnen=cab,
        )
    # buitenkant
    V, T, N = knip(V, T, -b, N)
    for deel, (V_, T_, N_) in losse_deur(V, T, N):
        x, y, z = V_.T
        ay = np.abs(y)
        # de dagkant van een opening hoort bij de plek op het oppervlak waar hij is uitgesneden
        s_ = np.where(V_[:, 1:2] < 0, -1.0, 1.0) * [0, 1, 0] + [1, 0, 1]
        qx, qy, qz = (V_ * s_ - R.normaal(zacht, V_ * s_) * R.lees(buiten, V_)[:, None]).T
        qy = np.abs(qy)
        yz, xz, xy = np.stack([ay, z], 1), np.stack([x, z], 1), np.stack([x, ay], 1)
        boven = N_[:, 2] > 0.25
        naad = np.full(len(V_), 1.0)
        zij_ = ay > 0.45
        naad = np.where(zij_, dichtst(afst(DEUR_1, xz), afst(DEUR_2, xz)), naad)
        naad = np.where(boven & (x > 0.7) & (ay < 0.88), afst(KLEP, xy), naad)
        naad = np.where((x < -1.75) & boven & (z > 0.9), afst(BAK, np.stack([x, y], 1)), naad)
        naad = np.where((x < -2.1) & ~boven, afst(BAK_A, np.stack([y, z], 1)), naad)
        # zwarte randen: om de ruiten en lampen, de stijl tussen de deuren en de onderkant
        z1 = np.full(len(V_), 1.0)
        for fn in (zijruit1, zijruit2):
            z1 = np.minimum(z1, np.where(ay > 0.40, fn(qx, qy, qz) - 0.014, 1))
        z1 = np.minimum(z1, np.where((ay > 0.4) & (z > 1.03) & (z < 1.36), np.abs(x + 0.405) - 0.052, 1))
        z1 = np.minimum(z1, np.where(x > 0, voorruit(qx, qy, qz) - 0.014, 1))
        z1 = np.minimum(z1, np.where((x < -1.0) & (z > 1.05), afst(RUIT_A, np.stack([qx, qy], 1)) - 0.020, 1))
        z1 = np.minimum(z1, np.where(x > 1.5, afst(LAMP, yz) - 0.004, 1))
        z1 = np.minimum(z1, np.where(x > 1.8, afst(ROOSTER, np.stack([y, z], 1)) - 0.010, 1))
        z1 = np.minimum(z1, np.where(x > 1.8, afst(MOND, np.stack([y, z], 1)) - 0.006, 1))
        z1 = np.minimum(z1, np.where(x < -1.8, afst(ACHTER, yz) - 0.004, 1))
        z1 = np.minimum(z1, z - 0.225)
        z1 = np.minimum(z1, np.where(x < -1.9, z - 0.36, 1))
        M.bij(deel, V_, T_, N_, "lak", "pianolak", naad, z1)

    # de dagkant van de deur: een strook van het plaatwerk naar de binnenkant, aan de deur en aan de opening
    P = np.vstack([DEUR_2, DEUR_2[:1]])
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    t = np.linspace(0, l[-1], 150)[:-1]
    P = np.stack([np.interp(t, l, P[:, i]) for i in range(2)], 1)
    ys = np.linspace(1.0, 0.45, 700)
    rij = []
    for x_, z_ in P:
        w = R.lees(buiten, np.stack([ys * 0 + x_, ys, ys * 0 + z_], 1))
        uit = ys[np.argmax(w < 0)]
        in_ = min(ys[np.argmax(w < -0.031)], 0.815)
        rij.append([(x_, -(uit + (in_ - uit) * q), z_) for q in (0.02, 0.5, 1)])
    K = np.array(rij)  # (punten, 3, 3)
    n_ = len(K)
    i = np.arange(n_)
    j = (i + 1) % n_
    f = np.vstack(
        [np.stack([i * 3 + a, j * 3 + a, j * 3 + a + 1], 1) for a in (0, 1)]
        + [np.stack([i * 3 + a, j * 3 + a + 1, i * 3 + a + 1], 1) for a in (0, 1)]
    )
    ra = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    ra /= np.linalg.norm(ra, axis=1)[:, None]
    naar = np.stack([ra[:, 1], 0 * i, -ra[:, 0]], 1)  # loodrecht op de omtrek
    if afst(DEUR_2, P[40:41] + naar[40:41][:, [0, 2]] * 0.01)[0] < 0:
        naar = -naar
    naar = np.repeat(naar, 3, 0)
    K = K.reshape(-1, 3)
    e = np.cross(K[f[0, 1]] - K[f[0, 0]], K[f[0, 2]] - K[f[0, 0]]) @ naar[f[0, 0]]
    uit = f if e > 0 else f[:, ::-1]
    KANT = [
        M.bij("deur", K, uit, naar, "lak", ao=0.75),
        M.bij("romp", K, uit[:, ::-1], -naar, "lak", ao=0.65),
    ]

    # bekleding op de binnenkant van de deuren, op de wand gelegd
    def paneel(P, kanten):
        K = []
        for x_ in np.linspace(P[:, 0].min() + 0.004, P[:, 0].max() - 0.004, 20):
            a, b_ = P, np.roll(P, -1, 0)
            q = (a[:, 0] > x_) != (b_[:, 0] > x_)
            zs = a[q, 1] + (b_[q, 1] - a[q, 1]) * (x_ - a[q, 0]) / (b_[q, 0] - a[q, 0])
            for z_ in np.linspace(zs.min(), zs.max(), 6):
                w = R.lees(buiten, np.stack([ys * 0 + x_, ys, ys * 0 + z_], 1))
                K.append((x_, min(ys[np.argmax(w < -0.036)], 0.808), z_))
        K = np.array(K)
        f = np.array(
            [
                t
                for i in range(19)
                for k in range(5)
                for a in [i * 6 + k]
                for t in ((a, a + 1, a + 7), (a, a + 7, a + 6))
            ]
        )
        n = -R.normaal(zacht, K)
        e = np.cross(K[f[0, 1]] - K[f[0, 0]], K[f[0, 2]] - K[f[0, 0]])
        f = f if e @ n[0] > 0 else f[:, ::-1]
        for deel, s in kanten:
            M.bij(
                deel,
                K * [1, s, 1],
                f if s > 0 else f[:, ::-1],
                n * [1, s, 1],
                "leer",
                "kunststof",
                vlak=0.74 - K[:, 2],
                binnen=1,
            )

    paneel(rond([(0.80, 0.36), (0.76, 0.93), (-0.35, 0.965), (-0.35, 0.36)], 0.05), (("romp", 1), ("romp", -1)))
    paneel(
        rond([(-0.46, 0.36), (-0.46, 0.965), (-1.36, 0.985), (-1.16, 0.83), (-0.95, 0.64), (-0.88, 0.36)], 0.04),
        (("romp", 1), ("deur", -1)),
    )

    # ---- ruiten: hetzelfde oppervlak, vijf millimeter dieper ----
    Vg, Tg = huid(R, buiten + 0.005, 9500)
    Ng = R.normaal(zacht, Vg)

    def ruit(d, mat, deel="glas"):
        v, f, n = knip(Vg, Tg, d, Ng)
        if deel == "deur":
            M.bij("glas", v, f, n, mat)
            M.bij("glasdeur", v * [1, -1, 1], f[:, ::-1], n * [1, -1, 1], mat)
            return
        v, f, n = heel(v, f, n)
        n[len(n) - (np.abs(v[:, 1]) > 1e-7).sum() // 2 :] *= [1, -1, 1]
        M.bij(deel, v, f, n, mat)

    gx, gy, gz_ = Vg.T
    Vf, Tf = huid(R, buiten)
    for fn in ruiten:
        ruit(fn(gx, gy, gz_) - 0.008, "stof", "deur" if fn is zijruit2 else "glas")
        v, f = knip(Vf, Tf, fn(*Vf.T) - 0.001)
        for P in randen(v, f):
            if len(P) < 60:
                continue
            P = strook(P, 0.05, 1)
            v_, f_, n_ = buis(P - R.normaal(zacht, P) * 0.026, 0.0085, 6, False)
            M.bij("romp", v_, f_, n_, "stof", binnen=1)
            M.bij("deur" if fn is zijruit2 else "romp", v_ * [1, -1, 1], f_[:, ::-1], n_ * [1, -1, 1], "stof", binnen=1)
    ruit(m(afst(LAMP, Vg[:, [1, 2]]) - 0.003, 1.5 - gx), "koplamp")
    ruit(m(afst(ACHTER, Vg[:, [1, 2]]) - 0.002, gx + 1.8), "achterlicht")

    # ---- lampen, grille en wat er verder op de buitenkant zit ----
    def opvlak(y, z, d, voor=True):
        """x waar het oppervlak op diepte d ligt"""
        xs = np.linspace(2.36, 1.2, 600) if voor else np.linspace(-2.42, -1.6, 500)
        w = R.lees(buiten, np.stack([xs, xs * 0 + abs(y), xs * 0 + z], 1))
        return xs[np.argmax(w < -d)]

    def zijvlak(x, z, d=0.0):
        return ys[np.argmax(R.lees(buiten, np.stack([ys * 0 + x, ys, ys * 0 + z], 1)) < -d)]

    for y_, z_, r_ in ((0.790, 0.700, 0.034), (0.675, 0.672, 0.030), (0.575, 0.652, 0.022)):
        x_ = opvlak(y_, z_, 0.034)
        v, f, n = draai([(0, 0.016), (r_ * 0.5, 0.013), (r_ * 0.85, 0.004), (r_, -0.008)][::-1], 18, "x")
        M.spiegel("romp", v + [x_ - 0.010, y_, z_], f, n, "koplamp")
        v, f, n = draai([(r_ + 0.008, -0.03), (r_ + 0.008, 0.002), (r_ + 0.001, 0.004), (r_ + 0.001, -0.02)], 20, "x")
        M.spiegel("romp", v + [x_ - 0.010, y_, z_], f, n, "chroom")
    for z_ in (0.752, 0.790, 0.828, 0.862):
        # tot waar het achterwerk de hoek om gaat
        a_ = np.array(
            [
                a
                for a in np.linspace(0.60 + max(0, 0.79 - z_) * 0.4, 0.88, 40)
                if -2.41 < opvlak(a, z_ + (a - 0.6) * 0.03, 0.014, False) < -2.1
            ]
        )[::3]
        P = np.array([[opvlak(a, z_ + (a - 0.6) * 0.03, 0.014, False), a, z_ + (a - 0.6) * 0.03] for a in a_])
        M.spiegel("romp", *buis(P, 0.006, 6), "knipper" if z_ < 0.77 else "achterlicht")
    for z_, w in ((0.600, 0.405), (0.632, 0.412), (0.665, 0.418)):
        a = np.linspace(-w, w, 15)
        P = np.stack([[opvlak(q, z_, 0.018) for q in a], a, a * 0 + z_], 1)
        M.bij("romp", *buis(P, 0.0065, 6), "chroom")
    for z_ in (0.325, 0.360, 0.395):
        a = np.linspace(-0.53, 0.53, 15)
        P = np.stack([[opvlak(q, z_, 0.030) for q in a], a, a * 0 + z_], 1)
        M.bij("romp", *buis(P, 0.006, 6), "kunststof")
    # deurgrepen: twee per kant, en een sierlijst onder de ruiten
    for x0, deel in ((-0.27, "romp"), (-1.17, "deur")):
        P = [
            [x, zijvlak(x, 0.885 - 0.02 * (x + 0.6)) + 0.012 * (1 - q**6), 0.885 - 0.02 * (x + 0.6)]
            for q, x in zip(np.linspace(-1, 1, 12), np.linspace(x0 + 0.10, x0 - 0.10, 12))
        ]
        v, f, n = buis(P, 0.0115 * np.sqrt(np.clip(1 - (np.linspace(-1, 1, 12) * 0.97) ** 4, 0.05, 1)), 8)
        M.bij("romp", v, f, n, "chroom")
        M.bij(deel, v * [1, -1, 1], f[:, ::-1], n * [1, -1, 1], "chroom")
    for (x0, x1), deel in (((0.74, -0.395), "romp"), ((-0.418, -1.42), "deur")):
        P = [
            [x, zijvlak(x, 1.012 + 0.012 * (0.7 - x) / 2.1) + 0.001, 1.012 + 0.012 * (0.7 - x) / 2.1]
            for x in np.linspace(x0, x1, 14)
        ]
        v, f, n = buis(P, 0.0055, 6)
        M.bij("romp", v, f, n, "chroom")
        M.bij(deel, v * [1, -1, 1], f[:, ::-1], n * [1, -1, 1], "chroom")
    # spiegels
    R3 = Rooster((0.42, 0.78, 0.92), (0.80, 1.16, 1.20), 0.006)
    sp = smax(bol(R3, (0.62, 0.990, 1.085), (0.085, 0.118, 0.078)), 0.575 - R3.x, 0.014)
    voet = smin(
        staaf(R3, (0.665, 0.80, 1.010), (0.64, 0.92, 1.050), 0.018),
        doos(R3, (0.665, 0.795, 1.005), (0.05, 0.030, 0.012), 0.008),
        0.02,
    )
    sp = smin(sp, voet, 0.02)
    v, f = huid(R3, sp, 900)
    n = norm(R3, gaussian_filter(sp, 0.8), v)
    k_ = (n[:, 0] < -0.75) & (v[:, 0] < 0.59)
    M.spiegel("romp", v, f, n, np.where(k_, MAT["spiegel"], np.where(v[:, 2] < 1.050, MAT["pianolak"], MAT["lak"])))
    # ruitenwissers
    for a, b in (((0.835, 0.12, 1.005), (0.560, 0.58, 1.130)), ((0.835, -0.46, 0.995), (0.655, 0.05, 1.110))):
        a, b = np.array(a), np.array(b)
        P = np.array([a + (b - a) * t for t in np.linspace(0, 1, 12)])
        for q in P[1:]:
            xs = np.linspace(1.2, 0.1, 400)
            w = R.lees(buiten, np.stack([xs, xs * 0 + abs(q[1]), xs * 0 + q[2]], 1))
            q[0] = xs[np.argmax(w < 0.010)]
        M.bij("romp", *buis(P, np.linspace(0.008, 0.005, 12), 5), "kunststof")
    # kentekenplaten zonder tekst
    for z_, s in ((0.500, 1), (0.690, -1)):
        x_ = opvlak(0, z_, 0, s > 0) + 0.004 * s
        P = rond([(-0.26, z_ - 0.055), (0.26, z_ - 0.055), (0.26, z_ + 0.055), (-0.26, z_ + 0.055)], 0.012, 3)
        v, f, n = plat(P, 0.006, "x", x_)
        M.bij("romp", v, f, n, "plaat", naad=v[:, 1] * s, vlak=v[:, 2] - z_)
    v, f, n = buis([(-2.12, 0.55, 0.265), (-2.300, 0.55, 0.265)], 0.034, 22, False)
    M.bij("romp", v, f, n, "chroom")

    # ---- het bord op het dak: een lichtbak met TAXI, voor en achter ----
    zd = float(DAK(-0.15))
    R6 = Rooster((-0.30, 0, zd - 0.03), (0.0, 0.32, zd + 0.17), 0.006)
    bak = smax(
        doos(R6, (-0.15, 0, zd + 0.075), (0.075, 0.245, 0.062), 0.024),
        np.abs(R6.x + 0.15) - 0.082 + 0.35 * (R6.z - zd - 0.02),
        0.01,
    )
    v, f = heel(*huid(R6, bak, 700))
    M.bij("romp", v, f, norm(R6, gaussian_filter(bak, 0.7), v), "wit")
    for x_ in (-0.21, -0.09):
        M.bij("romp", *buis([(x_, -0.21, zd + 0.008), (x_, 0.21, zd + 0.008)], 0.012, 8), "pianolak")
    LETTER = {
        "T": [[(-1, 1), (1, 1)], [(0, 1), (0, -1)]],
        "A": [[(-1, -1), (0, 1), (1, -1)], [(-0.58, -0.25), (0.58, -0.25)]],
        "X": [[(-1, 1), (1, -1)], [(1, 1), (-1, -1)]],
        "I": [[(0, 1), (0, -1)]],
    }
    for s in (1, -1):
        for c, y_ in zip("TAXI", (-0.140, -0.045, 0.060, 0.138)):
            for lijn_ in LETTER[c]:
                P = np.array([[0, y_ + a * 0.032, zd + 0.078 + b_ * 0.033] for a, b_ in lijn_])
                P[:, 0] = 0.075 + 0.007 - 0.35 * (P[:, 2] - zd - 0.02)
                P = (P if len(P) < 3 else P) * [s, s, 1] + [-0.15, 0, 0]
                M.bij("romp", *buis(P, 0.0072, 6), "pianolak")
    print("buitenkant", round(time.time() - t0, 1))

    # ---- interieur ----
    R2 = Rooster((-1.78, -0.95, 0.16), (0.98, 0.95, 1.40), hb)
    links = R2.y
    R2.y = np.abs(links)
    X, Y, Z = R2.x, R2.y, R2.z
    kast = (
        R.lees(buiten, np.stack([np.broadcast_to(a, R2.n).ravel() for a in (X, Y, Z)], 1))
        .reshape(R2.n)
        .astype(np.float32)
        + 0.034
    )
    dash = np.array(
        [
            (0.95, 0.975),
            (0.70, 0.995),
            (0.500, 0.985),
            (0.425, 0.945),
            (0.440, 0.870),
            (0.530, 0.775),
            (0.68, 0.66),
            (0.95, 0.62),
        ]
    )
    paneel_ = smax(R2.vlak(rond(dash, 0.05), "xz"), np.abs(Y) - 0.86, 0.02)
    huif = doos(R2, (0.480, 0.37, 0.975), (0.105, 0.172, 0.052), 0.042, links)
    huif = smax(huif, -doos(R2, (0.375, 0.37, 0.967), (0.10, 0.148, 0.038), 0.02, links), 0.006)
    paneel_ = smin(paneel_, huif, 0.03)
    paneel_ = smax(paneel_, -doos(R2, (0.395, 0.0, 0.885), (0.075, 0.130, 0.055), 0.01), 0.006)
    tunnel = smax(
        np.abs(Y) - 0.105 + 0.05 * (Z - 0.40),
        R2.vlak(
            rond(
                [
                    (0.72, 0.78),
                    (0.46, 0.74),
                    (0.30, 0.60),
                    (-0.05, 0.560),
                    (-0.42, 0.655),
                    (-0.60, 0.63),
                    (-0.62, 0.36),
                    (-1.0, 0.33),
                    (-1.0, 0.10),
                    (0.72, 0.10),
                ],
                0.05,
            ),
            "xz",
        ),
        0.03,
    )
    plank = np.minimum(
        doos(R2, (-1.62, 0.0, 0.940), (0.22, 0.80, 0.030), 0.02),
        doos(R2, (-1.60, 0.0, 0.55), (0.14, 0.80, 0.38), 0.03),
    )
    zijkant = doos(R2, (-1.38, 0.715, 0.58), (0.37, 0.125, 0.265), 0.05)  # over de wielkast heen

    def draaibox(c, a, r, hoek, y=None):
        ca, sa = np.cos(hoek), np.sin(hoek)
        u, w = (X - c[0]) * ca + (Z - c[2]) * sa, -(X - c[0]) * sa + (Z - c[2]) * ca
        q = [np.abs(u) - (a[0] - r), np.abs(Y - c[1]) - (a[1] - r), np.abs(w) - (a[2] - r)]
        return np.sqrt(m(q[0], 0) ** 2 + m(q[1], 0) ** 2 + m(q[2], 0) ** 2) + np.minimum(m(m(q[0], q[1]), q[2]), 0) - r

    c = 0.37
    voor = [
        draaibox((0.02, c, 0.415), (0.265, 0.235, 0.085), 0.060, 0.12),
        draaibox((-0.330, c, 0.790), (0.062, 0.225, 0.345), 0.052, 0.26),
        draaibox((-0.02 + 0.04, c - 0.215, 0.455), (0.24, 0.036, 0.075), 0.034, 0.12),
        draaibox((-0.02 + 0.04, c + 0.215, 0.455), (0.24, 0.036, 0.075), 0.034, 0.12),
        draaibox((-0.300, c - 0.205, 0.740), (0.075, 0.036, 0.230), 0.034, 0.26),
        draaibox((-0.300, c + 0.205, 0.740), (0.075, 0.036, 0.230), 0.034, 0.26),
        doos(R2, (0.0, c, 0.28), (0.22, 0.17, 0.09), 0.02),
    ]
    stoel = voor[0]
    for q in voor[1:]:
        stoel = smin(stoel, q, 0.026)
    stoel = np.minimum(
        stoel,
        smin(
            draaibox((-0.440, c, 1.205), (0.042, 0.130, 0.085), 0.036, 0.2),
            draaibox((-0.425, c, 1.10), (0.012, 0.045, 0.07), 0.010, 0.26),
            0.02,
        ),
    )
    b0 = 0.36
    bank = smin(
        draaibox((-1.02, 0, 0.365), (0.275, 0.665, 0.092), 0.060, 0.13),
        draaibox((-1.375, 0, 0.715), (0.075, 0.665, 0.300), 0.060, 0.36),
        0.05,
    )
    # twee zitplaatsen met een ondiepe kuil, en een smalle plek ertussen
    bank = bank - 0.014 * np.exp(-(((np.abs(np.abs(Y) - b0) - 0.225) / 0.05) ** 2))
    bank = smin(bank, draaibox((-1.500, b0, 1.075), (0.040, 0.120, 0.070), 0.034, 0.30), 0.02)
    soorten = (paneel_, tunnel, zijkant, plank, stoel, bank)
    bin_ = soorten[0]
    for q in soorten[1:]:
        bin_ = np.minimum(bin_, q)
    f_ = m(bin_, kast)
    # niets van het interieur steekt in de deur die open gaat
    f_ = m(f_, Y - 0.800)
    v, f = huid(R2, f_, 13500)
    n = norm(R2, gaussian_filter(f_, 0.7), v)
    i = np.stack([R2.lees(np.ascontiguousarray(np.broadcast_to(a, R2.n)), v) for a in soorten]).argmin(0)
    mt = np.array([MAT[q] for q in ("kunststof", "leer", "leer", "tapijt", "leer", "leer")])[i]
    mt[(i == 0) & (v[:, 2] < 0.90)] = MAT["leer"]
    y_ = np.abs(v[:, 1])
    st = np.where(i == 4, np.abs(y_ - c) - 0.140, np.where(i == 5, np.abs(y_ - b0) - 0.175, 1.0))
    zw = np.where(i == 1, m(y_ - 0.086, (0.45 - n[:, 2]) * 0.1), 1.0)
    M.bij("binnen", v, f, n, mt, "pianolak", st, zw)
    # armsteunen op de deuren
    for (x0, x1), deel in (((0.42, -0.22), "romp"), ((-0.52, -0.95), "deur")):
        R7 = Rooster((x1 - 0.05, 0.66, 0.62), (x0 + 0.05, 0.84, 0.80), 0.007)
        q = smin(
            doos(R7, ((x0 + x1) / 2, 0.790, 0.715), ((x0 - x1) / 2, 0.048, 0.024), 0.02),
            doos(R7, ((x0 + x1) / 2, 0.812, 0.700), ((x0 - x1) / 2, 0.02, 0.055), 0.018),
            0.02,
        )
        v, f = huid(R7, q, 260)
        n = norm(R7, q, v)
        M.bij("romp", v, f, n, "leer", binnen=1, ao=0.8)
        M.bij(deel, v * [1, -1, 1], f[:, ::-1], n * [1, -1, 1], "leer", binnen=1, ao=0.8)
        # hendel om hem van binnen open te doen
        P = [(x0 - 0.02, 0.796, 0.835), (x0 - 0.05, 0.775, 0.838), (x0 - 0.10, 0.778, 0.838)]
        v, f, n = buis(P, 0.007, 7)
        M.bij("romp", v, f, n, "chroom", binnen=1)
        M.bij(deel, v * [1, -1, 1], f[:, ::-1], n * [1, -1, 1], "chroom", binnen=1)
    # schermen: klokken voor de bestuurder en een kaart in het midden
    for c_, b_, h_, hk, uv in (
        ((0.408, 0.37, 0.966), 0.138, 0.034, 0.26, (0, 0, 1, 0.5)),
        ((0.398, 0.0, 0.888), 0.118, 0.052, 0.20, (0, 0.5, 1, 1)),
    ):
        u, w, c0 = np.array([0, -b_, 0]), np.array([np.sin(hk), 0, np.cos(hk)]) * h_, np.array(c_)
        v = np.array([c0 - u - w, c0 + u - w, c0 + u + w, c0 - u + w])
        n = np.tile([-np.cos(hk), 0, np.sin(hk)], (4, 1))
        M.bij(
            "binnen",
            v,
            np.array([[0, 1, 2], [0, 2, 3]]),
            n,
            "scherm",
            uv=np.array([(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])]),
        )

    def straal(p, r, ver=0.6):
        """waar een lijn vanaf p in richting r het interieur raakt, en hoe het vlak daar staat"""
        p, r = np.array(p, float), np.array(r, float)
        q = p + np.linspace(0, ver, 1200)[:, None] * r
        G = np.ascontiguousarray(f_.astype(np.float32))
        w = R2.lees(G, q)
        assert (w < 0).any(), (p, r)
        h_ = q[np.argmax(w < 0)]
        E = np.eye(3) * 0.012
        n = R2.lees(G, h_ + E) - R2.lees(G, h_ - E)
        return h_, n / np.linalg.norm(n)

    def zet(deel, plek, as_, mat, **k):
        v, f, n = deel
        M.bij("binnen", *(lambda q: (q[0], f, q[1]))(draaiop(v, n, plek, as_)), mat, **k)

    knop = lambda r, h_, k=14: draai([(0, h_), (r * 0.86, h_), (r, h_ * 0.8), (r, -0.004)][::-1], k, "z")
    kring = lambda r, d, k=22: buis(
        [(np.cos(a) * r, np.sin(a) * r, 0) for a in np.linspace(0, 2 * np.pi, k)], d, 5, False
    )
    # luchtroosters met lamellen
    for y in (0.70, -0.70, -0.20, -0.30):
        p, n = straal((0.25, y, 0.915), (1, 0, 0))
        zet(draai([(0, 0.0), (0.017, 0.0), (0.034, 0.0)][::-1], 20, "z"), p + n * 0.003, n, "rubber", ao=0.4)
        zet(kring(0.036, 0.0045), p + n * 0.004, n, "chroom")
        for k in (-0.018, 0.0, 0.018):
            b_ = np.sqrt(0.034**2 - k**2)
            zet(buis([(-b_, k, 0.003), (b_, k, 0.003)], 0.0026, 5), p + n * 0.002, n, "pianolak")
    # pook, knoppen en een bekerhouder
    p, n = straal((0.14, 0, 0.85), (0, 0, -1))
    M.bij("binnen", *buis([p, p + [-0.01, 0, 0.09]], 0.007, 8), "chroom")
    zet(knop(0.022, 0.035, 16), p + [-0.01, 0, 0.085], (0, 0, 1), "leer")
    for y in (-0.045, 0.045):
        p, n = straal((0.24, y, 0.9), (0, 0, -1))
        zet(knop(0.019, 0.018, 20), p, n, "metaal")
    p, n = straal((-0.02, 0, 0.85), (0, 0, -1))
    zet(kring(0.037, 0.0035), p + n * 0.002, n, "chroom")
    zet(draai([(0, 0.0), (0.018, 0.0), (0.036, 0.0)][::-1], 20, "z"), p + n * 0.002, n, "rubber", ao=0.25)
    # taxameter op het dashboard, met een groen lampje
    p, n = straal((0.60, -0.10, 1.12), (0, 0, -1))
    R8 = Rooster((p[0] - 0.08, -0.20, p[2] - 0.02), (p[0] + 0.08, 0.0, p[2] + 0.08), 0.005)
    q = doos(R8, (p[0], -0.10, p[2] + 0.026), (0.035, 0.070, 0.026), 0.010, R8.y)
    v, f = huid(R8, q, 200)
    M.bij("binnen", v, f, norm(R8, q, v), "kunststof", ao=0.9)
    x_ = p[0] - 0.0358
    v, f, n = plat(
        rond(
            [(-0.155, p[2] + 0.012), (-0.045, p[2] + 0.012), (-0.045, p[2] + 0.040), (-0.155, p[2] + 0.040)], 0.004, 3
        ),
        0.001,
        "x",
        x_,
    )
    M.bij("binnen", v, f, n, "pianolak", ao=0.9)
    M.bij("binnen", *buis([(x_ - 0.002, -0.140, p[2] + 0.026), (x_ - 0.002, -0.080, p[2] + 0.026)], 0.0035, 6), "groen")
    # pedalen
    for y, b_, hg in ((0.28, 0.026, 0.062), (0.385, 0.042, 0.038)):
        zet(
            plat(rond([(-b_, -hg), (b_, -hg), (b_, hg), (-b_, hg)], 0.012, 4), 0.004, "z"),
            np.array([0.70, y, 0.40]),
            (-0.8, 0, 0.6),
            "metaal",
            ao=0.7,
        )
    # binnenspiegel: gedraaid zodat de bestuurder recht naar achteren kijkt
    c0 = np.array([0.285, 0.0, 1.300])
    kijk = c0 - np.array(OOG)
    nn = np.array([-1.0, 0, -0.02]) - kijk / np.linalg.norm(kijk)
    nn /= np.linalg.norm(nn)
    u = np.cross([0, 0, 1.0], nn)
    u /= np.linalg.norm(u)
    Q = np.stack([-nn, u, np.cross(-nn, u)])
    R4 = Rooster((-0.08, 0, -0.08), (0.08, 0.16, 0.08), 0.006)
    q = doos(R4, (0, 0, 0), (0.016, 0.122, 0.034), 0.015)
    v, f = heel(*huid(R4, np.ascontiguousarray(q), 260))
    M.bij("binnen", v @ Q + c0, f, norm(R4, q, v) @ Q, "kunststof")
    v, f, n = plat(
        rond([(-0.113, -0.026), (0.113, -0.026), (0.113, 0.026), (-0.113, 0.026)], 0.012, 4), 0.0012, "x", -0.0168
    )
    M.bij("binnen", v @ Q + c0, f, n @ Q, "spiegel")
    M.bij("binnen", *buis([(0.290, 0, 1.32), (0.305, 0, 1.385)], 0.007, 8), "kunststof")
    # gordelsluitingen op de achterbank
    v, f, n = plat(rond([(-0.014, -0.035), (0.014, -0.035), (0.014, 0.035), (-0.014, 0.035)], 0.006, 3), 0.009, "y")
    M.spiegel("binnen", v + [-1.18, 0.135, 0.490], f, n, "kunststof", ao=0.9)
    print("interieur", round(time.time() - t0, 1))
    rijwerk(M)
    M.delen["klauw"][0]["m1"][:] = MAT["metaal"]
    M.delen["klauw"][0]["m2"][:] = MAT["metaal"]

    # ---- contactschaduw: alles samen in een veld ----
    ii = np.stack([np.broadcast_to(c_, R.n).ravel() for c_ in (R.x, R.y, R.z)], 1)
    k_ = (ii[:, 0] > -1.74) & (ii[:, 0] < 0.94) & (ii[:, 1] < 0.93) & (ii[:, 2] > 0.18) & (ii[:, 2] < 1.37)
    b_ = np.full(len(ii), 1e3, np.float32)
    b_[k_] = R2.lees(np.ascontiguousarray(f_.astype(np.float32)), ii[k_])
    alles = np.minimum(g, b_.reshape(R.n))
    for xw in WX:
        q = np.sqrt((R.x - xw) ** 2 + (R.z - WR) ** 2)
        alles = np.minimum(alles, m(q - WR, np.abs(R.y - 0.79) - 0.12))
    alles = np.ascontiguousarray(alles.astype(np.float32))
    for d in ("romp", "deur", "binnen"):
        for w in M.delen[d]:
            if any(w is q for q in KANT):
                continue
            a = zicht(R, alles, w["V"], w["N"], 80, 2.2, 0.0)
            # binnen kaatst het licht via de bekleding
            q = (np.abs(w["V"][:, 0] + 0.40) < 1.34) & (R.lees(buiten, w["V"]) < -0.02) & (w["V"][:, 2] > 0.19)
            w["ao"] = np.where(q, 0.12 + 0.88 * a, a)
    # de deur draait om zijn scharnier: dat is zijn oorsprong
    for d in ("deur", "glasdeur"):
        for w in M.delen[d]:
            w["V"] = w["V"] - [*SCHARNIER, 0]
    print("schaduw", round(time.time() - t0, 1))
    return M


EXTRA = dict(
    assen=[[WX[0], 0.775], [WX[1], 0.775]],
    straal=WR,
    oog=OOG,
    stuur=STUUR,
    stuurhoek=0.38,
    scharnier=SCHARNIER,
    bank=BANK,
)

if __name__ == "__main__":
    bouw(*((0.014, 0.018) if "snel" in sys.argv else ())).schrijf("taxi", EXTRA)
