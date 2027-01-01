"""Alle straatnaamborden en komborden op een plaat, namen.webp.

De volgorde is die van de nummers in de bestanden met borden: eerst het dorp, dan buiten.py, noord.py en wegwijzers.py, en als
laatste kernland.py. model.py roept teken() aan. Komen er alleen namen bij, dan is dit genoeg:

python bouw/naamborden.py              schrijft namen.webp en het aantal in model.json, de rest van de modellen blijft staan
"""

import json
import math
import os

import cairocffi as cairo
import cv2
import numpy as np
from paden import SITE, WERK

LIJSTEN = ("buiten_ding", "noord_ding", "wijzers", "kern/ding")  # eerst buiten.py, noord.py, wegwijzers.py en kernen.py
K = 8  # naast elkaar
B, H = 512, 128
BILT = 2048  # het eerste nummer van de namen in Bilthoven en De Bilt
LETTER = "Inter"  # sudo apt install fonts-inter; zonder krijg je een andere schreefloze letter


def teksten():
    with open(f"{SITE}/dorp.json", encoding="utf-8") as f:
        nm = json.load(f)["namen"]
    for n in LIJSTEN:
        if os.path.exists(f"{SITE}/{n}.json"):
            with open(f"{SITE}/{n}.json", encoding="utf-8") as f:
                nm += json.load(f)["namen"]
    return nm


def teken(nm=None, K=K, naam="namen"):
    """maakt werk/namen.png; geeft hoeveel borden er naast en onder elkaar staan"""
    nm = teksten() if nm is None else nm
    rijen = math.ceil(len(nm) / K)
    sf = cairo.ImageSurface(cairo.FORMAT_RGB24, B * K, H * rijen)
    c = cairo.Context(sf)
    c.set_source_rgb(0.02, 0.16, 0.50)
    c.paint()
    for i, tk in enumerate(nm):
        n = tk.lstrip("/~")
        c.identity_matrix()
        c.translate((i % K) * B, (i // K) * H)
        if tk[0] == "~":  # voor fietsers
            c.set_source_rgb(0.86, 0.86, 0.84)
            c.rectangle(0, 0, B, H)
            c.fill()
            c.set_source_rgb(0.66, 0.03, 0.04)
        else:
            c.set_source_rgb(1, 1, 1)
        c.set_line_width(5)
        c.rectangle(8, 8, B - 16, H - 16)
        c.stroke()
        s = 62
        while True:
            c.select_font_face(LETTER, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
            c.set_font_size(s)
            e = c.text_extents(n)
            if e[2] < B - 56:
                break
            s -= 2
        c.move_to((B - e[2]) / 2 - e[0], H / 2 - e[3] / 2 - e[1])
        c.show_text(n)
        if tk[0] == "/":  # einde van de bebouwde kom
            c.set_source_rgb(0.80, 0.05, 0.06)
            c.set_line_width(13)
            c.move_to(14, H - 14)
            c.line_to(B - 14, 14)
            c.stroke()
    sf.write_to_png(f"{WERK}/{naam}.png")
    print("\nnaamborden", len(nm), B * K, H * rijen)
    return K, rijen


def schrijf():
    """namen.webp voor de site, op halve grootte"""
    im = cv2.imread(WERK + "/namen.png")
    im = cv2.resize(im, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    cv2.imwrite(SITE + "/namen.webp", im, [cv2.IMWRITE_WEBP_QUALITY, 88])
    bilt()


def bilt():
    """bilt/namen.webp: de gewone plaat met eronder de straten van Bilthoven en De Bilt uit erven.json. Die is te groot voor wie er
    niet komt, dus src/erven.js ruilt hem pas om als je in de buurt bent. De nummers daar beginnen bij BILT"""
    with open(SITE + "/erven.json", encoding="utf-8") as f:
        nieuw = json.load(f).get("namen")
    if not nieuw:
        return
    breed, h, b = 2 * K, H // 2, B // 2
    teken(nieuw, breed, "biltnamen")
    im = cv2.resize(cv2.imread(WERK + "/biltnamen.png"), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    # de gewone borden houden hun nummer, maar staan hier met twee keer zoveel naast elkaar
    oud = cv2.imread(SITE + "/namen.webp")
    if oud.shape[0] // h % 2:
        oud = np.concatenate([oud, np.zeros_like(oud[:h])])
    oud = np.concatenate([oud.reshape(-1, 2, h, K * b, 3)[:, n] for n in (0, 1)], 2).reshape(-1, breed * b, 3)
    heel = np.concatenate([oud, im])
    assert heel.shape[0] <= 4096
    cv2.imwrite(SITE + "/bilt/namen.webp", heel, [cv2.IMWRITE_WEBP_QUALITY, 80])
    print("bilt/namen.webp", heel.shape, os.path.getsize(SITE + "/bilt/namen.webp") // 1000, "kB")


if __name__ == "__main__":
    maat = teken()
    schrijf()
    with open(SITE + "/model.json", encoding="utf-8") as f:
        M = json.load(f)
    M["namen"] = list(maat)
    with open(SITE + "/model.json", "w", encoding="utf-8") as f:
        json.dump(M, f, separators=(",", ":"))
