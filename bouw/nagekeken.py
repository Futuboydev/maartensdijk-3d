"""Gebouwen die in de open data van het dorp ontbreken of er als verkeerde vorm in staan, nagekeken op de luchtfoto van 2026.

De contouren van de schuurtjes en aanbouwen komen uit de BAG (Kadaster, vrij te gebruiken); een vergunning zonder gebouw doet niet
mee. Wat met de hand van de foto is afgemeten staat eronder. Hoogten zijn schattingen. Alles in lokale centimeters.
Wat weg is, zwembaden en lege plekken staan in anders.py.
"""

import math

import numpy as np
import shapely
from shapely.geometry import Point, Polygon

# bouwjaar, hoogte, contour
PLAT = (
    (
        2024,
        250,
        ((-24855, -37829), (-24608, -37914), (-24486, -37558), (-24244, -37643), (-24163, -37416), (-24648, -37245)),
    ),
    (2023, 250, ((-101755, -2264), (-101391, -2384), (-101292, -2083), (-101656, -1963))),
    (2023, 250, ((-86797, -18121), (-86492, -18234), (-86364, -17940), (-86678, -17818))),
    (2023, 250, ((43618, -6346), (43931, -6449), (44027, -6156), (43715, -6053))),
    (2023, 250, ((-68241, -66950), (-67995, -67178), (-67909, -67086), (-67949, -66635))),
    (2023, 250, ((-67217, -66293), (-66973, -66521), (-66784, -66317), (-67028, -66090))),
    (2023, 220, ((-49342, -78091), (-49151, -78239), (-48952, -77982), (-49143, -77834))),
    (2023, 220, ((-97025, -17251), (-96689, -17364), (-96619, -17157), (-96955, -17044))),
    (2023, 220, ((-87706, -20340), (-87376, -20461), (-87301, -20255), (-87630, -20134))),
    (2026, 220, ((-47528, -21669), (-47250, -21759), (-47169, -21513), (-47447, -21423))),
    (2025, 220, ((29752, -59637), (30016, -59720), (30095, -59467), (29831, -59384))),
    (2023, 220, ((-74262, -79303), (-74022, -79388), (-73935, -79141), (-74175, -79056))),
    (2023, 220, ((-74450, 6095), (-74160, 5984), (-74084, 6183), (-74374, 6293))),
    (2022, 220, ((-98624, -10306), (-98342, -10421), (-98267, -10235), (-98547, -10121))),
    (2022, 220, ((-99714, -9861), (-99436, -9973), (-99360, -9788), (-99638, -9674))),
    (2022, 220, ((-99436, -9973), (-99159, -10086), (-99083, -9900), (-99360, -9788))),
    (2022, 220, ((-97798, -10642), (-97520, -10757), (-97444, -10572), (-97722, -10458))),
    (2022, 220, ((-98342, -10421), (-98068, -10533), (-97992, -10348), (-98267, -10235))),
    (2024, 220, ((-38310, -19885), (-38159, -19937), (-38068, -19672), (-38220, -19621))),
    (
        2015,
        300,
        (
            (-46550, -85076),
            (-46192, -85323),
            (-46074, -85058),
            (-46019, -85053),
            (-45891, -85108),
            (-45654, -84504),
            (-45314, -84622),
            (-45346, -84716),
            (-45292, -84734),
            (-45442, -85172),
            (-45499, -85153),
            (-45674, -85666),
            (-45762, -85637),
            (-45773, -85671),
            (-46650, -85371),
        ),
    ),
    (2015, 300, ((-15178, -29571), (-16030, -29294), (-15925, -28993), (-14869, -29355), (-14980, -29679))),
    (2015, 300, ((-17672, -24041), (-17542, -23678), (-17228, -23785), (-17373, -24150))),
    (2020, 290, ((-47665, -76723), (-47208, -76190), (-46828, -76480), (-47285, -77013))),  # witte aanbouw, met de hand
)
# bouwjaar, goot, nok, vier hoeken; de nok loopt evenwijdig aan de eerste rand
ZADEL = (
    (2026, 240, 430, ((-122923, 23023), (-123113, 22507), (-122230, 22173), (-122030, 22657))),
    (2023, 330, 790, ((-27123, 2978), (-26309, 2692), (-25848, 3865), (-26662, 4151))),
)
# een huis met een laag deel eraan: de contour waar het zadeldak uit gaat
LAAG = (
    (
        2023,
        300,
        ((-27123, 2978), (-26309, 2692), (-26190, 3022), (-26087, 2985), (-25901, 3499), (-25744, 3443), (-25484, 4160))
        + (
            (-26525, 4535),
            (-26661, 4153),
            (-26703, 4168),
            (-26855, 3737),
            (-26914, 3758),
            (-27018, 3458),
            (-26962, 3438),
        ),
    ),
)
# bouwjaar, goot, punt, midden, hoeken, soort: een mestsilo met een tentdak en een hooiberg
KEGEL = (
    (
        2005,
        360,
        480,
        (1150, 11740),
        [(1150 + 695 * math.cos(i * math.pi / 10), 11740 + 695 * math.sin(i * math.pi / 10)) for i in range(20)],
        "tank",
    ),
    (
        1950,
        380,
        600,
        (-133650, -1530),
        ((-133893, -1163), (-134037, -1530), (-133803, -1897), (-133380, -1847), (-133220, -1440), (-133460, -1097)),
        "schuur",
    ),
)
# deze zijn plat, al zou gebouw.py er om hun breedte een zadeldak op zetten
PLATDAK = ((-1126, -225), (46, 66), (-1118, -511), (-624, -416), (436, -58))
SOORT = {f"nagekeken-kegel-{i}": k[5] for i, k in enumerate(KEGEL)} | {"nagekeken-zadel-0": "schuur"}


