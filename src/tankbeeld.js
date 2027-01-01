// De winkel van het tankstation in beeld: de schappen, de klant, de beker die volloopt, en wat jij in je hand hebt. De vormen staan in
// tankvorm.js, wat er gebeurt in tankstation.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { getal, t } from './taal.js';
import { DEUR, GOED, MEUBELS, POMPEN, stand, totaal, ZAAL } from './tankstation.js';
import {
  beker,
  BROODKOP,
  glas,
  K,
  koffie,
  KOELKOP,
  KOFFIEKOP,
  LAMPEN,
  METER,
  PUI,
  SCHERM,
  SPUL,
  straal,
  TUIT,
  WASBORD,
  zaal,
} from './tankvorm.js';
import { BUITEN, f, glasfrag, klem, plaats, uv, vert, winkellicht, Winkelbeeld } from './winkelbeeld.js';

const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.62,1.60,1.50)',
  om: ['vec3(.225,.225,.22)', 'vec3(.33,.33,.32)'],
  extra: `{
      // licht uit de koeling en uit de vitrine
      vec3 d=vec3(6.8,clamp(p.y,.3,1.9),clamp(p.z,-1.5,1.))-p;float q=dot(d,d)+.25;d/=sqrt(q);
      L+=vec3(.50,.60,.68)*max(dot(n,d)*.7+.3,0.)/(q+.5);
      d=vec3(clamp(p.x,4.8,6.2),1.3,-2.6)-p;q=dot(d,d)+.2;d/=sqrt(q);
      L+=vec3(.62,.44,.22)*max(dot(n,d)*.7+.3,0.)/(q+.4);
    }`,
});
const VLAKKEN = {
  scherm: [0, 0, 620, 380],
  was: [0, 390, 800, 356],
  koel: [0, 760, 640, 53],
  koffie: [0, 820, 480, 76],
  brood: [500, 820, 520, 62],
  krant: [640, 0, 200, 270],
  bon: [860, 0, 150, 284],
  pin: [860, 300, 150, 76],
};
const KASSA = { rij: 104, hoog: 126, breed: 190, links: 16, tussen: 9 }; // de zes vakken met pompen op het scherm
const eigen = (b, z) => `${b[0] < b[1] ? `(p.${z}-${f(b[0])})/${f(b[1] - b[0])}` : '0.'}`;
const [SX0, SX1, SY0, SY1] = SCHERM,
  [MZ0, MZ1, MY0, MY1] = METER;
/** buiten is hier geen dorp maar een provinciale weg met weiland, en de twee pompen aan de overkant */
const WEG = BUITEN.replace('if(x<4.6&&g.y<nok){', 'if(false){')
  .replace('float boom=texture', 'float boom=.4*texture')
  .replace(
    'return c;\n    }',
    `{
        float tp=(19.1+u0)/af;
        vec3 h=uOogK+d*tp;
        for(int i=0;i<2;i++){
          float e=h.z-(i==0?15.6:.9);
          if(abs(e)<1.3&&h.y<.17&&h.y>0.)c=afwerking(vec3(.30,.29,.27)*dl);
          if(abs(e)<.48&&h.y>.17&&h.y<1.85)c=afwerking((h.y>1.1&&h.y<1.6?vec3(.03):abs(h.y-1.66)<.03||abs(h.y-1.1)<.03?vec3(.42,.03,.02):vec3(.62))*dl);
        }
      }
      return c;
    }`,
  );

