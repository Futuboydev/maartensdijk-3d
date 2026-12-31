"""Wat je bij de kapper en de kledingwinkel koopt en wandelaars niet dragen: een staart, krullen, een zonnebril, een rugzak en
hardloopschoenen. src/jezelf.js zet ze op dezelfde pop als bouw/mensen.py. Verzonnen vormen, zonder merk.

python bouw/spullen.py   maakt public/data/spullen.bin en spullen.json
"""

from leven import stel
from mensen import hoofden
from voertuig import *
from voetbal import RS, soorten

m = np.maximum


def bril(M):
    """vanaf de nek, net als het hoofd: twee donkere glazen, een brug en pootjes tot achter de oren"""
    z = 0.166
    R = Rooster((-0.05, 0, z - 0.05), (0.14, 0.10, z + 0.05), 0.0026)
    # de glazen buigen iets om het gezicht mee
    boog = R.x - 0.1125 + 5.0 * R.y**2
    glas = smax(np.hypot((R.y - 0.0335) / 0.0255, (R.z - z) / 0.0205) * 0.021 - 0.021, np.abs(boog) - 0.0036, 0.003)
    brug = staaf(R, (0.113, 0, z + 0.006), (0.110, 0.014, z + 0.007), 0.0036, 0.0036)
    poot = staaf(R, (0.092, 0.058, z + 0.008), (0.066, 0.079, z + 0.008), 0.0038, 0.0036)
    poot = smin(poot, staaf(R, (0.066, 0.079, z + 0.008), (-0.008, 0.087, z + 0.004), 0.0036, 0.0036), 0.003)
    poot = smin(poot, staaf(R, (-0.008, 0.087, z + 0.004), (-0.028, 0.084, z - 0.018), 0.0036, 0.0036), 0.003)
    stel(
        M, "bril", R, np.minimum(np.minimum(glas, brug), poot).astype(np.float32), 420, "kunststof", binnen=0, zacht=0.4
    )


def rugzak(M):
    """vanaf de heup, net als de romp: een bolle zak met een voorvak, een lus en twee banden over de schouders"""
    R = Rooster((-0.36, 0, 0.02), (0.20, 0.26, 0.62), RS)

    def doos(c, a, r):
        """een kussen: halve maten a, met ronding r"""
        x, y, z = (np.abs(q - p) - (b - r) for q, p, b in zip((R.x, R.y, R.z), c, a))
        return np.sqrt(m(x, 0) ** 2 + m(y, 0) ** 2 + m(z, 0) ** 2) + np.minimum(m(m(x, y), z), 0) - r

    zak = doos((-0.205, 0, 0.285), (0.080, 0.145, 0.205), 0.062)
    zak = zak + 0.10 * m(R.z - 0.36, 0) ** 1.5  # van boven smaller
    vak = doos((-0.288, 0, 0.205), (0.034, 0.108, 0.098), 0.028)
    naad = np.abs(np.abs(R.z - 0.375) - 0.004) - 0.002  # de rits
    zak = smax(smin(zak, vak, 0.010), -smax(naad, np.abs(zak) - 0.004, 0.001), 0.002)
    lus = staaf(R, (-0.150, 0, 0.500), (-0.150, 0.035, 0.480), 0.008, 0.008)
    band = lambda *p: np.minimum.reduce([staaf(R, a, b, 0.022, 0.022) for a, b in zip(p, p[1:])])
    # ruim om een dikke jas heen: over de schouder, langs de borst en onder de arm door terug
    draag = band(
        (-0.150, 0.078, 0.480), (-0.085, 0.086, 0.550), (-0.010, 0.092, 0.566), (0.070, 0.096, 0.520), (0.128, 0.100, 0.430),
        (0.142, 0.108, 0.330), (0.128, 0.132, 0.235), (0.070, 0.180, 0.165), (-0.040, 0.196, 0.130), (-0.150, 0.130, 0.110),
    )  # fmt: skip
    G, kies = soorten(R, (zak.astype(np.float32), "muts"), (np.minimum(lus, draag).astype(np.float32), "kunststof"))
    stel(M, "rugzak", R, G, 900, kies, binnen=0)


def schoen(M):
    """over de schoen van mensen.py heen, vanaf de knie: rood, met een dikke witte zool, een streep en een witte hiel"""
    R = Rooster((-0.12, 0, -0.53), (0.24, 0.10, -0.34), 0.0045)
    s = smin(
        staaf(R, (-0.045, 0, -0.430), (0.148, 0, -0.447), 0.047, 0.039),
        bol(R, (-0.004, 0, -0.402), (0.060, 0.050, 0.052)),
        0.03,
    )
    s = smax(s, R.z + 0.372, 0.006)
    boven = smax(s, -0.462 - R.z, 0.004)
    zool = smax(smax(s - 0.007, R.z + 0.452, 0.004), -0.4815 - 0.10 * m(R.x - 0.10, 0) - R.z, 0.004)
    streep = smax(s - 0.0022, np.abs(R.x - 0.045 - 0.55 * (R.z + 0.43)) - 0.009, 0.002)
    hiel = smax(s - 0.0022, R.x + 0.052, 0.003)
    G, kies = soorten(
        R,
        (boven.astype(np.float32), "borst"),
        (smax(np.minimum(streep, hiel), -0.455 - R.z, 0.003).astype(np.float32), "veer"),
        (zool.astype(np.float32), "veer"),
    )
    stel(M, "schoen", R, G, 420, kies, binnen=0)


if __name__ == "__main__":
    M = Model()
    hoofden(M, (3, 4))
    bril(M)
    rugzak(M)
    schoen(M)
    M.schrijf("spullen", {})
