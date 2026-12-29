"""Open brongegevens voor de gemeente, in RD. Tussenbestanden blijven in werk/.

python bouw/gemeentebron.py   (alleen nodig bij opnieuw bouwen)
"""

import gzip
import json
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import shapely
from shapely.geometry import box, shape
from shapely.affinity import translate
from paden import WERK
from uitbreiden import RD, TOP, OX, OY, lees

MAP = Path(WERK, "gemeente")
MAAT = 2048
BRK = "https://api.pdok.nl/kadaster/brk-bestuurlijke-gebieden/ogc/v1/collections/gemeentegebied/items"
NWB = "https://api.pdok.nl/rws/nationaal-wegenbestand-wegen/ogc/v1/collections/wegvakken/items"
VELD = {
    "wegvakken": ("stt_naam", "bst_code", "wegbehsrt"),
    "gebouw_vlak": ("typegebouw", "hoogteklasse", "hoogte"),
    "wegdeel_vlak": ("verhardingstype", "typeweg", "hoofdverkeersgebruik"),
    "waterdeel_vlak": ("typewater",),
    "waterdeel_lijn": ("typewater", "breedteklasse"),
    "terrein_vlak": ("typelandgebruik",),
}
# De bestaande bouwvakken blijven voorrang houden. Het noordelijke vak is al in het spel.
BESTAAND = box(-2284, -2286, 1732, 1730).union(box(-1210, 1730, 2806, 5786))


def grens():
    return translate(shape(json.loads((MAP / "grens.json").read_text())), -OX, -OY)


def vakken():
    land = gebied()
    for j in range(-2, 5):
        for i in range(-4, 2):
            x, y = i * MAAT, -j * MAAT
            if land.intersection(box(x, y - MAAT, x + MAAT, y)).area > 0:
                yield x, y


def pad(x, y, l):
    return MAP / f"{x}_{y}_{l}.json.gz"


def bron(x, y, l):
    return json.loads(gzip.decompress(pad(x, y, l).read_bytes()))


def haal(q):
    x, y, l = q
    f = pad(x, y, l)
    if f.exists():
        return
    url = NWB if l == "wegvakken" else TOP + l + "/items"
    # Ruimte voor doorlopende oevers en straten op de naad.
    a, b = x + OX, y + OY
    u = (
        url
        + "?"
        + urllib.parse.urlencode(
            {"f": "json", "limit": 1000, "crs": RD, "bbox-crs": RD, "bbox": f"{a-25},{b-MAAT-25},{a+MAAT+25},{b+25}"}
        )
    )
    for poging in range(4):
        try:
            uit = {}
            for t in lees(u):
                p = t["properties"]
                if p.get("status") not in (None, "in gebruik", "bestaand") or (p.get("hoogteniveau") or 0) < 0:
                    continue
                uit[str(t["id"])] = [[p.get(k) for k in VELD[l]], t["geometry"]]
            f.write_bytes(gzip.compress(json.dumps([uit[k] for k in sorted(uit)]).encode(), 2, mtime=0))
            print(q, len(uit), flush=True)
            return
        except Exception as e:
            print("Poging", poging, q, e, flush=True)
            if poging == 3:
                raise
            time.sleep(2**poging)


def zomer(vak):
    """Eén meter per pixel. Alleen voor de kleur van daken en de plaats van bomen."""
    from omgeving import haal as foto

    x, y = vak
    for poging in range(3):
        try:
            foto("Actueel_ortho25", MAAT, 1, (x, y, MAAT, 1), f"gemeente/{x}_{y}")
            print("foto", vak, flush=True)
            return
        except Exception as e:
            print(vak, e, flush=True)
            if poging == 2:
                raise
            time.sleep(2**poging)


BAG = "https://api.pdok.nl/kadaster/bag/ogc/v2/collections/woonplaats/items"
CENTRA = [(-267, -5400), (1527, -3214)]


def gebied():
    plaatsen = [
        translate(shape(json.loads((MAP / (n + ".json")).read_text())), -OX, -OY) for n in ("De Bilt", "Bilthoven")
    ]
    return shapely.union_all(plaatsen).intersection(grens()).difference(BESTAAND)


def winkelstraten():
    """De gedetailleerde dakvormen blijven beperkt tot de twee winkelstraten."""
    from uitbreiden import daken

    for x, y in CENTRA:
        pad = MAP / f"daken_{x}.gz"
        if pad.exists():
            continue
        a, b = x + OX, y + OY
        panden = [[jaar, opp, f] for _, jaar, _, _, opp, f in daken([a - 145, b - 145, a + 145, b + 145], set())]
        assert len(panden) > 50
        pad.write_bytes(gzip.compress(json.dumps(panden).encode(), mtime=0))
        print(x, len(panden), flush=True)


if __name__ == "__main__":
    MAP.mkdir(parents=True, exist_ok=True)
    (g,) = lees(BRK + "?" + urllib.parse.urlencode({"f": "json", "naam": "De Bilt", "crs": RD}))
    assert g["properties"]["identificatie"] == "GM0310"
    (MAP / "grens.json").write_text(json.dumps(g["geometry"]))
    for g in lees(
        BAG
        + "?"
        + urllib.parse.urlencode({"f": "json", "crs": RD, "bbox-crs": RD, "bbox": "140400,457800,143100,460500"})
    ):
        p = g["properties"]
        if p["bronhouder_identificatie"] == "0310" and p["woonplaats"] in ("De Bilt", "Bilthoven"):
            (MAP / (p["woonplaats"] + ".json")).write_text(json.dumps(g["geometry"]))
    print(list(vakken()), flush=True)
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(haal, [(x, y, l) for x, y in vakken() for l in VELD]))

        list(pool.map(zomer, vakken()))
    winkelstraten()
