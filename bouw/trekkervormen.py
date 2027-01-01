"""De Akkerpro en de Ultra: twee grote trekkers met elk een eigen gezicht. Eigen ontwerp, zonder merk en zonder kenteken.

python bouw/trekkervormen.py          maakt public/data/akkerpro.* en public/data/ultratrekker.*

Onderstel, cabinevloer, stoel en trekhaak zijn die van bouw/grotetrekker.py, want alle werktuigen passen daarop.
De Akkerpro is hoekig, met een hoge vlakke kap en een licht dak. De Ultra is rond, met een aflopende neus.
"""

from grotetrekker import (
    AS,
    BA,
    BV,
    D,
    DAK,
    RA,
    RV,
    YV,
    binnen,
    boog,
    frontgewicht,
    onderstel,
    ruiten,
    schrijf,
    spiegels,
)
from leven import stel
from trekker import blok, omwenteling, omwenteling_op, pijp, wiel
from voertuig import *

RU = 0.85  # de Ultra staat hoger op zijn voorwielen


def achterlicht(M, x, y, z, staand):
    """lichtbak op het spatbord, staand of liggend"""
    b, h = (0.07, 0.30) if staand else (0.26, 0.11)
    blok(M, D, (x, y - 0.02, z - 0.02), (x + 0.10, y + b + 0.02, z + h + 0.02), "kunststof", True)
    k = h * 0.6 if staand else h
    c = b if staand else b * 0.6
    blok(M, D, (x - 0.018, y, z), (x + 0.02, y + c, z + k), "achterlicht", True)
    if staand:
        blok(M, D, (x - 0.018, y, z + k + 0.01), (x + 0.02, y + b, z + h), "knipper", True)
    else:
        blok(M, D, (x - 0.018, y + c + 0.01, z), (x + 0.02, y + b, z + h), "knipper", True)


# ---- Akkerpro ----
def hoekplaat(M, c, punten, halve, mat, dik=0.03):
    """spatbord uit rechte vlakken; punten = [(hoek in graden, straal)] van voor naar achter"""
    x, y, z = c
    P = [(x + np.cos(np.radians(a)) * r, z + np.sin(np.radians(a)) * r) for a, r in punten]
    Q = [(x + np.cos(np.radians(a)) * (r + dik), z + np.sin(np.radians(a)) * (r + dik)) for a, r in punten]
    for i in range(len(P) - 1):
        V, T, N = plat([P[i], P[i + 1], Q[i + 1], Q[i]], halve, "y", y)
        M.spiegel(D, V, T, N, mat, ao=0.95)


def neus_hoekig(M):
    R = Rooster((1.36, 0, 1.20), (4.06, 0.60, 2.40), 0.016)
    kap = doos(R, (2.64, 0, 1.70), (1.28, 0.475, 0.56), 0.035)
    # bijna vlak, met een afgeschuinde rand over de hele lengte
    kap = smax(kap, R.z + 0.075 * (R.x - 1.4) + 0.05 * R.y**2 - 2.20, 0.03)
    kap = smax(kap, 0.80 * (R.z + 0.075 * (R.x - 1.4)) + 0.60 * np.abs(R.y) - 1.955, 0.02)
    # de onderrand loopt schuin omhoog naar de cabine
    kap = smax(kap, 1.74 - 0.17 * (R.x - 1.4) - R.z, 0.02)
    kap = smax(kap, R.x + 0.12 * (R.z - 1.5) + 0.10 * R.y**2 - 3.90, 0.03)
    stel(M, D, R, kap, 620, "lak")
    R = Rooster((1.36, 0, 1.00), (4.00, 0.52, 2.10), 0.018)
    k = doos(R, (2.62, 0, 1.48), (1.24, 0.43, 0.44), 0.04)
    k = smax(k, R.x + 0.12 * (R.z - 1.5) + 0.10 * R.y**2 - 3.86, 0.03)
    stel(M, D, R, k, 260, "kunststof")
    # grote schuine luchthappers opzij
    for i in range(6):
        x = 1.66 + i * 0.26
        h = 1.66 - 0.17 * (x - 1.4)
        V, T, N = plat([(x, 1.14), (x + 0.17, 1.14), (x + 0.11, h), (x - 0.06, h)], 0.010, "y", 0.433)
        M.spiegel(D, V, T, N, "pianolak", ao=0.8)
    # rooster van staande spijlen over de hele neus, met een balk in de velgkleur
    voor = lambda z: 3.90 - 0.12 * (z - 1.5)
    P = [(voor(h) + k, h) for h, k in ((1.10, -0.05), (1.875, -0.05), (1.875, 0.008), (1.10, 0.008))]
    V, T, N = plat(P, 0.375, "y", 0)
    M.bij(D, V, T, N, "pianolak", ao=0.85)
    for y in np.linspace(0.03, 0.24, 5):
        V, T, N = plat(
            [(voor(1.10), 1.10), (voor(1.86), 1.86), (voor(1.86) + 0.02, 1.86), (voor(1.10) + 0.02, 1.10)],
            0.009,
            "y",
            y,
        )
        M.spiegel(D, V, T, N, "metaal", ao=0.9)
    blok(M, D, (3.84, -0.39, 1.50), (3.925, 0.39, 1.545), "lak2")
    # lampen: twee blokken boven elkaar op elke hoek, en twee ronde in de kap
    for h in (1.60, 1.735):
        V, T, N = plat(
            rond([(0.27, h), (0.44, h), (0.44, h + 0.105), (0.27, h + 0.105)], 0.012, 3), 0.018, "x", voor(h)
        )
        M.spiegel(D, V, T, N, "koplamp")
    blok(M, D, (1.40, -0.40, 1.10), (1.50, 0.40, 2.10), "kunststof")


