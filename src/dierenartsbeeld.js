// De dierenarts in beeld: een hond, poes of konijn op de tafel, een scherm dat meeloopt met het hart, en wat jij in je hand hebt. De
// vormen staan in dierenartsvorm.js, wat er gebeurt in dierenarts.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { DEUR, DIEREN, EET, MEUBELS, SLAG, ZAAL } from './dierenarts.js';
import {
  BORD,
  DING,
  HARTSCHERM,
  K,
  kop,
  LAMPEN,
  lijf,
  MAAT,
  omwonden,
  POSTERS,
  potten,
  PUI,
  staart,
  TAFEL,
  teek,
  vlo,
  zaal,
} from './dierenartsvorm.js';
import { KOP, LICHT } from './glsl.js';
import { t } from './taal.js';
import { BUITEN, f, glasfrag, klem, plaats, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

const DIER = { hond: () => t('hond'), poes: () => t('poes'), konijn: () => t('konijn') },
  KWAAL = {
    mank: () => t('loopt mank'),
    prik: () => t('komt voor een prikje'),
    vlooien: () => t('heeft vlooien'),
    teek: () => t('heeft een teek'),
  },
  /** per dier drie vachten: de kleur, de tweede kleur, hoeveel strepen en hoeveel vlekken */
  VACHT = {
    hond: [
      [[0.3, 0.145, 0.055], [0.66, 0.52, 0.36], 0, 0],
      [[0.66, 0.63, 0.57], [0.035, 0.03, 0.028], 0, 1],
      [[0.56, 0.35, 0.14], [0.72, 0.56, 0.34], 0, 0],
    ],
    poes: [
      [[0.56, 0.25, 0.07], [0.3, 0.1, 0.02], 1, 0],
      [[0.27, 0.25, 0.22], [0.055, 0.05, 0.045], 1, 0],
      [[0.68, 0.65, 0.6], [0.04, 0.036, 0.034], 0, 1],
    ],
    konijn: [
      [[0.34, 0.25, 0.165], [0.6, 0.53, 0.44], 0, 0],
      [[0.72, 0.69, 0.63], [0.27, 0.14, 0.06], 0, 1],
      [[0.2, 0.2, 0.21], [0.5, 0.49, 0.48], 0, 0],
    ],
  },
  OP_TAFEL = [(MEUBELS.tafel[0] + MEUBELS.tafel[1]) / 2, TAFEL, 0],
  GROOT = 1.25; // wat je vasthoudt is iets groter, dan zie je het goed
const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.30,1.30,1.26)',
  om: ['vec3(.20,.215,.21)', 'vec3(.30,.315,.31)'],
});
const VLAKKEN = {
  bord: [0, 0, 1024, 190],
  scherm: [0, 200, 440, 260],
  hond: [500, 200, 360, 480],
  wacht: [0, 700, 640, 299],
};
const [HX, HY0, HY1, HR0, HR1] = HARTSCHERM,
  [[PA, PB, PC, PD], [QA, QB, QC, QD]] = POSTERS;