const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec2 uStand; // welke pomp oplicht, en hoe vol de beker is
    out vec4 o;
    ${WEG}
    float ruis(vec2 p){return texture(tRuis,p).r;}
    vec3 verpakking(int i){
      return i==0?vec3(.52,.05,.03):i==1?vec3(.62,.36,.03):i==2?vec3(.56,.10,.28):i==3?vec3(.04,.26,.10):i==4?vec3(.03,.14,.38):i==5?vec3(.60,.20,.03):
        i==6?vec3(.20,.07,.33):i==7?vec3(.10,.40,.44):i==8?vec3(.60,.55,.40):i==9?vec3(.17,.08,.04):i==10?vec3(.34,.46,.06):vec3(.45,.03,.10);
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n),R=reflect(-V,n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=ruis(m*.21),fijn=ruis(m*2.3);
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(3.4,3.35,3.1));return;}
      if(vK==${K.KOUD}){licht(vec3(.80,.95,1.05)*(.75+.25*smoothstep(.1,1.9,p.y)));return;}
      if(vK==${K.WARM}){licht(vec3(1.0,.72,.38)*(.55+.5*smoothstep(.6,1.4,p.y)));return;}
      if(vK==${K.SCHERM}){
        vec2 u=vec2((p.x-${f(SX0)})/${f(SX1 - SX0)},(p.y-${f(SY0)})/${f(SY1 - SY0)});
        vec3 c=tekst(${uv(VLAKKEN.scherm, 'u.x', 'u.y')});
        // de pomp die aan de beurt is krijgt een rand
        if(uStand.x>=0.){
          vec2 b=vec2(mod(uStand.x,3.),floor(uStand.x/3.)),q=vec2(u.x*620.,(1.-u.y)*380.)-vec2(${f(KASSA.links + KASSA.breed / 2)}+b.x*${f(KASSA.breed + KASSA.tussen)},${f(KASSA.rij + KASSA.hoog / 2)}+b.y*${f(KASSA.hoog + KASSA.tussen)});
          vec2 e=abs(q)-vec2(${f(KASSA.breed / 2)},${f(KASSA.hoog / 2)});
          float r=max(e.x,e.y);
          if(r<5.&&r>-9.)c=vec3(1.5,.95,.05);else if(r<=-9.)c+=vec3(.16,.10,.0);
        }
        licht(c*1.25);return;
      }
      if(vK==${K.METER}){
        // een balk met twee streepjes: daartussen is de beker goed
        float x=(p.z-${f(MZ0)})/${f(MZ1 - MZ0)},y=(p.y-${f(MY0)})/${f(MY1 - MY0)},v=max(uStand.y,0.);
        bool goed=x>${f(GOED[0])}&&x<${f(GOED[1])};
        vec3 c=goed?vec3(.02,.16,.05):vec3(.02,.025,.03);
        if(y>.2&&y<.8&&x<v)c=v>${f(GOED[1])}?vec3(1.3,.16,.04):goed||v>${f(GOED[0])}?vec3(.12,1.15,.25):vec3(.95,.55,.16);
        if(abs(x-${f(GOED[0])})<.008||abs(x-${f(GOED[1])})<.008)c=vec3(1.2);
        licht(c);return;
      }
      if(vK==${K.BORDEN}){
        vec3 c=p.y<1.9?tekst(${uv(VLAKKEN.brood, eigen(BROODKOP, 'x'), `(p.y-${f(BROODKOP[2])})/${f(BROODKOP[3] - BROODKOP[2])}`)}):
          p.z<1.3?tekst(${uv(VLAKKEN.koel, eigen(KOELKOP, 'z'), `(p.y-${f(KOELKOP[2])})/${f(KOELKOP[3] - KOELKOP[2])}`)}):
          tekst(${uv(VLAKKEN.koffie, eigen(KOFFIEKOP, 'z'), `(p.y-${f(KOFFIEKOP[2])})/${f(KOFFIEKOP[3] - KOFFIEKOP[2])}`)});
        licht(c*1.15);return;
      }
      if(vK==${K.PIN}){licht(tekst(${uv(VLAKKEN.pin, '1.-(p.x-3.711)/.068', '(p.y-1.095)/.055')})*1.1);return;}
      if(vK==${K.POSTER})k=tekst(${uv(VLAKKEN.was, `1.-(p.x-${f(WASBORD[0])})/${f(WASBORD[1] - WASBORD[0])}`, `(p.y-${f(WASBORD[2])})/${f(WASBORD[3] - WASBORD[2])}`)});
      else if(vK==${K.KRANT}){
        float z=(p.z-1.155)/.34,i=floor(z),u=(fract(z)*.34)/.27,y=fract((p.y-.28)/.24-.02);
        k=tekst(${uv(VLAKKEN.krant, 'clamp(u,0.,1.)', 'clamp(y*.93,0.,1.)')});
        k=mix(k,k*mix(vec3(1.),verpakking(int(i)*2+(p.y>.5?1:0))*2.2,.75),step(.5,y));
      } else if(vK==${K.BON}){k=tekst(${uv(VLAKKEN.bon, '.5-vE.z/.09', 'vE.y/.17')});}
      else if(vK==${K.VLOER}){
        vec2 g=p.xz/.45;
        float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5);
        k=vec3(.44,.44,.43)*(.88+.10*r+.14*ruis(p.xz*1.3)+.06*fijn);
        k*=1.-.4*max(naad(g.x,.008),naad(g.y,.008));
        glans=.13;ruw=70.;
      } else if(vK==${K.MUUR}){k=vec3(.76,.76,.73)*(.96+.06*vuil);}
      else if(vK==${K.PLAFOND}){
        vec2 g=p.xz/.6;
        k=vec3(.74,.74,.72)*(.95+.06*fijn)*(1.-.25*max(naad(g.x,.012),naad(g.y,.012)));
      } else if(vK==${K.HOUT}||vK==${K.DONKER}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=ruis(vec2(u.x*3.1,u.y*.22)),r=ruis(vec2(u.x*11.,u.y*.6)+.3);
        k=(vK==${K.HOUT}?vec3(.56,.38,.21):vec3(.075,.072,.07))*(.78+.26*q+.16*r);glans=.07;ruw=40.;
      } else if(vK>=${K.FLES}&&vK<${K.FLES}+6){
        int i=vK-${K.FLES};
        k=i==0?vec3(.36,.58,.70):i==1?vec3(.05,.018,.01):i==2?vec3(.66,.28,.02):i==3?vec3(.10,.36,.08):i==4?vec3(.58,.05,.05):vec3(.72,.70,.62);
        // een etiket; in de hand telt de eigen maat
        float y=vE.x>1.?(vE.x>6.?mod(vE.y-.17,.365):mod(vE.y-.14,.44)):vE.y;
        if(y>.07&&y<.135)k=mix(vec3(.72),verpakking((i*5+1)%12),step(abs(y-.102),.018));
        glans=.22;ruw=80.;
      } else if(vK>=${K.PAK}&&vK<${K.PAK}+12){
        int i=vK-${K.PAK};
        k=verpakking(i);
        float y=vE.x>1.?mod(vE.y-.14,.33):vE.y;
        // een lichte vlek als opdruk, en glimmende plooien
        k=mix(k,verpakking((i*7+3)%12)*1.15+.06,step(abs(y-.10),.028)*.9);
        k*=.82+.36*ruis(m*6.);glans=.14;ruw=24.;
      } else if(vK==${K.STAAL}){k=mix(vec3(.15),vec3(.78,.78,.77),smoothstep(-.45,.7,R.y+.25*R.x));glans=.28;ruw=70.;}
      else if(vK==${K.ZWART}){k=vec3(.030)*(.85+.3*fijn);glans=.09;ruw=40.;}
      else if(vK==${K.WIT}){k=vec3(.72,.72,.70)*(.96+.06*vuil);glans=.07;ruw=40.;}
      else if(vK==${K.PAPIER}||vK==${K.BEKER}){k=vec3(.74,.72,.66);if(vK==${K.BEKER}&&vE.x<1.&&abs(vE.y-.055)<.018)k=vec3(.45,.03,.025);}
      else if(vK==${K.ROOD}){k=vec3(.47,.035,.028);glans=.09;ruw=40.;}
      else if(vK==${K.BLAUW}){k=vec3(.025,.15,.42);glans=.13;ruw=40.;}
      else if(vK==${K.GEEL}){k=vec3(.68,.42,.04);glans=.10;ruw=40.;}
      else if(vK==${K.BROOD}){k=mix(vec3(.46,.23,.065),vec3(.66,.43,.18),ruis(m*4.))*(.85+.2*n.y);glans=.05;}
      else if(vK==${K.SLA})k=mix(vec3(.10,.28,.03),vec3(.32,.46,.09),fijn);
      else if(vK==${K.KOFFIE}){k=vec3(.075,.030,.012);glans=.10;ruw=60.;}
      else if(vK==${K.MAT})k=vec3(.035)*(.6+.9*ruis(p.xz*9.));
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