def gewicht_hoekig(M):
    """een rij losse gewichten aan een rek, zoals koffers naast elkaar"""
    blok(M, D, (3.66, -0.34, 0.74), (3.98, 0.34, 0.92), "metaal")
    for i in range(9):
        y = -0.44 + i * 0.098
        P = [(3.94, 0.62), (4.22, 0.62), (4.33, 0.76), (4.33, 1.06), (4.24, 1.12), (3.94, 1.12)]
        V, T, N = plat(rond(P, 0.02, 2), 0.042, "y", y + 0.049)
        M.bij(D, V, T, N, "kunststof", ao=0.9)


def spatborden_hoekig(M):
    hoeken = [(16, RA + 0.16), (52, RA + 0.17), (88, RA + 0.11), (122, RA + 0.18), (156, RA + 0.14)]
    hoekplaat(M, (0, 0.90, RA), hoeken, 0.36, "lak")
    hoekplaat(M, (0, 1.285, RA), hoeken, 0.028, "kunststof", 0.055)
    voor = [(30, RV + 0.13), (72, RV + 0.11), (112, RV + 0.12), (150, RV + 0.13)]
    hoekplaat(M, (AS, YV, RV), voor, 0.25, "kunststof", 0.022)
    pijp(M, D, [(AS - 0.05, 0.62, RV + 0.05), (AS - 0.05, 0.74, RV + 0.90)], 0.022, "kunststof", 6, True)
    achterlicht(M, -1.17, 0.98, 1.42, False)


def dak_hoekig(M):
    R = Rooster((-1.12, 0, 2.92), (1.56, 1.02, 3.34), 0.016)
    d = doos(R, (0.20, 0, 3.155), (1.20, 0.92, 0.085), 0.02)
    d = smax(d, 0.75 * R.z + 0.66 * np.abs(R.y) - 2.975, 0.015)
    d = smax(d, 0.80 * R.z + 0.60 * R.x - 3.325, 0.015)
    d = smax(d, 0.80 * R.z - 0.60 * R.x - 3.08, 0.015)
    stel(M, D, R, d, 300, "velg")
    # zwarte rand eronder, iets naar binnen
    blok(M, D, (-0.985, -0.885, 2.965), (1.385, 0.885, 3.075), "pianolak")
    # een balk met werklampen voor en achter
    for i in range(4):
        y = 0.06 + i * 0.20
        blok(M, D, (1.375, y, 2.995), (1.405, y + 0.155, 3.058), "wit", True)
        blok(M, D, (-1.008, y, 2.995), (-0.98, y + 0.155, 3.058), "wit", True)
    omwenteling_op(M, D, (-0.62, 0.62, 3.22), [(0.0, 0.17), (0.06, 0.15), (0.10, 0.05), (0.105, 0.0)], "knipper")
    blok(M, D, (0.52, -0.16, 3.235), (0.86, 0.16, 3.30), "kunststof")


