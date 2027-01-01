"""Haalt het eenvoudige huisje op de plek van het tankstation uit buiten.bin; het echte station tekent src/tankbuiten.js.

python bouw/tankstation.py      een tweede keer verandert er niets meer

De omtrek komt uit de BAG (Kadaster), via https://service.pdok.nl/lv/bag/wfs/v2_0. x en noord zijn in meters van het spel.
"""

import shapely
from kernen import leeg

PAND = (
    (-1836.1, -1185.7),
    (-1840.9, -1187.9),
    (-1836.5, -1197.5),
    (-1831.7, -1195.3),
    (-1834.6, -1188.9),
    (-1833.5, -1188.4),
    (-1833.3, -1188.7),
    (-1828.3, -1186.4),
    (-1826.2, -1180.5),
    (-1833.4, -1177.8),
    (-1835.6, -1183.8),
    (-1834.8, -1185.4),
)

if __name__ == "__main__":
    leeg(shapely.Polygon(PAND).buffer(0.9), (("buiten.bin", -2324, 1770),))