/** '62,40' van 6240 */
export const euro = (c) => getal(c / 100, 2);

export class Tankbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit tankstation.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    const e = this.eigen;
    e.uStand = { value: new T.Vector2(-1, 0) };
    const { erbij, mat } = this,
      vast = mat(vert, frag, { uStand: e.uStand }),
      los = (vorm) => {
        const q = erbij(vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    this.mijn = Object.fromEntries(Object.entries(SPUL).map(([s, maak]) => [s, los(maak())]));
    this.beker = los(beker());
    this.koffie = los(koffie());
    this.straal = los(straal());
    this.sinds = 9;
    this.volk(M, model, GLSL);
    erbij(glas(), mat(vert, glasfrag(GLSL, LAMPEN), {}, { transparent: true, depthWrite: false })).renderOrder = 5;
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      k = this.W.klant,
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700, kant = 'center') => {
        x.fillStyle = kl;
        x.textAlign = kant;
        x.font = `${dik} ${maat}px Verdana, sans-serif`;
        x.fillText(tekst, a, b, breed);
      },
      vlak = ([a, b, w, h], kl) => {
        x.fillStyle = kl;
        x.fillRect(a, b, w, h);
      };
    x.textBaseline = 'alphabetic';
    {
      const { rij, hoog, breed, links, tussen } = KASSA,
        cent = stand(k?.nr ?? this.W.keer);
      vlak(VLAKKEN.scherm, '#15242c');
      vlak([0, 0, 620, 84], '#8e1d18');
      if (k?.werk === 'reken') {
        zet(t('Totaal'), 30, 58, 44, '#fff', 260, 700, 'left');
        zet('€ ' + euro(totaal(k.nr)), 592, 60, 50, '#ffe29a', 320, 700, 'right');
      } else zet(t('Kies de pomp'), 310, 58, 44, '#fff', 580);
      for (let i = 0; i < POMPEN; i++) {
        const a = links + (i % 3) * (breed + tussen),
          b = rij + Math.floor(i / 3) * (hoog + tussen),
          klaar = k?.werk === 'reken' && i === k.pomp;
        vlak([a, b, breed, hoog], klaar ? '#1f7a43' : '#2d4653');
        zet(String(i + 1), a + breed / 2, b + 74, 74, '#fff');
        zet('€ ' + euro(cent[i]), a + breed / 2, b + hoog - 14, 27, '#c9dde4', breed - 12, 400);
      }
    }
    {
      // wat een wasbeurt kost
      const [a, b, w] = VLAKKEN.was;
      vlak(VLAKKEN.was, '#1d4f86');
      zet(t('Wasstraat'), a + w / 2, b + 74, 62, '#fff', w - 40);
      [
        [t('Wassen'), '€ 9,50', '#bfe0ff'],
        [t('Wassen en drogen'), '€ 12,50', '#dff0ff'],
        [t('Met een laagje was'), '€ 15,00', '#ffffff'],
      ].forEach(([naam, prijs, kl], i) => {
        const y = b + 152 + i * 74;
        zet(naam, a + 40, y, 38, kl, 500, 400, 'left');
        zet(prijs, a + w - 40, y, 38, '#ffe29a', 220, 700, 'right');
      });
    }
    for (const [waar, tekst, kl] of [
      [VLAKKEN.koel, t('Koud drinken'), '#1a6f93'],
      [VLAKKEN.koffie, t('Verse koffie'), '#4a2a18'],
      [VLAKKEN.brood, t('Belegde broodjes'), '#9a5a14'],
    ]) {
      const [a, b, w, h] = waar;
      vlak(waar, kl);
      zet(tekst, a + w / 2, b + h * 0.72, h * 0.62, '#fff', w - 30);
    }
    {
      const [a, b, w, h] = VLAKKEN.krant;
      vlak(VLAKKEN.krant, '#f4f2ea');
      vlak([a + 12, b + 12, w - 24, 40], '#3c3c3c');
      vlak([a + 12, b + 64, w - 24, 84], '#a9b7bd');
      for (let i = 0; i < 7; i++) vlak([a + 12, b + 162 + i * 14, (w - 24) * (i % 3 === 2 ? 0.6 : 1), 6], '#8d8d88');
      void h;
    }
    {
      // de bon met de code voor de wasstraat; ook die is verzonnen
      const [a, b, w, h] = VLAKKEN.bon;
      vlak(VLAKKEN.bon, '#f7f7f2');
      zet(t('Wascode'), a + w / 2, b + 52, 28, '#222', w - 12);
      zet(String(1000 + (((k?.nr ?? 0) * 3571 + 4826) % 9000)), a + w / 2, b + 130, 50, '#8e1d18', w - 12);
      for (let i = 0; i < 24; i++) vlak([a + 16 + i * 5, b + 180, 1 + ((i * 7) % 4), 66], '#222');
      void h;
    }
    vlak(VLAKKEN.pin, '#c6d6c4');
    zet(k?.werk === 'reken' ? '€ ' + euro(totaal(k.nr)) : t('Welkom'), 935, 350, 30, '#1b2b20', 140);
    p.needsUpdate = true;
  }
  /** wat je net deed, en of het goed was */
  deed(wat, goed) {
    this.wat = wat;
    this.goed = goed;
    this.sinds = 0;
  }
  tik(dt, blik) {
    const { W, eigen: e } = this,
      tt = (this.tijd += dt),
      k = W.klant,
      nu = k ? k.nr + k.werk : '';
    this.sinds += dt;
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    if (this.nu !== nu) {
      this.nu = nu;
      this.schrijf();
    }
    e.uStand.value.set(W.pomp ?? -1, W.vul ?? 0);
    for (const q of [...Object.values(this.mijn), this.beker, this.koffie, this.straal]) q.visible = false;
    this.klant(tt, blik, k);
    this.tap(tt);
    this.hand(tt, blik);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  klant(tt, blik, p) {
    const { mensen: m } = this;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 5);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        kijkt = p.fase === 'wacht',
        op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
        weg = p.fase === 'weg',
        // met de pas naar het pinapparaat
        pint = p.werk === 'reken' && kijkt ? 0.8 : 0;
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: kijkt ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.9, 0.9) : 0,
        knik: 0.08 + 0.04 * Math.sin(tt * 1.3),
        buig: 0.02 + 0.012 * Math.sin(tt * 1.4),
        hand: [
          [op(0.3, -0.16, 1.1), 0],
          [weg ? op(0.33, 0.15, 1.12) : [3.72, 1.14, 1.3], weg ? 1 : pint],
        ],
      });
      if (weg) {
        const q = this.mijn[p.waar];
        q.visible = true;
        plaats(q.matrix, op(0.38, 0.15, p.waar === 'broodje' ? 1.1 : 1.03), p.h);
      }
    }
    m.klaar();
  }
  /** de beker onder de machine */
  tap(tt) {
    const { vul } = this.W;
    if (vul == null) return;
    const [x, y, z] = TUIT,
      h = 0.006 + 0.096 * Math.min(1, vul);
    this.beker.visible = this.koffie.visible = this.straal.visible = true;
    plaats(this.beker.matrix, [x, y, z], 0);
    plaats(this.koffie.matrix, [x, y + h, z], 0);
    const r = 0.76 + 0.24 * (h / 0.102);
    this.koffie.matrix.scale(new T.Vector3(r, 1, r));
    plaats(this.straal.matrix, [x, y + h, z + 0.002 * Math.sin(tt * 30)], 0);
    this.straal.matrix.scale(new T.Vector3(1, 1.13 - y - h, 1));
  }
  hand(tt, blik) {
    const { W, S } = this;
    if (!W.hand) return;
    const q = this.mijn[W.hand],
      kijk = S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      laag = { vloeistof: 0.16, water: 0.13, snoep: 0.1, was: 0.09 }[W.hand] ?? 0.06;
    q.visible = true;
    // rechts voor je
    plaats(
      q.matrix,
      [blik[0] + vl * 0.55 - vr * 0.24, 1.36 - laag + 0.004 * Math.sin(tt * 2), blik[1] + vr * 0.55 + vl * 0.24],
      Math.atan2(vr, vl) + (W.hand === 'was' ? Math.PI + 0.15 : W.hand === 'broodje' ? 1.1 : Math.PI / 2 + 0.25),
    );
  }
}
