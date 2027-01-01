"""Strijkt de randen van wegen en sloten buiten het dorp glad.

python bouw/wegrand.py          leest public/data/buiten_vlak.webp en schrijft hem gladder terug; een keer is genoeg

De kaart zegt per meter hoe ver de kant is. Die afstand is op een halve meter afgerond en daarna met verlies ingepakt, en daardoor
golfde elke rand. Hier krijgt elke plek het gemiddelde van een paar meter langs de weg: de kant wordt recht, en de breedte blijft
zoals hij was. Een kruising, oprit of doorsteek verandert niet. buiten.py doet dit zelf ook.
"""

import os

import cv2
import numpy as np

NAAM = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../public/data/buiten_vlak.webp")
LANG = 2.0  # zoveel meter telt langs de weg mee
ECHT = 0.06  # een halve meter
GOED = 95  # bij 82 golft de rand alweer door het inpakken


def strijk(v):
    """v = de kaart van 0 tot 1, een meter per beeldpunt"""
    v = v.astype(np.float32)
    zacht = cv2.GaussianBlur(v, (0, 0), 0.7)
    gx, gy = cv2.Sobel(zacht, cv2.CV_32F, 1, 0), cv2.Sobel(zacht, cv2.CV_32F, 0, 1)
    a, b, c = (cv2.GaussianBlur(q, (0, 0), 2.5) for q in (gx * gx, gx * gy, gy * gy))
    hoek = 0.5 * np.arctan2(2 * b, a - c) + np.pi / 2
    duidelijk = np.clip((np.sqrt((a - c) ** 2 + 4 * b * b) / (a + c + 1e-5) - 0.55) / 0.3, 0, 1)
    tx, ty = np.cos(hoek), np.sin(hoek)
    y, x = np.mgrid[0 : v.shape[0], 0 : v.shape[1]].astype(np.float32)
    som, deel = np.zeros_like(v), 0.0
    for t in range(-6, 7):
        k = float(np.exp(-t * t / 2 / LANG**2))
        som += k * cv2.remap(v, x + t * tx, y + t * ty, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        deel += k
    bij = (som / deel - v) * duidelijk
    # een golf is klein; wijkt het meer af, dan is het een oprit of een doorsteek en die blijft
    echt = cv2.GaussianBlur(cv2.dilate((np.abs(bij) > ECHT).astype(np.float32), np.ones((3, 3), np.uint8)), (0, 0), 1)
    return np.clip(v + bij * np.clip(1 - 1.5 * echt, 0, 1), 0, 1)


def schrijf(v, naam=NAAM):
    cv2.imwrite(naam, (strijk(v) * 255 + 0.5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, GOED])
    print("wegranden", os.path.getsize(naam) // 1000, "kB")


if __name__ == "__main__":
    schrijf(cv2.imread(NAAM)[..., 1] / 255)
