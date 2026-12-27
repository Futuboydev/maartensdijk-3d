"""Wat er op de erven aan de zuidrand van het dorp ligt en op de kaart niet staat: een vijver in het zand, een paardenbak en een
ronde longeerbak. Afgemeten op de open luchtfoto van PDOK. Gras en planten eromheen leest erffoto.py.
"""

import math

import cv2
import numpy as np
import shapely
from shapely.geometry import Point, Polygon

# decimeters naar het oosten en naar het zuiden vanaf de hoek, zoals op een uitsnede van de foto met tien punten per meter
HOEK = (-800.0, -930.0)
plek = lambda P: Polygon([(HOEK[0] + x / 10, HOEK[1] - y / 10) for x, y in P])
# fmt: off
VIJVER = plek([(345, 195), (365, 205), (362, 250), (345, 310), (328, 360), (322, 400), (300, 430), (275, 437), (258, 420),
               (262, 385), (290, 320), (300, 260), (318, 210)])
OEVER = plek([(330, 115), (385, 113), (415, 160), (420, 220), (470, 235), (490, 180), (520, 100), (550, 30), (578, 30), (545, 110),
              (520, 210), (490, 260), (455, 300), (440, 400), (430, 470), (410, 540), (395, 610), (360, 700), (355, 770), (312, 770),
              (322, 700), (340, 620), (370, 550), (385, 500), (350, 480), (300, 492), (240, 470), (215, 420), (215, 340), (240, 270),
              (255, 205), (290, 150)])
PAARDENBAK = plek([(700, 285), (745, 285), (825, 350), (828, 400), (690, 760), (520, 745), (560, 640), (640, 520), (672, 400), (690, 320)])
# fmt: on
TERREIN = plek(
    [(60, 0), (900, 0), (900, 240), (840, 330), (840, 420), (700, 800), (340, 860), (-130, 700)]
)  # beide erven
# links van het zandpad: ruig gras met kale plekken, op de foto lijkt dat op een border
WEI = plek([(60, 0), (555, 0), (345, 850), (-130, 700)])
MIDDEN, STRAAL = (-718.2, -944.6), 8.2  # de longeerbak
INGANG = math.radians(118), math.radians(142)  # hier is de wand open
ZAND = (1.12, 1.04, 0.86)  # zoals zand uit de kaart in grond.py


def ruw(g):
    """zand gaat niet in een rechte lijn over in gras"""
    r = np.random.default_rng(5)
    P = np.array(shapely.segmentize(g.buffer(1.5).buffer(-1.5), 1.5).exterior.coords)[:-1]
    return Polygon(P + r.uniform(-0.45, 0.45, P.shape)).buffer(0.5).buffer(-0.5)


BAKKEN = [ruw(OEVER).difference(VIJVER), ruw(PAARDENBAK), Point(MIDDEN).buffer(STRAAL, 12)]


def verf(ERF, T):
    """haalt de vijver en het zand uit de erven en legt het zand neer. Het water tekent buiten.py: dit ligt net buiten het dorp"""
    for i, e in enumerate(ERF):
        for g in BAKKEN:
            q = g.intersection(e)
            T.extend(("plein", d, "grind", ZAND, 0.02) for d in getattr(q, "geoms", [q]) if d.geom_type == "Polygon")
            ERF[i] = ERF[i].difference(g)
        ERF[i] = ERF[i].difference(VIJVER)


def _vul(K, g, x0, y0, stap, v):
    """een vlak op een kaart; stap = meter per punt naar het oosten en per rij omhoog"""
    P = np.array(g.exterior.coords)[:, :2]
    cv2.fillPoly(K, [np.round((P - (x0, y0)) / stap - 0.5).astype(np.int32)], v)


def teken(K, x0, y0, fijn):
    """over de kaart van erffoto.py: naast het zand liggen hier geen tegels, en op het zand groeit niets"""
    m = np.zeros(K.shape, np.uint8)
    _vul(m, TERREIN, x0, y0, (fijn, fijn), 1)
    K[(m > 0) & (K == 1)] = 2
    m[:] = 0
    _vul(m, WEI, x0, y0, (fijn, fijn), 1)
    K[(m > 0) & (K > 0)] = 2
    for g in BAKKEN + [VIJVER]:
        _vul(K, g.buffer(0.3), x0, y0, (fijn, fijn), 2)


def soort(m, west, noord, kaal, tegels, gras):
    """op het zand groeit ook geen gras van het land, zie wegsoort.py; een meter per punt, rij 0 is het noorden"""
    t = np.zeros(m.shape, np.uint8)
    _vul(t, TERREIN, west, noord, (1, -1), 1)
    m[(t > 0) & (m == tegels)] = gras
    for g in BAKKEN:
        _vul(m, g.buffer(0.5), west, noord, (1, -1), kaal)


def leg(G):
    """de houten wand om de longeerbak; G = de namen van tuin.py"""
    H = np.linspace(INGANG[1], INGANG[0] + 2 * math.pi, 23)
    P = [np.array(MIDDEN) + STRAAL * np.array([math.cos(h), math.sin(h)]) for h in H]
    for a, b in zip(P[:-1], P[1:]):
        G["schutting"](a, b, 1.35, (0.62, 0.48, 0.40), False)