# silo's die er wel in staan, maar met een dak in losse stukken: pand en hoogte van de rand in meters
TENTDAK = {"659534": 3.4, "659467": 4.7}


def tentdak(voet, rand):
    """een rond licht tentdak in meters: elk vlak loopt van de rand naar het midden"""
    r = np.array(shapely.geometry.polygon.orient(voet.simplify(0.12)).exterior.coords)[:, :2]
    top = (*voet.centroid.coords[0], rand + 1.2)
    return [[np.array([(*a, rand), (*b, rand), top])] for a, b in zip(r[:-1], r[1:])]


def _plat(g, h):
    """dakvlak van een plat gebouw, zonder gaten"""
    return [[v for x, y in shapely.geometry.polygon.orient(g).exterior.coords[:-1] for v in (x, y, h)]]


def _in(p):
    return Polygon([(x / 100, y / 100) for x, y in p])


def aanvulling(panden, weg):
    """zoals open_data.json ze levert; weg = de plekken van gesloopte panden, waar iets nieuws mag staan"""
    staat = [p.fp for p in panden if not any(p.fp.distance(Point(q)) < 1.5 for q in weg)]
    boom = shapely.STRtree(staat)
    uit = []

    def vrij(g):
        k = boom.query(g, predicate="intersects")
        return g.difference(shapely.union_all([staat[i].buffer(0.02) for i in k])) if len(k) else g

    def erbij(naam, jaar, dak, g, vlakken):
        uit.append((naam, jaar, dak, 0, g.area, vlakken))

    for i, (jaar, goot, nok, p) in enumerate(ZADEL):
        a, b, c, d = p
        if vrij(_in(p)).area < 0.9 * _in(p).area:
            continue  # een nieuwe opname heeft het gebouw zelf
        m, n = [((q[0] + r[0]) / 2, (q[1] + r[1]) / 2, nok) for q, r in ((a, b), (c, d))]
        vlak = lambda *q: [[v for s in q for v in s]]
        punten = [(*q, goot) for q in p]
        # de korte randen zijn de kopgevels
        erbij(
            f"nagekeken-zadel-{i}",
            jaar,
            "slanted",
            _in(p),
            [vlak(punten[1], punten[2], n, m), vlak(punten[3], punten[0], m, n)],
        )
    kap = shapely.union_all([_in(p).buffer(0.02) for *_, p in ZADEL])
    for naam, lijst in (("plat", PLAT), ("laag", LAAG)):
        for i, (jaar, h, p) in enumerate(lijst):
            g = vrij(_in(p).difference(kap)).buffer(-0.3, join_style=2).buffer(0.3, join_style=2)
            delen = [q for q in getattr(g, "geoms", [g]) if q.area > 0.5 * min(_in(p).area, 8)]
            for j, q in enumerate(delen):
                cm = Polygon([(round(x * 100), round(y * 100)) for x, y in q.exterior.coords])
                erbij(f"nagekeken-{naam}-{i}-{j}", jaar, "horizontal", q, [_plat(cm, h)])
    for i, (jaar, goot, punt, (x, y), hoeken, _) in enumerate(KEGEL):
        g = _in(hoeken)
        if vrij(g).area < 0.9 * g.area:
            continue
        r = list(shapely.geometry.polygon.orient(Polygon(hoeken)).exterior.coords)
        erbij(
            f"nagekeken-kegel-{i}",
            jaar,
            "slanted",
            g,
            [[[*a, goot, *b, goot, x, y, punt]] for a, b in zip(r[:-1], r[1:])],
        )
    return uit
