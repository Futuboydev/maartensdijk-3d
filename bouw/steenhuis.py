"""Het stenen huis tegenover het Maertensplein: ronde erker aan de straat, schuin dak en opzij een lage aanbouw met carport.

De gevel aan de kant van de carport is van een foto vanaf de straat. De plek van de erker en de vorm van het dak staan in de open
kaarten. De indeling van de ramen aan de tuinkant is een aanname, die is vanaf de straat niet te zien.
"""

from recept import *

CREME = V("creme")
PANEEL = VF(0.24, 0.38, 0.45)


def erker(g, koz):
    """een van de tien smalle vlakken van de ronde erker: steen tot de vensterbank, daarboven glas"""
    kist(g, 0, g.L, 0.62, 0.70, 0.07, "verf", koz, 0, "tnb")
    raam(g, "een", 0.01, 0.70, g.L - 0.02, 1.85, koz, None)


def carportkant(h, koz):
    """zijgevel boven de carport: dicht metselwerk met een hoog smal vlak van lichtblauwe panelen tussen witte stijlen"""
    z0, z1 = 3.1, h.t - 0.2
    h.kist(4.3, 1.34, z0, z1, 0.03, "verf", koz)
    for i in range(3):
        h.kist(4.37 + i * 0.42, 0.34, z0 + 0.07, z1 - 0.07, 0.036, "verf", PANEEL, 0.03, "n")


def achterin(h, o, koz):
    """de achterwand van de carport: de voordeur en daarnaast de garagedeur"""
    h.deur("deurglas", 0.25, 0.95, o["dk"], kader=koz)
    h.raam("garage_wit", 1.4, 0.06, 1.5, 2.2, CREME, None)


def gevels(p):
    o, koz = p.o, p.st.koz
    d = np.array(p.front)
    for g in p.D:
        if g.zmax < 1.9 or g.L < 0.3:
            continue
        h = van_links(H(g, p))
        voor = g.n @ d
        if g.L < 0.6 and h.t < 4 and voor > 0.2:
            erker(g, koz)
        elif g.L > 8 and h.t > 5:  # de kant van de tuin
            for x in (1.2, 5.2):
                h.raam("een2", x, 0.8, 2.3, 1.5, koz)
                h.raam("slaap", x + 0.3, 3.5, 1.7, 1.3, koz)
        elif 5 < g.L < 6.2 and h.t > 5:
            carportkant(h, koz)
        elif voor > 0.75 and 2.8 < g.L < 3.2:
            achterin(h, o, koz)
        elif g.L > 9:  # de aanbouw, langs de oprit van de buren
            h.raam("strook", 2.2, 1.75, 1.2, 0.5, koz)
            h.raam("strook", 5.8, 1.75, 1.2, 0.5, koz)
        elif g.L > 6:  # de aanbouw aan de tuin
            h.raam("pui3", 1.4, 0.1, 3.2, 2.25, koz)
        elif voor < -0.75 and 3 < g.L < 3.5:
            h.raam("een2", 0.6, 0.8, 2.0, 1.45, koz)
