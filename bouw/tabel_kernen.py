"""Hoe de huizen in Westbroek, Groenekan en Hollandsche Rading eruitzien, zoals gezien langs de weg op 29 en 30 december 2026.

Bekeken in Google Street View, in woorden opgeschreven en hier zelf nagebouwd: er zit geen beeld van anderen in.
RIJEN     per straat en bouwjaar, zelfde opzet als REG in tabel_straten.py
LOSK      per los huis: (x, y) van het midden in meters vanaf het nulpunt van het dorp, met de opties uit tabel_dorpsweg.py.
          Er staan geen huisnummers of BAG-nummers in.
Extra opties die alleen hier gelden:
  linde, mast     zoveel leilinden voor de voorgevel; een vlaggenmast in de tuin, zie kerntuin.py
  onder, boven    steen of verf van de onderste en de bovenste laag als die verschillen: (materiaal, tint)
  banden          hoogtes van gekleurde banden in de gevel, in de kleur bandk
Wat niet in de lijsten staat krijgt een gevel die past bij het dorp en het bouwjaar, zie kernstijl.py.
"""

from los import *

# fmt: off
BR = ("steen_bruin", (0.60, 0.56, 0.54))    # bruin
GB = ("steen_bruin", (0.62, 0.70, 0.74))    # grijsbruin
PB = ("steen_oud", (1.02, 0.94, 1.04))      # paarsbruin
RZ = ("steen_licht", (0.66, 0.66, 0.70))    # rozebruin
GE = ("steen_geel", (0.98, 0.96, 0.90))     # geel
GY = ("steen_geel", (0.62, 0.60, 0.62))     # geelbruine ijsselsteen
OO = ("steen_rood", (1.24, 1.06, 0.96))     # oranjerood
GS = ("stuc", (0.80, 0.81, 0.82))           # lichtgrijs geschilderd
CR = ("stuc", (1.05, 1.00, 0.88))           # creme geschilderd
ZH = ("rabat", R("zwart"))                  # zwarte planken
GH = ("rabat", R("flesgroen"))              # groene planken
RH = ("rabat", RB(0.22, 0.022, 0.020))      # rode planken
ZG = ("pan_donker", (0.70, 0.72, 0.80))     # zwart geglazuurd
GR = ("pan_donker", (1.75, 1.75, 1.70))     # grijs
BG = ("pan_bruin", (1.05, 1.08, 1.12))      # grijsbruin
RG = ("pan_oranje", (0.62, 0.48, 0.60))     # rood geglazuurd
RT = ("riet", (1.35, 1.38, 1.45))
def BO(m, pan, **k):                        # boerderij met de brede voorgevel naar de weg
    o = dict(ro="roede", maat=(1.1, 1.5), nb=4, dp=None, luik=R("flesgroen"), nt=2, rt="roede", mt=(0.95, 1.2), dk="flesgroen", plint=A_, ph=0.35)
    o.update(k)
    return RV(m, pan, **o)
def tweetoon(h, o):
    g, L = h.g, h.L
    for zone, z0, z1 in (("onder", 0, 2.78), ("boven", 2.78, 99)):
        if o.get(zone):
            bekleed(g, 0, L, z0, z1, *o[zone], 0.012)
    for z in o.get("banden", ()):
        bekleed(g, 0, L, z, z + 0.13, *o.get("bandk", S1), 0.016)
F_twee = rijhuis(                           # rij of twee onder een kap: breed raam naast de deur, erboven een groot en een klein
    [("klein", 0.75, 3.86, 0.86, 0.70), ("slaap3", 2.95, 3.42, 2.3, 1.24)], [("een", 2.90, 0.70, 2.4, 1.55)],
    ("deurglas", 0.55, 0.95), ref=6.0, extra=tweetoon)
F_rijn = rijhuis(                           # rij van na 1980
    [("een", 0.60, 3.42, 1.1, 1.35), ("smalr", 3.10, 3.42, 1.9, 1.35)], [("een2", 2.55, 0.30, 2.6, 2.05)],
    ("deur70", 0.70, 0.95), ref=5.6, extra=tweetoon)
F_vak = rijhuis(                            # rij met gekleurde vakken tussen de ramen
    [("smalr", 2.45, 3.40, 2.3, 1.35), ("klein", 0.70, 3.70, 0.8, 0.95)], [("een2", 2.45, 0.35, 2.3, 1.95)],
    ("deur70", 0.75, 0.95), ref=5.4, extra=lambda h, o: (tweetoon(h, o), h.vlak(2.35, 2.5, 2.36, 3.40, "rabat", o["hout"], 0.03)))
VAAG = ("wit", "wit", "groen", "navy", "antraciet", "donkerrood", "bruin")

