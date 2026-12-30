"""Open data van Westbroek, Groenekan en Hollandsche Rading, uit bronnen/kernen.json.gz.

Opgehaald op 29 december 2026: gebouwen en daken uit 3D BAG (v20250903), kaartlagen uit BGT en TOP10NL, wegvakken uit het NWB
en de grenzen van gemeente en woonplaatsen uit BRK en BAG (allemaal PDOK, zie licenties.txt). Alles in hele centimeters
vanaf het nulpunt van het dorp, x = oost en y = noord. Er zitten geen nummers van panden of adressen in.

  pand     [bouwjaar, soort dak, oppervlak, dakvlakken]; een dakvlak is een lijst ringen van x, y, z achter elkaar
  kaart    per laag een lijst van [eigenschappen, soort vorm, vorm]; in LAGEN staat welke eigenschappen dat zijn
  grens    vlakken van de gemeente en de woonplaatsen
Lijnen en ringen bewaren het eerste punt en daarna steeds het verschil met het vorige.
"""

import functools
import gzip
import json
import os

import numpy as np
import shapely
from paden import BRON
from shapely.geometry import Polygon, box

NAAM = os.path.join(BRON, "kernen.json.gz")
VORM = ("Point", "LineString", "Polygon", "MultiLineString", "MultiPolygon", "MultiPoint")
LAGEN = {
    "top_wegdeel_vlak": "status, verharding, soort weg, hoogte",
    "top_waterdeel_vlak": "soort, breedte",
    "top_waterdeel_lijn": "soort, breedte",
    "top_inrichtingselement_lijn": "soort",
    "top_inrichtingselement_punt": "soort",
    "top_plaats_vlak": "naam, bebouwde kom",
    "top_gebouw_vlak": "soort, hoogte, naam",
    "bgt_wegdeel": "functie, voorkomen, materiaal, hoogte",
    "bgt_waterdeel": "soort, plus",
    "bgt_ondersteunendwaterdeel": "soort",
    "bgt_begroeidterreindeel": "voorkomen, plus",
    "bgt_onbegroeidterreindeel": "voorkomen, plus",
    "bgt_ondersteunendwegdeel": "functie, voorkomen, plus",
    "bgt_overbruggingsdeel": "soort, hoogte",
    "bgt_overigbouwwerk": "soort, plus",
    "bgt_scheiding_lijn": "soort, plus",
    "bgt_scheiding_vlak": "soort, plus",
    "bgt_paal": "soort",
    "bgt_bord": "soort",
    "bgt_vegetatieobject_punt": "soort",
    "bgt_vegetatieobject_lijn": "soort",
    "bgt_vegetatieobject_vlak": "soort",
    "bgt_straatmeubilair": "soort",
    "nwb": "naam, soort, rijrichting, kruispunt van, kruispunt naar",
}
# west, zuid, oost, noord van het vak waarin een dorp gebouwd wordt; kernen.py doet ze een voor een
KERNEN = {
    "westbroek": (-6420.0, -3400.0, -2324.0, 2800.0),
    "groenekan": (-4372.0, -5910.0, -276.0, -2326.0),
    "rading": (-2324.0, 1400.0, 200.0, 2800.0),
}
# hier tekent kernbouw.py zelf een gebouw: plek, straal in meters, en vanaf welke hoogte de vlakken van 3D BAG daarvoor weggaan
EIGEN = (
    (-4019.0, -751.0, 24.0, 0.0),  # de kerk van Westbroek
    (-4109.7, -1165.5, 8.0, 15.0),  # molen De Kraai, de schuren eromheen blijven staan
    (-4109.7, -1165.5, 5.2, 0.0),
    (-3010.2, -3505.6, 9.5, 10.0),  # molen Geesina
    (-3010.2, -3505.6, 5.0, 0.0),
    (-2246.3, -3916.3, 3.4, 0.0),  # de toren van de kerk van Groenekan
)
DORP = box(-2324, -2326, 1772, 1770)  # het land rond Maartensdijk, zie buiten.py
NOORD = box(-1250, 1730, 2846, 5826)  # het land tot Hilversum, zie noord.py


@functools.cache
def lees():
    with gzip.open(NAAM, "rt", encoding="utf-8") as f:
        return json.load(f)


def punten(l):
    """van verschillen terug naar punten, in cm"""
    return np.cumsum(np.reshape(l, (-1, 2)), 0)


def vorm(t, c):
    """(soort, coordinaten) zoals GeoJSON het schrijft, in cm"""
    if t == 0:
        return VORM[t], c
    if t == 1:
        return VORM[t], punten(c).tolist()
    if t in (2, 3):
        return VORM[t], [punten(r).tolist() for r in c]
    if t == 4:
        return VORM[t], [[punten(r).tolist() for r in p] for p in c]
    return VORM[t], np.reshape(c, (-1, 2)).tolist()


@functools.cache
def grenzen():
    ring = lambda r: punten(r) / 100
    return {
        k: shapely.make_valid(shapely.union_all([Polygon(ring(p[0]), [ring(r) for r in p[1:]]) for p in v]))
        for k, v in lees()["grens"].items()
    }


@functools.cache
def land():
    """waar dit land over gaat: de gemeente zonder De Bilt en Bilthoven (bilt.py) en zonder wat er al was"""
    G = grenzen()
    g = G["gemeente"].difference(shapely.union_all([G["De Bilt"], G["Bilthoven"]]))
    g = g.difference(DORP).difference(NOORD)
    # de grenzen van gemeente en woonplaats liggen niet precies op elkaar: losse snippers tellen niet mee
    return shapely.union_all([p for p in shapely.get_parts(g) if p.area > 50000])


