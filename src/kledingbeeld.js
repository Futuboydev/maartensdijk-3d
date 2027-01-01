// De kledingwinkel in beeld: rekken vol kleren, een klant die aantrekt wat jij geeft en zich in de spiegel bekijkt, en een naaimachine die
// de zoom stikt. De vormen staan in kledingvorm.js, wat er gebeurt in kledingwinkel.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { BROEK, HAAR, HUID, TRUI } from './bakkerbeeld.js';
import { KOP, LICHT } from './glsl.js';
import {
  BANK,
  BORD,
  glas,
  gordijn,
  hanger,
  HOK,
  K,
  LAMPEN,
  lap,
  LENGTE,
  los,
  naald,
  NAALD,
  pakje,
  PUI,
  rand,
  SPIEGEL,
  SPIEGELVLAK,
  tas,
  zaal,
} from './kledingvorm.js';
import { DEUR, MEUBELS, ZAAL } from './kledingwinkel.js';
import { t } from './taal.js';
import { f, klem, plaats, PLEIN, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

const SOORT = ['trui', 'broek', 'shirt'];
/** kleur per soort, lineair, in de volgorde van REKKEN */
export const KLEUR = {
  trui: [
    [0.42, 0.035, 0.03],
    [0.045, 0.11, 0.34],
    [0.045, 0.19, 0.075],
    [0.62, 0.36, 0.04],
  ],
  broek: [
    [0.05, 0.085, 0.19],
    [0.018, 0.018, 0.021],
    [0.42, 0.31, 0.19],
    [0.09, 0.13, 0.055],
  ],
  shirt: [
    [0.66, 0.65, 0.62],
    [0.6, 0.2, 0.28],
    [0.12, 0.3, 0.52],
    [0.68, 0.5, 0.1],
  ],
};
const DECOR = [
    [0.16, 0.22, 0.4],
    [0.52, 0.16, 0.17],
    [0.2, 0.36, 0.24],
    [0.46, 0.3, 0.19],
    [0.36, 0.25, 0.48],
    [0.56, 0.5, 0.4],
  ],
  ALLES = [...SOORT.flatMap((s) => KLEUR[s]), ...DECOR];
/** hoe elk stuk heet: [met 'een' ervoor] */
export const NAAM = {
  trui: [() => t('rode trui'), () => t('blauwe trui'), () => t('groene trui'), () => t('gele trui')],
  broek: [() => t('blauwe broek'), () => t('zwarte broek'), () => t('beige broek'), () => t('groene broek')],
  shirt: [() => t('wit shirt'), () => t('roze shirt'), () => t('blauw shirt'), () => t('geel shirt')],
};
const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(2.05,1.86,1.56)',
  om: ['vec3(.27,.235,.20)', 'vec3(.37,.345,.325)'],
});
const VLAKKEN = { bord: [0, 0, 1024, 235], scherm: [0, 250, 480, 330] };
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform int uStuk;
    uniform float uNaad;
    out vec4 o;
    const vec3 STOF[18]=vec3[18](${ALLES.map((c) => `vec3(${c.map(f)})`).join(',')});
    ${PLEIN}
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(4.4,4.0,3.4));return;}
      if(vK==${K.SCHERM}){licht(tekst(${uv(VLAKKEN.scherm, '1.-(p.z-2.405)/.29', '(p.y-1.09)/.2')})*1.5);return;}
      if(vK==${K.VLOER}){
        // brede houten planken
        vec2 g=vec2(p.z/.19,p.x/1.9);g.y+=.37*floor(g.x);
        float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5);
        float q=texture(tRuis,vec2(p.z*2.4+r*7.,p.x*.16+r*3.)).r,s=texture(tRuis,vec2(p.z*9.,p.x*.5)+r).r;
        k=mix(vec3(.30,.175,.085),vec3(.43,.275,.145),r)*(.66+.42*q+.26*s);
        k*=1.-.55*max(naad(g.x,.012),naad(g.y,.0025));
        glans=.06;ruw=36.;
      } else if(vK==${K.MUUR}){
        // gebroken wit, met de paarse band die je ook van buiten ziet
        k=vec3(.66,.63,.57)*(.94+.10*vuil);
        if(an.y<.5&&p.y>2.06&&p.y<2.44)k=vec3(.145,.115,.34)*(.92+.12*vuil);
      } else if(vK==${K.PLAFOND})k=vec3(.72,.71,.68);
      else if(vK==${K.HOUT}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=texture(tRuis,vec2(u.x*3.1,u.y*.22)).r,r=texture(tRuis,vec2(u.x*11.,u.y*.6)+.3).r;
        k=vec3(.44,.275,.145)*(.68+.38*q+.24*r);glans=.07;ruw=40.;
      } else if(vK==${K.STAAL}){
        vec3 R=reflect(-V,n);
        k=mix(vec3(.16,.16,.165),vec3(.72,.72,.73),smoothstep(-.4,.7,R.y+.25*R.x));glans=.25;ruw=50.;
      } else if(vK==${K.ZWART}){k=vec3(.026,.026,.029)*(.85+.3*fijn);glans=.07;ruw=40.;}
      else if(vK==${K.WIT}){k=vec3(.68,.66,.62)*(.96+.06*vuil);glans=.06;ruw=40.;}
      else if(vK==${K.POP}){k=vec3(.66,.60,.53);glans=.07;ruw=26.;}
      else if(vK==${K.TAPIJT})k=vec3(.13,.11,.24)*(.65+.7*texture(tRuis,p.xz*7.).r);
      else if(vK==${K.GORDIJN}){
        float q=texture(tRuis,vec2(p.z*31.,p.y*2.)).r;
        k=vec3(.17,.135,.37)*(.78+.34*q);
      } else if(vK==${K.PAPIER}){k=vec3(.50,.36,.22)*(.88+.2*fijn);if(an.x>.6&&abs(length(vE.zy-vec2(0.,.15))-.05)<.007)k=vec3(.15,.11,.33);}
      else if(vK==${K.MACHINE}){
        k=vec3(.70,.69,.66);
        if(p.y>1.06&&an.x>.5&&abs(p.y-1.085)<.006)k=vec3(.16,.12,.36);
        glans=.13;ruw=60.;
      } else if(vK==${K.BORD})k=tekst(${uv(VLAKKEN.bord, `(p.z-${f(BORD[0])})/${f(BORD[1] - BORD[0])}`, `(p.y-${f(BORD[2])})/${f(BORD[3] - BORD[2])}`)});
      else {
        // stof: trui gebreid, broek van keper, shirt glad; in plooien
        bool vast=vK<${K.LOS};
        int i=vast?vK-${K.STOF}:uStuk,s=i/4;
        k=STOF[i];
        vec3 q=vE;
        vec2 u=an.y>.8?q.zx:an.x>an.z?q.zy:q.xy;
        float a=texture(tRuis,vec2(u.x*3.1,u.y*.55)+float(i)*.17).r,b=texture(tRuis,u*23.).r;
        if(vK!=${K.LAP}&&an.y<.8){
          // plooien vallen naar beneden
          float h=(a-.5)*2.6;
          n=normalize(n+vec3(h*an.z*.5,0.,h*an.x*.5)*.55);
          k*=.80+.36*a;
        }
        if(i<4){
          vec2 g=u*vec2(95.,120.);g.y+=.5*abs(fract(g.x)-.5)*2.;
          float w=clamp(1.5-fwidth(g.x)*1.6,0.,1.);
          k*=.84+.24*b+.26*w*(smoothstep(.1,.6,abs(fract(g.y)-.5)*2.)-.5)-.30*w*smoothstep(.34,.5,abs(fract(g.x)-.5));
        } else if(i<8){
          float g=(u.x+u.y)*190.,w=clamp(1.5-fwidth(g)*1.6,0.,1.);
          k*=.80+.34*b+.22*w*(abs(fract(g)-.5)*2.-.5);
          if(i==4)k=mix(k,k*1.9+.02,smoothstep(.62,.82,a*.7+b*.3)*.5);
        } else if(i<12)k*=.90+.18*b;
        else {
          k*=.88+.2*b;
          // de jurken in de etalage hebben soms een streep
          if(p.x<1.&&(i==13||i==15||i==17))k=mix(k,vec3(.66,.62,.55),.75*step(.5,fract(p.y/.07)));
          if(p.x<1.&&i==14&&length(fract(vec2(u.x+.045*floor(u.y/.09),u.y)/.09)-.5)<.19)k=vec3(.66,.62,.55);
        }
        if(vK==${K.LAP}){
          // de omgeslagen zoom, de krijtstreep bij de speld en de steken die er al in zitten
          k*=.92+.10*step(-.02,vE.z);
          if(abs(vE.z-.0)<.0016)k*=.5;
          if(abs(vE.x+${f(LENGTE)})<.0022)k=mix(k,vec3(.8),.8);
          if(vE.x>-uNaad&&vE.x<.001&&abs(vE.z-.012)<.0017&&fract(vE.x/.0085)<.68)k=dot(k,vec3(1.))>1.?vec3(.12,.03,.03):vec3(.82,.78,.68);
        }
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
const GLASFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;flat in int vK;out vec4 o;
    void main(){o=vec4(afwerking(vec3(.62,.68,.72)*(.35+.5*dag())),.05);}
  `;

export class Kledingbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit kledingwinkel.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    Object.assign(this.eigen, { uStuk: { value: 0 }, uNaad: { value: 0 } });
    const { erbij, mat, eigen: e, g } = this,
      vast = mat(vert, frag, { uStuk: e.uStuk, uNaad: e.uNaad }),
      maak = (vorm) => {
        const q = erbij(vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    this.stuk = Object.fromEntries(SOORT.map((s) => [s, maak(los(s))]));
    this.hanger = maak(hanger());
    this.pakje = maak(pakje());
    this.tas = maak(tas());
    this.lap = maak(lap());
    this.naald = maak(naald());
    this.gordijn = maak(gordijn());
    this.gordijn.visible = this.naald.visible = true;
    const r = rand();
    this.randen = [maak(r), maak(r)];
    this.plek = new T.Vector3(0, 1, 0);
    this.sinds = 9;
    this.volk(M, model, GLSL);
    this.spiegel(model, GLSL, SPIEGELVLAK);
    const q = new T.Mesh(glas().klaar(), mat(vert, GLASFRAG, {}, { transparent: true, depthWrite: false }));
    q.frustumCulled = false;
    q.renderOrder = 2;
    g.add(q);
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700) => {
        x.fillStyle = kl;
        x.font = `${dik} ${maat}px Arial, sans-serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    {
      const [a, b, w, h] = VLAKKEN.bord;
      x.fillStyle = '#4b418c';
      x.fillRect(a, b, w, h);
      zet(t('Te lang? Wij maken het korter'), a + w / 2, b + 112, 62, '#fff', w - 90);
      zet(t('Klaar terwijl je wacht'), a + w / 2, b + 180, 42, '#d9d2f5', w - 90, 400);
    }
    {
      const [a, b, w, h] = VLAKKEN.scherm,
        q = this.W.stuk;
      x.fillStyle = '#12203a';
      x.fillRect(a, b, w, h);
      zet(t('Kassa'), a + w / 2, b + 74, 48, '#9fc3ff', w - 40);
      if (q?.tas) zet(NAAM[q.soort][q.kleur](), a + w / 2, b + 180, 54, '#fff', w - 40);
    }
    p.needsUpdate = true;
  }
  /** wat jij net deed */
  deed(wat) {
    this.sinds = 0;
    this.wat = wat;
    this.schrijf();
  }
  /** blik = waar jij staat, in maten van de winkel */
  tik(dt, blik) {
    this.tijd += dt;
    this.sinds += dt;
    const { W, eigen: e, tijd: tt, S } = this,
      k = W.klant,
      kijk = S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      h = Math.atan2(vr, vl),
      op = (v, r, y) => [blik[0] + v * vl - r * vr, y, blik[1] + v * vr + r * vl];
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    this.hetStuk(dt, blik, W.stuk, h, op);
    // het gordijn van de middelste paskamer
    const dicht = zacht(k?.hok ?? 0);
    plaats(this.gordijn.matrix, [HOK[0] + 0.05, 0, HOK[1] + 0.03], 0).scale(SC.set(1, 1, 0.3 + 0.67 * dicht));
    this.deKlant(tt, blik, k);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
    this.ikzelf(dt, blik, h, [vl, vr], op);
    // de spiegel hoeft alleen mee te doen als je zijn kant op kijkt
    const dl = (SPIEGEL[0] + SPIEGEL[1]) / 2 - blik[0],
      dr = -ZAAL.half - blik[1];
    this.g2.visible = (dl * vl + dr * vr) / Math.hypot(dl, dr) > 0.2;
  }
  hetStuk(dt, blik, q, h, op) {
    const { eigen: e, tijd: tt, plek, W, sinds, wat } = this,
      hand = q?.plek === 'hand',
      bank = q?.plek === 'bank',
      machine = q?.plek === 'machine',
      wip = 0.006 * Math.sin(tt * 2);
    for (const s of SOORT) this.stuk[s].visible = false;
    this.hanger.visible = hand;
    this.pakje.visible = bank && q.vouw === 2 && !(q.tas && sinds > 0.5);
    this.tas.visible = !!q?.tas;
    this.lap.visible = machine;
    if (q) e.uStuk.value = SOORT.indexOf(q.soort) * 4 + q.kleur;
    // de naald gaat op en neer
    const steek = W.naait ? Math.abs(Math.sin(tt * 31)) : 1;
    plaats(this.naald.matrix, [NAALD[0], NAALD[1] - 0.004 + 0.03 * steek, NAALD[2] + 0.012], 0);
    const naad = q ? q.naad * LENGTE : 0;
    e.uNaad.value = naad;
    if (machine) plaats(this.lap.matrix, [NAALD[0] + naad, NAALD[1] + 0.003, NAALD[2]], 0);
    if (!q) {
      this.was = null;
      return;
    }
    const m = this.stuk[q.soort];
    if (hand) {
      // in je hand, aan een hanger
      const in_ = zacht(sinds / 0.35),
        nieuw = wat === 'pak' ? in_ : 1,
        p = op(0.5 + 0.2 * (1 - nieuw), 0.17, 1.46 + wip);
      m.visible = true;
      plaats(m.matrix, p, h + 0.25, 0, 0.03 * Math.sin(tt * 1.3)).scale(SC.setScalar(0.55));
      plaats(this.hanger.matrix, p, h + 0.25, 0, 0.03 * Math.sin(tt * 1.3)).scale(SC.setScalar(0.55));
      plek.set(...p);
    } else if (bank && q.vouw < 2) {
      // plat op de toonbank, de kraag van je af; vouw je hem, dan gaan de zijkanten naar binnen
      const klein = q.vouw ? 1 - 0.5 * zacht(sinds / 0.4) : 1,
        lang = q.soort === 'broek' ? 0.56 : 0.78;
      m.visible = true;
      plaats(m.matrix, [5.02, BANK + 0.03, 1.3], 0, 0, Math.PI / 2).scale(
        SC.set(0.5 + 0.35 * (1 - klein), lang, klein),
      );
    }
    if (this.pakje.visible) {
      const u = q.tas ? zacht(sinds / 0.5) : 0;
      plaats(this.pakje.matrix, [5.35, BANK + 0.002 + 0.34 * Math.sin(u * Math.PI), 1.3 + 0.42 * u], 0);
    }
    if (q.tas) plaats(this.tas.matrix, [5.35, BANK, 1.62], Math.PI / 2).scale(SC.set(1.5, 1.05, 1.35));
  }
  deKlant(tt, blik, p) {
    const { mensen: m } = this;
    for (const r of this.randen) r.visible = false;
    if (!p) {
      m.weg(0);
      this.aan = null;
      m.klaar();
      return;
    }
    const aan = p.aan,
      i = p.nr + 9,
      wie = p.nr + (aan ? 'aan' : 'uit');
    if (this.aan !== wie) {
      this.aan = wie;
      const nieuw = (soort, oud) => (aan && soort.includes(aan.soort) ? KLEUR[aan.soort][aan.kleur] : oud);
      m.kleed(0, {
        trui: nieuw(['trui', 'shirt'], TRUI[(i * 3 + 1) % TRUI.length]),
        mouw: aan?.soort === 'shirt' ? 0.45 : aan?.soort === 'trui' ? 1 : i % 3 ? 1 : 0.45,
        broek: nieuw(['broek'], BROEK[i % BROEK.length]),
        haar: HAAR[(i * 2 + 1) % HAAR.length],
        huid: HUID[(i * 3) % HUID.length],
      });
    }
    const c = Math.cos(p.h),
      s = Math.sin(p.h),
      spiegelt = p.fase === 'spiegel',
      kijkt = ['wacht', 'balie'].includes(p.fase) || (spiegelt && Math.sin(tt * 0.9) > 0.2),
      op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
      hand = [null, null],
      te = aan?.lang && aan.soort,
      draagt = this.W.stuk?.plek === 'klant' && !aan;
    // voor de spiegel draait hij wat heen en weer
    const h = p.h + (spiegelt ? 0.45 * Math.sin(tt * 0.9) : 0);
    if (te === 'trui') for (const j of [0, 1]) hand[j] = [op(0.16, j ? 0.27 : -0.27, 0.86), 1];
    if (draagt) hand[1] = [op(0.3, 0.16, 1.08), 1];
    m.zet(0, {
      l: p.l,
      r: p.r,
      h: te === 'trui' ? p.h : h,
      stap: p.stap,
      loopt: p.loopt,
      draai: kijkt ? klem(rond(h - Math.atan2(blik[1] - p.r, blik[0] - p.l)), -0.9, 0.9) : 0,
      knik: spiegelt && !kijkt ? -0.12 : 0.03 * Math.sin(tt * 1.7),
      buig: 0.012 * Math.sin(tt * 1.4),
      hand,
    });
    m.klaar();
    if (te && p.hok < 0.05) {
      // opgestroopte stof bij de voeten of de polsen
      this.randen.forEach((r, j) => {
        r.visible = spiegelt;
        const z = j ? 1 : -1;
        if (te === 'broek') {
          const [d, g] = [Math.cos(h), Math.sin(h)];
          plaats(r.matrix, [p.l - z * 0.095 * g + 0.01 * d, 0.07, p.r + z * 0.095 * d + 0.01 * g], h);
        } else plaats(r.matrix, op(0.13, z * 0.265, 0.9), p.h, 0, -0.35).scale(SC.set(0.62, 0.9, 0.62));
      });
    }
    if (draagt) {
      const q = this.stuk[this.W.stuk.soort];
      q.visible = p.hok < 0.6;
      plaats(q.matrix, op(0.34, 0.16, 1.2), p.h + 1.2);
      this.hanger.visible = q.visible;
      this.hanger.matrix.copy(q.matrix);
    }
    if (p.fase === 'weg') {
      // de tas gaat mee naar huis
      this.tas.visible = true;
      plaats(this.tas.matrix, op(0.06, 0.34, 0.36), p.h).scale(SC.set(1.5, 1.05, 1.35));
    }
  }
  /** jij, in de spiegel */
  ikzelf(dt, blik, h, [vl, vr], op) {
    const { jij, S, W } = this,
      vaart = Math.hypot(S.vx || 0, S.vz || 0);
    this.pas = (this.pas || 0) + vaart * dt * 4.4;
    jij.zet(0, {
      l: blik[0] - 0.06 * vl,
      r: blik[1] - 0.06 * vr,
      h,
      stap: this.pas,
      loopt: klem(vaart / 1.4),
      hand: W.stuk?.plek === 'hand' ? [null, [op(0.5, 0.2, 1.42), 1]] : [],
    });
    jij.klaar();
  }
}
const SC = new T.Vector3(),
  rond = (a) => Math.atan2(Math.sin(a), Math.cos(a));