const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec4 uHart,uVacht,uVacht2; // tijd, tellen per slag, aan; vacht met strepen, tweede kleur met vlekken
    out vec4 o;
    ${BUITEN}
    float rond(vec2 p){return texture(tRuis,p).r;}
    /** de lijn van een hartslag, t = tellen na de slag */
    float lijn(float t){
      return .12*exp(-pow((t+.13)/.03,2.))-.16*exp(-pow((t+.025)/.012,2.))+exp(-pow(t/.014,2.))
        -.30*exp(-pow((t-.03)/.014,2.))+.22*exp(-pow((t-.20)/.05,2.));
    }
    float pols(float t){
      if(uHart.z<.5||t<0.)return 0.;
      float s=uHart.y,a=t-s*floor(t/s+.5);
      return t<s*.5?0.:lijn(a);
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=rond(m*.21),fijn=rond(m*2.3);
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(3.3,3.35,3.3));return;}
      if(vK==${K.HART}){
        // een groene lijn die van links naar rechts schrijft
        vec2 u=vec2(1.-(p.z-${f(HR0)})/${f(HR1 - HR0)},(p.y-${f(HY0)})/${f(HY1 - HY0)});
        float nu=uHart.x/3.,t=(floor(nu)+u.x)*3.,gat=fract(nu)-u.x;
        if(gat<0.)t-=3.;
        // het hoogste en laagste punt in de buurt, anders valt de piek tussen de beeldpunten
        float lo=9.,hi=-9.;
        for(int j=-3;j<4;j++){float y=.34+.44*pols(t+float(j)*.006);lo=min(lo,y);hi=max(hi,y);}
        float h=max(lo-u.y,u.y-hi);
        float l=smoothstep(.028,.006,h)*(gat<0.?smoothstep(-.06,-.16,gat):1.);
        vec2 r=abs(fract(u*vec2(12.,7.))-.5);
        vec3 c=vec3(.004,.016,.018)+vec3(.0,.03,.026)*smoothstep(.46,.5,max(r.x,r.y));
        c+=vec3(.16,1.7,.5)*l;
        // een hartje dat meeklopt
        float s=uHart.z>.5?fract(uHart.x/uHart.y):1.;
        vec2 q=(u-vec2(.91,.84))*vec2(1.5,1.)*(7.-1.6*exp(-s*7.));q.y-=abs(q.x)*.75-.18;
        c+=vec3(1.5,.10,.13)*smoothstep(.55,.48,length(q))*(.35+.65*exp(-s*4.));
        licht(c);return;
      }
      if(vK==${K.SCHERM}){licht(tekst(${uv(VLAKKEN.scherm, '1.-(p.z-2.275)/.49', '(p.y-1.155)/.29')})*1.4);return;}
      if(vK==${K.BORD})k=tekst(${uv(VLAKKEN.bord, `(p.z-${f(BORD[0])})/${f(BORD[1] - BORD[0])}`, `(p.y-${f(BORD[2])})/${f(BORD[3] - BORD[2])}`)});
      else if(vK==${K.POSTER})k=tekst(${uv(VLAKKEN.hond, `1.-(p.x-${f(PA)})/${f(PB - PA)}`, `(p.y-${f(PC)})/${f(PD - PC)}`)});
      else if(vK==${K.POSTER + 1})k=tekst(${uv(VLAKKEN.wacht, `(p.x-${f(QA)})/${f(QB - QA)}`, `(p.y-${f(QC)})/${f(QD - QC)}`)});
      else if(vK==${K.VLOER}){
        // gespikkeld zeil in lichte banen
        float s=rond(p.xz*3.7),q=rond(p.xz*5.3+.37);
        k=vec3(.40,.43,.41)*(.93+.12*vuil);
        k=mix(k,vec3(.62,.64,.61),smoothstep(.62,.70,s));
        k=mix(k,vec3(.17,.27,.26),smoothstep(.66,.74,q)*.8);
        k=mix(k,vec3(.25,.27,.26),naad(p.z/1.7+.5,.0025));
        glans=.10;ruw=60.;
      } else if(vK==${K.MUUR})k=vec3(.72,.71,.66)*(.96+.07*vuil);
      else if(vK==${K.PLAFOND}){
        k=vec3(.70,.70,.68)*(.96+.06*vuil);
        k=mix(k,vec3(.42),max(naad(p.x/.6,.01),naad(p.z/.6,.01)));
      } else if(vK==${K.HOUT}||vK==${K.DONKER}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=rond(vec2(u.x*3.1,u.y*.22)),r=rond(vec2(u.x*11.,u.y*.6)+.3);
        k=vec3(.54,.37,.21)*(.70+.36*q+.22*r);glans=.06;ruw=40.;
      } else if(vK==${K.STAAL}||vK==${K.BLIK}){
        vec3 R=reflect(-V,n);
        k=mix(vec3(.17,.17,.175),vec3(.78,.78,.77),smoothstep(-.4,.7,R.y+.25*R.x));glans=.28;ruw=60.;
      } else if(vK==${K.ROET})k=vec3(.03);
      else if(vK==${K.ZWART}){
        k=p.x<.1?vec3(.68,.67,.64):vec3(.035)*(.85+.3*fijn);glans=.08;ruw=40.;
      } else if(vK==${K.RUBBER}){k=vec3(.030,.034,.038)*(.85+.3*rond(p.xz*9.));glans=.07;ruw=26.;}
      else if(vK==${K.WIT}){k=vec3(.70,.70,.68)*(.96+.06*vuil);glans=.08;ruw=50.;}
      else if(vK==${K.MINT}){k=vec3(.27,.49,.44)*(.95+.08*vuil);glans=.05;ruw=30.;}
      else if(vK==${K.STEEN}){k=vec3(.58,.59,.58)*(.90+.14*rond(m*3.1));glans=.12;ruw=70.;}
      else if(vK==${K.TEGEL}){
        vec2 g=vec2(p.z/.15,(p.y-.92)/.145);
        float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5);
        k=mix(vec3(.66,.67,.65),vec3(.73,.74,.72),r);
        if(r>.86)k=vec3(.34,.56,.51);
        k=mix(k,vec3(.44,.45,.43),max(naad(g.x,.018),naad(g.y,.018)));glans=.17;ruw=90.;
      } else if(vK==${K.ROOD}){k=vec3(.50,.05,.045);glans=.14;ruw=60.;}
      else if(vK==${K.GROEN}||vK==${K.LOOF}){k=mix(vec3(.030,.115,.030),vec3(.065,.19,.05),fijn)*(.8+.4*vuil);glans=.07;}
      else if(vK==${K.POT}){k=vec3(.40,.175,.09)*(.85+.3*fijn);}
      else if(vK==${K.KUSSEN}){k=vec3(.055,.17,.22)*(.85+.3*fijn);glans=.05;ruw=20.;}
      else if(vK==${K.GAAS}){vec2 g=vec2(vE.y+vE.x,vE.z)*420.;k=vec3(.76,.74,.69)*(.90+.14*smoothstep(.2,.45,abs(fract(g.x)-.5)));}
      else if(vK==${K.PLASTIC}){k=vec3(.60,.66,.67);glans=.20;ruw=80.;}
      else if(vK==${K.VOCHT}){k=vec3(.20,.50,.62);glans=.30;ruw=90.;}
      else if(vK==${K.BOT}){k=vec3(.47,.27,.115)*(.80+.35*fijn);}
      else if(vK==${K.VIS}){k=vec3(.50,.22,.12)*(.80+.35*fijn);}
      else if(vK==${K.WORTEL}){k=vec3(.70,.21,.022)*(.86+.2*smoothstep(.3,.5,abs(fract(vE.y*90.)-.5)));glans=.05;}
      else if(vK==${K.DEKEN}){
        vec2 g=abs(fract(p.xz/.13)-.5);
        k=mix(vec3(.47,.10,.085),vec3(.68,.64,.56),.5*step(.25,g.x)+.5*step(.25,g.y))*(.85+.3*fijn);
      } else if(vK>=${K.ZAKJE}&&vK<${K.ZAKJE}+4){
        // effen zakken met een licht vlak en een pootafdruk
        int i=vK-${K.ZAKJE};
        k=i==0?vec3(.45,.085,.06):i==1?vec3(.07,.24,.38):i==2?vec3(.52,.34,.07):vec3(.11,.30,.15);
        float y=p.y-(p.y<.66?.11:p.y<1.2?.71:1.25),x=mod(p.x-3.64+.13,.26)-.13;
        vec2 q=vec2(x,y-.17);
        if(length(q*vec2(1.,.85))<.072&&an.z>.4){
          k=vec3(.70,.67,.60);
          float a=length((q+vec2(0.,.014))*vec2(1.,1.15))-.022;
          for(int j=0;j<4;j++)a=min(a,length(q-vec2((float(j)-1.5)*.02,.021-.006*abs(float(j)-1.5)))-.009);
          k=mix(vec3(.10,.07,.05),k,smoothstep(.0,.003,a));
        }
        k*=.88+.2*fijn;glans=.09;ruw=30.;
      } else if(vK==${K.OOG}){
        // donkerbruin, met de lamp erin
        vec3 R=reflect(-V,n);
        float s=smoothstep(.955,.985,dot(R,normalize(vec3(.55,.80,.18))));
        licht(mix(vec3(.010,.005,.003)+.012*max(R.y,0.),vec3(.85),s));return;
      }
      else if(vK==${K.NEUS}){k=vec3(.016,.014,.014);glans=.25;ruw=50.;}
      else if(vK==${K.TONG}){k=vec3(.56,.21,.20);glans=.14;ruw=40.;}
      else if(vK==${K.OOR}){k=vec3(.56,.30,.25);}
      else if(vK==${K.VLO}){k=vec3(.035,.016,.010);glans=.2;}
      else if(vK>=${K.VACHT}&&vK<${K.VACHT}+4){
        // korte haren: streepjes die met het lijf meelopen
        vec3 q=vE;
        float a=rond(vec2(q.x*3.1+q.z*2.3,q.y*3.7)),b=rond(vec2(q.x*9.+q.y*5.,q.z*9.+q.y*2.)),h=rond(vec2(q.z*31.+q.x*26.,q.y*8.+q.x*5.));
        k=uVacht.rgb;
        float buik=smoothstep(.03,.12,q.x-.04)*smoothstep(.26,.12,abs(q.y-.2))*smoothstep(.075,.03,abs(q.z));
        if(uVacht2.w>.5)k=mix(k,uVacht2.rgb,smoothstep(.50,.56,rond(vec2(q.x*1.35+q.z*1.7+.17,q.y*1.35+q.z*1.1))+.10*(a-.5)));
        else if(uVacht.w>.5){
          float s=sin(q.y*95.+q.x*38.+a*7.)*.5+.5;
          k=mix(k,uVacht2.rgb,smoothstep(.55,.85,s)*.75);
        } else k=mix(k,uVacht2.rgb,buik*.85);
        k*=.66+.42*h+.22*b;
        n=normalize(n+(vec3(h,b,a)-.5)*.42);
        // licht door de randen van de vacht
        k+=uVacht.rgb*.35*pow(1.-max(dot(normalize(vN),V)*sign(dot(normalize(vN),V)),0.),3.);
        ao=.82+.18*smoothstep(-.6,.3,n.y);glans=.015;ruw=12.;
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

const A = new T.Matrix4(),
  B = new T.Matrix4(),
  SC = new T.Vector3(),
  V = new T.Vector3();

export class Dierenbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit dierenarts.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    const e = this.eigen;
    for (const q of ['uHart', 'uVacht', 'uVacht2']) e[q] = { value: new T.Vector4() };
    const { erbij, mat } = this,
      vast = mat(vert, frag, { uHart: e.uHart, uVacht: e.uVacht, uVacht2: e.uVacht2 }),
      los = (vorm) => {
        const q = erbij(vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    erbij(
      potten().klaar(),
      mat(vert, glasfrag(GLSL, LAMPEN), {}, { transparent: true, depthWrite: false }),
    ).renderOrder = 3;
    this.dier = Object.fromEntries(
      DIEREN.map((d, i) => [
        d,
        { lijf: los(lijf(d, i)), kop: los(kop(d, i)), staart: los(staart(d, i)), verband: los(omwonden(d)) },
      ]),
    );
    this.ding = Object.fromEntries(Object.entries(DING).map(([d, maak]) => [d, los(maak())]));
    this.teek = los(teek());
    this.vlooien = Array.from({ length: 7 }, () => los(vlo()));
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
      rondje = (a, b, r, s = r) => {
        x.beginPath();
        x.ellipse(a, b, r, s, 0, 0, 7);
        x.fill();
      },
      poot = (a, b, m) => {
        rondje(a, b + 0.32 * m, 0.52 * m, 0.43 * m);
        for (const [q, w] of [
          [-0.66, -0.1],
          [-0.25, -0.5],
          [0.25, -0.5],
          [0.66, -0.1],
        ])
          rondje(a + q * m, b + w * m, 0.2 * m, 0.27 * m);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    {
      const [a, b, w] = VLAKKEN.bord;
      vlak(VLAKKEN.bord, '#f7faf8');
      zet(t('Dierenarts'), a + w / 2, b + 58, 48, '#1f6f63', 500);
      x.fillStyle = '#1f6f63';
      poot(a + 90, b + 46, 38);
      poot(a + w - 90, b + 46, 38);
      zet(
        [t('mank: verband'), t('inenten: prikje'), t('vlooien: kam'), t('teek: tang')].join('  ·  '),
        a + w / 2,
        b + 114,
        31,
        '#2c3a38',
        w - 40,
        400,
      );
      zet(
        [t('hond: koekje'), t('poes: visje'), t('konijn: worteltje')].join('  ·  '),
        a + w / 2,
        b + 164,
        31,
        '#a0572a',
        w - 40,
        400,
      );
    }
    {
      const [a, b, w] = VLAKKEN.scherm;
      vlak(VLAKKEN.scherm, '#0f2c33');
      zet(t('Patiënt'), a + w / 2, b + 62, 40, '#8fd6c8', w - 40);
      if (k) {
        zet(DIER[k.dier](), a + w / 2, b + 138, 52, '#fff', w - 40);
        zet(KWAAL[k.kwaal](), a + w / 2, b + 208, 36, '#fff', w - 40, 400);
      }
    }
    {
      // een hond van opzij, in vlakken
      const [a, b, w, h] = VLAKKEN.hond;
      vlak(VLAKKEN.hond, '#f2c14e');
      x.fillStyle = '#fbf3df';
      rondje(a + w / 2, b + 235, 138);
      x.fillStyle = '#5b3a22';
      rondje(a + 185, b + 292, 62, 78);
      rondje(a + 168, b + 178, 52, 46);
      rondje(a + 118, b + 194, 36, 22);
      rondje(a + 232, b + 346, 44, 26);
      x.fillStyle = '#3c2515';
      rondje(a + 204, b + 192, 19, 42);
      rondje(a + 84, b + 186, 11, 9);
      x.fillStyle = '#fff';
      rondje(a + 152, b + 168, 9);
      x.fillStyle = '#20130b';
      rondje(a + 150, b + 169, 5);
      zet(t('Geen teken?'), a + w / 2, b + 52, 40, '#20463f', w - 30);
      zet(t('Kijk na het wandelen!'), a + w / 2, b + h - 32, 32, '#20463f', w - 30);
    }
    {
      const [a, b, w, h] = VLAKKEN.wacht;
      vlak(VLAKKEN.wacht, '#d9ece6');
      x.fillStyle = '#8cc3b5';
      for (let i = 0; i < 5; i++) poot(a + 80 + i * 120, b + 80 + 34 * (i % 2), 42);
      zet(t('Wij zijn lief voor dieren'), a + w / 2, b + h - 62, 42, '#1f6f63', w - 40);
    }
    p.needsUpdate = true;
  }
  /** wat jij net deed, en waarmee */
  deed(wat, soort) {
    this.sinds = 0;
    this.wat = wat;
    this.soort = soort;
  }
  /** blik = waar jij staat, in maten van de praktijk */
  tik(dt, blik) {
    this.tijd += dt;
    this.sinds += dt;
    const { W, eigen: e, tijd: tt } = this,
      k = W.klant;
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    if (this.patient !== k) {
      this.patient = k;
      this.optafel = 0;
      this.schrijf();
    }
    for (const d of Object.values(this.dier)) for (const q of Object.values(d)) q.visible = false;
    for (const q of [...Object.values(this.ding), ...this.vlooien, this.teek]) q.visible = false;
    e.uHart.value.set(W.hoort ?? 0, k ? SLAG[k.dier] : 1, W.hoort == null ? 0 : 1, 0);
    this.baas(tt, blik, k);
    if (k) this.hetDier(dt, blik, k);
    this.hand(blik, k);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  baas(tt, blik, p) {
    const { mensen: m } = this;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 4);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        kijkt = p.fase === 'wacht' || p.fase === 'eet',
        op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
        draagt = 1 - zacht(this.optafel);
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: kijkt ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.9, 0.9) : 0,
        knik: 0.12 + 0.04 * Math.sin(tt * 1.3),
        buig: 0.02 + 0.012 * Math.sin(tt * 1.4),
        hand: [
          [op(0.33, -0.1, 1.0), draagt],
          [op(0.33, 0.1, 1.02), draagt],
        ],
      });
    }
    m.klaar();
  }
  hetDier(dt, blik, k) {
    const { eigen: e, tijd: tt, sinds, wat, soort } = this,
      d = this.dier[k.dier],
      maat = MAAT[k.dier],
      [een, twee, streep, vlek] = VACHT[k.dier][k.kleur],
      moetop = k.fase === 'wacht' || k.fase === 'eet';
    e.uVacht.value.set(...een, streep);
    e.uVacht2.value.set(...twee, vlek);
    this.optafel = klem(this.optafel + (moetop ? dt : -dt) * 1.7);
    // van de armen van de baas op de tafel, met een boogje
    const u = zacht(this.optafel),
      arm = [k.l + 0.3 * Math.cos(k.h), 1.0, k.r + 0.3 * Math.sin(k.h)],
      plek = arm.map((q, i) => q + (OP_TAFEL[i] - q) * u);
    plek[1] += 0.12 * Math.sin(u * Math.PI);
    const h = k.h * (1 - u) + 0.22 * u,
      eet = k.fase === 'eet',
      blij = k.beter || k.fase === 'weg';
    plaats(A, plek, h);
    const erop = (q, p, draai = 0, rol = 0, op = 0, m = 1) => {
      q.visible = true;
      q.matrix.multiplyMatrices(A, plaats(B, p, draai, rol, op)).scale(SC.setScalar(m));
    };
    const adem = 1 + 0.008 * Math.sin(tt * (k.dier === 'hond' ? 4 : 5.5));
    d.lijf.visible = true;
    d.lijf.matrix.copy(A).scale(SC.set(1, adem, 1));
    // hij kijkt naar jou, en laat zijn kop hangen tot hij beter is
    const naar = Math.atan2(blik[1] - plek[2], blik[0] - plek[0]) - h,
      kauw = eet ? 0.07 * Math.sin(tt * 17) : 0,
      kiek = moetop ? klem(Math.atan2(Math.sin(naar), Math.cos(naar)), -0.8, 0.8) : 0.3 * Math.sin(tt * 0.9),
      prik = wat === 'behandel' && soort === 'spuit' && sinds < 0.8 ? 0.1 * Math.sin(sinds * 26) * (1 - sinds) : 0;
    erop(
      d.kop,
      [maat.kop[0], maat.kop[1] - (blij ? 0 : 0.012), maat.kop[2]],
      kiek,
      0.07 * Math.sin(tt * 0.7) + prik,
      (blij ? 0.06 : -0.16) + kauw + 0.03 * Math.sin(tt * 1.1),
    );
    const kwispel =
      k.dier === 'hond' ? (blij ? 0.62 * Math.sin(tt * 15) : 0.16 * Math.sin(tt * 3)) : 0.1 * Math.sin(tt * 1.4);
    erop(d.staart, maat.staart, kwispel);
    const klaar = k.beter && !(wat === 'behandel' && sinds < 0.55);
    if (k.kwaal === 'mank' && klaar) erop(d.verband, maat.poot);
    if (k.kwaal === 'teek' && !klaar) erop(this.teek, maat.nek);
    if (k.kwaal === 'vlooien' && !klaar)
      this.vlooien.forEach((q, i) => {
        const s = (tt * (0.9 + 0.13 * i) + i * 0.37) % 1,
          a = i * 0.9 + Math.floor(tt * (0.9 + 0.13 * i) + i * 0.37) * 1.7;
        erop(q, [
          -0.06 + 0.07 * Math.cos(a) + 0.05 * s,
          maat.nek[1] - 0.03 + 0.05 * Math.sin(a) + 0.34 * s * (1 - s),
          0.06 * Math.sin(a * 1.9) + 0.05,
        ]);
      });
    // wat je erbij houdt
    if (wat === 'behandel' && sinds < 1.1 && DING[soort]) {
      const s = zacht(sinds / 0.35) * (1 - zacht((sinds - 0.75) / 0.35)),
        [x, y, z] = soort === 'verband' ? maat.poot : maat.nek,
        ver = 0.16 * (1 - s);
      if (soort === 'kam')
        erop(
          this.ding.kam,
          [x + 0.05 - 0.13 * Math.abs(Math.sin(sinds * 7)), y + 0.03 + ver, z + 0.03],
          0,
          0.5,
          0.4,
          GROOT,
        );
      else if (soort === 'verband')
        erop(this.ding.verband, [x + 0.06 * Math.cos(sinds * 16), y + ver, z + 0.06 * Math.sin(sinds * 16)], 0, 1.57);
      else
        erop(
          this.ding[soort],
          [x, y + 0.02 + ver * 0.5, z + (soort === 'spuit' ? 0.11 : 0.085) + ver],
          0,
          -0.25,
          0,
          GROOT,
        );
    }
    if (eet && DING[soort] && k.eet < EET * 0.75) {
      // het lekkers bij zijn bek, steeds een hapje kleiner
      const s = zacht(k.eet / 0.3),
        bek = { hond: 0.17, poes: 0.1, konijn: 0.12 }[k.dier],
        c = Math.cos(kiek),
        w = Math.sin(kiek);
      erop(
        this.ding[soort],
        [maat.kop[0] + c * (bek + 0.1 * (1 - s)), maat.kop[1] - 0.05, w * (bek + 0.1 * (1 - s))],
        kiek,
        0,
        soort === 'wortel' ? 1.5 : 0,
        1.1 - 0.75 * klem((k.eet - 0.3) / (EET * 0.75)),
      );
    }
    if (this.W.hoort != null) {
      // het schijfje van de stethoscoop op zijn borst
      const tik = 0.004 * Math.sin(tt * 6),
        [x, y, z] = maat.hart;
      erop(this.ding.luisteraar, [x + 0.02 + tik + 0.315 * Math.sin(1.15), y + 0.315 * Math.cos(1.15), z], 0, 0, -1.15);
    }
  }
  /** wat je vasthoudt, rechts voor je */
  hand(blik, k) {
    const { W, S, tijd: tt } = this,
      q = W.hand && this.ding[W.hand];
    if (!q || (W.hoort != null && k)) return;
    const kijk = S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      hoog = W.hand === 'luisteraar' ? 1.42 : 1.32;
    V.set(blik[0] + vl * 0.48 - vr * 0.14, hoog + 0.004 * Math.sin(tt * 2), blik[1] + vr * 0.48 + vl * 0.14);
    q.visible = true;
    plaats(q.matrix, [V.x, V.y, V.z], Math.atan2(vr, vl) + 0.35, 0, W.hand === 'luisteraar' ? 0 : 0.5).scale(
      SC.setScalar(GROOT),
    );
  }
}
