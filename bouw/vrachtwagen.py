"""De vrachtwagen waar je zelf mee rijdt: een bakwagen op twee assen met een gekoelde bak, voor de ritten van 1906. De maten zijn
die van een gewone distributiewagen: 6,3 meter lang, 2,2 breed en 3,3 hoog. Zonder merk, naam of logo.

python bouw/vrachtwagen.py         maakt public/data/vrachtwagen.bin en vrachtwagen.json

x = vooruit, y = links, z = omhoog, meters. Midden tussen de assen ligt bijna op x = 0. lak = de cabine, wit = de bak.
"""

from scipy.ndimage import gaussian_filter

from leven import stel
from trekker import blok, licht, omwenteling, omwenteling_op, pijp
from voertuig import *

D = "romp"
R0, BW = 0.445, 0.125  # wiel: straal en halve breedte
VOOR, ACHTER, SPOOR = 1.96, -1.95, 0.93
X0, X1, Y1 = -3.02, 0.92, 1.09  # bak: achter, voor, halve breedte
Z0, Z1 = 0.99, 3.27
VLOER = 1.12  # van de cabine
BUIK = 1.045  # halve breedte van de cabine
m = np.maximum


def plaat(M, deel, P, d, as_, mid, mat, spiegel=False, ao=None):
    V, T, N = plat(P, d, as_, mid)
    (M.spiegel if spiegel else M.bij)(deel, V, T, N, mat, ao=licht(V, N) if ao is None else ao)


def lagen(M, deel, R, G, doel, basis, *delen, zacht=0.7):
    """veld naar driehoeken met scherpe kleurranden: delen = (g, materiaal), en waar g(V) < 0 is, geldt dat materiaal"""
    G = np.ascontiguousarray(np.broadcast_to(G, R.n), np.float32)
    v, f = huid(R, G, doel)
    if R.half:
        v, f = heel(v, f)
    uit = []
    glad = gaussian_filter(G, zacht)
    for g, mat in (*delen, (None, basis)):
        a, t = (v, f) if g is None else knip(v, f, g(v))
        if len(t):
            n = norm(R, glad, a)
            uit.append(M.bij(deel, a, t, n, mat, ao=0.25 + 0.75 * zicht(R, G, a, n, 64, 0.7)))
        if g is not None:
            v, f = knip(v, f, -g(v))
            if not len(f):
                break
    return uit


def ring(M, P, r, mat, spiegel=False, n=6):
    """dunne rand langs een gesloten lijn"""
    pijp(M, D, [*P, P[0]], r, mat, n, spiegel)


