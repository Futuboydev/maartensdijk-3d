// De bibliotheek in beeld: de kasten, de lezer met zijn boek, en het boek dat jij pakt, scant en wegzet. De vormen staan in
// bibliotheekvorm.js, wat er gebeurt in bibliotheek.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { DEUR, KASTEN, LETTERS, MEUBELS, MIDDEN, VAK, ZAAL } from './bibliotheek.js';
import {
  bijLetter,
  boek,
  BORDJE,
  DAKLICHT,
  K,
  LAMPEN,
  MAATBOEK,
  PLANK,
  POSTER,
  PUI,
  SCANNER,
  SCHERM,
  streep,
  TAFEL,
  vinger,
  VOOR,
  zaal,
} from './bibliotheekvorm.js';
import { KOP, LICHT } from './glsl.js';
import { t } from './taal.js';
import { f, klem, plaats, PLEIN, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

/** zoals in 'een boek over dieren' */
export const ONDERWERP = {
  dieren: () => t('dieren'),
  ruimte: () => t('de ruimte'),
  sport: () => t('sport'),
  koken: () => t('koken'),
  sprookjes: () => t('sprookjes'),
};
const BORD = {
    dieren: () => t('Dieren'),
    ruimte: () => t('De ruimte'),
    sport: () => t('Sport'),
    koken: () => t('Koken'),
    sprookjes: () => t('Sprookjes'),
  },
  /** kleur op het bord en op de kaft, en dezelfde kleur als licht */
  VERF = ['#2f7d4f', '#1d3c7a', '#c8402c', '#d99a1e', '#7a3f8f'],
  LAK = VERF.map((k) => [1, 3, 5].map((i) => (parseInt(k.slice(i, i + 2), 16) / 255) ** 2.2));
const [DA, DB, DC, DD] = DAKLICHT;
const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.75,1.58,1.30)',
  om: ['vec3(.235,.215,.185)', 'vec3(.335,.32,.29)'],
  extra: `{
      // daglicht uit het dak
      vec3 d=vec3(clamp(p.x,${f(DA)},${f(DB)}),${f(ZAAL.hoog)},clamp(p.z,${f(DC)},${f(DD)}))-p;
      float q=dot(d,d)+.5;d/=sqrt(q);
      vec3 e=vec3(5.0,5.3,5.6)*dl*max(d.y,0.)/(q+.6);
      L+=e*max(dot(n,d)*.75+.25,0.);S+=e*pow(max(dot(R,d),0.),ruw*.3)*.8;
    }`,
});
const VLAKKEN = {
  scherm: [0, 0, 480, 290],
  zoek: [500, 0, 512, 310],
  bordjes: [0, 320, 1000, 124],
  letters: [0, 460, 1024, 34],
  poster: [0, 510, 620, 294],
  kaft: [640, 510, 220, 313],
};
const [SX, SY0, SY1, SR0, SR1] = SCHERM,
  [PA, PB, PC, PD] = POSTER,
  [BH, BY0, BY1] = BORDJE,
  MID = `float[5](${MIDDEN.map(f).join(',')})`;

