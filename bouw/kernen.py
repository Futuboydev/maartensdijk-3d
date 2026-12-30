"""Westbroek, Groenekan en Hollandsche Rading bouwen: huizen en land, naar public/data/kern.

python bouw/kernen.py                 alles (ongeveer vijf minuten)
python bouw/kernen.py huizen          alleen de huizen, met de bouwers van Maartensdijk (huis.py en wat daaronder zit)
python bouw/kernen.py land            alleen het land: grond, sloten, wegen, bomen, borden en de kaart, zie kernland.py
Achter huizen mag een dorp staan: westbroek, groenekan of rading.

De open data staat in bronnen/kernen.json.gz (kernbron.py), de luchtfoto in werk/kernen (kernfoto.py). Wat er langs de weg
te zien was, staat in tabel_kernen.py.
"""

import json
import os
import re
import shutil
import subprocess
import sys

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


if __name__ == "__main__":
    os.makedirs(UIT, exist_ok=True)
    wat = sys.argv[1] if len(sys.argv) > 1 else "alles"
    if wat in ("alles", "huizen"):
        huizen(sys.argv[2:] or ["westbroek", "groenekan", "rading"])
    if wat in ("alles", "land"):
        import kernland

        kernland.maak()