RIJEN = [
    # ---- Westbroek ----
    (("Prinses Christinastraat", "Westbroekse Binnenweg"), (1945, 1964), F_twee,
     dict(m=("steen_oud", (0.98, 0.96, 0.96)), pan=OR, koz=WIT, dk=("wit", "bruin", "wit", "antraciet"), per_huis=1, goot=WIT, kap=("rabat", ("antraciet", "wit", "antraciet")), kraam=("slaap", 2.2), schoor=1)),
    (("Van Alphenstraat",), (1965, 1979), f_wa,
     dict(m=GE, pan=DB, koz=WIT, dk=V("wit"), hout=("wit", "grijs", "wit", "lood"), per_huis=1, goot=WIT, kap=("rabat", R("wit")), schoor=1)),
    (("Schutmeesterweg", "Holsblokkenweg"), (1976, 1984), F_twee,
     dict(m=RZ, pan=DB, koz=WIT, dk=("groen", "wit", "navy"), per_huis=1, goot=WIT, kap=("rabat", R("grijs")), kraam=("slaap", 2.4), laag3=1, banden=(2.80, 5.45), bandk=("steen_geel", (0.95, 0.95, 0.9)), schoor=0)),
    (("Schutmeesterweg", "Wolkammerweg", "Kleppermanweg"), (1985, 1990), F_vak,
     dict(m=RZ, pan=DB, koz=WIT, dk=("groen", "lood", "navy"), hout=("groen", "lood", "lood", "groen"), per_huis=1, goot=V("groen"), kap=("rabat", R("lood")), schoor=0)),
    (("Schutmeesterweg", "Wolkammerweg"), (1995, 1995), F_twee,
     dict(m=("steen_geel", (0.80, 0.82, 0.78)), pan=DP, koz=WIT, dk=V("groen"), goot=WIT, kap=("rabat", R("leem")), laag3=1, onder=S1, banden=(3.25, 5.35), bandk=S1, schoor=0)),
    (("Wolkammerweg",), (1996, 1999), F_rijn,
     dict(m=S1, pan=DB, koz=V("oranje"), dk=V("oranje"), goot=ZINK, boven=ST, schoor=0)),
    (("Wolkammerweg",), (2008, 2030), F_rijn,
     dict(m=S1, pan=DP, koz=V("antraciet"), dk=V("lood"), goot=ZINK, boven=("steen_licht", (1.75, 1.95, 2.0)), schoor=0)),
    (("Wolkammerweg",), (1976, 1984), F_twee,
     dict(m=S2, pan=DB, koz=("wit", "groen", "wit"), dk=("groen", "wit", "navy"), per_huis=1, goot=WIT, kap=("rabat", R("wit")), schoor=0)),
    (("Kleppermanweg",), (1976, 2030), F_vak,
     dict(m=("steen_oud", (0.80, 0.76, 0.78)), pan=DB, koz=WIT, dk=("wit", "zwart", "groen"), hout=("zwart", "antraciet"), per_huis=1, goot=WIT, kap=("rabat", R("zwart")), schoor=0)),
    # ---- Groenekan ----
    (("Copijnlaan", "Oranjelaan"), (1955, 1970), F_twee,
     dict(m=("steen_geel", (0.74, 0.70, 0.70)), pan=("pan_oranje", (0.62, 0.62, 0.72)), koz=WIT, dk=VAAG, per_huis=1, goot=WIT, kap=("verf", WIT), kraam=("slaap3", 2.6), schoor=1)),
    (("Berkenlaan", "Eiklaan"), (1948, 1965), F_twee,
     dict(m=S2, pan=DP, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, kap=("verf", WIT), kraam=("slaap", 2.0), schoor=1)),
    (("Berkenlaan",), (2000, 2030), F_twee,
     dict(m=S2, pan=GR, koz=WIT, dk=V("wit"), goot=WIT, banden=(3.1,), bandk=ST, kap=("verf", WIT), schoor=2)),
    (("Veldlaan",), (1918, 1930), F_oudlaag,
     dict(m=ST, pan=RG, koz=WIT, dk=("zwart", "navy", "flesgroen"), per_huis=1, goot=Z_, plint=Z_, kap=("verf", WIT), kraam=("slaap3", 2.4), mans=2.9, mk=[(0.42, 2.4, "slaap3")], schoor=1)),
    (("Veldlaan",), (1959, 1959), F_twee,
     dict(m=OO, pan=OR, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, kap=("verf", WIT), schoor=1)),
    (("Veldlaan",), (1954, 1972), F_twee,
     dict(m=S2, pan=ZG, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, kap=("verf", WIT), kraam=("slaap3", 2.4), schoor=2)),
    (("Lindenlaan",), (1948, 1966), F_twee,
     dict(m=S2, pan=BG, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, kap=("verf", WIT), kraam=("slaap", 2.0), schoor=2)),
    (("Versteeglaan",), (1988, 2002), F_prins,
     dict(m=GB, pan=DB, koz=WIT, dk=("groen", "wit", "navy"), per_huis=1, goot=WIT, kap=("verf", WIT), kraam=("slaap3", 2.6), schoor=0)),
    (("Vijverlaan",), (1920, 1925), F_oudlaag,
     dict(m=S2, pan=ZG, koz=WIT, dk=("zwart", "flesgroen"), per_huis=1, goot=WIT, luik=R("zwart"), groot="schuif", kap=("verf", WIT), mans=2.9, schoor=1)),
    (("Vijverlaan",), (1926, 1930), F_twee,
     dict(m=S2, pan=OR, koz=CREME, dk=("flesgroen", "zwart"), per_huis=1, goot=WIT, onder=ST, schoor=1)),
    (("Vijverlaan",), (1950, 1960), F_twee,
     dict(m=RZ, pan=OR, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, schoor=1)),
    (("Eiklaan",), (1920, 1930), F_twee,
     dict(m=GS, pan=OR2, koz=WIT, dk=("zwart", "antraciet", "flesgroen"), per_huis=1, goot=A_, schoor=1)),
    (("Grothelaan",), (1920, 1925), F_twee,
     dict(m=ST, pan=OR2, koz=A_, dk=V("zwart"), goot=WIT, kap=("verf", WIT), schoor=1)),
    (("Grothelaan",), (1926, 1932), F_twee,
     dict(m=S2, pan=OR, koz=WIT, dk=("flesgroen", "zwart"), per_huis=1, goot=Z_, kap=("verf", WIT), kraam=("slaap3", 2.6), schoor=1)),
    (("Koningin Wilhelminaweg",), (1952, 1966), F_twee,
     dict(m=OO, pan=OR2, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, kap=("rabat", R("antraciet")), schoor=1)),
    (("Koningin Wilhelminaweg",), (1945, 1951), F_twee,
     dict(m=GB, pan=RG, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, schoor=1)),
    # ---- Hollandsche Rading ----
    (("Adri Piecklaan", "Charles Weddepohllaan"), (1984, 2002), F_vak,
     dict(m=RZ, pan=DB, koz=WIT, dk=("groen", "zwart", "navy"), hout=("teal", "teal", "groen", "lood"), per_huis=1, goot=WIT, kap=("verf", WIT), kraam=("slaap", 2.0), schoor=0)),
    (("Dennenlaan", "Sparrenlaan"), (1946, 1964), F_twee,
     dict(m=S2, pan=OR, koz=("creme", "wit", "wit"), dk=("flesgroen", "groen", "wit", "bruin"), per_huis=1, goot=V("flesgroen"), kap=("rabat", ("flesgroen", "antraciet")), kraam=("slaap", 2.0), schoor=2)),
    (("Oosterspoorlaan",), (1924, 1940), F_oudlaag,
     dict(m=S1, pan=OR2, koz=WIT, dk=("flesgroen", "wit", "donkerrood"), per_huis=1, goot=WIT, kap=("verf", WIT), kraam=("slaap3", 2.4), mans=2.9, mk=[(0.5, 2.6, "slaap3")], schoor=1)),
    (("Spoorlaan",), (1935, 1935), F_oudlaag,
     dict(m=S2, pan=BG, koz=CREME, dk=("flesgroen", "bruin", "wit"), per_huis=1, goot=WIT, groot="roede", kap=("verf", WIT), kraam=("roede", 1.8), kp=[(0.5, 2.0, 3.2, "roede")], schoor=1)),
    (("Spoorlaan",), (1932, 1939), F_twee,
     dict(m=S1, pan=DP, koz=WIT, dk=("flesgroen", "bruin", "wit"), per_huis=1, goot=WIT, kap=("verf", WIT), schoor=1)),
    (("Spoorlaan",), (1955, 1959), F_twee,
     dict(m=OO, pan=OR2, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, schoor=1)),
    (("Spoorlaan",), (1950, 1954), F_twee,
     dict(m=S2, pan=DB, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, kap=("verf", WIT), schoor=2)),
    (("Spoorlaan",), (1960, 1972), F_twee,
     dict(m=S2, pan=DB, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, boven=("rabat", R("wit")), schoor=1)),
    (("Spoorlaan",), (1984, 1994), F_twee57,
     dict(m=("steen_geel", (0.86, 0.90, 0.98)), pan=GR, koz=WIT, dk=V("wit"), goot=ZINK, kap=("rabat", R("bruin")), schoor=0)),
    (("Tolakkerweg", "Vuursche Dreef"), (1950, 1962), F_twee,
     dict(m=S3, pan=OR, koz=WIT, dk=VAAG, per_huis=1, goot=WIT, kap=("verf", WIT), schoor=1)),
]