const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec3 uLak;
    uniform vec2 uWijs; // kast en letter waar je vinger is
    out vec4 o;
    ${PLEIN}
    float ruis(vec2 p){return texture(tRuis,p).r;}
    /** kleur van een boekrug: vijf kasten met elk vier tinten */
    vec3 rug(int i){
      int s=i/4,t=i-s*4;
      vec3 a=s==0?vec3(.045,.20,.085):s==1?vec3(.018,.055,.21):s==2?vec3(.50,.055,.028):s==3?vec3(.60,.33,.035):vec3(.21,.055,.28);
      vec3 b=s==0?vec3(.33,.40,.14):s==1?vec3(.10,.33,.47):s==2?vec3(.58,.24,.05):s==3?vec3(.55,.12,.03):vec3(.55,.18,.30);
      return t==0?a:t==1?b:t==2?mix(a,vec3(.60,.57,.48),.72):a*.45+.012;
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n),R=reflect(-V,n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=ruis(m*.21),fijn=ruis(m*2.3);
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LUCHT}){
        vec3 w=normalize(transpose(mat3(uHuis))*-V);
        licht(mix(vec3(.02,.025,.04),vec3(1.5,1.75,2.1)*(.8+.35*ruis(w.xz*.35)),uDaglicht.x*(1.-.35*uRegen)));return;
      }
      if(vK==${K.LAMP}){licht(vec3(3.5,3.2,2.6));return;}
      if(vK==${K.KAP}){licht(vec3(.95,.55,.20)*(.55+.45*smoothstep(-.3,.6,-n.y))*(.35+.65*(1.-.5*uDaglicht.x)));return;}
      if(vK==${K.LASER}){licht(vec3(2.6,.06,.04));return;}
      if(vK==${K.SCHERM}){licht(tekst(${uv(VLAKKEN.scherm, `1.-(p.z-${f(SR0)})/${f(SR1 - SR0)}`, `(p.y-${f(SY0)})/${f(SY1 - SY0)}`)})*1.3);return;}
      if(vK==${K.ZOEK}){
        float x=p.x<7.5?6.8:8.2;
        licht(tekst(${uv(VLAKKEN.zoek, '1.-(p.x-x+.255)/.51', `(p.y-${f(TAFEL + 0.135)})/.31`)})*1.25);return;
      }
      if(vK==${K.POSTER})k=tekst(${uv(VLAKKEN.poster, `(p.x-${f(PA)})/${f(PB - PA)}`, `(p.y-${f(PC)})/${f(PD - PC)}`)});
      else if(vK>=${K.ICOON}&&vK<${K.ICOON}+5){
        float j=float(vK-${K.ICOON}),u=(p.z-${MID}[vK-${K.ICOON}]+${f(BH)})/${f(2 * BH)};
        k=tekst(${uv(VLAKKEN.bordjes, '(j+clamp(u,.004,.996))/5.', `(p.y-${f(BY0)})/${f(BY1 - BY0)}`)});
      } else if(vK>=${K.TAB}&&vK<${K.TAB}+5){
        int j=vK-${K.TAB};
        float u=(p.z-${MID}[j]+${f(4 * VAK)})/${f(8 * VAK)},i=floor(u*8.),q=fract(u*8.);
        k=tekst(${uv(VLAKKEN.letters, 'u', `(p.y-${f(PLANK - 0.062)})/.058`)});
        k*=step(.03,q)*step(q,.97);
        if(float(j)==uWijs.x&&i==uWijs.y){licht(mix(vec3(1.7,1.15,.12),vec3(.02),1.-k.r));return;}
      } else if(vK==${K.KAFT})k=tekst(${uv(VLAKKEN.kaft, `vE.z/${f(MAATBOEK[2])}+.5`, `vE.y/${f(MAATBOEK[1])}+.5`)}),glans=.10;
      else if(vK==${K.LAK}){k=uLak;glans=.10;ruw=40.;}
      else if(vK==${K.VLOER}){
        // eiken planken naar achteren
        vec2 g=vec2(p.z/.16,p.x/1.9);
        g.y+=fract(sin(floor(g.x)*12.9)*437.5)*3.;
        float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5),q=ruis(vec2(p.z*3.3+r,p.x*.25)),s=ruis(vec2(p.z*12.,p.x*.7)+r);
        k=mix(vec3(.43,.27,.14),vec3(.55,.37,.205),r)*(.70+.32*q+.24*s);
        k*=1.-.55*max(naad(g.x,.012),naad(g.y,.0012));
        glans=.09;ruw=50.;
      } else if(vK==${K.MUUR}){k=(p.x>${f(ZAAL.diep - 0.05)}?vec3(.19,.31,.33):vec3(.73,.70,.63))*(.96+.07*vuil);}
      else if(vK==${K.PLAFOND})k=vec3(.72,.71,.67)*(.97+.05*vuil);
      else if(vK==${K.BERK}||vK==${K.HOUT}||vK==${K.DONKER}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=ruis(vec2(u.x*3.1,u.y*.22)),r=ruis(vec2(u.x*11.,u.y*.6)+.3);
        k=(vK==${K.BERK}?vec3(.66,.49,.30):vK==${K.HOUT}?vec3(.56,.38,.21):vec3(.13,.085,.05))*(.78+.26*q+.16*r);glans=.06;ruw=36.;
      } else if(vK==${K.PAGINA}){k=vec3(.70,.66,.55)*(.86+.2*step(.5,fract((an.y>.5?p.x+p.z:p.y)*260.)));}
      else if(vK>=${K.BOEK}&&vK<${K.BOEK}+20){
        int i=vK-${K.BOEK};
        k=rug(i);
        // een streep en een titelvlak op de rug
        float y=p.y*(an.y>.5?0.:1.),h=fract(y*4.6+float(i)*.37),s=fract(y*2.3+float(i)*.61);
        if(an.y<.5){
          k=mix(k,i-(i/4)*4==2?vec3(.16,.13,.10):vec3(.70,.60,.36),step(abs(h-.5),.028)*.85);
          k=mix(k,mix(k,vec3(.66,.62,.52),.7),step(abs(s-.5),.085)*step(.35,fract(float(i)*.37)));
        }
        k*=.80+.3*fijn;glans=.07;ruw=26.;
      } else if(vK==${K.STAAL}||vK==${K.BLIK}){k=mix(vec3(.15),vec3(.78,.78,.77),smoothstep(-.45,.7,R.y+.25*R.x));glans=.28;ruw=70.;}
      else if(vK==${K.ROET})k=vec3(.05);
      else if(vK==${K.ZWART}){k=p.x<.1?vec3(.60,.60,.57):vec3(.034)*(.85+.3*fijn);glans=.09;ruw=40.;}
      else if(vK==${K.WIT}){k=vec3(.71,.70,.66)*(.96+.06*vuil);glans=.06;ruw=40.;}
      else if(vK==${K.ROOD}){k=vec3(.48,.055,.035);glans=.10;ruw=40.;}
      else if(vK==${K.BLAUW}){k=vec3(.045,.22,.36);glans=.07;ruw=30.;}
      else if(vK==${K.GEEL}){k=vec3(.66,.37,.045)*(.82+.28*ruis(vE.xz*1.7+vE.y));}
      else if(vK==${K.PAARS}){k=vec3(.25,.10,.33)*(.82+.28*ruis(vE.xz*1.7+vE.y));}
      else if(vK==${K.GROEN}){k=mix(vec3(.030,.115,.030),vec3(.065,.19,.05),fijn)*(.8+.4*vuil);glans=.07;}
      else if(vK==${K.POT}){k=vec3(.55,.53,.48)*(.85+.3*fijn);}
      else if(vK==${K.TAPIJT}){
        // ringen in zachte kleuren
        float r=length(p.xz-vec2(2.2,-2.9))/.27,i=floor(r);
        k=i<1.?vec3(.60,.36,.06):i<2.?vec3(.60,.55,.44):i<3.?vec3(.09,.30,.36):i<4.?vec3(.52,.14,.07):vec3(.055,.13,.21);
        k*=(.72+.5*ruis(p.xz*7.))*(1.-.3*naad(r,.03));
      } else if(vK==${K.BOL}){
        vec3 q=normalize(vE-vec3(6.95,${f(TAFEL + 0.2)},2.72));
        float a=ruis(vec2(q.x+q.y*.4,q.z-q.y*.3)*.36+.2)*.6+ruis(q.yz*.9+q.x)*.4;
        k=mix(vec3(.05,.20,.36),mix(vec3(.15,.28,.07),vec3(.48,.36,.16),fijn),smoothstep(.50,.54,a));
        k=mix(k,vec3(.75),smoothstep(.88,.92,abs(q.y)));glans=.16;ruw=60.;
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

const A = new T.Matrix4(),
  SC = new T.Vector3(),
  ICOON = {
    /** pootafdruk */
    dieren(x, a, b, m) {
      for (const [q, w, r, s] of [
        [0, 0.28, 0.5, 0.42],
        [-0.64, -0.12, 0.2, 0.27],
        [-0.24, -0.5, 0.2, 0.27],
        [0.24, -0.5, 0.2, 0.27],
        [0.64, -0.12, 0.2, 0.27],
      ])
        rond(x, a + q * m, b + w * m, r * m, s * m);
    },
    /** planeet met een ring */
    ruimte(x, a, b, m) {
      rond(x, a, b, 0.55 * m);
      x.lineWidth = 0.13 * m;
      x.beginPath();
      x.ellipse(a, b, m, 0.28 * m, -0.35, 0, 7);
      x.stroke();
      rond(x, a + 0.8 * m, b - 0.75 * m, 0.1 * m);
      rond(x, a - 0.85 * m, b + 0.7 * m, 0.08 * m);
    },
    /** bal */
    sport(x, a, b, m) {
      x.lineWidth = 0.12 * m;
      x.beginPath();
      x.arc(a, b, 0.78 * m, 0, 7);
      x.moveTo(a - 0.78 * m, b);
      x.lineTo(a + 0.78 * m, b);
      x.moveTo(a, b - 0.78 * m);
      x.lineTo(a, b + 0.78 * m);
      x.stroke();
      for (const s of [-1, 1]) {
        x.beginPath();
        x.arc(a + s * 1.05 * m, b, 0.72 * m, s > 0 ? 2.2 : -0.94, s > 0 ? 4.08 : 0.94);
        x.stroke();
      }
    },
    /** pan met stoom */
    koken(x, a, b, m) {
      x.fillRect(a - 0.68 * m, b, 1.36 * m, 0.62 * m);
      x.fillRect(a - 0.95 * m, b + 0.1 * m, 1.9 * m, 0.14 * m);
      x.lineWidth = 0.11 * m;
      for (const q of [-0.35, 0, 0.35]) {
        x.beginPath();
        x.moveTo(a + q * m, b - 0.16 * m);
        x.quadraticCurveTo(a + (q + 0.2) * m, b - 0.4 * m, a + q * m, b - 0.55 * m);
        x.quadraticCurveTo(a + (q - 0.2) * m, b - 0.72 * m, a + q * m, b - 0.9 * m);
        x.stroke();
      }
    },
    /** kroon */
    sprookjes(x, a, b, m) {
      x.beginPath();
      [
        [-0.8, 0.6],
        [-0.9, -0.45],
        [-0.42, 0.02],
        [0, -0.7],
        [0.42, 0.02],
        [0.9, -0.45],
        [0.8, 0.6],
      ].forEach(([q, w]) => x.lineTo(a + q * m, b + w * m));
      x.fill();
      for (const [q, w] of [
        [-0.9, -0.55],
        [0, -0.82],
        [0.9, -0.55],
      ])
        rond(x, a + q * m, b + w * m, 0.12 * m);
    },
  };
function rond(x, a, b, r, s = r) {
  x.beginPath();
  x.ellipse(a, b, r, s, 0, 0, 7);
  x.fill();
}

export class Boekenbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit bibliotheek.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    const e = this.eigen;
    e.uLak = { value: new T.Vector3() };
    e.uWijs = { value: new T.Vector2(-1, -1) };
    const { erbij, mat } = this,
      vast = mat(vert, frag, { uLak: e.uLak, uWijs: e.uWijs }),
      los = (vorm) => {
        const q = erbij(vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    this.mijn = los(boek());
    this.zijn = los(boek());
    this.plank = los(boek());
    this.streep = los(streep());
    this.wijzer = los(vinger());
    this.sinds = 9;
    this.volk(M, model, GLSL);
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      k = this.W.klant,
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700) => {
        x.fillStyle = kl;
        x.font = `${dik} ${maat}px Verdana, sans-serif`;
        x.fillText(tekst, a, b, breed);
      },
      vlak = ([a, b, w, h], kl) => {
        x.fillStyle = kl;
        x.fillRect(a, b, w, h);
      },
      icoon = (s, a, b, m, kl) => {
        x.fillStyle = x.strokeStyle = kl;
        ICOON[s](x, a, b, m);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    x.lineCap = x.lineJoin = 'round';
    {
      const [a, b, w, h] = VLAKKEN.scherm;
      vlak(VLAKKEN.scherm, '#123340');
      zet(t('Bibliotheek'), a + w / 2, b + 58, 40, '#9fe0d2', w - 40);
      if (k) {
        const i = KASTEN.indexOf(k.kast);
        vlak([a + 24, b + 84, w - 48, 96], VERF[i]);
        icoon(k.kast, a + 82, b + 132, 30, '#fff');
        zet(BORD[k.kast](), a + w / 2 + 30, b + 148, 44, '#fff', w - 180);
        zet(k.soort === 'leen' ? t('lenen') : t('terug'), a + w / 2 - 90, b + h - 42, 36, '#fff', 200, 400);
        zet(LETTERS[k.letter], a + w / 2 + 110, b + h - 30, 72, '#ffd166');
      }
    }
    {
      const [a, b, w, h] = VLAKKEN.zoek;
      vlak(VLAKKEN.zoek, '#eef3f2');
      vlak([a, b, w, 62], '#1f5a66');
      zet(t('Zoek een boek'), a + w / 2, b + 44, 34, '#fff', w - 40);
      KASTEN.forEach((s, i) => {
        const q = a + 62 + i * 97;
        vlak([q - 42, b + 92, 84, 110], VERF[i]);
        icoon(s, q, b + 146, 26, '#fff');
      });
      vlak([a + 30, b + h - 74, w - 60, 46], '#fff');
      x.strokeStyle = '#8aa5a8';
      x.lineWidth = 4;
      x.strokeRect(a + 30, b + h - 74, w - 60, 46);
    }
    {
      const [a, b, , h] = VLAKKEN.bordjes;
      KASTEN.forEach((s, i) => {
        vlak([a + i * 200, b, 200, h], VERF[i]);
        icoon(s, a + i * 200 + 100, b + 44, 30, '#fff');
        zet(BORD[s](), a + i * 200 + 100, b + h - 14, 30, '#fff', 186);
      });
    }
    {
      const [a, b, w, h] = VLAKKEN.letters;
      vlak(VLAKKEN.letters, '#fff');
      LETTERS.forEach((l, i) => zet(l, a + ((i + 0.5) * w) / 8, b + h - 4, 36, '#16262b'));
    }
    {
      // een open boek waar van alles uit komt
      const [a, b, w, h] = VLAKKEN.poster;
      vlak(VLAKKEN.poster, '#f3e3c0');
      const mx = a + w / 2,
        my = b + h - 44;
      KASTEN.forEach((s, i) => icoon(s, mx + (i - 2) * 104, my - 104 - 22 * (i % 2), 30, VERF[i]));
      for (const s of [-1, 1]) {
        x.fillStyle = s < 0 ? '#ffffff' : '#f6f6f0';
        x.beginPath();
        x.moveTo(mx, my);
        x.quadraticCurveTo(mx + s * 70, my - 40, mx + s * 160, my - 20);
        x.lineTo(mx + s * 160, my - 66);
        x.quadraticCurveTo(mx + s * 70, my - 84, mx, my - 42);
        x.fill();
        x.strokeStyle = '#1f5a66';
        x.lineWidth = 6;
        x.stroke();
      }
      zet(t('Lezen is reizen'), mx, b + 56, 42, '#1f5a66', w - 40);
      zet(t('Elke bladzijde een avontuur'), mx, b + h - 10, 24, '#8a5a24', w - 40, 400);
    }
    if (k) {
      const [a, b, w, h] = VLAKKEN.kaft,
        i = KASTEN.indexOf(k.kast);
      vlak(VLAKKEN.kaft, VERF[i]);
      x.strokeStyle = '#ffffff';
      x.lineWidth = 6;
      x.strokeRect(a + 14, b + 14, w - 28, h - 28);
      icoon(k.kast, a + w / 2, b + 124, 58, '#fff');
      zet(LETTERS[k.letter], a + w / 2, b + h - 44, 82, '#ffe29a');
    }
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
      k = W.klant;
    this.sinds += dt;
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    if (this.nu !== k) {
      this.nu = k;
      this.schrijf();
      if (k) e.uLak.value.set(...LAK[KASTEN.indexOf(k.kast)]);
    }
    for (const q of [this.mijn, this.zijn, this.plank, this.streep, this.wijzer]) q.visible = false;
    this.lezer(tt, blik, k);
    this.vinger(tt, k);
    this.hand(tt, blik);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  lezer(tt, blik, p) {
    const { mensen: m } = this;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 2);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        kijkt = p.fase === 'wacht',
        op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
        // wie iets terugbrengt heeft het boek bij zich, wie leent pas op weg naar huis
        heeft = p.soort === 'breng' ? p.werk === 'neem' : p.fase === 'weg',
        d = heeft ? 1 : 0;
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: kijkt ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.9, 0.9) : 0,
        knik: 0.1 + 0.04 * Math.sin(tt * 1.3),
        buig: 0.02 + 0.012 * Math.sin(tt * 1.4),
        hand: [
          [op(0.34, -0.09, 1.12), d],
          [op(0.34, 0.09, 1.12), d],
        ],
      });
      if (heeft) {
        this.zijn.visible = true;
        // de kaft naar voren
        plaats(this.zijn.matrix, op(0.37, 0, 1.19), p.h + Math.PI, 0, 0.35);
      }
    }
    m.klaar();
  }
  /** de letter waar je vinger is, met een pijltje eronder; daar steekt het boek dat je pakt of wegzet naar voren */
  vinger(tt, k) {
    const { W, eigen: e } = this,
      i = W.letter,
      j = KASTEN.indexOf(W.kast);
    e.uWijs.value.set(-1, -1);
    if (i == null || !k) return;
    e.uWijs.value.set(j, i);
    const z = bijLetter(j, i);
    this.wijzer.visible = true;
    plaats(this.wijzer.matrix, [VOOR - 0.03, PLANK - 0.072 - 0.006 * Math.sin(tt * 7), z], 0);
    this.plank.visible = true;
    // de rug naar je toe
    plaats(this.plank.matrix, [VOOR + MAATBOEK[2] / 2 - 0.075, PLANK + MAATBOEK[1] / 2, z], -Math.PI / 2);
  }
  hand(tt, blik) {
    const { W, S, wat, sinds, mijn } = this;
    if (!W.hand || W.letter != null) return; // sta je bij de goede kast, dan is het boek al bij de plank
    const kijk = S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a;
    mijn.visible = true;
    // rechts voor je, met de kaft naar je toe
    plaats(
      mijn.matrix,
      [blik[0] + vl * 0.58 - vr * 0.19, 1.34 + 0.004 * Math.sin(tt * 2), blik[1] + vr * 0.58 + vl * 0.19],
      Math.atan2(vr, vl) + 0.25,
    );
    if (wat === 'scan' && sinds < 1.5) {
      // even onder de scanner door
      const u = zacht(sinds / 0.35) * (1 - zacht((sinds - 1.15) / 0.35)),
        [x, y, z] = SCANNER;
      plaats(A, [x + 0.14, y - 0.01, z], 0, 0, -1.2);
      const P = new T.Vector3(),
        Q = new T.Quaternion(),
        P2 = new T.Vector3(),
        Q2 = new T.Quaternion();
      mijn.matrix.decompose(P, Q, SC);
      A.decompose(P2, Q2, SC);
      mijn.matrix.compose(P.lerp(P2, u), Q.slerp(Q2, u), SC.setScalar(1));
      if (u > 0.9) {
        this.streep.visible = true;
        plaats(this.streep.matrix, [x + 0.1 + 0.08 * Math.sin(sinds * 22), y + 0.014, z], 0);
      }
    }
  }
}