@functools.cache
def rading():
    """Hollandsche Rading zelf ligt in het oude land: daar vervangt kernen.py alleen de huizen"""
    return grenzen()["Hollandsche Rading"].intersection(box(*KERNEN["rading"]))


@functools.cache
def rading_huizen():
    """de vlakken van alle huizen van Hollandsche Rading, een meter ruimer vanwege de dakrand"""
    V = [Polygon(np.reshape(f[0], (-1, 3))[:, :2] / 100) for p in dorp("rading")["pand"] for f in p[5]]
    v = shapely.union_all([shapely.make_valid(q) for q in V]).buffer(1.1)
    shapely.prepare(v)
    return v


def midden(F):
    return np.concatenate([np.reshape(r, (-1, 3)) for f in F for r in f]).mean(0)[:2] / 100


def kern(x, y):
    """bij welk dorp een plek hoort"""
    if rading().contains(shapely.Point(x, y)) or x > -2324 and y > 1400:
        return "rading"
    return "westbroek" if x < -2324 and (y > -2326 or x < -4372) else "groenekan"


@functools.cache
def gebouwen():
    """waar volgens TOP10NL een gebouw staat"""
    L = [vorm(f[-2], f[-1]) for f in lees()["kaart"]["top_gebouw_vlak"]]
    V = [Polygon(np.array(p[0]) / 100) for t, c in L for p in ([c] if t == "Polygon" else c)]
    return shapely.union_all([shapely.make_valid(v) for v in V])


def staat_er(vlak):
    """kent TOP10NL hier een gebouw"""
    return vlak.intersection(gebouwen()).area > 0.3 * vlak.area


def omtrekken(soort):
    """omtrekken in meters van een soort gebouw in TOP10NL"""
    for f in lees()["kaart"]["top_gebouw_vlak"]:
        if f[0] == soort:
            t, c = vorm(f[-2], f[-1])
            for r in [c] if t == "Polygon" else c:
                yield shapely.geometry.polygon.orient(Polygon(np.array(r[0]) / 100).simplify(0.4))


def eigen(f):
    """dakvlak f maakt plaats voor een gebouw uit kernbouw.py"""
    p = np.reshape(f[0], (-1, 3)) / 100
    x, y = p[:, :2].mean(0)
    return any(np.hypot(x - a, y - b) < r and p[:, 2].max() > z for a, b, r, z in EIGEN)


@functools.cache
def eigen_plek():
    """waar kernbouw.py zelf iets neerzet"""
    L = [shapely.Point(a, b).buffer(r) for a, b, r, z in EIGEN if not z]
    return shapely.union_all(L + [*omtrekken("fort"), *omtrekken("bunker")])


def raakt(vak, l):
    a = np.array(l, float) / 100
    return vak.intersects(box(*a.min(0), *(a.max(0) + 0.01)))


def dorp(naam):
    """de open data van een dorp in de indeling van open_data.json.gz, zodat de bouwers van Maartensdijk ermee overweg kunnen"""
    Q = lees()
    vak = box(*KERNEN[naam]).buffer(60)
    lagen = {}
    for laag, L in Q["kaart"].items():
        uit = []
        for f in L:
            t, c = vorm(f[-2], f[-1]) if laag != "nwb" else vorm(1, f[-1])
            q = c if t == "Point" else c[0] if t in ("LineString", "MultiPoint") else c[0][0]
            q = q if t != "MultiPolygon" else c[0][0][0]
            if vak.contains(shapely.Point(q[0] / 100, q[1] / 100)):
                uit.append([f[:-2] if laag != "nwb" else f[:-1], t, c])
        lagen[laag] = uit
    pand = []
    for i, (jaar, dak, opp, F) in enumerate(Q["pand"]):
        if kern(*midden(F)) == naam:
            F = [f for f in F if not eigen(f)]
            if F:
                pand.append(["k%05d" % i, jaar, dak, 0, opp, F])
    bgt = {k[4:]: v for k, v in lagen.items() if k.startswith("bgt_")}
    top = {k[4:]: v for k, v in lagen.items() if k.startswith("top_")}
    # de oude bouwers willen bij een gebouw ook het nummer weten; dat is er niet
    top["gebouw_vlak"] = [
        [[q[0][0], q[0][2], None, None], t, c] for q, t, c in ((f, f[1], f[2]) for f in top["gebouw_vlak"])
    ]
    top.setdefault("functioneel_gebied_vlak", [])
    nwb = [[[f[0], None, f[1]], t, c] for f, t, c in lagen["nwb"]]
    if naam == "rading":  # de straten daar horen bij het oude land
        for bron in ("buiten", "noord"):
            with gzip.open(os.path.join(BRON, bron + ".json.gz"), "rt", encoding="utf-8") as f:
                oud = json.load(f)
            nwb += [
                [[q[0], None, q[1]], "LineString", q[5]] for q in oud["net"] if q[1] != "snelweg" and raakt(vak, q[5])
            ]
            rijbaan = ["rijbaan lokale weg", "gesloten verharding", None, 0]
            for t, c, *_ in oud["weg"]:
                if raakt(vak, c[0] if t == "Polygon" else c[0][0]):
                    bgt["wegdeel"].append([rijbaan, t, c])
    return dict(pand=pand, bgt=bgt, top=top, nwb=nwb)