LOSK = {
    # ---- Westbroek ----
    # Achterweteringseweg
    (-2461, -736): BO(S1, RT, nb=3, mast=0),
    (-2342, -832): RV(S4, RT, ro="een", maat=(2.3, 1.6), nb=3, dk="bruin", nt=1, rt="slaap3", mt=(2.2, 1.2)),
    # Burgemeester Huydecoperweg
    (-4261, -1119): RV(BR, DB, ro="roede", maat=(1.2, 1.5), nb=4, dp=None, nt=2, rt="roede", linde=0),
    (-4166, -997): RV(GH, GR, dp=None, nb=2, ro="klein", maat=(0.9, 0.9), schoor=0),
    (-4106, -925): RV(S2, OR, mans=2.95, ro="schuif", maat=(1.35, 1.95), nb=3, dp=0.95, dk="flesgroen", nt=2, rt="slaap", mt=(1.2, 1.25), st=2.6),
    (-4060, -859): RV(BR, DB, mans=2.8, ro="roede", nb=3, dp=None, nt=2, rt="slaap", goot=Z_),
    # Dr. Welfferweg
    (-4015, -854): RV(S2, OR, koz=CREME, ro="slaap3", maat=(2.0, 1.45), dk="antraciet", kp=[(0.5, 1.9, 3.5, "slaap3")], **kw()),
    (-3987, -885): RV(S2, OR, ro="roede", nt=2, rt="slaap"),
    (-3980, -818): RV(S2, OR, ro="slaap3", maat=(2.2, 1.5), dk="groen"),
    (-3939, -896): RV(S2, GR, band=(4.3,), ro="schuif", maat=(1.1, 1.9), nb=3, rb="schuif", m2=(1.05, 1.6), dk="flesgroen"),
    (-3930, -836): RV(BR, DP, ro="roede", maat=(1.4, 1.6), nb=5, dp=0.5, dk="flesgroen", linde=4),
    (-3898, -874): RV(GB, DP, ro="schuif", maat=(1.1, 1.7), nb=3, dp=0.5, luik=R("zwart"), dk="zwart"),
    (-3893, -921): RV(S2, DB, ro="slaap3", maat=(2.1, 1.5), dk="antraciet", nt=1, rt="slaap", mt=(1.4, 1.2)),
    (-3857, -945): RV(S1, ZG, ro="slaap3", maat=(2.2, 1.5), rb="slaap", m2=(1.4, 1.3), n2=2, dk="wit", kp=[(0.5, 2.6, 6.2, "slaap")], **kw()),
    (-3847, -889): RV(BR, DP, ro="roede", maat=(1.6, 1.4), nb=2, dp=None, nt=1, rt="slaap", scherm=VF(0.03, 0.10, 0.06)),
    (-3809, -951): RV(PB, ZG, ro="schuif", maat=(1.1, 1.75), nb=2, dp=None, luik=R("flesgroen"), nt=2, rt="slaap", mt=(0.9, 1.3), kp=[(0.4, 2.3, 3.6, "slaap3")], **kw()),
    (-3790, -904): BO(BR, RT, nb=4),
    (-3766, -963): RV(BR, DP, ro="roede", maat=(1.1, 1.6), nb=4, dp=0.4, luik=R("zwart"), dk="flesgroen", rt="roede"),
    (-3668, -970): RV(S2, ZG, ro="pui3", maat=(2.6, 2.2), zs=0.1, nb=2, rb="slaap3", dk="navy"),
    (-3656, -919): RV(S2, DB, rc=F_bung, dk=V("wit")),
    (-3615, -998): RV(ST, DP, koz=A_, top_hout=R("zwart"), th=2.9, ro="een", maat=(1.6, 1.4), dk="zwart", rb="een2", m2=(1.7, 1.4)),
    (-3500, -1022): RV(ST, DP, koz=WIT, ro="schuif", maat=(1.2, 2.1), nb=5, dp=0.5, rb="schuif", m2=(1.1, 1.8), n2=5, dk="flesgroen", kader=WIT, band=(3.35, 6.3), schoor=2),
    (-3483, -955): BO(S2, RT, nb=4, linde=1),
    (-3428, -960): RV(GB, DP, ro="een", maat=(1.8, 1.6), nt=1, rt="een2", mt=(1.8, 1.3), koz=A_),
    (-3418, -1021): RV(S3, DB, top_hout=R("lood"), th=3.2, ro="een", maat=(2.4, 1.5), nb=2, dk="wit", schoor=2),
    (-3386, -974): BO(BR, RT, nb=4, maat=(1.0, 1.35)),
    (-3334, -971): BO(ST, RT, nb=4),
    (-3283, -993): BO(S1, GR, nb=4, linde=2, kp=[(0.3, 1.5, 3.4, "slaap"), (0.7, 1.5, 3.4, "slaap")], **kw()),
    (-3142, -1080): BO(S2, RT, nb=4, boog=1),
    (-3089, -1079): RV(S2, ZG, mans=2.8, ro="schuif", maat=(1.1, 1.75), nb=2, dp=None, luik=R("grijs"), nt=1, rt="slaap", mk=[(0.3, 1.5, "slaap"), (0.7, 1.5, "slaap")], **kw()),
    (-3056, -1032): BO(ST, RT, nb=4, linde=2),
    (-3011, -1108): RV(S1, ZG, ro="een", maat=(1.1, 1.8), nb=3, dp=None, nt=1, rt="schuif", mt=(0.85, 1.4), plint=V("grijs"), ph=0.5),
    (-3009, -1043): BO(BR, GR, nb=4, linde=5, mast=1),
    (-2954, -1054): BO(BR, OR2, luik=R("zwart"), nb=3, nt=2),
    (-2905, -1114): RV(BR, DP, ro="roede", maat=(1.4, 1.5), nb=3, dp=0.8, luik=R("zwart"), nt=2, rt="roede", dk="zwart"),
    (-2812, -1135): RV(GB, GR, ro="slaap", maat=(1.15, 1.6), nb=3, dp=None, nt=2, rt="slaap", mt=(0.8, 1.35), st=1.5, sier=WIT, golf=False),
    (-2795, -1081): RV(S2, DP, ro="slaap3", maat=(1.9, 1.5), nb=2, dp=0.2, luik=R("groen"), nt=1, rt="slaap3", mt=(1.8, 1.3), dk="groen"),
    (-2749, -1080): RV(RZ, OR2, mans=2.9, ro="slaap3", maat=(2.0, 1.6), nb=2, dp=0.8, dk="bruin", kp=[(0.4, 3.0, 3.7, "slaap3")], **kw()),
    (-2697, -1153): BO(BR, RT, luik=R("wit"), nb=5, nt=3, mt=(0.8, 1.1), st=1.5),
    # Heuvellaan
    (-6175, -253): BO(S1, OR, luik=R("donkerrood"), nb=4, linde=5),
    (-6153, -340): BO(S1, RT, nb=2),
    # Kerkdijk
    (-5550, 165): RV(GB, DP, top_hout=R("wit"), th=2.6, ro="roede", nb=3, dp=None, nt=2, rt="slaap", linde=4, mast=1),
    (-5532, 77): BO(S2, ZG, sier=WIT, boog=1, luik=None, nb=2, maat=(1.5, 1.6), ro="tee"),
    (-5477, 123): BO(S2, ZG, sier=WIT, golf=False, luik=None, nb=3, linde=3),
    (-5469, 50): RV(RZ, OR, ro="roede", maat=(1.6, 1.5), nb=2, dp=None, luik=R("flesgroen"), nt=2, rt="slaap", mt=(1.0, 1.3), st=1.4),
    (-5396, 11): RV(GY, RT, ro="slaap", maat=(1.2, 1.6), nb=3, dp=None, nt=1, rt="slaap3", mt=(1.6, 1.3)),
    (-5377, 72): BO(RZ, GR, luik=None, nb=4, linde=2),
    (-5315, 30): RV(ZH, ZG, koz=A_, goot=Z_, ro="een", maat=(1.2, 1.6), nb=3, dp=0.5, nt=2, rt="een2", mt=(1.0, 1.2), dk="zwart", schoor=0),
    (-5244, -7): RV(GS, DP, ro="slaap", maat=(1.3, 1.4), nb=3, dp=None, luik=None, dk="groen"),
    (-5173, -65): BO(ST, ZG, sier=WIT, luik=None, nb=3, linde=4),
    (-5135, -161): RV(ST, DP, ro="roede", nt=2),
    (-5093, -113): RV(ST, ZG, koz=A_, goot=Z_, ro="een2", maat=(2.2, 1.9), rb="een2", m2=(1.3, 1.4), n2=2, dk="zwart", nb=2),
    (-5053, -134): RV(ST, ZG, ro="slaap3", maat=(1.9, 1.3), nb=4, dp=0.6, dk="navy"),
    (-4993, -159): RV(ST, GR, ro="roede", maat=(1.3, 1.5), nb=3, dp=None, nt=2, rt="slaap", mt=(0.9, 1.3)),
    (-4954, -228): RV(S2, BG, koz=CREME, ro="slaap3", maat=(2.2, 1.6), dk="groen", kp=[(0.55, 1.8, 3.6, "slaap3")], **kw(A_)),
    (-4927, -188): RV(S1, DB, mans=2.6, ro="smalr", maat=(1.6, 1.4), goot=V("flesgroen"), dk="wit"),
    (-4920, -258): BO(BR, DP, luik=R("wit"), nb=4, maat=(1.0, 1.4)),
    (-4895, -218): RV(S1, DB, ro="slaap3", maat=(2.0, 1.5), nb=3, dp=None, nt=2, rt="slaap", mt=(1.0, 1.4), scherm=VF(0.10, 0.28, 0.16)),
    (-4836, -245): RV(S2, DP, ro="slaap3", maat=(1.7, 1.5), nb=2, dp=None, nt=1, rt="slaap"),
    (-4799, -336): BO(GB, DP, sier=WIT, golf=False, luik=None, ro="slaap", maat=(1.2, 1.5), nb=4, nt=1, rt="slaap", mt=(0.9, 1.0), mast=1),
    (-4794, -276): RV(BR, RT, ro="r3x4", maat=(1.3, 1.5), nb=4, dp=0.75, dk="wit", dn="deurglas", rt="r3x3"),
    (-4719, -381): RV(S2, DB, ro="klein", maat=(0.9, 0.9), nb=3, dp=0.5, nt=1, rt="klein", dk="flesgroen", schoor=0),
    (-4638, -420): BO(S2, ZG, ro="slaap", maat=(1.15, 1.45), nb=4, nt=1, rt="slaap", mt=(1.1, 1.3)),
    (-4606, -376): RV(S1, DP, rc=F_bung, dk=V("wit"), top=R("flesgroen")),
    (-4576, -455): RV(("stuc", (0.62, 0.61, 0.58)), BG, ro="een", maat=(1.6, 1.6), nb=2, dp=None, rb="een", m2=(1.4, 1.4), n2=2),
    (-4569, -399): BO(BR, RT, nb=2, dk="flesgroen"),
    (-4500, -509): RV(S1, DB, ro="slaap3", maat=(1.8, 1.6), nb=1, dp=None, bx=[0.3], nt=1, rt="slaap", mt=(1.5, 1.2)),
    (-4490, -453): RV(S3, DB, ro="slaap3", maat=(2.2, 1.7), nb=1, dp=None, top_hout=R("zwart"), th=2.2),
    (-4464, -537): BO(BR, ZG, sier=WIT, nb=4, maat=(1.1, 1.6), linde=4),
    (-4456, -482): RV(ST, ZG, goot=Z_, mans=2.7, ro="r4x4", maat=(1.9, 1.6), nb=2, dp=None, nt=1, rt="slaap", mt=(1.4, 1.1), koz=A_),
    (-4422, -564): BO(S1, DB, sier=WIT, golf=False, luik=R("navy"), nb=4, maat=(1.3, 1.7), nt=1, rt="roede", mt=(1.3, 1.5)),
    (-4413, -504): RV(S2, DB, ro="roede", maat=(1.4, 1.5), nb=4, nt=1, rt="slaap3", mt=(1.8, 1.2), sier=WIT, golf=False),
    (-4384, -604): RV(ST, DP, ro="schuif", maat=(1.2, 2.0), nb=5, dp=0.5, rb="schuif", m2=(1.1, 1.7), n2=5, band=(3.4,), dk="flesgroen"),
    (-4349, -639): RV(BR, OR2, mans=2.9, band=(0.9, 2.2), koz=A_, ro="schuif", maat=(1.2, 1.9), nb=3, dp=0.8, mk=[(0.4, 1.2, "slaap")], goot=CREME, **kw()),
    (-4322, -559): BO(BR, DP, nb=5, linde=4, mast=1),
    (-4306, -657): BO(BR, DP, ro="slaap", maat=(1.15, 1.5), nb=5, nt=2, rt="slaap", mt=(0.95, 1.2), st=1.7),
    (-4242, -691): RV(BR, DP, ro="schuif", maat=(1.2, 1.7), nb=3, dp=0.6, dk="bruin", nt=1, rt="schuif", mt=(1.0, 1.5)),
    (-4238, -629): BO(RZ, DB, boog=1, nb=5, maat=(1.1, 1.5), sier=WIT, golf=False),
    (-4202, -713): RV(BR, DB, ro="schuif", maat=(1.0, 1.6), nb=3, dp=0.9, dk="wit"),
    (-4158, -754): BO(BR, DP, sier=WIT, boog=1, luik=R("zwart"), nb=3, maat=(1.1, 1.8), linde=1),
    (-4153, -682): BO(GB, GR, luik=R("groen"), nb=5, maat=(0.95, 1.4)),
    (-4061, -810): RV(S2, ("pan_oranje", (0.72, 0.62, 0.66)), ro="slaap3", maat=(2.0, 1.5), nb=2, dp=0.8, dk="wit", kp=[(0.4, 2.4, 3.6, "slaap3")], **kw(A_)),
    # Kleppermanweg
    (-4110, -768): RV(GB, GR, ro="schuif", maat=(1.0, 1.7), dk="flesgroen", nt=1, rt="slaap"),
    # Koningin Wilhelminaweg
    (-2340, -2698): RV(S1, GR, ro="slaap3", maat=(2.2, 1.6), rb="slaap", m2=(1.5, 1.4), n2=2, dk="wit"),
    # Kooijdijk
    (-4656, -1999): RV(S1, DB, rc=F_bung, dk=V("wit")),
    (-4539, -2034): RV(ST, OR, plint=Z_, ph=0.6, luik=R("zwart"), ro="roede", maat=(1.5, 1.2), nb=4, dp=None, kp=[(0.35, 1.0, 3.0, "klein"), (0.65, 1.0, 3.0, "klein")], **kw()),
    (-4267, -2044): BO(BR, OR2, nb=3, linde=3),
    (-3884, -2217): RV(RZ, DB, goot=V("donkerrood"), sier=V("donkerrood"), golf=False, koz=A_, ro="een2", maat=(1.5, 1.6), nb=2, dp=None, nt=1, rt="slaap", mt=(0.8, 1.2)),
    (-3530, -2278): BO(ST, DP, luik=R("navy"), nb=4, nt=1, rt="slaap", mt=(1.0, 1.4)),
    # Korssesteeg
    (-2583, 971): BO(BR, DP, nb=3, linde=3, luik=R("flesgroen")),
    (-2341, 791): RV(BR, DP, ro="slaap3", maat=(1.6, 1.5), nb=2, dp=None, rb="slaap", nt=2, rt="slaap"),
    # Nedereindse Vaartdijk
    (-5697, 186): RV(S2, MOS, ro="klein", maat=(0.9, 1.0), nb=4, dk="flesgroen"),
    (-5678, 204): RV(S2, OR, ro="slaap", nb=4, dk="flesgroen"),
    (-5639, 158): RV(S1, DB, top_hout=R("blauw"), th=2.4, ro="slaap3", maat=(2.0, 1.5), nb=2, dp=0.7, nt=2, rt="slaap", mt=(1.0, 1.2), dk="wit"),
    # Nedereindsevaart
    (-6178, -377): RV(S3, DB, rc=F_bung, dk=V("bruin")),
    # Schutmeesterweg
    (-4081, -811): RV(ST, ZG, ro="een", maat=(1.6, 1.5), nb=3, dp=0.6, dk="wit", kp=[(0.25, 1.7, 3.0, "slaap3"), (0.75, 1.7, 3.0, "slaap3")], **kw(A_)),
    (-4072, -799): RV(ST, DB, ro="slaap3", maat=(1.9, 1.5), kp=[(0.25, 1.9, 3.4, "slaap3"), (0.72, 1.9, 3.4, "slaap3")], **kw(CREME)),
    # Van Alphenstraat
    (-3980, -917): RV(BR, DB, rc=F_twee57, dk=V("wit"), kap=("rabat", R("zwart"))),
    # Westbroekse Binnenweg
    (-5360, -2063): RV(S3, OR, ro="slaap", maat=(1.6, 1.5), nb=3, dp=0.5, dk="donkerrood", rb="slaap", m2=(1.4, 1.3), n2=3),
    (-5196, -2117): RV(PB, ZG, ro="slaap", maat=(1.1, 1.4), nb=2, dp=None, rb="slaap", m2=(1.0, 1.2), nt=1, rt="slaap", dk="bruin"),
    (-5028, -2187): RV(ST, DB, mans=2.8, koz=A_, ro="schuif", maat=(1.1, 1.8), nb=3, dp=0.6, nt=1, rt="slaap3", mt=(2.2, 1.2), dk="wit"),
    # Westbroekse molenweg
    (-4104, -1139): RV(BR, ZG, koz=A_, ro="een", maat=(2.4, 1.6), nb=2, dp=0.4, nt=1, rt="pui3", mt=(3.4, 1.9), dk="zwart"),
    (-4015, -1021): RV(S2, OR, ro="slaap3", maat=(2.2, 1.6), nb=1, dp=None, rb="slaap", m2=(1.2, 1.4), n2=2),
    (-3979, -967): RV(S1, OR, ro="slaap3", maat=(2.2, 1.6), rb="slaap", m2=(1.3, 1.3), n2=2, dk="wit"),
    (-3933, -907): RV(RZ, DB, ro="roede", maat=(0.9, 1.3), nb=2, dp=None),
    # ---- Groenekan ----
    # Berkenlaan
    (-1830, -3692): RV(RZ, ZG, mans=2.9, ro="slaap3", maat=(1.9, 1.5), nb=3, dp=0.5, dk="zwart", mk=[(0.5, 1.1, "slaap")], **kw()),
    (-1818, -3670): RV(S2, GR, band=(3.3, 6.2), ro="slaap3", maat=(2.4, 1.7), erk=(0.35, 2.6), rb="slaap", m2=(1.4, 1.4), n2=2, dk="wit", kp=[(0.6, 1.6, 6.5, "slaap")], **kw()),
    (-1763, -3696): RV(GS, RG, mans=2.9, koz=A_, ro="slaap", nt=2, dk="zwart"),
    # Beukenburgerlaan
    (-1455, -4226): BO(ST, DP, nb=3),
    (-1106, -3190): RV(ST, GR, koz=A_, ro="schuif", maat=(1.0, 1.7), nb=5, dp=0.4, dk="zwart", kp=[(0.3, 1.3, 3.2, "slaap"), (0.8, 1.3, 3.2, "slaap")], **kw()),
    (-832, -3289): RV(ST, DP, top_hout=R("wit"), luik=R("zwart"), ro="roede", nb=4, dk="zwart"),
    # het witte landhuis in het park
    (-2098, -3887): RV(ST, GR, koz=WIT, ro="slaap3", maat=(1.5, 1.9), zs=0.7, nb=5, dp=0.5, dk="wit", nt=5, rt="slaap3", mt=(1.4, 1.5), rb="slaap", schoor=2),
    # Copijnlaan
    (-2553, -4028): RV(GS, DP, koz=Z_, goot=Z_, ro="een2", maat=(0.9, 2.3), zs=0.1, nb=4, dp=0.7, dk="zwart", schoor=0),
    (-2541, -3994): RV(S2, GR, ro="slaap3", maat=(2.0, 1.5)),
    (-2525, -4038): RV(CR, DP, ro="slaap", maat=(1.5, 1.4), nb=2, dp=0.5, nt=2, rt="slaap", mt=(1.3, 1.2), st=2.6, dk="bruin"),
    (-2482, -4020): RV(S3, DB, ro="een", maat=(1.6, 1.5), dk="navy", rb="slaap"),
    # Eiklaan
    (-1983, -3728): RV(ST, OR2, ro="slaap3", maat=(1.6, 1.5), nb=3, dp=0.5, dk="flesgroen", rb="slaap3", m2=(2.0, 0.6), n2=1, z2=4.0, goot=Z_),
    (-1971, -3771): RV(ST, DP, top_hout=R("antraciet"), th=3.6, koz=WIT, goot=Z_, ro="een", maat=(1.8, 1.4), nb=3, nt=3, rt="een2", mt=(0.8, 0.9), st=1.6, dk="zwart"),
    (-1940, -3743): RV(GS, OR2, ro="slaap", maat=(1.5, 1.6), rb="slaap", m2=(0.9, 1.5), n2=3, koz=WIT, goot=A_, dk="antraciet"),
    (-1904, -3788): RV(S3, OR2, ro="slaap3", maat=(2.0, 1.5), dk="wit", kp=[(0.3, 1.4, 3.3, "slaap"), (0.75, 1.4, 3.3, "slaap")], **kw()),
    (-1890, -3750): RV(ST, ("pan_donker", (0.70, 0.85, 1.35)), ro="slaap3", maat=(1.9, 1.5), dk="navy", rb="slaap"),
    (-1871, -3800): RV(GS, OR2, ro="slaap", maat=(1.5, 1.5), rb="slaap", m2=(1.4, 1.3), dk="navy"),
    (-1843, -3756): RV(S2, OR2, rc=F_bung, dk=V("flesgroen")),
    (-1820, -3766): RV(ST, DP, koz=Z_, goot=Z_, top_hout=R("zwart"), th=2.8, ro="een2", maat=(1.9, 1.6), dk="zwart", schoor=0),
    (-1814, -3820): RV(ST, DP, ro="schuif", maat=(1.0, 1.6), dk="navy"),
    # Groenekanseweg
    (-2774, -3668): RV(ST, DB, ro="schuif", maat=(1.2, 1.9), nb=4, dp=0.4, dk="zwart", nt=1),
    (-2538, -3810): RV(ST, DP, koz=Z_, ro="een2", maat=(1.6, 1.4), rb="strook", m2=(3.0, 0.6), n2=1, z2=4.3, schoor=0, dk="zwart"),
    (-2451, -3824): RV(S1, OR, mans=2.8, koz=CREME, ro="stolp", maat=(1.8, 1.6), nb=4, rb="roede"),
    (-2385, -3857): RV(BR, DB, ro="slaap3", maat=(2.2, 1.5), dk="wit"),
    (-2275, -3905): RV(S1, OR, sier=WIT, golf=False, ro="schuif", maat=(1.1, 1.8), nb=4, nt=1, rt="schuif", mt=(1.2, 1.5), dk="flesgroen"),
    (-2182, -3931): BO(ST, ZG, luik=R("zwart"), sier=Z_, golf=False, nb=2, maat=(1.6, 1.4), ro="r4x3", nt=1, rt="roede", mt=(1.0, 0.9), goot=Z_),
    (-2122, -3970): RV(S2, DP, sier=V("groen"), golf=False, ro="slaap3", maat=(1.8, 1.5), nt=2, rt="slaap"),
    (-1963, -4050): RV(S1, DP, ro="roede", maat=(1.7, 1.8), nb=4, dp=0.5, rb="roede", m2=(1.6, 1.4), n2=3, dk="flesgroen", kp=[(0.5, 1.4, 6.6, "slaap")], **kw()),
    (-1794, -4128): RV(S2, GR, ro="slaap3", maat=(2.4, 1.6), erk=(0.3, 2.6), rb="slaap", m2=(1.7, 1.4), n2=3, dk="flesgroen", kp=[(0.5, 3.2, 6.3, "slaap")], **kw()),
    (-1726, -4087): RV(ST, DP, ro="roede", maat=(1.2, 1.7), nb=5, dp=0.5, dk="antraciet", kp=[(0.7, 1.2, 3.4, "slaap")], schoor=2, **kw()),
    (-1699, -4169): RV(S1, OR, ro="slaap"),
    (-1328, -4356): BO(S2, RT, luik=None, nb=3, ro="r3x4", maat=(1.4, 1.7), nt=1, rt="r3x3", mt=(1.0, 1.0)),
    (-1148, -4448): RV(ST, GR, luik=R("flesgroen"), ro="roede", maat=(1.0, 1.4), nb=3, dp=0.5, dk="flesgroen", nt=1, rt="slaap", mt=(0.8, 1.0)),
    (-1025, -4508): BO(BR, DB, nb=3),
    (-917, -4502): RV(PB, DB, ro="slaap3", maat=(2.2, 1.6), nb=1, dp=None, nt=1, rt="slaap3", mt=(1.4, 1.2)),
    # Grothelaan
    (-2025, -3835): RV(RZ, MOS, ro="slaap", maat=(1.3, 1.4), nb=5, dp=0.5, dk="wit"),
    (-1979, -3708): RV(S3, GR, rc=F_twee57, dk=V("bruin"), kap=("rabat", R("wit"))),
    (-1972, -3841): RV(ST, OR2, koz=A_, ro="een2", maat=(1.8, 2.0), nb=3, rb="een2", m2=(1.1, 1.4), n2=3, dk="zwart", kp=[(0.5, 1.2, 6.2, "slaap")], **kw()),
    (-1957, -3651): RV(S2, OR, goot=Z_, ro="slaap3", maat=(2.2, 1.6), rb="slaap3", m2=(2.0, 1.2), n2=1, dk="flesgroen", kp=[(0.5, 3.4, 6.1, "slaap3")], **kw()),
    # Kastanjelaan
    (-2282, -3661): RV(RZ, DB, ro="slaap3", maat=(1.8, 1.4)),
    (-2245, -3635): RV(BR, RT, koz=WIT, ro="roede", maat=(1.9, 1.5), nb=3, dp=0.4, dk="zwart", nt=1, rt="slaap3", schoor=2),
    (-2245, -3706): RV(ST, OR, ro="slaap", maat=(1.6, 1.5), nb=3, dp=None, nt=3, rt="slaap", mt=(1.0, 1.1), st=1.6),
    (-2207, -3654): RV(S2, ZG, luik=("rabat", (1.0, 0.25, 0.2))[1], ro="roede", maat=(1.5, 1.4), nb=2, dp=None, nt=1, rt="roede", mt=(1.5, 1.2), goot=Z_),
    (-2177, -3625): RV(ST, ZG, ro="slaap", maat=(1.6, 1.4), dk="wit", kp=[(0.5, 2.0, 3.4, "slaap")], **kw()),
    (-2162, -3666): RV(BR, ZG, linde=4, ro="roede", nb=3),
    # Koningin Wilhelminaweg
    (-2913, -4044): RV(OO, OR2, ro="slaap3", maat=(2.2, 1.6), rb="slaap", m2=(1.9, 1.3), n2=1, dk="wit"),
    (-2849, -3727): RV(S1, BG, ro="een", maat=(2.0, 1.8), dk="wit", kp=[(0.5, 2.6, 3.5, "slaap3")], **kw()),
    (-2712, -3571): RV(OO, ZG, ro="een", maat=(2.2, 1.7), rb="slaap3", m2=(1.8, 1.2), n2=1, dk="flesgroen", kp=[(0.4, 1.3, 6.2, "slaap")], **kw(V("grijs"))),
    (-2619, -3468): RV(S2, OR, ro="schuif", maat=(1.3, 2.0), dk=("groen", "navy", "groen"), nb=2, kp=[(0.6, 2.2, 3.4, "slaap3")], **kw(V("flesgroen"))),
    (-2594, -3393): RV(BR, DB, ro="een", maat=(1.9, 1.5), nb=2, dp=0.1, dk="navy", kp=[(0.55, 2.3, 3.5, "slaap3")], **kw(V("lood"))),
    (-2471, -3088): RV(S2, OR2, ro="slaap3", maat=(2.0, 1.5), rb="slaap", dk="bruin", kp=[(0.5, 2.2, 3.9, "slaap3")], **kw()),
    (-2443, -3015): RV(GB, RG, ro="slaap3", maat=(2.1, 1.5), rb="slaap", dk="wit"),
    (-2425, -2930): RV(S2, OR, ro="slaap3", maat=(2.0, 1.5), nb=1, dp=None, nt=2, rt="slaap", mt=(0.9, 1.3), st=1.2),
    (-2393, -2845): RV(GB, DP, ro="een", maat=(1.6, 1.9), rb="slaap", m2=(1.7, 1.3), dk="antraciet"),
    (-2320, -2651): RV(S1, GR, band=(3.1,), ro="slaap", maat=(1.5, 1.6), rb="slaap", m2=(1.4, 1.3), n2=2, dk="antraciet", mast=1),
    # Leyense pad
    (-814, -3274): BO(ST, BG, luik=R("flesgroen"), nb=4, nt=0),
    # Lindenlaan
    (-2212, -3586): RV(BR, DB, rc=F_bung, dk=V("bruin")),
    (-2202, -3564): RV(S3, GR, ro="slaap3", maat=(2.1, 1.5), dk="wit", kp=[(0.5, 3.4, 3.8, "slaap3")], **kw()),
    (-2198, -3547): RV(ST, DP, goot=A_, ro="roede", maat=(1.6, 1.6), nb=3, dp=0.5, dk="zwart"),
    (-2188, -3519): RV(ST, DP, koz=Z_, ro="een2", maat=(2.0, 1.4), dk="zwart", schoor=2),
    (-2178, -3482): RV(S2, DB, ro="slaap", maat=(1.6, 1.5)),
    (-2173, -3459): RV(S2, DB, ro="slaap", nt=1),
    (-2168, -3596): RV(BR, BG, ro="slaap3", maat=(2.2, 1.6), rb="slaap", m2=(1.5, 1.3), dk="wit"),
    (-2163, -3449): RV(PB, DB, ro="slaap3", maat=(2.0, 1.5), kp=[(0.4, 2.8, 3.6, "slaap3")], **kw()),
    (-2152, -3567): RV(("steen_bruin", (0.42, 0.42, 0.44)), DB, ro="een", maat=(1.6, 1.5), nb=2, rb="een", m2=(1.2, 1.3), nt=1, rt="klein"),
    (-2152, -3419): RV(ST, DP, koz=A_, goot=WIT, ro="een2", maat=(2.2, 1.7), nb=2, dp=None, rb="een2", m2=(1.5, 1.2), nt=1, rt="klein"),
    (-2067, -3184): RV(ST, ZG, koz=A_, goot=Z_, top_hout=R("zwart"), th=2.6, ro="een2", maat=(1.4, 1.5), nb=3, dk="wit"),
    (-2030, -3074): RV(S2, RG, ro="slaap3", maat=(2.0, 1.5)),
    (-1976, -2959): BO(S2, DP, luik=R("oranje"), nb=3, dk="oranje"),
    # Oranjelaan
    (-2586, -3993): RV(RZ, ("pan_donker", (0.85, 0.95, 1.2)), luik=R("zwart"), ro="roede", maat=(1.2, 1.5), nb=3, dp=0.9, nt=2, rt="roede", mt=(0.9, 1.1), dk="zwart"),
    (-2568, -3931): RV(S2, RG, mans=2.8, koz=CREME, ro="slaap3", maat=(2.2, 1.5), erk=(0.75, 2.5), dk="groen", mk=[(0.3, 2.4, "slaap3"), (0.72, 2.4, "slaap3")], **kw(CREME)),
    (-2525, -3889): RV(S1, OR, top_hout=R("wit"), th=2.4, ro="slaap3", maat=(2.0, 1.6), nt=2, rt="slaap", mt=(1.2, 1.3)),
    (-2499, -3954): RV(PB, DB, ro="roede", maat=(1.3, 1.5), nt=2, rt="roede", dk="zwart", nb=2, dp=0.1),
    # Ruigenhoeksedijk
    (-3028, -3574): RV(S3, DB, top_hout=R("bruin"), th=2.6, koz=V("bruin"), goot=V("bruin"), ro="een", maat=(2.4, 1.4), nb=2, dk="bruin", schoor=2),
    (-2920, -3613): RV(GE, ("pan_donker", (0.85, 0.95, 1.15)), top_hout=R("lood"), th=3.0, ro="slaap3", maat=(2.0, 1.6), erk=(0.5, 2.6), nb=1, dp=None, nt=1, rt="slaap3", mt=(2.4, 1.0), band=(3.05,)),
    # Veldlaan
    (-1865, -3964): RV(RZ, DP, ro="slaap3", maat=(2.2, 1.5), nb=2, rb="slaap"),
    (-1854, -3933): RV(RZ, GR, ro="slaap3", maat=(2.6, 1.7), nb=2, dp=None, nt=1, rt="slaap3", mt=(2.8, 1.4)),
    (-1843, -3909): RV(RZ, DB, ro="slaap3", maat=(2.4, 1.5), nb=2, dp=None, nt=1, rt="slaap", mt=(1.4, 1.2), scherm=VF(0.12, 0.30, 0.18)),
    (-1837, -3853): RV(ST, GR, koz=A_, ro="een2", maat=(1.6, 1.8), nb=4, rb="een2", m2=(1.1, 1.3), n2=4, dk="zwart"),
    (-1761, -3795): RV(BR, DP, koz=A_, ro="een", maat=(2.0, 1.2), nb=2, rb="strook", m2=(1.8, 0.8), dk="wit", schoor=0),
    (-1749, -3663): RV(RZ, OR2, mans=2.9, koz=CREME, ro="r4x4", maat=(1.6, 1.8), nb=2, luik=R("flesgroen"), kap=("rabat", R("wit")), kraam=("roede", 1.9), dk="flesgroen", mk=[(0.5, 2.6, "roede")]),
    (-1715, -3575): RV(PB, DP, ro="schuif", maat=(1.1, 2.0), nb=3, dp=0.2, dk="bruin", band=(0.5,), schoor=2),
    (-1700, -3530): RV(("stuc", (0.42, 0.46, 0.52)), DP, ro="slaap3", maat=(2.6, 1.7), dk="wit"),
    (-1696, -3506): RV(ST, RG, mans=2.8, ro="slaap3", maat=(2.0, 1.6), scherm=VF(0.42, 0.04, 0.03), mk=[(0.4, 1.6, "slaap")], **kw()),
    # Versteeglaan
    (-2355, -4131): RV(GB, ZG, ro="slaap3", maat=(2.2, 1.5), nb=2, dp=0.3, rb="slaap3", m2=(1.9, 1.3), n2=2, dk="donkerrood", mast=1),
    (-2269, -3976): RV(("steen_rood", (0.72, 0.62, 0.62)), ZG, ro="slaap3", maat=(2.0, 1.6), rb="slaap3", m2=(1.8, 1.3), n2=2, dk="zwart", kp=[(0.5, 1.3, 6.4, "slaap")], **kw(CREME)),
    (-2254, -3951): RV(S1, DB, ro="slaap3", maat=(2.2, 1.6), nt=1, rt="slaap"),
    # Vijverlaan
    (-2168, -3800): RV(BR, GR, rc=F_bung, dk=V("bruin")),
    (-2097, -3651): RV(("steen_rood", (0.92, 0.78, 0.84)), DP, ro="een", maat=(1.9, 1.5), nb=3, dp=None, nt=2, rt="een", mt=(0.9, 1.3), st=1.5),
    (-2033, -3620): RV(CR, DP, goot=V("groen"), ro="slaap", maat=(1.2, 1.4), nb=3, dk="groen"),
    (-1925, -3844): RV(CR, ("pan_oranje", (1.25, 1.35, 1.1)), ro="slaap3", maat=(2.0, 1.4), nb=3, dk="bruin"),
    (-1924, -3686): RV(ST, DP, top_hout=R("wit"), ro="roede", maat=(1.5, 1.4), nt=2, rt="slaap", dk="navy"),
    (-1921, -3824): BO(S2, DP, luik=R("zwart"), nb=4, maat=(1.15, 1.8), nt=2, rt="slaap", mt=(0.9, 1.2), sier=WIT, golf=False),
    (-1911, -3804): RV(S1, DB, ro="slaap3", maat=(2.0, 1.5), nb=2, nt=3, rt="slaap", mt=(0.8, 1.2), st=1.3, dk="wit"),
    # ---- Hollandsche Rading ----
    # Charles Weddepohllaan
    (-251, 1712): RV(ST, DP, koz=V("groen"), goot=V("paars"), ro="een2", maat=(1.4, 1.4), rb="een2", dk="groen", schoor=0),
    # Dennenlaan
    (-278, 1830): RV(BR, GR, ro="slaap3", maat=(2.4, 1.5), dk="wit", kp=[(0.5, 2.0, 3.0, "slaap3")], **kw(A_)),
    (-236, 1806): RV(GB, GR, koz=V("bruin"), goot=V("bruin"), rc=F_bung, dk=V("bruin"), top=R("zwart")),
    (-218, 1985): RV(OO, GR, koz=CREME, ro="slaap3", maat=(2.1, 1.7), rb="slaap", m2=(1.8, 1.2), n2=1, dk="bruin", kp=[(0.5, 3.0, 6.0, "slaap3")], **kw(A_)),
    (-205, 2033): RV(S1, DP, koz=CREME, ro="slaap3", maat=(2.0, 1.6), rb="slaap3", m2=(1.8, 1.2), n2=1, dk="flesgroen", kp=[(0.5, 2.6, 6.0, "slaap3")], **kw(A_)),
    (-204, 1896): RV(S2, DP, ro="slaap", maat=(1.7, 1.6), rb="slaap", m2=(1.4, 1.3), dk="blauw"),
    (-160, 2143): RV(BR, GR, ro="slaap3", maat=(2.8, 1.6), rb="slaap3", m2=(2.4, 1.3), n2=1, dk="wit"),
    (-153, 2159): RV(S1, DB, ro="roede", maat=(1.6, 1.4), nt=1, rt="roede"),
    (-143, 2046): RV(S1, DB, ro="slaap3", maat=(1.8, 1.4), nt=2, rt="slaap"),
    (-117, 2120): RV(S1, OR2, ro="slaap", maat=(1.2, 1.5), nb=2, dp=0.5, nt=2, rt="slaap", mt=(0.9, 1.3), dk="wit"),
    # Graaf Floris V weg
    (-696, 2229): RV(OO, DB, top_hout=R("zwart"), th=3.6, koz=CREME, ro="roede", maat=(1.6, 1.5), nb=4, dp=0.5, nt=1, rt="roede", mt=(1.9, 1.2), dk="flesgroen"),
    (-585, 2220): BO(BR, DP, luik=R("zwart"), nb=3),
    # Kanaaldijk
    (-2863, 2387): RV(S2, DB, ro="slaap3", maat=(1.9, 1.2), nb=2, nt=2, rt="slaap"),
    # Oosterspoorlaan
    (-233, 2144): RV(S1, DP, top_hout=R("wit"), th=2.4, ro="slaap3", maat=(2.2, 1.6), nt=1, rt="slaap3", mt=(2.4, 1.3), dk="wit"),
    (-189, 2174): RV(ST, DB, mans=2.7, plint=Z_, koz=V("bruin"), goot=Z_, ro="roede", maat=(1.2, 1.4), nb=2, dp=0.9, dk="donkerrood"),
    # Schaapsdrift
    (-1184, 2234): RV(ZH, DB, koz=V("bruin"), ro="een", dk="bruin"),
    # Sparrenlaan
    (-371, 1783): RV(S1, OR, ro="slaap3", maat=(2.1, 1.5), dk="flesgroen"),
    (-331, 1806): RV(BR, GR, ro="roede", maat=(1.8, 1.5), rb="roede", dk="bruin"),
    (-309, 1798): RV(OO, DP, ro="slaap", dk="navy"),
    (-307, 1764): RV(OO, ZG, ro="een", maat=(1.8, 1.4), kp=[(0.5, 2.4, 3.4, "slaap3")], **kw(A_)),
    (-306, 1814): RV(S2, GR, ro="een", maat=(1.6, 1.3), kp=[(0.5, 1.4, 3.0, "slaap")], **kw(A_)),
    # Spoorlaan
    (-457, 1551): RV(RZ, GR, ro="slaap3", maat=(2.2, 1.5), rb="slaap", m2=(1.5, 1.3), dk="wit"),
    (-447, 1702): RV(S3, DB, ro="een", maat=(2.0, 1.5), rb="slaap", dk="bruin"),
    (-413, 1665): RV(PB, DB, koz=WIT, ro="roede", maat=(1.6, 1.5), nb=3, rb="roede", nt=2, rt="roede", mt=(0.7, 1.4), dk="bruin"),
    (-402, 1691): RV(S1, OR, ro="slaap3", maat=(2.0, 1.5), dk="wit"),
    (-362, 1913): RV(S3, ("pan_donker", (0.62, 0.80, 0.66)), goot=V("groen"), ro="slaap3", maat=(2.0, 1.4), kp=[(0.5, 2.6, 3.6, "slaap3")], **kw(V("groen"))),
    (-291, 2113): RV(GE, DP, ro="slaap3", maat=(1.8, 1.7), nb=1, dp=0.95, nt=1, rt="slaap3", mt=(1.5, 1.0), dk="wit"),
    (-283, 2131): RV(ST, OR, ro="roede", dk="antraciet"),
    (-265, 2173): RV(S1, OR, ro="schuif"),
    # Tolakkerweg
    (-813, 1522): RV(ZH, DP, koz=WIT, ro="slaap3", dk="wit", nt=1),
    (-789, 1569): RV(S1, OR2, ro="slaap3", dk="wit"),
    (-774, 1613): RV(BR, DP, ro="slaap", maat=(1.6, 1.6), rb="slaap", dk="wit"),
    (-770, 1762): RV(S3, OR2, ro="slaap3", maat=(2.1, 1.6), rb="slaap", m2=(1.2, 1.3), dk="wit"),
    (-767, 1478): RV(ST, DP, ro="slaap"),
    (-752, 1436): RV(S3, GR, ro="slaap3", maat=(2.3, 1.5), rb="slaap", m2=(1.7, 1.2), dk="wit"),
    (-748, 1522): RV(OO, DB, ro="slaap3", maat=(2.0, 1.5), nt=2, rt="slaap", dk="wit"),
    (-742, 1800): RV(BR, OR, ro="slaap3", maat=(2.1, 1.5), rb="slaap", dk="wit"),
    (-739, 1719): RV(S2, GR, ro="een", maat=(1.2, 1.7), nb=5, dp=0.4, dk="flesgroen", sier=WIT, golf=False),
    (-729, 1579): RV(ST, ZG, koz=A_, goot=Z_, ro="een2", maat=(2.0, 1.5), kp=[(0.5, 3.4, 3.4, "een2")], **kw(Z_)),
    (-725, 1848): RV(ST, OR2, ro="slaap", maat=(1.6, 1.6), rb="slaap", m2=(1.1, 1.3), dk="wit", kp=[(0.7, 1.6, 6.0, "slaap")], **kw()),
    (-708, 1919): RV(S1, DB, ro="slaap3", maat=(1.8, 1.4), nb=2, nt=1, rt="klein"),
    (-691, 1680): RV(OO, ZG, goot=Z_, ro="slaap3", maat=(2.2, 1.7), nb=3, nt=1, rt="slaap3", mt=(2.0, 1.4), dk="zwart"),
    (-673, 1731): RV(S2, ZG, mans=2.6, koz=CREME, ro="slaap3", maat=(2.4, 1.5), nb=1, dp=0.05, dk="donkerrood", mk=[(0.55, 1.6, "slaap")], **kw(CREME)),
    (-657, 1779): RV(S2, DB, mans=2.9, koz=CREME, ro="roede", maat=(2.0, 1.6), rb="roede", dk="flesgroen"),
    (-615, 2028): RV(ST, DP, luik=R("donkerrood"), koz=V("bruin"), ro="roede", maat=(1.7, 1.4), nb=1, dp=0.95, nt=1, rt="slaap", mt=(1.4, 1.2), goot=Z_),
    (-613, 1881): RV(ST, RG, mans=2.8, plint=Z_, goot=Z_, koz=WIT, ro="roede", maat=(1.8, 1.5), nb=4, mk=[(0.35, 2.2, "slaap3"), (0.75, 2.2, "slaap3")], **kw()),
    (-585, 2130): RV(CR, GR, ro="roede", maat=(1.6, 1.6), rb="slaap", dk="groen"),
    (-576, 1998): RV(CR, OR2, ro="roede", maat=(1.6, 1.7), nb=2, dp=None, erk=(0.45, 2.2), rb="slaap", m2=(1.1, 1.4), n2=3, goot=Z_),
    (-560, 2052): RV(RH, DB, mans=2.8, koz=WIT, goot=WIT, ro="roede", maat=(1.7, 1.5), nb=3, luik=None, dk="wit", mk=[(0.7, 1.6, "roede")], rt="roede", nt=1, **kw()),
    (-539, 2092): RV(RZ, DB, koz=V("blauw"), goot=WIT, sier=WIT, golf=False, ro="slaap3", maat=(1.6, 1.4), nt=2, rt="slaap", mt=(0.9, 1.2), st=1.4, dk="blauw"),
    (-522, 2146): RV(("rabat", R("wit")), GR, koz=Z_, ro="een", maat=(1.9, 1.3), nb=1, dp=None, nt=2, rt="een", mt=(1.1, 0.9), st=2.0, dk="zwart"),
    (-502, 2208): RV(ST, OR, goot=V("donkerrood"), sier=V("donkerrood"), golf=False, ro="slaap", maat=(1.6, 1.4), nt=1),
    # Vuursche Dreef
    (-477, 2202): RV(ST, OR2, ro="slaap3", maat=(2.0, 1.5), nt=1, rt="slaap", kp=[(0.5, 2.2, 3.6, "slaap3")], schoor=2, **kw()),
    (-475, 2244): RV(S2, DP, mans=2.9, koz=CREME, ro="een", maat=(1.6, 1.8), nb=2, nt=1, rt="slaap", mt=(1.3, 1.2), dk="flesgroen"),
    (-460, 2204): RV(S2, DB, ro="slaap3", maat=(2.2, 1.6), nb=1, dp=None, nt=2, rt="slaap", mt=(1.0, 1.4), st=2.0),
    (-434, 2242): RV(BR, OR2, mans=2.8, koz=A_, goot=Z_, ro="slaap3", maat=(1.8, 1.3), nb=2, dp=0.95, mk=[(0.5, 2.4, "slaap3")], dk="zwart", **kw(A_)),
    (-237, 2178): RV(S1, ("pan_donker", (0.75, 0.85, 1.25)), goot=Z_, ro="slaap3", linde=5, dk="navy"),
}
# fmt: on
