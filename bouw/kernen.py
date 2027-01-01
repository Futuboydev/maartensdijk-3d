"""Westbroek, Groenekan en Hollandsche Rading bouwen: huizen en land, naar public/data/kern.

python bouw/kernen.py                 alles (ongeveer vijf minuten)
python bouw/kernen.py huizen          alleen de huizen, met de bouwers van Maartensdijk (huis.py en wat daaronder zit)
python bouw/kernen.py land            alleen het land: grond, sloten, wegen, bomen, borden en de kaart, zie kernland.py
python bouw/kernen.py plaats          haalt de eenvoudige huizen van Hollandsche Rading uit buiten.bin en noord.bin
Achter huizen mag een dorp staan: westbroek, groenekan of rading.

De open data staat in bronnen/kernen.json.gz (kernbron.py), de luchtfoto in werk/kernen (kernfoto.py). Wat er langs de weg
te zien was, staat in tabel_kernen.py.
"""

import gzip
import json
import os
import re
import shutil
import struct
import subprocess
import sys

import numpy as np
from paden import BOUW, SITE, WERK

UIT = os.path.join(SITE, "kern")
DEEL = 6  # zoveel blokken van 80 m breed is een bestand


def huizen(dorpen):
    lijst = os.path.join(UIT, "huizen.json")
    J = json.load(open(lijst)) if os.path.exists(lijst) else {}
    for dorp in dorpen:
        werk = os.path.join(WERK, dorp + "_dorp")
        shutil.rmtree(werk, ignore_errors=True)
        r = subprocess.run(
            [sys.executable, os.path.join(BOUW, "huis.py")],
            env=dict(os.environ, KERN=dorp, PYTHONUTF8="1"),
            capture_output=True,
            text=True,
            encoding="utf-8",
        )
        print(dorp, *r.stdout.splitlines()[-9:], sep="\n   ")
        if r.returncode:
            sys.exit(r.stderr[-4000:])
        J = {k: v for k, v in J.items() if not k.startswith(dorp)}
        per = {}
        for q in json.load(open(os.path.join(werk, "blokken.json"))):
            i, j = map(int, re.match(r"b(\d\d)(\d\d)", q[0]).groups())
            per.setdefault(f"{dorp}_{i // DEEL}_{j // DEEL}", []).append(q)
        for f in os.listdir(UIT):
            if f.startswith(dorp) and f.endswith(".bin"):
                os.remove(os.path.join(UIT, f))
        for naam, l in sorted(per.items()):
            buf, J[naam] = b"", []
            for bestand, x, y, _, _, _, n, ng in l:
                with open(os.path.join(werk, bestand), "rb") as f:
                    buf += f.read()
                J[naam].append([len(buf) - n, n, ng, round(x), round(y)])
            with open(os.path.join(UIT, naam + ".bin"), "wb") as f:
                f.write(buf)
    with open(lijst, "w") as f:
        json.dump(J, f, separators=(",", ":"))
    print("bestanden", len(J), "samen", sum(q[1] for l in J.values() for q in l) // 1000, "kB")


def plaats():
    """Hollandsche Rading had al eenvoudige huizen, in het land rond Maartensdijk. Die gaan eruit, anders steken ze door de nieuwe heen

    Van elk driehoekje in buiten.bin en noord.bin wordt gekeken of het midden op een van de panden van kernbron.py ligt. Heggen
    en hekken blijven staan. Een tweede keer verandert er niets meer."""
    import kernbron

    leeg(kernbron.rading_huizen(), (("buiten.bin", -2324, 1770), ("noord.bin", -1250, 5826)))


def leeg(v, bestanden):
    """haalt de huizen op de vlakken v weg; bestanden = naam, westrand en noordrand"""
    import shapely
    from buiten import HEG
    from buitendingen import GAAS, LANDHEK, RASTER

    for naam, west, noord in bestanden:
        with open(os.path.join(SITE, naam), "rb") as f:
            b = gzip.decompress(f.read())
        (n,) = struct.unpack_from("<I", b)
        kop = np.frombuffer(b, "<u4", n * 4, 4).reshape(n, 4)
        o = 4 + n * 16
        eind = o + int(kop[:, 2].sum()) * 24
        hoog = b[eind : len(b) - int(kop[:, 3].sum()) * 2]
        i = eind + len(hoog)
        delen, weg = [], 0
        for a, c, nv, ni in kop.tolist():
            P = np.frombuffer(b, np.uint8, nv * 24, o).reshape(nv, 24)
            I = np.frombuffer(b, "<u2", ni, i).reshape(-1, 3)
            o, i = o + nv * 24, i + ni * 2
            q = P[:, :8].copy().view("<i2")
            x, y = west + 2048 + q[:, 0] / 15.9, noord - 2048 - q[:, 2] / 15.9
            m = shapely.contains_xy(v, x[I].mean(1), y[I].mean(1)) & ~np.isin(
                q[I[:, 0], 3], (HEG, RASTER, GAAS, LANDHEK)
            )
            weg += int(m.sum())
            I = I[~m]
            if len(I):
                u, nr = np.unique(I, return_inverse=True)
                delen.append((a, c, P[u].tobytes(), nr.reshape(-1).astype("<u2").tobytes()))
        kop = np.array([(a, c, len(p) // 24, len(j) // 2) for a, c, p, j in delen], "<u4")
        data = struct.pack("<I", len(delen)) + kop.tobytes() + b"".join(d[2] for d in delen) + hoog
        with open(os.path.join(SITE, naam), "wb") as f:
            f.write(gzip.compress(data + b"".join(d[3] for d in delen), 9, mtime=0))
        print(naam, "driehoeken eruit", weg)


if __name__ == "__main__":
    os.makedirs(UIT, exist_ok=True)
    wat = sys.argv[1] if len(sys.argv) > 1 else "alles"
    if wat in ("alles", "huizen"):
        huizen(sys.argv[2:] or ["westbroek", "groenekan", "rading"])
    if wat in ("alles", "land"):
        import kernland

        kernland.maak()
    if wat in ("alles", "plaats"):
        plaats()