def akkerpro():
    M = Model()
    neus_hoekig(M)
    onderstel(M, gewicht_hoekig)
    spatborden_hoekig(M)
    # rechtop en naar boven breder
    ruiten(M, lambda P: [(x - 0.10 * np.clip((x - 0.2) / 1.2, 0, 1), y * 1.11, DAK) for x, y, _ in P])
    dak_hoekig(M)
    binnen(M)
    spiegels(M)
    # platte uitlaat tegen de voorstijl, met een hitteschild
    R = Rooster((1.26, -0.80, 1.30), (1.66, -0.50, 2.56), 0.016)
    M_ = doos(R, (1.46, -0.655, 1.93), (0.13, 0.075, 0.56), 0.03)
    stel(M, D, R, M_, 90, "pianolak")
    for h in np.linspace(1.62, 2.30, 8):
        blok(M, D, (1.37, -0.738, h), (1.55, -0.728, h + 0.045), "metaal")
    pijp(M, D, [(1.46, -0.655, 2.46), (1.46, -0.655, 2.98), (1.40, -0.655, 3.14)], 0.046, "metaal", 12)
    wiel(M, "achterwiel", RA, BA, 16, 0.66)
    wiel(M, "voorwiel", RV, BV, 14, 0.50)
    # zwarte ring en gewicht in het achterwiel
    omwenteling(
        M,
        "achterwiel",
        [(0.44, BA * 0.50), (0.42, BA * 0.66), (0.25, BA * 0.66), (0.23, BA * 0.46)],
        20,
        "kunststof",
        0.9,
    )
    schrijf(M, "akkerpro")


# ---- Ultra ----
def neus_rond(M):
    R = Rooster((1.36, 0, 1.24), (4.12, 0.64, 2.34), 0.016)
    t = np.clip(R.x - 1.4, 0, 9)
    kap = doos(R, (2.70, 0, 1.70), (1.32, 0.50, 0.56), 0.16)
    # de rug valt naar voren steeds steiler weg, en is bol van opzij tot opzij
    kap = smax(kap, R.z + 0.05 * t + 0.045 * t**2 + 0.62 * R.y**2 - 2.20, 0.06)
    # heup bij de cabine, smaller in het midden
    kap = smax(kap, np.abs(R.y) - 0.43 - 0.05 * np.cos(t * 1.9), 0.05)
    kap = smax(kap, 1.50 + 0.10 * np.sin(t * 1.25) - R.z, 0.03)
    kap = smax(kap, R.x + 0.45 * (R.z - 1.5) + 0.95 * R.y**2 - 3.98, 0.06)
    stel(M, D, R, kap, 820, "lak")
    R = Rooster((1.36, 0, 1.00), (4.02, 0.50, 1.96), 0.018)
    k = doos(R, (2.64, 0, 1.45), (1.26, 0.40, 0.40), 0.10)
    k = smax(k, R.x + 0.35 * (R.z - 1.5) + 0.85 * R.y**2 - 3.90, 0.05)
    k = smax(k, R.z + 0.05 * (R.x - 1.4) + 0.045 * np.clip(R.x - 1.4, 0, 9) ** 2 - 2.05, 0.04)
    stel(M, D, R, k, 320, "kunststof")
    # drie brede kieuwen opzij, en een bies in de velgkleur langs de onderkant van de kap
    for i in range(3):
        x = 1.75 + i * 0.44
        P = [(x, 1.20), (x + 0.25, 1.16), (x + 0.37, 1.34), (x + 0.33, 1.46), (x + 0.08, 1.47)]
        V, T, N = plat(rond(P, 0.05, 4), 0.008, "y", 0.402)
        M.spiegel(D, V, T, N, "pianolak", ao=0.8)
    # bolle neus met liggende lamellen
    for i in range(8):
        h = 1.10 + i * 0.05
        lijn = [(3.905 - 0.35 * (h - 1.5) - 0.85 * y * y, y, h) for y in np.linspace(-0.30, 0.30, 9)]
        pijp(M, D, lijn, 0.011, "metaal", 5)
    # lampen die van de neus langs de flank omhoog lopen
    for dz, r in ((0.0, 0.030), (0.085, 0.020)):
        lijn = []
        for y in np.linspace(0.14, 0.40, 9):
            z = 1.575 + dz + 0.42 * (y - 0.14)
            lijn.append((3.985 - 0.45 * (z - 1.5) - 0.95 * y * y, y, z))
        pijp(M, D, lijn, r, "koplamp", 8, True)
    blok(M, D, (1.40, -0.38, 1.10), (1.50, 0.38, 2.04), "kunststof")


def spatborden_rond(M):
    boog(M, (0, 0.90, RA), RA + 0.11, 0.37, 8, 172, "lak", 0.030, 22)
    boog(M, (0, 1.29, RA), RA + 0.09, 0.035, 6, 174, "lak", 0.075, 22)
    boog(M, (AS, YV, RU), RU + 0.08, 0.27, 28, 160, "lak", 0.022, 14)
    pijp(M, D, [(AS - 0.05, 0.62, RU), (AS - 0.05, 0.74, RU * 2 + 0.08)], 0.024, "kunststof", 6, True)
    achterlicht(M, -1.17, 1.10, 1.28, True)


