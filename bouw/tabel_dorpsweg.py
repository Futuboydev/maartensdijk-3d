"""De losse huizen aan en rond de Dorpsweg: een regel per pand, met de laatste zes cijfers van het BAG-nummer.

Zo lees je een regel:  "659912": RV(steen, dak, koz=kozijnkleur, dk=deurkleur, goot=..., opties)
  ro, maat, zs      raam beneden: soort, (breedte, hoogte), hoogte vensterbank
  nb, dp            aantal vakken beneden en plek van de deur (0 links .. 1 rechts, None = geen deur aan de straat)
  rb, n2, m2        raam op de verdieping als de gevel twee lagen heeft: soort, aantal, maat
  rt, nt, mt, st    ramen in de topgevel: soort, aantal, maat, onderlinge afstand
  luik, plint, sier, band, scherm, top_hout, winkel, boog     luiken, plint, sierlijst, witte banden, ...
  luikh             deel van de raamhoogte dat de luiken bedekken (oude huizen: alleen de onderste ruiten)
  mans=2.8          mansardekap: het steile onderste dakvlak begint op deze hoogte; mk = dakkapellen daarin
  kp                dakkapellen op het schuine dak
  mk en kp: lijst van (plek, breedte, raamsoort) en (plek, breedte, hoogte onderkant, raamsoort).
            plek 0..1 = deel van de breedte; negatief = zoveel meter vanaf de muur met de buren
  bx, tx            vaste plekken voor de ramen beneden en in de topgevel, zelfde soort lijst als kp maar alleen de plek
  kt, minl          kozijnkleur in de topgevel; geveldelen smaller dan minl meter blijven leeg
  erk, ekoz         erker: (plek, breedte) en de kleur van het kozijn
  winkel            kleur van de band boven een winkelpui; soort = wat voor winkel (SOORTEN in winkel.py), wkoz = kleur van
                    de stijlen, pui = opties voor winkel.pui: zon (doek), licht (lampen boven de band), plint
  loggia            (van, tot) als deel van de breedte: witte pui over twee lagen met een balkon ertussen
  bloembak, luifel  bak onder de ramen in de topgevel; donkere band boven de ramen beneden (allebei een kleur)
  laag3=1           bovenste laag met planken bekleed; kpf=1: kp ook als de open data al een dakkapel heeft
  open=1            geen heg of hek aan de straat, bijvoorbeeld een open plein om te parkeren
  rc                ander recept uit recept.py; extra="naam": functie uit los.py die na de gevels nog iets toevoegt
  dr                dakramen aan de voorkant: lijst van (deel van de breedte van links, deel van de hoogte van het dakvlak)
  gevels            functie die alle gevels van dit huis tekent, zoals in steenhuis.py; schoorb = breedte van de schoorsteen,
                    pijpen = hoeveel pijpen erop
  vast=1            het recept is compleet: geen ramen of deuren erbij verzinnen; voortuin=1: zie voortuin.py
  straat=0          de voorkant niet naar de Dorpsweg draaien; voor=(x, y): vaste richting van de voorkant
  deel              gebouw uit twee stukken: (grens, muur, dak) voor alles links van de grens, in meters van het midden
  kies=1            geen eigen gevel: het recept van de straat blijft, alleen de voorkant (voor) ligt vast
  zro, zmaat, zzs, zbb   ramen in de zijgevels: soort, maat, hoogte vensterbank, afstand
Soorten ramen: zie lagen.json, en r3x4 of d3x4 voor kleine ruiten (breed x hoog, d = donker raamhout), tee = T-raam.
Kleuren: KL in recept.py (V(naam) = verf, R(naam) = planken). De grote rieten boerderijen staan in boerderij.py.
"""

from stijl import *
import steenhuis

# fmt: off
S1 = ("steen_rood", (1.11, 1.02, 0.95))     # rood
S2 = ("steen_oud", (1.29, 1.13, 1.08))      # bruinrood
S3 = ("steen_geel", (0.76, 0.74, 0.77))     # geelbruin
S4 = ("steen_licht", (0.82, 0.69, 0.61))    # licht oranjerood
ST = ("stuc", (1.12, 1.12, 1.10))           # wit gepleisterd
DP = ("pan_donker", (1.05, 1.02, 1.00))     # donkergrijs
DB = ("pan_bruin", (0.58, 0.56, 0.56))      # donkerbruin
MOS = ("pan_donker", (1.80, 1.95, 0.60))    # donker met mos
OR = ("pan_oranje", (0.80, 0.76, 0.82))     # oranjerood, verweerd
OR2 = ("pan_oranje", (0.98, 0.92, 0.94))    # oranjerood
RT = ("riet", (1.55, 1.55, 1.60))
Z_ = V("zwart")
A_ = V("antraciet")
def RV(m, pan, koz=WIT, dk="zwart", goot=WIT, **k):
    return dict(m=m, pan=pan, koz=koz, dk=V(dk) if isinstance(dk, str) else dk, goot=goot, **k)
def kw(c=WIT, r="slaap3", b=2.6):           # bekleding en raam van de dakkapellen
    return dict(kap=("verf", c), kraam=(r, b))