def cabine(M):
    h = 0.013
    R = Rooster((0.94, 0, 0.60), (3.20, 1.12, 2.92), h)
    # buitenkant: een doos met een schuine, licht bolle voorkant en een rond dak
    g = doos(R, (2.0, 0, 1.70), (1.03, BUIK, 1.09), 0.10)
    g = smax(g, (R.x - 3.03 + 0.10 * R.y**2 + 0.20 * m(R.z - 1.45, 0) + 0.05 * m(1.10 - R.z, 0)), 0.09)
    g = smax(g, R.z - 2.79 + 0.035 * R.y**2 + 0.035 * (R.x - 1.9) ** 2, 0.08)
    g = smax(g, np.abs(R.y) - BUIK + 0.045 * m(R.z - 1.55, 0), 0.05)
    # wielkuip
    kuip = np.sqrt((R.x - VOOR) ** 2 + (R.z - R0) ** 2) - (R0 + 0.11)
    g = smax(g, -m(kuip, 0.56 - R.y), 0.015)
    schil = m(g, -(g + 0.045))
    # ramen: opzij, voor en achterin
    zij = R.vlak(rond([(2.69, 1.58), (1.44, 1.66), (1.44, 2.44), (2.53, 2.44)], (0.06, 0.09, 0.09, 0.07), 5), "xz")
    zij = m(zij, 0.80 - R.y)
    voor = R.vlak(rond([(-0.93, 1.57), (0.93, 1.57), (0.875, 2.47), (-0.875, 2.47)], (0.10, 0.10, 0.12, 0.12), 6), "yz")
    voor = m(voor, 2.55 - R.x)
    gat = np.minimum(zij, voor)
    wand = m(schil, -gat)
    veld_ = np.asarray(g, np.float32)
    lagen(
        M,
        D,
        R,
        wand,
        6800,
        "lak",
        (lambda V: V[:, 2] - 0.98, "kunststof"),
        (lambda V: R.lees(veld_, V) + 0.016, "hemel"),
    )
    # ruiten, iets dieper dan het blik
    for f in (zij, voor):
        F_ = np.ascontiguousarray(np.broadcast_to(f - 0.012, R.n), np.float32)
        v, t = heel(*huid(R, g + 0.016, 3600))
        v, t = knip(v, t, R.lees(F_, v))
        M.bij("glas", v, t, norm(R, gaussian_filter(np.asarray(g, np.float32), 1.5), v), "kunststof", ao=1.0)
    # rubber om de ruiten
    o = lambda x, y, z, R=R: float(R.lees(veld_, np.array([[x, y, z]]))[0])

    def opvlak(p, as_):
        """schuif een punt langs een as tot het op het blik ligt"""
        p = np.array(p, float)
        for _ in range(12):
            p[as_] -= o(*p) * 0.8
        return tuple(p)

    lijn_ = rond([(2.69, 1.58), (1.44, 1.66), (1.44, 2.44), (2.53, 2.44)], (0.06, 0.09, 0.09, 0.07), 5)
    ring(M, [opvlak((x, 1.0, z), 1) for x, z in lijn_], 0.011, "pianolak", True)
    lijn_ = rond([(-0.93, 1.57), (0.93, 1.57), (0.875, 2.47), (-0.875, 2.47)], (0.10, 0.10, 0.12, 0.12), 6)
    lijn_ = [
        (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        for a, b in zip(lijn_, np.roll(lijn_, -1, 0))
        for t in np.linspace(0, 1, max(1, int(np.hypot(*(b - a)) / 0.12)), endpoint=False)
    ]
    ring(M, [opvlak((2.95, y, z), 0) for y, z in lijn_], 0.012, "pianolak")
    # deur: een smalle kier rondom, met kruk en scharnieren
    deur = [(2.80, 1.52), (2.60, 2.53), (1.36, 2.55), (1.36, 1.02), (1.44, 0.99), (2.50, 1.13), (2.72, 1.22)]
    fijn = [
        (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        for a, b in zip(deur, deur[1:] + deur[:1])
        for t in np.linspace(0, 1, 6, endpoint=False)
    ]
    ring(M, [opvlak((x, 1.0, z), 1) for x, z in fijn], 0.007, "pianolak", True, 5)
    y = opvlak((1.55, 1.0, 1.46), 1)[1]
    blok(M, D, (1.46, y - 0.01, 1.43), (1.66, y + 0.022, 1.475), "kunststof", True)
    blok(M, D, (1.45, y - 0.01, 1.40), (1.67, y + 0.003, 1.505), "kunststof", True)
    # grille: donker vlak met lamellen, en een smalle band met een lichte lijst onder de voorruit
    x = 3.012
    plaat(M, D, rond([(-0.66, 1.03), (0.66, 1.03), (0.72, 1.44), (-0.72, 1.44)], 0.05, 4), 0.012, "x", x, "kunststof")
    for i in range(6):
        z = 1.085 + i * 0.060
        b = 0.645 + 0.012 * i
        plaat(M, D, rond([(-b, z), (b, z), (b, z + 0.026), (-b, z + 0.026)], 0.01, 2), 0.012, "x", x + 0.016, "metaal")
    blok(M, D, (x, -0.70, 1.452), (x + 0.022, 0.70, 1.470), "chroom")
    # bumper met lampen, instap en kentekenplaat
    R = Rooster((2.40, 0, 0.36), (3.22, 1.12, 1.06), 0.013)
    b = doos(R, (2.72, 0, 0.72), (0.42, 1.06, 0.245), 0.06)
    b = smax(b, R.x - 3.125 + 0.13 * R.y**4 + 0.10 * np.abs(R.z - 0.76), 0.05)
    b = smax(b, -m(np.sqrt((R.x - VOOR) ** 2 + (R.z - R0) ** 2) - (R0 + 0.10), 0.50 - R.y), 0.012)
    lamp = R.vlak(rond([(0.60, 0.745), (0.985, 0.765), (0.985, 0.915), (0.62, 0.895)], 0.03, 4), "yz")
    inham = m(lamp, 2.7 - R.x)
    rooster = R.vlak(rond([(-0.44, 0.52), (0.44, 0.52), (0.47, 0.66), (-0.47, 0.66)], 0.02, 3), "yz")
    b0 = b
    b = m(b, -m(inham, -(b + 0.05)))
    b = m(b, -m(m(rooster, 2.7 - R.x), -(b0 + 0.05)))
    diep = np.ascontiguousarray(b0, np.float32)
    lagen(
        M,
        D,
        R,
        b,
        2400,
        "lak",
        (lambda V: V[:, 2] - 0.70, "kunststof"),
        (lambda V: R.lees(diep, V) + 0.012, "kunststof"),
    )
    for y0, y1, s in ((0.625, 0.80, "koplamp"), (0.81, 0.90, "koplamp"), (0.915, 0.975, "knipper")):
        x_ = 3.115 - 0.13 * y1**4 - 0.035
        plaat(M, D, rond([(y0, 0.775), (y1, 0.785), (y1, 0.890), (y0, 0.880)], 0.015, 3), 0.012, "x", x_, s, True)
    for i in range(3):
        blok(M, D, (3.03, -0.45, 0.545 + i * 0.036), (3.075, 0.45, 0.557 + i * 0.036), "kunststof")
    bord(M, 3.128, 0.775, 1)
    # treden onder de deur
    for z, y in ((0.52, 0.99), (0.80, 0.93)):
        blok(M, D, (1.40 if z > 0.6 else 1.30, y - 0.16, z), (1.52, y + 0.05, z + 0.03), "metaal", True)
    # zonneklep, lampjes op het dak en ruitenwissers
    P = [(2.74, 2.62), (2.93, 2.555), (2.945, 2.575), (2.76, 2.655)]
    plaat(M, D, P, 0.90, "y", 0, "pianolak")
    for y in (0, 0.42, 0.84):
        blok(M, D, (2.50, y - 0.05, 2.735), (2.585, y + 0.05, 2.772), "knipper", y > 0)
    for y in (0.62, -0.10):
        a = opvlak((3.0, y, 1.555), 0)
        c = opvlak((2.95, y - 0.44, 1.70), 0)
        pijp(M, D, [(a[0] + 0.02, a[1], a[2]), (c[0] + 0.025, c[1], c[2])], 0.009, "kunststof", 5)
        a, c = opvlak((2.95, y - 0.72, 1.60), 0), opvlak((2.95, y - 0.16, 1.80), 0)
        pijp(M, D, [(a[0] + 0.014, a[1], a[2]), (c[0] + 0.014, c[1], c[2])], 0.007, "rubber", 5)
    # spiegels: grote kast met een kleine eronder, en een aan de rechterkant boven de deur
    for z in (1.78, 2.44):
        pijp(M, D, [(2.66, 0.99, z), (2.80, 1.14, z), (2.80, 1.21, z)], 0.014, "kunststof", 7, True)
    R = Rooster((2.68, 1.08, 1.68), (2.92, 1.36, 2.52), 0.012)
    k = np.minimum(
        doos(R, (2.80, 1.215, 2.22), (0.075, 0.105, 0.24), 0.05), doos(R, (2.80, 1.215, 1.84), (0.07, 0.10, 0.10), 0.05)
    )
    stel(M, "half", R, k, 420, "kunststof")
    for z0, z1 in ((2.01, 2.43), (1.765, 1.915)):
        plaat(M, D, rond([(1.13, z0), (1.30, z0), (1.30, z1), (1.13, z1)], 0.03, 4), 0.003, "x", 2.724, "spiegel", True)


def bord(M, x, z, s):
    """kentekenplaat; de letters staan in src/voertuig.js"""
    y = np.linspace(-0.262, 0.262, 9)
    V = np.array([(x, a, z + b) for b in (-0.057, 0.057) for a in y])
    T = np.array([t for i in range(8) for t in ((i, i + 1, i + 10), (i, i + 10, i + 9))])
    if s < 0:
        T = T[:, ::-1]
    M.bij(D, V, T, np.tile([s, 0, 0], (18, 1)), "plaat", naad=V[:, 1] * s, vlak=V[:, 2] - z)


def binnen(M):
    """vloer, dashboard, drie stoelen en het stuur; je ziet het door de ruiten en in de stand Cockpit"""

    def leg(R, G, doel, mat):
        q = stel(M, D, R, G, doel, mat)
        q["bin"][:] = 1

    blok(M, D, (1.05, -0.98, VLOER - 0.04), (2.90, 0.98, VLOER), "tapijt")
    R = Rooster((2.34, 0, 1.12), (3.0, 1.0, 1.72), 0.014)
    d = doos(R, (2.72, 0, 1.42), (0.23, 0.96, 0.15), 0.05)
    d = smin(d, doos(R, (2.70, 0, 1.40), (0.27, 0.22, 0.19), 0.05), 0.05)
    d = smax(d, R.x + 0.20 * m(R.z - 1.45, 0) - 2.93, 0.02)
    leg(R, d, 900, "kunststof")
    # een kap met klokken achter het stuur, en een scherm in het midden
    R = Rooster((2.40, 0.22, 1.46), (2.86, 0.86, 1.86), 0.012)
    k = doos(R, (2.64, 0.54, 1.64), (0.13, 0.25, 0.14), 0.06)
    leg(R, m(k, -doos(R, (2.46, 0.54, 1.66), (0.10, 0.21, 0.09), 0.04)), 500, "kunststof")
    for y in (0.45, 0.63):
        rand = [(np.cos(a), np.sin(a)) for a in np.arange(24) * np.pi / 12]
        for r, x, mat in ((0.076, 2.553, "chroom"), (0.070, 2.550, "pianolak")):
            V, T, N = plat([(y + r * p, 1.662 + r * q) for p, q in rand], 0.004, "x", x)
            M.bij(D, V, T, N, mat, ao=0.6)
        for a in np.radians(np.arange(-40, 221, 26)):
            p, q = np.cos(a), np.sin(a)
            P = [(2.545, y + r * p, 1.662 + r * q) for r in (0.052, 0.064)]
            pijp(M, D, P, 0.0022, "wit", 4)
        pijp(M, D, [(2.543, y, 1.662), (2.543, y + 0.046, 1.636)], 0.003, "remklauw", 4)
    plaat(
        M, D, rond([(-0.15, 1.46), (0.15, 1.46), (0.15, 1.60), (-0.15, 1.60)], 0.012, 3), 0.008, "x", 2.445, "pianolak"
    )
    # stuur: groot en vlak, met de kolom schuin naar voren het dashboard in
    a = np.linspace(0, 2 * np.pi, 33)
    c, h = np.array([2.29, 0.54, 1.66]), np.radians(42)
    u, w = np.array([np.cos(h), 0, np.sin(h)]), np.array([0, 1.0, 0])
    n = np.array([np.sin(h), 0, -np.cos(h)])
    pijp(M, D, [tuple(c + 0.215 * (np.cos(q) * u + np.sin(q) * w)) for q in a], 0.016, "leer", 8)
    for q in (np.pi / 2 - 0.25, -np.pi / 2 + 0.25, np.pi - 0.3, np.pi + 0.3):
        pijp(M, D, [tuple(c + n * 0.02), tuple(c + 0.21 * (np.cos(q) * u + np.sin(q) * w))], 0.013, "kunststof", 6)
    pijp(M, D, [tuple(c + n * 0.045), tuple(c - n * 0.005)], 0.062, "kunststof", 14)
    pijp(M, D, [tuple(c + n * 0.04), tuple(c + n * 0.52)], 0.032, "kunststof", 8)
    # stoelen
    for y, br in ((0.54, 0.24), (-0.30, 0.21), (-0.73, 0.21)):
        R = Rooster((1.05, y - 0.30, VLOER), (2.05, y + 0.30, 2.34), 0.018)
        z = doos(R, (1.66, y, 1.50), (0.25, br, 0.07), 0.05)
        l = R.x + 0.20 * (R.z - 1.5) - 1.36
        z = smin(z, m(doos(R, (1.30, y, 1.84), (0.40, br - 0.01, 0.36), 0.08), np.abs(l) - 0.055), 0.05)
        z = np.minimum(z, m(doos(R, (1.22, y, 2.20), (0.30, 0.12, 0.09), 0.05), np.abs(l) - 0.045))
        z = np.minimum(z, doos(R, (1.62, y, 1.27), (0.20, br - 0.05, 0.17), 0.03))
        kant = lambda V, y=y, br=br: br - 0.065 - np.abs(V[:, 1] - y)
        for q in lagen(M, D, R, z, 560, "stof", (lambda V: V[:, 2] - 1.43, "kunststof"), (kant, "kunststof")):
            q["bin"][:] = 1


def bak(M):
    # vloer en kap: ronde aluminium hoeklijsten om gladde witte panelen
    blok(M, D, (X0, -Y1 + 0.02, Z0), (X1, Y1 - 0.02, Z0 + 0.10), "metaal")
    P = [(X0 + 0.02, Z0 + 0.06), (X1 - 0.02, Z0 + 0.06), (X1 - 0.02, Z1 - 0.05), (X0 + 0.02, Z1 - 0.05)]
    x = np.linspace(X0 + 0.03, X1 - 0.03, 5)
    for s in (1, -1):
        # elk paneel een heel klein beetje bol, zodat de lucht er niet overal hetzelfde in spiegelt
        for a, c in zip(x[:-1], x[1:]):
            xs, zs = np.linspace(a, c, 7), np.linspace(Z0 + 0.10, Z1 - 0.05, 7)
            X, Z = np.meshgrid(xs, zs)
            u, w = (X - a) / (c - a) * 2 - 1, (Z - zs[0]) / (zs[-1] - zs[0]) * 2 - 1
            bol_ = 0.004 * (1 - u**2) * (1 - w**2)
            V = np.stack([X, s * (Y1 - 0.012 + bol_), Z], -1).reshape(-1, 3)
            N = np.stack([0.016 * u * (1 - w**2), np.full_like(u, s), 0.008 * w * (1 - u**2)], -1).reshape(-1, 3)
            N /= np.linalg.norm(N, axis=1, keepdims=True)
            T = np.array(
                [
                    t
                    for j in range(6)
                    for i in range(6)
                    for q in [j * 7 + i]
                    for t in ((q, q + 1, q + 8), (q, q + 8, q + 7))
                ]
            )
            if s > 0:
                T = T[:, ::-1]
            M.bij(D, V, T, N, "veer", ao=np.clip(0.80 + 0.20 * (Z.ravel() - Z0) / 1.0, 0, 1))
        # naad tussen de panelen, en een band in de kleur van de cabine
        for q in x[1:-1]:
            blok(M, D, (q - 0.012, s * Y1 - 0.014, Z0 + 0.10), (q + 0.012, s * Y1 - 0.004, Z1 - 0.05), "metaal")
        lo, hi = sorted((s * (Y1 - 0.012), s * (Y1 - 0.003)))
        for z0, z1 in ((1.36, 1.52), (1.555, 1.585)):
            blok(M, D, (X0 + 0.04, lo, z0), (X1 - 0.04, hi, z1), "lak")
    V, T, N = plat(
        [(-Y1 + 0.02, Z0 + 0.1), (Y1 - 0.02, Z0 + 0.1), (Y1 - 0.02, Z1 - 0.03), (-Y1 + 0.02, Z1 - 0.03)],
        0.01,
        "x",
        X1 - 0.02,
    )
    M.bij(D, V, T, N, "veer", ao=0.8)
    blok(M, D, (X0 + 0.02, -Y1 + 0.03, Z1 - 0.03), (X1 - 0.02, Y1 - 0.03, Z1 - 0.012), "veer")
    # lijsten
    for y in (1,):
        for z, r in ((Z0 + 0.08, 0.032), (Z1 - 0.032, 0.030)):
            pijp(M, D, [(X0, Y1 - 0.028, z), (X1, Y1 - 0.028, z)], r, "velg", 10, True)
        pijp(M, D, [(X1 - 0.03, Y1 - 0.028, Z0 + 0.05), (X1 - 0.03, Y1 - 0.028, Z1 - 0.03)], 0.032, "velg", 10, True)
    pijp(M, D, [(X1 - 0.03, -Y1 + 0.03, Z1 - 0.032), (X1 - 0.03, Y1 - 0.03, Z1 - 0.032)], 0.030, "velg", 10)
    # klinknagels langs de onderlijst
    for q in np.arange(X0 + 0.12, X1 - 0.05, 0.16):
        blok(M, D, (q, Y1 + 0.001, Z0 + 0.075), (q + 0.014, Y1 + 0.008, Z0 + 0.089), "metaal", True)
    # koelmotor tegen de voorkant, boven de cabine
    R = Rooster((0.86, 0, 2.78), (1.42, 0.86, 3.26), 0.014)
    k = doos(R, (1.06, 0, 3.02), (0.27, 0.78, 0.20), 0.09)
    stel(M, D, R, k, 700, "veer")
    for i in range(5):
        z = 2.90 + i * 0.048
        for y0 in (0.06, 0.42):
            blok(M, D, (1.322, y0, z), (1.338, y0 + 0.30, z + 0.026), "kunststof", True)
    achterkant(M)


def achterkant(M):
    x = X0
    # kozijn, en twee deuren met rubber ertussen
    for y in (1,):
        blok(M, D, (x - 0.01, Y1 - 0.075, Z0), (x + 0.05, Y1, Z1), "velg", True)
    blok(M, D, (x - 0.01, -Y1 + 0.075, Z1 - 0.09), (x + 0.05, Y1 - 0.075, Z1), "velg")
    blok(M, D, (x - 0.01, -Y1 + 0.075, Z0), (x + 0.05, Y1 - 0.075, Z0 + 0.09), "velg")
    plaat(
        M,
        D,
        [(0.008, Z0 + 0.10), (Y1 - 0.085, Z0 + 0.10), (Y1 - 0.085, Z1 - 0.10), (0.008, Z1 - 0.10)],
        0.014,
        "x",
        x + 0.006,
        "veer",
        True,
        0.9,
    )
    blok(M, D, (x - 0.012, -0.010, Z0 + 0.10), (x + 0.004, 0.010, Z1 - 0.10), "rubber")
    for y in (0.22, 0.72):
        # sluitstang met geleiders, nokken en een hendel
        pijp(M, D, [(x - 0.040, y, Z0 + 0.02), (x - 0.040, y, Z1 - 0.03)], 0.014, "chroom", 8, True)
        for z in (Z0 + 0.05, Z0 + 0.45, 1.98, 2.62, Z1 - 0.07):
            blok(M, D, (x - 0.056, y - 0.032, z - 0.022), (x - 0.006, y + 0.032, z + 0.022), "metaal", True)
        h = 1.62 if y < 0.5 else 1.56
        pijp(
            M,
            D,
            [(x - 0.050, y, h), (x - 0.062, y + 0.05, h - 0.01), (x - 0.062, y + 0.30, h - 0.015)],
            0.011,
            "chroom",
            7,
            True,
        )
        blok(M, D, (x - 0.056, y + 0.22, h - 0.045), (x - 0.006, y + 0.27, h + 0.02), "metaal", True)
    for z in (1.18, 1.62, 2.12, 2.62, 3.04):
        blok(M, D, (x - 0.026, Y1 - 0.20, z), (x - 0.004, Y1 - 0.01, z + 0.05), "metaal", True)
    for y in (0.16, 0.50, 0.84):
        blok(
            M,
            D,
            (x - 0.02, y, Z1 - 0.062),
            (x - 0.004, y + 0.09, Z1 - 0.030),
            "achterlicht" if y > 0.7 else "wit",
            True,
        )
    # opgeklapte laadklep onder de bak, achterbumper en lampen
    blok(M, D, (x + 0.10, -0.92, 0.70), (x + 0.86, 0.92, 0.76), "metaal")
    for y in (0.46,):
        pijp(M, D, [(x + 0.75, y, 0.86), (x + 0.30, y, 0.66)], 0.035, "kunststof", 9, True)
        pijp(M, D, [(x + 0.45, y, 0.72), (x + 0.16, y, 0.60)], 0.020, "chroom", 8, True)
    R = Rooster((-3.12, 0, 0.46), (-2.92, 1.08, 0.66), 0.012)
    stel(M, D, R, doos(R, (-3.01, 0, 0.56), (0.055, 1.02, 0.065), 0.03), 160, "kunststof")
    for y0, y1, s in ((0.60, 0.76, "wit"), (0.76, 0.86, "knipper"), (0.86, 1.02, "achterlicht")):
        plaat(
            M,
            D,
            rond([(y0 + 0.004, 0.745), (y1 - 0.004, 0.745), (y1 - 0.004, 0.865), (y0 + 0.004, 0.865)], 0.012, 3),
            0.010,
            "x",
            -3.035,
            s,
            True,
        )
    blok(M, D, (-3.03, 0.585, 0.73), (-2.96, 1.035, 0.88), "kunststof", True)
    blok(M, D, (-3.02, -0.32, 0.72), (-2.98, 0.32, 0.90), "kunststof")
    bord(M, -3.032, 0.81, -1)


def onderstel(M):
    # twee langsliggers met dwarsbalken
    blok(M, D, (-2.96, 0.34, 0.66), (2.70, 0.42, 0.86), "kunststof", True)
    for x in (-2.9, -2.45, -1.4, -0.7, 0.1, 0.8, 1.4, 2.6):
        blok(M, D, (x, -0.36, 0.70), (x + 0.07, 0.36, 0.82), "kunststof")
    for x in np.linspace(X0 + 0.25, X1 - 0.2, 7):
        blok(M, D, (x, -1.03, 0.90), (x + 0.07, 1.03, 0.99), "metaal")
    blok(M, D, (X0 + 0.05, 0.34, 0.86), (X1 - 0.05, 0.42, 0.92), "metaal", True)
    # assen, differentieel, cardanas en bladveren
    pijp(M, D, [(ACHTER, -0.86, R0), (ACHTER, 0.86, R0)], 0.062, "kunststof", 12)
    pijp(M, D, [(VOOR, -0.86, R0 - 0.03), (VOOR, 0.86, R0 - 0.03)], 0.048, "kunststof", 10)
    R = Rooster((ACHTER - 0.30, 0, 0.20), (ACHTER + 0.32, 0.25, 0.70), 0.02)
    stel(
        M,
        D,
        R,
        smin(
            bol(R, (ACHTER, 0, R0), (0.19, 0.17, 0.19)),
            staaf(R, (ACHTER, 0, R0), (ACHTER + 0.26, 0, R0 + 0.03), 0.08),
            0.05,
        ),
        160,
        "kunststof",
    )
    pijp(M, D, [(ACHTER + 0.26, 0, R0 + 0.03), (0.7, 0, 0.66)], 0.042, "metaal", 10)
    blok(M, D, (0.55, -0.24, 0.50), (2.4, 0.24, 0.98), "kunststof")
    for c in (ACHTER, VOOR):
        P = [
            (c - 0.62, 0.38, 0.66),
            (c - 0.3, 0.38, 0.555),
            (c, 0.38, 0.52),
            (c + 0.3, 0.38, 0.555),
            (c + 0.62, 0.38, 0.66),
        ]
        pijp(M, D, P, 0.030, "metaal", 6, True)
    # brandstoftank links, luchtketels en accubak rechts
    R = Rooster((-0.98, 0.44, 0.40), (0.10, 1.04, 0.92), 0.016)
    stel(M, D, R, doos(R, (-0.45, 0.735, 0.655), (0.44, 0.255, 0.225), 0.09), 260, "velg")
    for x in (-0.72, -0.18):
        P = rond([(x, 0.47, 0)[1:], (0.998, 0), (0.998, 0.462), (0.47, 0.462)], 0.09, 5)
        pijp(M, D, [(x, a, 0.424 + b) for a, b in P[P[:, 0] > 0.6]], 0.012, "metaal", 5)
    pijp(M, D, [(-0.45, 0.80, 0.87), (-0.45, 0.80, 0.905)], 0.045, "kunststof", 12)
    blok(M, D, (-0.30, -0.98, 0.48), (0.28, -0.52, 0.86), "kunststof")
    for z in (0.56, 0.76):
        pijp(M, D, [(-1.05, -0.82, z), (-0.42, -0.82, z)], 0.088, "metaal", 14)
    # aluminium zijbescherming tussen de wielen
    for z in (0.50, 0.70):
        plaat(
            M,
            D,
            rond([(1.018, z), (1.045, z), (1.045, z + 0.11), (1.018, z + 0.11)], 0.008, 2),
            1.14,
            "x",
            -0.10,
            "velg",
            True,
        )
    for x in (-1.05, 0.0, 0.85):
        blok(M, D, (x, 0.98, 0.50), (x + 0.04, 1.018, 0.95), "metaal", True)
    # spatborden achter en spatlappen
    a = np.radians(np.linspace(8, 172, 17))
    r = R0 + 0.055
    for p, q in zip(a[:-1], a[1:]):
        P = [(ACHTER + np.cos(t) * k, R0 + np.sin(t) * k) for t, k in ((p, r), (q, r), (q, r + 0.018), (p, r + 0.018))]
        V, T, N = plat(P, 0.24, "y", 0.80)
        u = np.stack([V[:, 0] - ACHTER, 0 * V[:, 0], V[:, 2] - R0], 1)
        u /= np.linalg.norm(u, axis=1, keepdims=True)
        op = (N * u).sum(1)
        N = np.where(np.abs(op)[:, None] > 0.9, u * np.sign(op)[:, None], N)
        M.spiegel(D, V, T, N, "kunststof", ao=np.where(op < -0.5, 0.35, 0.95))
    for x, z in ((ACHTER - 0.52, 0.52), (VOOR - 0.60, 0.62)):
        blok(M, D, (x - 0.006, 0.60, 0.20), (x + 0.006, 1.03, z), "rubber", True)
    pijp(M, D, [(1.2, -0.45, 0.52), (0.6, -0.62, 0.45), (0.45, -0.92, 0.42), (0.40, -1.02, 0.42)], 0.045, "metaal", 9)


def wiel(M, deel="wiel"):
    """van beide kanten hetzelfde: band met groeven, open velg met moeren en een naaf"""
    r, b = R0, BW
    omwenteling(
        M,
        deel,
        [(0.292, -b * 0.90), (0.335, -b * 0.985), (r - 0.05, -b), (r - 0.012, -b * 0.90), (r - 0.002, -b * 0.80)]
        + [(r, -0.030), (r, 0.030)]
        + [(r - 0.002, b * 0.80), (r - 0.012, b * 0.90), (r - 0.05, b), (0.335, b * 0.985), (0.292, b * 0.90)],
        40,
        "rubber",
        0.95,
    )
    for y in (-0.062, 0, 0.062):
        # groeven rondom
        P = [(r + 0.0012, y - 0.007), (r + 0.0012, y + 0.007)]
        omwenteling(M, deel, P, 40, "pianolak", 0.2)
    for s in (1, -1):
        for P, mat, ao, n in (
            (
                [(0.296, s * b * 0.90), (0.290, s * b * 0.97), (0.278, s * b * 0.93), (0.268, s * 0.050)],
                "velg",
                0.95,
                32,
            ),
            ([(0.268, s * 0.050), (0.215, s * 0.046), (0.168, s * 0.072), (0.120, s * 0.074)], "velg", 0.80, 32),
            ([(0.120, s * 0.074), (0.108, s * 0.112), (0.088, s * 0.122), (0.0, s * 0.124)], "metaal", 0.9, 20),
        ):
            omwenteling(M, deel, P if s > 0 else P[::-1], n, mat, ao)
        for i in range(10):
            a = i * np.pi / 5
            c, z = np.cos(a), np.sin(a)
            V, T, N = buis([(c * 0.144, s * 0.070, z * 0.144), (c * 0.144, s * 0.094, z * 0.144)], 0.013, 6)
            M.bij(deel, V, T, N, "chroom")
            # ronde gaten in de velg
            V, T, N = buis([(c * 0.236, s * 0.044, z * 0.236), (c * 0.236, s * 0.0545, z * 0.236)], 0.021, 10)
            M.bij(deel, V, T, N, "pianolak", ao=0.15)


if __name__ == "__main__":
    M = Model()
    cabine(M)
    binnen(M)
    bak(M)
    onderstel(M)
    for q in M.delen.pop("half"):
        M.spiegel(D, q["V"], q["T"], q["N"], q["m1"], ao=q["ao"], binnen=q["bin"])
    wiel(M)
    P = M.punten()
    M.schrijf(
        "vrachtwagen",
        dict(
            maten=[6.25, 2.2, 3.29],
            assen=[[VOOR, SPOOR], [ACHTER, SPOOR], [ACHTER, SPOOR - 2 * BW - 0.045]],
            straal=R0,
        ),
    )
    print(P.min(0).round(2), P.max(0).round(2))