def dak_rond(M):
    R = Rooster((-1.20, 0, 2.88), (1.66, 1.00, 3.40), 0.016)
    d = doos(R, (0.20, 0, 3.08), (1.28, 0.88, 0.20), 0.13)
    d = smax(d, R.z + 0.17 * R.y**2 + 0.085 * (R.x - 0.05) ** 2 - 3.29, 0.05)
    # de luifel steekt rond naar voren, achter loopt het dak in een punt uit
    d = smax(d, R.x + 0.55 * R.y**2 - 1.50, 0.05)
    d = smax(d, -R.x + 0.40 * R.y**2 - 1.06, 0.05)
    d = smax(d, 2.955 + 0.06 * np.clip(R.x - 0.9, 0, 1) - R.z, 0.03)
    stel(M, D, R, smax(d, 3.055 - R.z, 0.012), 320, "lak")
    stel(M, D, R, smax(d + 0.018, R.z - 3.06, 0.008), 130, "pianolak")
    for y in (0.10, 0.30, 0.50):
        x = 1.47 - 0.55 * (y + 0.07) ** 2
        omwenteling_as(M, x, y + 0.07, 3.035, 1)
        omwenteling_as(M, -1.035 + 0.40 * (y + 0.07) ** 2, y + 0.07, 3.035, -1)
    for y in (0.56,):
        omwenteling_op(M, D, (-0.55, y, 3.17), [(0.0, 0.10), (0.09, 0.095), (0.13, 0.06), (0.14, 0.0)], "knipper")
    omwenteling_op(M, D, (0.80, 0, 3.22), [(0.0, 0.11), (0.05, 0.10), (0.08, 0.04), (0.085, 0.0)], "velg")


def omwenteling_as(M, x, y, z, kant):
    """ronde werklamp die naar voren (kant 1) of naar achteren kijkt"""
    pijp(M, D, [(x - 0.05 * kant, y, z), (x + 0.012 * kant, y, z)], 0.046, "kunststof", 8, True)
    pijp(M, D, [(x, y, z), (x + 0.018 * kant, y, z)], 0.036, "wit", 8, True)


def ultra():
    M = Model()
    neus_rond(M)
    onderstel(M, lambda M: frontgewicht(M, "lak"))
    spatborden_rond(M)
    # voorruit ver achterover, en naar boven smaller
    ruiten(M, lambda P: [(x - 0.34 * np.clip((x - 0.2) / 1.2, 0, 1) - 0.02, y * 0.97, DAK) for x, y, _ in P])
    dak_rond(M)
    binnen(M)
    spiegels(M)
    # dikke ronde demper naast de kap, met een gebogen pijp
    pijp(M, D, [(1.66, -0.44, 1.60), (1.66, -0.58, 1.72), (1.66, -0.62, 1.92)], 0.06, "kunststof", 10)
    omwenteling_op(
        M, D, (1.66, -0.62, 1.84), [(0.0, 0.07), (0.05, 0.125), (0.62, 0.125), (0.70, 0.06), (0.70, 0.0)], "pianolak"
    )
    pijp(
        M, D, [(1.66, -0.62, 2.50), (1.66, -0.62, 2.92), (1.60, -0.62, 3.06), (1.44, -0.66, 3.12)], 0.056, "chroom", 12
    )
    omwenteling_op(
        M, D, (1.70, 0.56, 1.98), [(0.0, 0.05), (0.14, 0.05), (0.15, 0.12), (0.27, 0.12), (0.33, 0.0)], "pianolak"
    )
    wiel(M, "achterwiel", RA, BA, 20, 0.56)
    wiel(M, "voorwiel", RU, BV, 18, 0.46)
    # ronde gaten in de velg
    for naam, b, r in (("achterwiel", BA, 0.40), ("voorwiel", BV, 0.33)):
        for a in np.arange(6) * np.pi / 3:
            c, s = np.cos(a) * r, np.sin(a) * r
            V, T, N = buis([(c, b * 0.20, s), (c, b * 0.46, s)], 0.060 if r > 0.35 else 0.045, 10)
            M.bij(naam, V, T, N, "kunststof", ao=0.6)
    schrijf(M, "ultratrekker", RU)


if __name__ == "__main__":
    akkerpro()
    ultra()