NAVY = V("navy")
LOS = {
    # ---- noordkant, van west naar oost ----
    "659465": RV(S1, DP, nt=3, rt="slaap", st=1.9, mt=(1.1, 1.15), ro="slaap3", maat=(2.3, 1.5), nb=3, plint=A_),
    "659466": RV(S3, DB, ro="smalr", maat=(2.0, 1.35), luik=R("donkerrood"), dp=0.9, nt=1),
    "670653": RV(S2, DP, mans=2.75, mk=[(0.5, 1.6, "slaap")], ro="een", maat=(1.5, 1.5), scherm=VF(0.05, 0.055, 0.06), **kw()),
    "670652": RV(S2, DP, mans=2.75, mk=[(0.5, 1.6, "slaap")], ro="een", maat=(1.5, 1.5), scherm=VF(0.05, 0.055, 0.06), **kw()),
    "659468": RV(S1, DB, mans=2.75, mk=[(-0.9, 1.3, "slaap")], ro="stolp", maat=(1.35, 1.5), luik=R("flesgroen"), dk="flesgroen", **kw(V("grijs"), "slaap", 1.5)),
    "659469": RV(S1, DB, mans=2.75, mk=[(-0.9, 1.3, "slaap")], ro="stolp", maat=(1.35, 1.5), luik=R("flesgroen"), dk="flesgroen", **kw(V("grijs"), "slaap", 1.5)),
    "659471": RV(ST, ("pan_bruin", (0.98, 0.98, 1.02)), ro="stolp", maat=(1.60, 1.75), zs=0.70, nb=2, dp=0.9, schoor=0, plint=V("grijs"), **kw(WIT, "slaap3", 2.0)),
    "659472": RV(ST, ("pan_bruin", (0.98, 0.98, 1.02)), ro="stolp", maat=(1.60, 1.75), zs=0.70, nb=2, dp=0.05, schoor=0, plint=V("grijs"), **kw(WIT, "slaap3", 2.0)),
    "659921": RV(ST, DP, koz=A_, goot=Z_, ro="een2", maat=(2.7, 1.65), zs=0.62, bb=4.0, rb="slaap", rt="slaap", mt=(1.2, 1.2), plint=V("grijs")),
    "678307": RV(("stuc", (1.05, 1.03, 0.98)), ("pan_bruin", (0.95, 0.92, 0.85)), luik=R("teal"), ro="roede", maat=(1.0, 1.5), nb=5, dp=None, sier=WIT, golf=False, nt=1),
    "659919": RV(S2, DB, ro="smalr", maat=(1.9, 1.3)),
    "659915": RV(("steen_bruin", (0.80, 0.90, 0.94)), ("pan_donker", (1.70, 1.65, 1.55)), ro="slaap3", maat=(2.0, 1.4)),
    "660133": RV(ST, DP, ro="smalr", maat=(1.9, 1.45), **kw()),
    "677946": RV(ST, DP, ro="smalr", maat=(1.9, 1.45), **kw()),
    "659911": RV(("steen_licht", (0.93, 0.69, 0.58)), DP, ro="slaap3", maat=(2.1, 1.45), dk="bruin", nt=1, rt="slaap3", mt=(1.9, 1.25), **kw()),
    "659912": RV(S1, DP, mans=2.9, mk=[(0.5, 1.6, "slaap")], ro="stolp", maat=(1.7, 1.55), nt=1, rt="slaap3", mt=(2.2, 1.2), plint=A_, nb=3, dp=0.75, **kw()),
    "660490": RV(S2, DP, ro="schuif", maat=(1.05, 2.05), zs=0.75, m2=(1.05, 1.9), band=(0.7, 1.6, 2.75, 3.3, 4.2, 5.2), dk="flesgroen", n2=2, nb=3),
    "659914": RV(S2, DP, ro="schuif", maat=(1.05, 2.05), zs=0.75, m2=(1.05, 1.9), band=(0.7, 1.6, 2.75, 3.3, 4.2, 5.2), dk="flesgroen", n2=2, nb=3),
    "660134": RV(("steen_oud", (0.88, 0.89, 0.85)), DP, ro="smalr", maat=(2.0, 1.4), **kw()),
    "729253": RV(S2, DP, ro="een", maat=(1.6, 1.6), koz=A_),
    "659910": RV(S3, DB, soort="kleding", winkel=NAVY, wkoz=NAVY, rb="smalr", n2=5, m2=(1.85, 1.45), koz=V("creme"), z2=3.5),
    "659902": RV(ST, DP, goot=Z_, top_hout=R("zwart"), th=2.1, ro="roede", maat=(1.35, 1.6), nb=4, dp=None, nt=1, rt="slaap3", mt=(1.9, 1.2), mans=3.0),
    "659903": RV(S2, OR, ro="stolp"),
    "659535": RV(("steen_bruin", (0.91, 0.84, 0.72)), OR, ro="stolp", luik=R("flesgroen"), dk="flesgroen"),
    "x40": RV(S1, DP, koz=V("creme"), nt=2, rt="roede"),
    "660491": RV(S2, OR, mans=3.1, ro="schuif", maat=(1.1, 1.95), sier=WIT, golf=False, nt=1, rt="slaap3", mt=(1.9, 1.3), dk="flesgroen", band=(0.9, 2.0, 3.0)),
    "659532": RV(S1, DB, ro="slaap3", maat=(1.9, 1.4)),
    "659533": RV(S1, DB, ro="slaap3", maat=(1.9, 1.4)),
    "659530": RV(S2, DB, ro="smalr", maat=(1.7, 1.35)),
    "681824": RV(S1, DB, mans=2.7, ro="smalr", maat=(1.7, 1.35), luik=R("donkerrood"), **kw(WIT, "slaap", 1.6)),
    "659531": RV(S1, DB, mans=2.7, mk=[(-0.1, 1.5, "slaap")], ro="smalr", maat=(1.7, 1.35), luik=R("donkerrood"), **kw(WIT, "slaap", 1.6)),
    "678628": RV(ST, DP, koz=A_, ro="een", maat=(1.1, 1.4), nb=4, dp=0.6, nt=2, rt="slaap", mt=(0.8, 0.9), st=1.6, straat=0),
    "666395": RV(ST, DP, koz=A_, ro="een", maat=(1.1, 1.4), straat=0),
    "675417": RV(ST, DP, koz=A_, ro="een", maat=(1.2, 1.5), nt=2, rt="een2"),
    "660482": RV(S2, DP, ro="stolp", **kw(A_)),
    "659524": RV(S2, DP, ro="stolp", **kw(A_)),
    "729228": RV(("steen_licht", (0.95, 0.71, 0.58)), DP, ro="slaap3", maat=(1.7, 1.45), **kw()),
    "729229": RV(("steen_licht", (0.95, 0.71, 0.58)), DP, ro="slaap3", maat=(1.7, 1.45), **kw()),
    "659521": RV(("steen_bruin", (1.03, 1.03, 0.95)), OR2, ro="roede", dk="flesgroen", sier=WIT, golf=False, plint=A_),
    "680210": RV(S2, OR2, mans=2.75, ro="smalr", maat=(1.7, 1.5), dk="bruin", **kw()),
    "659523": RV(S2, OR2, mans=2.75, mk=[(-1.0, 1.7, "slaap")], ro="smalr", maat=(1.7, 1.5), dk="bruin", **kw()),
    "660099": RV(S1, DP, ro="een", maat=(2.0, 1.5)),
    "670956": RV(S2, DB, mans=2.9, sier=V("creme"), ro="schuif", luik=R("zwart"), nt=1, rt="slaap3", mt=(1.8, 1.2)),
    "677930": RV(S2, DB, mans=2.9, sier=V("creme"), ro="schuif", luik=R("zwart"), nt=1, rt="slaap3", mt=(1.8, 1.2)),
    "680978": RV(("rabat", R("zwart")), DP, mans=2.6, mk=[(0.5, 1.3, "slaap")], ro="slaap", maat=(1.3, 1.2), **kw()),
    "659520": RV(("steen_oud", (0.96, 1.02, 1.12)), ("pan_bruin", (0.60, 0.60, 0.62)), voor=(0.97, -0.25), goot=Z_, ro="slaap3", maat=(2.0, 1.55), zs=0.72, nb=2, dp=None, schoor=1, **kw(WIT, "slaap", 1.9)),
    "659517": RV(("steen_bruin", (0.98, 0.98, 0.90)), DB, sier=WIT, golf=False, ro="slaap3", maat=(1.9, 1.4)),
    "659519": RV(("steen_bruin", (0.98, 0.98, 0.90)), DB, sier=WIT, golf=False, ro="slaap3", maat=(1.9, 1.4)),
    "659494": RV(ST, DB, ro="roede", maat=(1.5, 1.6), **kw(A_, "slaap", 1.6)),
    "659495": RV(ST, DB, ro="roede", maat=(1.5, 1.6)),
    "659485": RV(("steen_geel", (0.72, 0.70, 0.72)), DP, ro="smalr", maat=(2.0, 1.4), rb="smalr", m2=(1.7, 1.2), n2=2),
    "659486": RV(("steen_geel", (0.72, 0.70, 0.72)), DP, ro="smalr", maat=(2.0, 1.4), rb="smalr", m2=(1.7, 1.2), n2=2),
    "659484": RV(ST, DP, goot=Z_, ro="roede"),
    "664959": RV(S1, OR, ro="smalr"),
    "659479": RV(("stuc", (0.98, 0.98, 1.02)), DP, goot=Z_, ro="roede", maat=(0.95, 1.6), nb=4, dp=None, nt=2, rt="roede", mt=(0.85, 1.3), st=2.1),
    "659475": RV(S1, OR, ro="smalr"),
    "664978": RV(("steen_bruin", (0.66, 0.72, 0.68)), OR2, goot=V("groen"), ro="een", maat=(1.0, 1.75), bx=[0.15], dp=None, erk=(0.66, 2.7), rt="een2", nt=3, mt=(0.62, 1.15), st=0.95, bloembak=V("groen"), straat=0),
    "657595": RV(("steen_oud", (0.98, 1.00, 1.00)), OR2, rc=F_ml31, goot=V("groen"), dk="wit", plank=R("wit"), bkoz=A_, ekoz=A_, **kw(R("wit"))),
    "662343": RV(("steen_oud", (0.98, 1.00, 1.00)), OR2, rc=F_ml31, goot=V("groen"), dk="wit", plank=R("wit"), bkoz=A_, ekoz=WIT, **kw(R("wit"))),
    # ---- zuidkant, van west naar oost ----
    "660362": RV(S1, OR, koz=CREME, sier=CREME, luik=R("zwart"), ro="stolp", maat=(1.25, 1.6), nt=2, rt="slaap", mt=(1.0, 1.35), dp=None, nb=3, goot=CREME),
    "660361": RV(S1, OR, ro="stolp"),
    "662299": RV(S1, OR, ro="stolp"),
    "671929": RV(S1, OR, koz=CREME, luik=R("zwart"), goot=CREME),
    "677906": RV(S1, OR, ro="stolp", nt=2, rt="slaap", mt=(1.0, 1.2)),
    "677905": RV(("rabat", R("zwart")), DP, sier=WIT, golf=False, schuurdeur=VF(0.055, 0.065, 0.085)),
    "675418": RV(S4, MOS, koz=CREME, ro="een", maat=(2.5, 1.5), nb=2, dp=0.6, goot=A_, luifel=Z_, kp=[(0.40, 1.4, 4.0, "slaap")], **kw(V("grijs"), "slaap", 1.5)),
    "682796": RV(S4, MOS, koz=CREME, ro="een2", maat=(1.6, 1.45), nb=1, dp=None, goot=A_, luifel=Z_, kp=[(-1.3, 1.4, 4.0, "slaap")], nt=1, rt="slaap", mt=(1.2, 1.1), **kw(V("grijs"), "slaap", 1.5)),
    "664985": RV(("steen_geel", (0.98, 0.89, 0.77)), ("pan_oranje", (0.42, 0.36, 0.42)), ro="slaap3", maat=(2.6, 1.45), plint=VF(0.14, 0.06, 0.045), ph=0.8, dp=None, nb=1, nt=1, rt="klein", mt=(0.9, 1.0), goot=V("donkerrood")),
    "677556": RV(("steen_geel", (0.98, 0.89, 0.77)), ("pan_oranje", (0.42, 0.36, 0.42)), ro="slaap3", maat=(2.2, 1.4), straat=0),
    "724889": RV(ST, DP, koz=Z_, ro="een", straat=0, **kw()),
    "662305": RV(ST, DP, koz=Z_, ro="een", maat=(1.5, 1.4), kp=[(0.5, 1.8, 3.4, "een2")], **kw(A_)),
    "657748": RV(ST, MOS, koz=NAVY, ro="schuif", dk="wit", goot=NAVY, plint=NAVY, ph=0.25, kp=[(0.5, 1.3, 3.4, "slaap")], **kw(NAVY, "slaap", 1.5)),
    "657749": RV(ST, MOS, koz=NAVY, ro="schuif", dk="wit", goot=NAVY, plint=NAVY, ph=0.25, kp=[(0.5, 1.3, 3.4, "slaap")], **kw(NAVY, "slaap", 1.5)),
    "681013": RV(ST, MOS, koz=NAVY, ro="schuif", dk="wit", goot=NAVY, plint=NAVY, ph=0.25, **kw(NAVY, "slaap", 1.5)),
    "664986": RV(S2, DP, ro="een", maat=(1.7, 1.5), goot=NAVY, nt=1, rt="slaap", mt=(1.3, 1.3)),
    "660341": RV(ST, DB, ro="een", maat=(1.6, 1.7), nt=1, rt="slaap", mt=(1.4, 1.2), dk="bruin"),
    "682187": RV(("beton", (0.95, 0.95, 1.0)), DB, koz=V("groen"), soort="kapper", winkel=V("wit"), wkoz=WIT, rb="smalr", m2=(1.7, 1.1), goot=V("groen"), **kw(V("groen"), "slaap3", 3.0)),
    "660334": RV(S1, DB, ro="een", maat=(1.6, 1.35), luik=R("zwart"), sier=Z_, golf=False, dp=None, nb=3, nt=0),
    "664984": RV(ST, DB, ro="een", maat=(1.6, 1.7), nt=1, rt="slaap", mt=(1.4, 1.2), dk="bruin", plint=VF(0.16, 0.07, 0.05), ph=0.7),
    "677909": RV(S2, DP, ro="klein", maat=(0.9, 0.95), zs=1.2, dk="flesgroen"),
    "671937": RV(S2, RT, sier=WIT, boog=1, ro="tee", dk="flesgroen", straat=0),
    "677908": RV(S2, RT, sier=WIT, boog=1, ro="tee", dk="flesgroen"),
    "662313": RV(S2, DB, sier=WIT, boog=1, ro="schuif", maat=(1.1, 1.75), luik=R("zwart"), dp=None, nb=4, dk="flesgroen"),
    "662315": RV(S1, DB, mans=2.8, mk=[(0.5, 2.7, "slaap3")], ro="slaap3", maat=(2.5, 1.5), dk="groen", **kw()),
    "662314": RV(S1, DB, mans=2.8, mk=[(0.5, 2.7, "slaap3")], ro="slaap3", maat=(2.5, 1.5), dk="groen", **kw()),
    "675423": RV(S1, MOS, ro="slaap3", maat=(2.1, 1.45), dk="flesgroen", **kw()),
    "679766": RV(S1, MOS, ro="slaap3", maat=(2.1, 1.45), dk="flesgroen", **kw()),
    "662316": RV(("rabat", R("zwart")), ("pan_oranje", (0.62, 0.52, 0.58)), koz=CREME, rc=F_vrede, deel=(-3.0, ("steen_bruin", (0.66, 0.72, 0.76)), ("pan_donker", (0.70, 0.74, 0.84))), dk="antraciet", straat=0, vast=1, schoor=0, dr=[(0.15, 0.42), (0.38, 0.42), (0.62, 0.42), (0.85, 0.42)]),
    "671292": RV(S2, DP, ro="smalr"),
    "675422": RV(S1, OR2, mans=2.8, koz=CREME, ro="een", maat=(2.6, 1.6), dk="flesgroen", dp=0.05, nt=2, rt="slaap", mt=(0.9, 1.1), st=1.4, mk=[(-1.0, 1.9, "slaap")], kap=S1, kraam=("slaap", 1.6)),
    "675421": RV(S1, OR2, mans=2.8, koz=CREME, ro="slaap3", maat=(1.9, 1.5), luik=R("zwart"), dk="flesgroen", dp=0.9, nt=2, rt="slaap", mt=(0.9, 1.1), st=1.4, mk=[(-1.0, 1.9, "slaap")], kap=S1, kraam=("slaap", 1.6)),
    "666392": RV(S2, DP, ro="smalr", straat=0),
    "660301": RV(S1, OR2, mans=2.9, koz=CREME, goot=Z_, ro="stolp", maat=(2.1, 1.6), nt=2, rt="slaap", mt=(0.9, 1.15), st=1.6, dp=None, nb=1),
    "660160": RV(("steen_rood", (1.30, 1.20, 0.96)), DP, ro="een", maat=(2.2, 1.70), zs=0.55, nb=2, dp=0.9, rb="smalr", m2=(1.9, 1.20), n2=2, dk="zwart", schoor=3, **kw(WIT, "slaap", 1.5)),
    "682350": RV(("steen_rood", (1.30, 1.20, 0.96)), DP, ro="een", maat=(2.6, 1.6), rb="smalr", m2=(2.3, 1.3), n2=2, nb=2, dp=0.1, schoor=3, **kw(WIT, "slaap", 1.5)),
    "664980": RV(("steen_bruin", (0.62, 0.62, 0.67)), ("pan_donker", (0.85, 0.85, 0.85)), koz=A_, ro="stolp", maat=(1.05, 1.6), bb=1.75, boog=1, kp=[(0.17, 1.3, 3.9, "slaap"), (0.83, 1.3, 3.9, "slaap")], **kw(WIT, "slaap", 1.5)),
    "660161": RV(("steen_geel", (0.66, 0.60, 0.58)), ("pan_donker", (0.62, 0.62, 0.66)), mans=2.85, mk=[(0.13, 1.3, "slaap"), (0.22, 1.3, "slaap"), (0.31, 1.3, "slaap")], soort="bakker", pui=dict(zon=True), winkel=WIT, wkoz=WIT, goot=WIT, schoor=0, extra="puntgevels", **kw(A_, "slaap", 1.4)),
    "657611": RV(("stuc", (1.05, 1.03, 0.98)), DP, koz=CREME, kt=A_, goot=Z_, plint=V("blauw"), ph=0.5, ro="schuif", maat=(1.25, 1.85), dp=None, bx=[-2.45], rt="een2", mt=(0.95, 1.05), tx=[-1.1]),
    "662322": RV(("stuc", (1.05, 1.03, 0.98)), DP, koz=CREME, kt=A_, goot=Z_, plint=V("blauw"), ph=0.5, ro="schuif", maat=(1.25, 1.85), dp=None, bx=[-2.45], rt="een2", mt=(0.95, 1.05), tx=[-1.1]),
    "661377": RV(ST, OR, koz=A_, goot=Z_, ro="slaap", straat=0),
    "661376": RV(("steen_geel", (0.70, 0.62, 0.60)), DB, koz=V("bruin"), soort="bloemist", winkel=V("bruin"), top_hout=R("bruin"), rb="smalr", m2=(2.2, 1.2), n2=2, straat=0, zro="een", zmaat=(1.15, 1.35), zzs=0.80, zbb=2.0),
    "660299": RV(ST, DB, soort="eetzaak", pui=dict(zon=True, licht=V("zwart")), winkel=V("groen"), rb="slaap", m2=(1.35, 1.3), n2=2, tx=[0.26, 0.70], rt="slaap", mt=(1.25, 1.25), luik=R("zwart"), laag3=1, **kw()),
    "671514": RV(S1, DB, soort="boeken", pui=dict(licht=V("navy")), winkel=WIT, rb="slaap", m2=(1.35, 1.3), n2=2, laag3=1, **kw()),
    "671515": RV(S3, DB, soort="eetzaak", winkel=V("grijs"), rb="smalr", m2=(1.5, 1.4), n2=2),
    "660141": RV(S1, OR2, soort="kantoor", winkel=V("donkerrood"), rb="slaap3", m2=(2.0, 1.3), zro="een2", zmaat=(3.0, 2.0), zzs=0.55, zbb=3.8),
    "675424": RV(("steen_geel", (0.76, 0.71, 0.61)), ("pan_oranje", (0.44, 0.50, 0.62)), ro="roede", maat=(1.9, 1.45), dk="flesgroen", kp=[(-0.9, 1.8, 3.7, "slaap3")], **kw(WIT, "slaap", 1.3)),
    "662324": RV(("steen_geel", (0.76, 0.71, 0.61)), ("pan_oranje", (0.44, 0.50, 0.62)), ro="roede", maat=(1.9, 1.45), dk="flesgroen", kp=[(-0.9, 1.8, 3.7, "slaap3")], **kw(WIT, "slaap", 1.3)),
    "729284": RV(("steen_licht", (0.74, 0.81, 0.77)), ("pan_donker", (0.62, 0.62, 0.66)), koz=CREME, goot=CREME, ro="stolp", luik=R("zwart"), nb=5, maat=(1.05, 1.6), kader=CREME, kp=[(0.28, 1.2, 3.6, "slaap"), (0.5, 1.2, 3.6, "slaap"), (0.72, 1.2, 3.6, "slaap")], schoor=2, **kw(CREME, "slaap", 1.3)),
    "674856": RV(ST, RT, koz=A_, goot=A_, rc=F_plek, vast=1, kraam=("slaap", 1.6), kap=("riet", (1.30, 1.28, 1.30)), straat=0,
                 wat=[("een", -5.80, 1.30, 1.05, 2.08), ("een", -0.30, 1.30, 1.05, 2.08), ("een", 1.28, 1.30, 1.00, 2.08), ("slaap", 4.20, 4.30, 1.30, 1.20), ("deur", 4.30, 0.1, 1.0, 2.15)]),
    "662292": RV(("steen_geel", (0.80, 0.75, 0.65)), DB, koz=A_, ro="een", maat=(1.9, 1.5), rb="smalr", nt=1, rt="een2", mt=(1.6, 1.2), nb=2, dp=None),
    "674853": RV(("steen_licht", (0.68, 0.59, 0.54)), ("pan_oranje", (0.62, 0.62, 0.68)), ro="een", maat=(2.7, 1.5), rb="slaap", m2=(1.5, 1.3), n2=2, nb=2, dp=0.1, **kw(V("grijs"))),
    "661334": RV(("steen_rood", (0.95, 0.88, 0.80)), DB, ro="slaap3", maat=(2.3, 1.45), dp=None, bx=[0.34, 0.86], rb="slaap3", m2=(2.3, 1.35), n2=2, top_hout=R("bruin")),
    "661333": RV(("steen_rood", (0.95, 0.88, 0.80)), DB, soort="kapper", winkel=WIT, rb="slaap3", m2=(2.2, 1.3), loggia=(0.10, 0.94), kp=[(0.26, 3.2, 6.55, "slaap3")], **kw(WIT, "slaap3", 1.6)),
    "661326": RV(ST, OR2, koz=Z_, soort="eetzaak", pui=dict(zon=True), winkel=Z_, wkoz=Z_, straat=0),
    "661328": RV(S1, ("pan_bruin", (0.60, 0.68, 0.46)), mans=2.75, mk=[(-0.9, 1.8, "slaap3")], ro="slaap3", maat=(1.9, 1.4), **kw(WIT, "slaap3", 2.6)),
    "661327": RV(S1, ("pan_bruin", (0.60, 0.68, 0.46)), mans=2.75, mk=[(-0.9, 1.8, "slaap3")], ro="slaap3", maat=(1.9, 1.4), **kw(WIT, "slaap3", 2.6)),
    "661319": RV(ST, MOS, koz=Z_, goot=A_, mans=2.75, mk=[(0.5, 3.2, "slaap3")], ro="een", maat=(1.4, 1.5), luik=R("zwart"), kap=("rabat", R("bruin")), kraam=("slaap", 2.0)),
    "662284": RV(ST, MOS, koz=Z_, goot=A_, mans=2.75, mk=[(0.5, 3.2, "slaap3")], ro="een", maat=(1.4, 1.5), luik=R("zwart"), kap=("rabat", R("bruin")), kraam=("slaap", 2.0)),
    "661321": RV(("steen_licht", (0.86, 0.74, 0.62)), ("pan_donker", (1.3, 1.4, 1.2)), koz=CREME, goot=CREME, ro="een", maat=(2.6, 1.45), rb="slaap", m2=(1.5, 1.3), n2=2, nb=2),
    "661320": RV(("steen_licht", (0.86, 0.74, 0.62)), ("pan_donker", (1.3, 1.4, 1.2)), koz=CREME, goot=CREME, ro="roede", luik=R("zwart"), rb="slaap", m2=(1.1, 1.0), n2=2),
    "663666": RV(S1, OR, ro="klein", dk="flesgroen"),
    "674727": RV(("steen_oud", (1.12, 1.06, 1.02)), DP, koz=WIT, goot=Z_, boog=1, ro="roede", maat=(1.20, 1.70), zs=0.70, luik=R("zwart"), nb=2, dp=None, plint=V("grijs"), ph=0.40),
    "728050": RV(("steen_bruin", (0.76, 0.79, 0.77)), DP, ro="roede", luik=R("groen"), nt=2, rt="slaap", mt=(1.0, 1.25), sier=WIT, golf=False, nb=2, dp=None),
    "661316": RV(("steen_bruin", (0.76, 0.79, 0.77)), DP, ro="roede", luik=R("groen"), nt=2, rt="slaap", mt=(1.0, 1.25), sier=WIT, golf=False, nb=2, dp=None),
    "682033": RV(S2, ("pan_bruin", (1.40, 1.36, 1.35)), ro="slaap3", maat=(2.2, 1.6), kp=[(0.5, 6.2, 4.5, "slaap3")], kap=("rabat", R("zwart")), kraam=("slaap3", 1.9)),
    "661315": RV(S2, ("pan_bruin", (1.40, 1.36, 1.35)), ro="slaap3", maat=(2.2, 1.6), kp=[(0.5, 6.2, 4.5, "slaap3")], kap=("rabat", R("zwart")), kraam=("slaap3", 1.9)),
    "661314": RV(S2, ("pan_bruin", (0.95, 0.80, 0.78)), ro="slaap3", maat=(2.0, 1.5), **kw(WIT, "slaap", 1.6)),
    "676634": RV(S1, RT, ro="r3x4", maat=(1.0, 1.7), zs=0.78, nb=3, dp=0.4, luik=R("zwart"), luikh=0.66, dk="flesgroen", plint=Z_, ph=0.55),
    "676633": RV(S1, RT, ro="r3x4", maat=(1.0, 1.72), zs=0.78, nb=4, dp=None, luik=R("zwart"), luikh=0.66, dk="flesgroen", plint=Z_, ph=0.55, vast=1),
    "661308": RV(("steen_licht", (0.80, 0.68, 0.55)), ("pan_donker", (1.30, 1.45, 1.05)), ro="klein", minl=2.5, dp=None, sier=V("zink"), golf=False, goot=V("zink"), voor=(0.235, 0.972), extra="kapelpoort", nb=2),
    "660383": RV(S2, DP, ro="stolp", sier=WIT, golf=False),
    "675006": RV(S1, RT, ro="r4x4", maat=(1.3, 1.5), luik=R("zwart"), plint=Z_, ph=0.5, dk="flesgroen", bb=2.6, nt=1, rt="r4x3", mt=(1.05, 1.0), schoor=2),
    "660384": RV(S1, RT, ro="r4x4", maat=(1.3, 1.5), luik=R("zwart"), plint=Z_, ph=0.5, dk="flesgroen", bb=2.6, nt=1, rt="r4x3", mt=(1.05, 1.0), schoor=2),
    "660386": RV(("steen_oud", (1.16, 1.06, 1.00)), ("pan_bruin", (0.95, 0.72, 0.66)), dp=None, extra="schuurpoort", nb=1, ro="klein", maat=(0.5, 0.5), nt=0),
    "660385": RV(ST, DP, goot=Z_, plint=Z_, ph=0.35, ro="roede", maat=(1.25, 1.50), dk="flesgroen", bb=2.8, straat=0, voor=(-0.98, -0.17)),
    "660382": RV(ST, DP, goot=Z_, plint=Z_, ph=0.35, rc=F_plek, vast=1, kapel=0, straat=0,
                 wat=[("roede", -1.35, 0.75, 1.05, 2.10), ("roede", 0.85, 0.75, 1.05, 2.10), ("roede", 3.30, 0.75, 1.15, 2.10), ("roede", 0.40, 3.94, 2.30, 1.42), ("roede", -5.20, 0.75, 1.00, 2.00), ("strook", -3.85, 0.75, 0.62, 2.00)]),
    "660381": RV(S2, OR, ro="stolp", straat=0),
    "682583": RV(("steen_oud", (1.26, 1.14, 1.06)), ("pan_donker", (1.45, 1.42, 1.32)), koz=CREME, goot=CREME, sier=CREME, boog=1, ro="roede", maat=(1.10, 1.30), zs=0.95, luik=R("grijsgroen"), dp=None, nb=3, dk="flesgroen"),
    "672823": RV(S1, RT, ro="r3x4", maat=(1.1, 1.5), luik=R("groen"), plint=Z_, dk="flesgroen", rt="r3x3"),
    "658708": RV(ST, RT, koz=Z_, goot=Z_, plint=Z_, ph=0.45, ro="een", maat=(1.20, 1.90), zs=0.50, nb=2, dp=None, kp=[(0.5, 3.0, 3.75, "slaap3")], **kw(Z_, "slaap3", 3.0)),
    "660380": RV(ST, RT, koz=Z_, goot=Z_, plint=Z_, ph=0.45, ro="een", maat=(1.20, 1.90), zs=0.50, dk="zwart", kp=[(0.4, 2.0, 3.75, "slaap")], **kw(Z_, "slaap", 2.0)),
    "660378": RV(S2, OR, ro="stolp", straat=0),
    # ---- losse huizen verderop in het dorp ----
    "660387": RV(ST, DP, goot=Z_, plint=Z_, ph=0.35, ro="roede", maat=(1.25, 1.50), dk="flesgroen", bb=2.8, straat=0, voor=(-0.98, -0.17)),
    "661318": RV(("steen_licht", (0.80, 0.67, 0.57)), OR2, ro="slaap3", maat=(2.0, 1.45), nb=4, dp=0.3, rb="slaap", m2=(1.6, 1.10), n2=4, dk="flesgroen", luifel=V("wit")),
    "662303": RV(("steen_oud", (1.10, 1.02, 1.00)), DP, koz=CREME, ro="een2", maat=(2.5, 1.25), zs=0.95, nb=2, dp=0.9, dn="pui3"),
    "660352": RV(("steen_oud", (1.10, 1.02, 1.00)), DP, ro="slaap3", maat=(2.0, 1.4), rb="slaap", m2=(1.3, 1.15)),
    "660342": RV(("stuc", (0.94, 0.88, 0.74)), ("pan_donker", (1.05, 1.15, 1.30)), koz=WIT, goot=A_, ro="roede", maat=(1.25, 1.75), erk=(0.25, 3.2), n2=4, m2=(1.1, 1.4), plint=A_, nt=2, rt="slaap"),
    "680371": RV(("steen_geel", (0.88, 0.82, 0.74)), DP, koz=A_, ro="een", maat=(1.7, 1.90), zs=0.50, nb=2, dp=None, nt=1, rt="slaap", mt=(1.35, 1.35), goot=WIT),
    "662326": RV(("steen_oud", (0.98, 0.80, 0.92)), DP, ro="een", maat=(2.3, 1.55), zs=0.75, nb=2, dp=0.1, rb="slaap", m2=(1.25, 1.20), n2=2, dk="flesgroen", schoor=2, straat=0),
    "679805": RV(("rabat", R("wit")), DP, koz=Z_, goot=Z_, ro="een2", maat=(1.65, 1.45), zs=0.85, nb=2, dp=None, nt=2, rt="een", mt=(0.95, 1.10), st=1.9, plint=Z_, ph=0.3, schoor=0, straat=0),
    "677912": RV(("steen_geel", (0.86, 0.72, 0.62)), DB, ro="een", maat=(1.8, 1.45), nb=2, dp=0.9, dk="groen", nt=1, rt="slaap3", mt=(2.1, 1.15), straat=0),
    "664979": RV(("steen_bruin", (0.76, 0.74, 0.68)), DB, rc=F_kaal, vast=1, sier=WIT, goot=WIT, dk="navy", schoor=1),
    "744282": RV(("steen_bruin", (0.88, 0.84, 0.78)), DB, ro="klein", maat=(0.8, 1.1), straat=0),
    "663654": RV(("rabat", R("zwart")), OR2, ro="klein", maat=(0.9, 0.8), zs=1.15, dk="zwart", bb=4.6, straat=0),
    "674479": RV(("steen_oud", (0.98, 1.02, 1.04)), ("pan_donker", (0.92, 0.94, 0.88)), ro="roede", maat=(1.15, 1.55), luik=R("zwart"), nb=4, dp=None, nt=2, rt="roede", goot=Z_, plint=Z_, dk="flesgroen", straat=0),
    "662255": RV(("rabat", R("zwart")), DP, schuurdeur=VF(0.030, 0.026, 0.040), goot=Z_, ro="klein", maat=(1.2, 0.8), zs=1.1, straat=0),
    "663686": RV(("steen_oud", (0.98, 1.02, 1.04)), ("riet", (1.20, 1.18, 1.18)), ro="roede", maat=(1.15, 1.55), luik=R("zwart"), dk="flesgroen", goot=Z_, straat=0),
    "662225": RV(ST, ("pan_donker", (0.72, 0.72, 0.76)), koz=Z_, goot=Z_, top_hout=R("zwart"), th=2.6, ro="pui3", maat=(2.9, 1.95), zs=0.25, nt=1, rt="smalr", mt=(2.6, 1.3), dk="zwart", schoor=0, straat=0),
    "666001": RV(("stuc", (0.95, 0.94, 0.92)), ("pan_donker", (1.05, 1.02, 1.0)), koz=A_, goot=WIT, ro="slaap", maat=(1.7, 1.45), nt=1, rt="pui3", mt=(2.6, 1.9), schoor=0, straat=0),
    "665998": RV(ST, ("pan_oranje", (0.62, 0.52, 0.60)), ro="slaap3", maat=(2.0, 1.45), schoor=0, straat=0),
    "659487": RV(("steen_oud", (0.86, 0.80, 0.84)), ("pan_oranje", (0.80, 0.70, 0.78)), goot=V("antraciet"), ro="slaap3", maat=(2.0, 1.45), erk=(0.32, 2.4), nb=2, dp=0.9, nt=1, rt="slaap3", mt=(2.4, 1.30), schoor=0, straat=0),
    "659488": RV(("steen_oud", (0.86, 0.80, 0.84)), ("pan_oranje", (0.72, 0.64, 0.74)), ro="slaap3", maat=(2.2, 1.50), nb=2, dp=0.1, nt=1, rt="slaap3", mt=(2.0, 1.25), dk="flesgroen", schoor=0, straat=0),
    "659490": RV(("steen_bruin", (0.50, 0.48, 0.51)), ("pan_oranje", (0.78, 0.70, 0.78)), rc=F_plek, vast=1, plint=V("grijs"), ph=0.3, dk="flesgroen", schoor=0, straat=0,
                 wat=[("smalr", -0.52, 3.42, 1.45, 1.12), ("kist", -0.50, 3.18, 1.42, 0.20, V("bruin"), 0.24), ("deur", -1.92, 0.1, 0.92, 2.05), ("boog", -2.00, 2.10, 1.08, 0.58), ("slaap3", 0.30, 0.72, 2.15, 1.52)]),
    "659501": RV(("steen_bruin", (0.50, 0.48, 0.51)), ("pan_oranje", (0.70, 0.62, 0.72)), rc=F_plek, vast=1, goot=V("blauw"), plint=V("grijs"), ph=0.3, dk="blauw", schoor=0, straat=0,
                 wat=[("smalr", 1.05, 3.42, 1.38, 1.12, V("blauw")), ("klein", 1.52, 5.42, 0.42, 0.46), ("deur", -0.40, 0.1, 0.92, 2.05), ("boog", -0.48, 2.10, 1.08, 0.58), ("slaap3", 1.82, 0.72, 2.15, 1.52)]),
    "682121": RV(("steen_bruin", (0.54, 0.51, 0.54)), DB, ro="slaap", maat=(1.35, 1.35), nb=3, dp=None, nt=1, rt="slaap3", mt=(2.1, 0.85), schoor=0, straat=0),
    "729486": RV(("steen_oud", (1.08, 0.94, 0.92)), ("pan_donker", (0.66, 0.66, 0.70)), ro="roede", maat=(1.9, 1.55), luik=R("zwart"), nb=2, dk="flesgroen", rb="roede", m2=(1.3, 1.2), schoor=3, straat=0, **kw(A_, "slaap3", 1.7)),
    "729487": RV(("steen_oud", (1.08, 0.94, 0.92)), ("pan_donker", (0.66, 0.66, 0.70)), ro="roede", maat=(1.9, 1.55), luik=R("zwart"), nb=2, dk="flesgroen", rb="roede", m2=(1.3, 1.2), schoor=3, straat=0, **kw(A_, "slaap3", 1.7)),
    # ---- oude boerderijen en grote huizen, soort en dak afgelezen van de open luchtfoto ----
    "728844": RV(ST, DP, koz=A_, goot=V("grijs"), ro="een2", maat=(1.9, 1.7), dk="antraciet", rb="een", m2=(1.6, 1.4), straat=0, schoor=0),
    "660348": RV(S1, DP, ro="schuif", maat=(1.15, 1.75), nb=5, dp=0.5, luik=R("groen"), plint=A_, dk="flesgroen", rb="schuif", m2=(1.0, 1.4), nt=1, rt="slaap", mt=(1.1, 1.2)),
    # ---- naar eigen foto's ----
    "664983": RV(("rabat", R("babyblauw")), OR2, dk="zwart", goot=V("grijs"), rc=F_houthuis, voor=(0.32, 0.95), schoor=2, vast=1, voortuin=1, pijpen=2),
    "660310": RV(("steen_geel", (0.72, 0.80, 0.98)), DP, dk="wit", voor=(0.32, 0.95), gevels=steenhuis.gevels, vast=1, voortuin=1, schoorb=1.0),
    "659444": RV(("steen_geel", (0.66, 0.61, 0.47)), ("pan_donker", (1.30, 1.22, 1.14)), dk="wit", goot=VF(0.40, 0.38, 0.32), rc=F_bung77, straat=0, schoor=0, vast=1, voortuin=1, dr=[(0.30, 0.62), (0.46, 0.62), (0.64, 0.62), (0.72, 0.62)]),
    # ---- straten in het dorp, nog eens vergeleken ----
    "682122": RV(("steen_oud", (0.96, 1.02, 1.12)), ("pan_bruin", (0.60, 0.60, 0.62)), voor=(0.96, -0.28), goot=Z_, ro="slaap3", maat=(2.0, 1.55), zs=0.72, nb=1, dp=None, erk=(0.45, 2.1), schoor=1, **kw(A_, "slaap3", 1.7)),
    "668424": dict(kies=1, voor=(0.94, -0.34)),
    "675331": dict(kies=1, voor=(0.94, -0.34)),
    "673388": RV(("steen_licht", (1.02, 0.94, 1.02)), OR, rc=F_blind, vast=1, schoor=0),
    "673386": RV(("steen_licht", (1.02, 0.94, 1.02)), OR, rc=F_blind, vast=1, schoor=0),
    "663663": RV(("steen_licht", (0.94, 0.80, 0.70)), OR, goot=V("flesgroen"), schuurdeur=Z_, straat=0, schoor=0),
    # ---- losse huizen buiten het midden van de Dorpsweg, elk raam op zijn plek (rc=F_plek in recept_rij.py) ----
    "660348": RV(("steen_oud", (0.98, 1.02, 1.06)), ("pan_donker", (1.85, 1.68, 1.18)), rc=F_plek, vast=1, luik=R("bruin"), plint=V("grijs"), ph=0.45, schoor=2,
                 kp=[(0.52, 1.6, 5.0, "roede", "punt")], **kw(WIT, "roede", 2.0),
                 wat=[("boog+", x, 0.65, 1.20, 2.05) for x in (-5.25, -2.25, 0.75, 3.65)], rechts=[("boog+", x, 0.75, 1.1, 1.85) for x in (-10.6, -6.2)]),
    # Distelvink, Reigersbek en Prinsenlaan: losse topgevels
    "677902": RV(("steen_oud", (1.12, 1.17, 1.34)), ("pan_donker", (0.95, 0.90, 0.84)), rc=F_plek, vast=1, kopdicht=1, dk="groen", goot=V("antraciet"), schoor=0, straat=0,
                 wat=[("slaap", -1.25, 3.55, 0.95, 1.12), ("slaap", 0.05, 3.55, 0.95, 1.12), ("een2", -4.40, 0.76, 2.35, 1.48), ("een2", -0.60, 0.76, 2.35, 1.48), ("deur", 3.60, 0.1, 0.96, 2.10)]),
    "681241": RV(("steen_geel", (0.70, 0.66, 0.62)), DP, rc=F_plek, vast=1, dk="wit", goot=ZINK, kap=("rabat", R("lei")), schoor=0, straat=0,
                 wat=[("klein", -3.60, 1.25, 0.95, 1.10), ("vlak", -0.80, 0.0, 7.2, 3.10, ("steen_licht", (0.70, 0.60, 0.58)))], hoog=[("klein", -0.62, 4.25, 0.80, 1.00)]),
    "664996": RV(("steen_bruin", (0.98, 1.16, 1.20)), ("pan_bruin", (1.05, 0.78, 0.80)), rc=F_plek, vast=1, dk="groen", schoor=0, straat=0,
                 wat=[*[("vlak", x, 5.72, w, 3.0, ("rabat", R("navy"))) for x, w in ((-3.4, 3.8), (0.4, 0.58), (1.0, 3.3))], ("slaap3", -1.30, 4.30, 3.40, 1.32), ("een2", -2.95, 0.70, 2.60, 1.55), ("deur", 0.35, 0.1, 0.96, 2.10), ("smalr", 1.90, 0.80, 1.85, 1.38)]),
    "682522": RV(("steen_bruin", (0.80, 0.80, 0.80)), DP, rc=F_plek, vast=1, plint=V("antraciet"), ph=0.62, dk="wit", goot=WIT, luik=R("zwart"), kap=("verf", V("antraciet")), kp=[(0.47, 1.30, 3.85, "slaap")], schoor=0, straat=0,
                 wat=[("een2", -1.70, 0.72, 1.10, 2.10), ("vlak", -2.35, 0.72, 0.60, 2.10, ("rabat", R("zwart"))), ("stolp", 2.05, 0.72, 2.65, 2.08), ("stolp", 5.62, 0.72, 2.35, 2.08), ("kist", 1.95, 2.42, 2.85, 0.16, V("antraciet"), 0.22)]),
    "672866": RV(ST, DP, koz=A_, ro="een", maat=(1.2, 1.5), nb=1, dp=0.75, kap=("rabat", R("antraciet")), kraam=("slaap", 1.4), schoor=0, straat=0),
    "660345": RV(("steen_geel", (0.62, 0.66, 0.74)), ("pan_donker", (1.50, 1.36, 1.20)), rc=F_plek, vast=1, dk="wit", schoor=1, plint=VF(0.10, 0.045, 0.035), ph=0.5,
                 wat=[("een2", -4.9, 0.75, 2.4, 1.45), ("dubbel", -0.5, 0.1, 2.2, 2.15), ("klein", 2.7, 0.75, 0.8, 1.45), ("een2", 3.65, 0.75, 1.9, 1.45)]),
    "674730": RV(("steen_oud", (1.60, 1.02, 0.78)), RT, rc=F_plek, vast=1, luik=R("wit"), schoor=1,
                 wat=[("slaap", -2.6, 3.75, 1.6, 1.1), ("slaap", 0.75, 3.75, 1.6, 1.1), ("stolp+", -3.4, 0.75, 1.8, 1.6), ("stolp+", 1.4, 0.75, 2.1, 1.6)]),
    "682012": RV(ST, ("pan_bruin", (0.95, 0.85, 0.80)), koz=A_, rc=F_plek, vast=1, open=1, dk="antraciet", schoor=0, plint=V("grijs"), ph=0.3,
                 wat=[("slaap", x, 3.7, 1.3, 1.3) for x in (-2.2, 0.9, 4.0, 7.1, 9.5)] + [("een", x, 0.6, 2.0, 1.7) for x in (-2.0, 0.9, 5.4, 8.6)]
                     + [("scherm", x - 0.1, 2.42, 2.2, 1.1, V("donkerrood")) for x in (-2.0, 0.9, 5.4, 8.6)] + [("deur", 3.6, 0.1, 1.0, 2.15)],
                 rechts=[("pui3", -4.0, 3.55, 2.6, 2.1, WIT), ("balkon", -4.2, 3.5, 3.0, 1.0, A_), ("slaap", -1.7, 6.6, 1.1, 1.0)]),
    "666623": RV(("steen_licht", (1.05, 0.86, 0.78)), DP, rc=F_plek, vast=1, sier=VF(0.56, 0.36, 0.09), goot=VF(0.56, 0.36, 0.09), luik=R("zwart"), schoor=0,
                 wat=[("boog", -0.55, 4.15, 1.1, 1.35), ("roede+", -2.9, 0.80, 1.1, 1.5), ("roede+", 1.5, 0.80, 1.1, 1.5)]),
    "666396": RV(("steen_licht", (1.05, 0.86, 0.78)), DP, ro="roede", maat=(1.1, 1.45), nb=2, dp=0.85, straat=0, dk="wit", kp=[(0.45, 1.9, 4.2, "slaap")], **kw(WIT, "slaap", 1.9)),
    "666397": RV(("steen_licht", (1.05, 0.86, 0.78)), DP, ro="roede", maat=(1.1, 1.45), nb=2, dp=0.15, straat=0, dk="wit", kp=[(0.55, 1.9, 4.2, "slaap")], **kw(WIT, "slaap", 1.9)),
    "674724": RV(("steen_oud", (1.30, 1.28, 1.07)), DP, rc=F_plek, vast=1, schoor=3, dk="wit",
                 wat=[("strook", -3.0, 4.35, 0.8, 0.45), ("strook", -2.05, 4.35, 1.05, 0.45, A_), ("een", 1.5, 3.55, 2.1, 1.2), ("een2", 1.2, 0.75, 2.6, 1.45), ("deur", -2.9, 0.1, 0.98, 2.12), ("klein", -1.5, 0.95, 0.9, 1.2)]),
    "660349": RV(ST, ("pan_donker", (1.25, 1.38, 0.95)), koz=Z_, rc=F_plek, vast=1, dk="zwart", schoor=1, plint=V("grijs"), ph=0.25, kp=[(0.50, 1.0, 4.5, "een2")], **kw(WIT, "een2", 1.4),
                 wat=[("r2x3", -3.3, 0.65, 0.95, 2.35), ("r3x3", -0.95, 0.65, 1.6, 2.35), ("deur", 2.1, 0.1, 0.95, 2.25)]),
    "663656": RV(ST, ("pan_donker", (0.80, 0.78, 0.76)), koz=Z_, rc=F_plek, vast=1, schoor=0, dk="zwart",
                 wat=[("klein", x, 1.45, 0.55, 0.45) for x in (-4.3, -2.6, -0.8, 1.0)], rechts=[("boog", -1.0, 1.9, 0.8, 1.0)]),
    "662282": RV(("steen_bruin", (0.56, 0.52, 0.53)), DP, rc=F_plek, vast=1, goot=V("antraciet"), sier=V("antraciet"), top_hout=R("lei"), th=1.3, schoor=0, dk="antraciet",
                 wat=[("slaap", -0.95, 3.55, 0.95, 1.10), ("een2", -3.3, 0.75, 1.4, 1.45), ("slaap3", -0.9, 0.70, 2.9, 1.5)],
                 hoog=[("slaap", 1.55, 4.75, 1.15, 1.35), ("slaap", 1.95, 6.85, 1.05, 1.15)]),
    "679876": RV(("steen_bruin", (0.56, 0.52, 0.53)), DP, rc=F_plek, vast=1, goot=V("antraciet"), sier=V("antraciet"), top_hout=R("lei"), th=2.6, schoor=0, dk="antraciet",
                 wat=[("slaap", -2.6, 4.75, 1.15, 1.35), ("slaap", -2.9, 6.85, 1.05, 1.15), ("slaap3", -2.6, 0.70, 2.6, 1.5), ("deur", 0.8, 0.1, 0.98, 2.12), ("klein", 0.8, 3.5, 0.9, 1.1)]),
    "662323": RV(("steen_licht", (0.62, 0.48, 0.46)), ("pan_donker", (1.15, 1.05, 1.00)), koz=V("donkerrood"), goot=V("donkerrood"), rc=F_plek, vast=1, schoor=0, dk="donkerrood",
                 wat=[("een2", -5.7, 1.35, 2.3, 1.35), ("pui3", -1.4, 0.95, 3.4, 1.95), ("dubbel", 5.2, 0.1, 2.4, 2.2), ("een2", 8.0, 0.9, 1.4, 1.3), ("kist", 4.4, 2.75, 5.2, 0.35, None, 1.3)]),
    "661324": RV(("rabat", R("wit")), ("pan_oranje", (0.42, 0.34, 0.42)), rc=F_plek, vast=1, schoor=0, plint=VF(0.10, 0.034, 0.027), ph=0.55, dk="grijs",
                 wat=[("een", 1.2, 0.85, 0.9, 1.5), ("een", 3.4, 0.65, 2.6, 1.7)], rechts=[("een", -3.2, 0.65, 1.3, 1.75), ("een", 0.2, 0.75, 0.8, 1.5), ("dubbel", 2.4, 0.1, 2.2, 2.15)]),
    "661303": RV(("rabat", R("zwart")), DP, rc=F_plek, vast=1, sier=WIT, schoor=0, dk="zwart",
                 wat=[("roede", -2.85, 3.35, 1.25, 1.25), ("roede", 1.6, 3.35, 1.25, 1.25), ("boogdeur", -0.85, 0.1, 1.7, 2.75, VF(0.30, 0.42, 0.52)), ("rond", -0.32, 6.35, 0.55, 0.55)]),
    "662964": RV(("steen_oud", (1.30, 1.12, 1.08)), DP, rc=F_plek, vast=1, goot=V("flesgroen"), sier=V("flesgroen"), schoor=0, dk="flesgroen",
                 wat=[("een", -1.0, 2.1, 0.75, 1.25), ("een", 0.5, 0.5, 1.25, 1.0), ("een", -2.6, 0.5, 1.25, 1.0)]),
    "682512": RV(("steen_geel", (0.65, 0.63, 0.68)), DP, rc=F_plek, vast=1, schoor=1, plint=VF(0.10, 0.045, 0.038), ph=0.7, dk="wit",
                 wat=[("strook", 0.02, 7.0, 0.42, 0.75), ("een", -1.4, 3.85, 0.85, 1.15), ("een", -0.35, 3.85, 0.85, 1.15), ("een", 0.70, 3.85, 0.85, 1.15), ("een2", -1.4, 0.80, 3.0, 1.55)]),
    "728039": RV(("steen_rood", (1.05, 0.92, 0.88)), ("pan_donker", (0.78, 0.76, 0.76)), rc=F_plek, vast=1, schoor=0, dk="antraciet",
                 wat=[("deur", -4.6, 0.1, 1.0, 2.2), ("pui3", -1.2, 0.12, 4.6, 2.3)], hoog=[("een2", -0.9, 3.75, 1.35, 1.5), ("een2", 1.5, 3.75, 1.35, 1.5), ("strook", 0.75, 7.6, 0.45, 1.7)]),
    "728041": RV(("steen_rood", (1.05, 0.92, 0.88)), ("pan_donker", (0.78, 0.76, 0.76)), rc=F_plek, vast=1, schoor=0, dk="antraciet",
                 wat=[("deur", -4.6, 0.1, 1.0, 2.2), ("pui3", -1.2, 0.12, 4.6, 2.3)], hoog=[("een2", -0.9, 3.75, 1.35, 1.5), ("een2", 1.5, 3.75, 1.35, 1.5), ("strook", 0.75, 7.6, 0.45, 1.7)]),
    "664993": RV(("steen_oud", (1.14, 1.10, 1.20)), ("pan_donker", (1.40, 1.35, 1.00)), rc=F_plek, vast=1, schoor=1, dk="wit", kpf=1, kp=[(0.34, 2.1, 6.75, "slaap")], **kw(WIT, "slaap", 2.2),
                 wat=[("garage", 0.1, 0.05, 2.4, 2.15), ("garage", 3.3, 0.05, 2.4, 2.15), ("een2", -3.0, 3.45, 1.9, 1.35), ("pui3", -3.0, 0.15, 2.0, 2.15)], hoog=[("een2", -0.2, 4.55, 1.45, 1.15)]),
    "661284": RV(("steen_oud", (1.32, 1.08, 1.05)), ("pan_donker", (1.30, 1.22, 1.08)), rc=F_plek, vast=1, goot=V("donkerrood"), dk="bruin", schoor=0, **kw(WIT, "slaap3", 2.6),
                 wat=[("een", -3.7, 0.80, 1.9, 1.45, V("bruin")), ("vlak", -0.35, 0.10, 0.95, 2.35, ("verf", WIT)), ("deur", 0.65, 0.1, 0.98, 2.2), ("een2", 4.1, 0.80, 2.6, 1.45, V("bruin"))]),
    "681790": RV(("steen_oud", (1.22, 1.04, 1.00)), OR, rc=F_plek, vast=1, luik=R("flesgroen"), goot=V("flesgroen"), sier=V("flesgroen"), schoor=1, dk="flesgroen",
                 wat=[("tee+", -1.30, 0.70, 1.0, 1.85), ("tee+", 1.05, 0.70, 1.0, 1.85), ("slaap", -0.15, 3.45, 1.1, 1.05)], rechts=[("een", -5.2, 0.8, 1.0, 1.5), ("deur", -2.4, 0.1, 0.95, 2.12)]),
    "681382": RV(("steen_bruin", (0.52, 0.50, 0.50)), OR2, rc=F_plek, vast=1, dk="zwart", schoor=2, kpf=1, kp=[(0.72, 1.6, 4.35, "slaap")], **kw(WIT, "slaap", 1.7),
                 wat=[("een2", -0.25, 0.75, 1.9, 1.55), ("luifel", -0.35, 2.36, 2.2, 0.2, WIT, 0.5)]),
    "681383": RV(("steen_oud", (1.02, 0.94, 0.94)), OR2, rc=F_plek, vast=1, dk="wit", schoor=2, kp=[(0.45, 2.6, 4.7, "slaap3")], **kw(WIT, "slaap3", 2.6),
                 wat=[("slaap3", -1.3, 0.75, 2.6, 1.5), ("deur", 2.9, 0.1, 0.98, 2.12)]),
    "660164": RV(("steen_bruin", (0.52, 0.50, 0.50)), OR2, rc=F_plek, vast=1, dk="zwart", schoor=1, **kw(WIT, "slaap3", 2.4),
                 wat=[("een2", -9.3, 0.75, 2.2, 1.45), ("deur", -6.0, 0.1, 0.98, 2.12), ("slaap3", -3.6, 0.75, 2.6, 1.45), ("slaap3", 2.0, 0.75, 2.4, 1.45), ("een2", 6.4, 0.75, 1.8, 1.4)],
                 rechts=[("dubbel", 1.2, 0.1, 2.1, 2.3), ("erker", -2.9, 0.70, 2.3, 1.55, None, 0.45)]),
    "682468": RV(("steen_oud", (0.40, 0.68, 1.02)), ("pan_donker", (1.40, 1.48, 1.28)), rc=F_plek, vast=1, dk="zwart", schoor=1, goot=V("antraciet"), kp=[(0.27, 1.35, 4.55, "een"), (0.53, 1.35, 4.55, "een"), (0.79, 1.35, 4.55, "een")],
                 kap=("verf", V("lood")), kraam=("een", 1.5), wat=[("een2", -4.0, 0.80, 2.1, 1.55), ("deur", -0.9, 0.1, 1.0, 2.15), ("een2", 1.65, 0.80, 1.75, 1.45), ("kist", 1.5, 2.35, 2.1, 0.22, V("antraciet"), 0.2)]),
    "657581": RV(("stuc", (1.05, 1.05, 1.03)), OR2, rc=F_plek, vast=1, dk="wit", schoor=1, plint=Z_, ph=0.35, kpf=1, kp=[(0.56, 2.7, 4.7, "slaap3")], **kw(WIT, "slaap3", 2.6),
                 wat=[("deur", -1.55, 0.1, 0.95, 2.12), ("erker", 0.35, 0.72, 2.6, 1.55, None, 0.55), ("klein", -3.7, 1.0, 0.8, 1.2)]),
    "660297": RV(("steen_bruin", (0.66, 0.60, 0.58)), OR2, rc=F_plek, vast=1, dk="wit", schoor=0, wat=[("slaap", -1.6, 3.65, 1.4, 1.0), ("slaap", 0.75, 3.65, 1.4, 1.0), ("een2", -1.8, 0.80, 2.2, 1.45), ("deur", 2.2, 0.1, 0.98, 2.12)]),
    "661372": RV(("steen_oud", (1.12, 0.92, 0.90)), ("pan_donker", (1.10, 1.00, 0.95)), rc=F_plek, vast=1, goot=V("flesgroen"), sier=V("flesgroen"), schoor=1, dk="flesgroen",
                 wat=[("slaap", 3.9, 5.6, 1.2, 1.2), ("slaap3", 3.2, 3.0, 2.4, 1.3), ("een2", 2.4, 0.75, 1.8, 1.45), ("een2", 4.9, 0.75, 1.8, 1.45), ("deur", -1.0, 0.1, 0.98, 2.12), ("een", -7.0, 0.8, 1.6, 1.3)]),
    "664981": RV(("steen_oud", (1.02, 0.97, 1.06)), ("pan_oranje", (0.84, 0.80, 0.88)), rc=F_plek, vast=1, schoor=1, dk="wit",
                 wat=[("een2", -2.7, 0.75, 2.4, 1.5), ("deur", 1.2, 0.1, 0.98, 2.12), ("slaap", -2.2, 3.6, 1.5, 1.25), ("slaap", 0.4, 3.6, 1.5, 1.25)]),
}
# fmt: on
