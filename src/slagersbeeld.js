// De slagerswinkel in beeld: tegels, staal, vlees met vet erin, een snijmachine en een gehaktmolen. De vormen staan in slagersvorm.js, wat er
// gebeurt in slagerswinkel.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { tas } from './boekvorm.js';
import { KOP, LICHT } from './glsl.js';
import {
  BAKJE,
  bakje,
  BLAD,
  BORD,
  glazen,
  HAK,
  hoop,
  K,
  KASSA,
  LAMPEN,
  lap,
  mes,
  pakje,
  plak,
  POSTER,
  PUI,
  rund,
  SCHAAL,
  slede,
  slierten,
  SNIJ,
  worst,
  zaal,
} from './slagersvorm.js';
import { DEUR, MEUBELS, mesgram, SOORTEN, ZAAL } from './slagerswinkel.js';
import { t } from './taal.js';
import { BUITEN, f, glasfrag, klem, plaats, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

export const NAAM = {
  ham: () => t('ham'),
  gehakt: () => t('gehakt'),
  biefstuk: () => t('biefstuk'),
  worst: () => t('rookworst'),
};
const KILO = { ham: 18, gehakt: 11, biefstuk: 32, worst: 10 },
  PLAKKEN = 12,
  LAPPEN = 5,
  WORSTEN = 5;
/** wat het kost, in centen */
export const prijs = (soort, gram) => Math.round((KILO[soort] * gram) / 10);
const euro = (c) => '€ ' + Math.floor(c / 100) + ',' + String(c % 100).padStart(2, '0');

const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.75,1.62,1.36)',
  om: ['vec3(.23,.215,.19)', 'vec3(.30,.295,.27)'],
});
const VLAKKEN = {
  bord: [0, 0, 1024, 267],
  poster: [0, 280, 760, 434],
  scherm: [0, 730, 480, 280],
  schaal: [500, 730, 500, 210],
};
// op het plein ligt geen asfalt
const PLEIN = BUITEN.replace(/float weg=.*?,q=/, 'float weg=0.,q=').replace('de Dorpsweg', 'het Maertensplein');
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform float uVuil;
    out vec4 o;
    ${PLEIN}
    /** vlees met vet: draden, een vette rand en een natte glans */
    vec3 vlees(vec2 p,float vet){
      float a=texture(tRuis,p*vec2(1.6,5.)).r,b=texture(tRuis,p*vec2(3.1,2.2)+.4).r,c=texture(tRuis,p*9.).r;
      vec3 k=mix(vec3(.30,.022,.022),vec3(.50,.062,.05),a)*(.8+.35*c);
      return mix(k,vec3(.74,.55,.44),smoothstep(vet,vet+.10,1.-2.*abs(b-.5))*.55);
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(4.4,4.1,3.4));return;}
      if(vK==${K.SCHERM}){
        licht(tekst(${uv(VLAKKEN.scherm, `(${f(KASSA + 0.145)}-p.z)/.29`, `(p.y-${f(BLAD + 0.11)})/.2`)})*1.7+.01);
        return;
      }
      if(vK==${K.SCHAAL}){
        float u=(${f(SCHAAL + 0.16)}-p.z)/.31;if(p.x<3.3)u=1.-u;
        licht(tekst(${uv(VLAKKEN.schaal, 'u', `(p.y-${f(BLAD + 0.375)})/.13`)})*1.6+.008);
        return;
      }
      if(vK==${K.VLOER}){
        // schuine tegels, licht en donker
        vec2 g=vec2(p.x+p.z,p.x-p.z)/.42,c=floor(g);
        float r=fract(sin(dot(c,vec2(12.9,78.2)))*437.5),w=mod(c.x+c.y,2.);
        k=mix(vec3(.50,.47,.41),vec3(.085,.08,.08),w)*(.86+.2*r)*(.82+.3*fijn);
        k*=1.-.5*max(naad(g.x,.014),naad(g.y,.014));
        if(p.x<.0)k=vec3(.10,.085,.065)*(.7+.6*fijn);
        glans=.11;ruw=60.;
      } else if(vK==${K.MUUR}){
        // witte tegels tot boven, met een rode band
        k=vec3(.70,.66,.56)*(.95+.08*vuil);
        if(p.y<2.05){
          vec2 g=m/vec2(.2,.1);g.x+=.5*mod(floor(g.y),2.);
          float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5),v=max(naad(g.x,.012),naad(g.y,.024));
          k=vec3(.69,.685,.65)*(.92+.1*r);
          if(p.y>1.7&&p.y<1.8)k=vec3(.33,.03,.03)*(.85+.3*r);
          k=mix(k,vec3(.40,.38,.34),v*.8);
          n=normalize(n+.03*vec3(r-.5,fract(r*7.)-.5,fract(r*13.)-.5)*(1.-v));
          glans=.12;ruw=70.;
        }
      } else if(vK==${K.PLAFOND})k=vec3(.68,.66,.62)*(.96+.06*vuil);
      else if(vK==${K.HOUT}||vK==${K.BLOK}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=texture(tRuis,vec2(u.x*2.6,u.y*.12)).r,r=texture(tRuis,vec2(u.x*8.,u.y*.4)+.3).r;
        k=vec3(.29,.155,.075)*(.64+.42*q+.28*r);glans=.07;ruw=44.;
        if(vK==${K.BLOK}){
          // blokjes kops hout
          vec2 g=an.y>.6?p.xz/.055:u/.055;float h=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5);
          k=mix(vec3(.40,.24,.12),vec3(.56,.38,.21),h)*(.75+.4*fijn)*(1.-.35*max(naad(g.x,.03),naad(g.y,.03)));
          if(an.y>.6){
            float d=texture(tRuis,p.xz*3.7).r,e=length((p.xz-vec2(${f(HAK[0])},${f(HAK[2] + 0.12)}))*vec2(1.,.8));
            k=mix(k,vec3(.20,.018,.014),uVuil*smoothstep(.50,.80,d+.12-e*1.3)*.55);
          }
        }
      } else if(vK==${K.STAAL}){
        vec3 R=reflect(-V,n);
        float s=texture(tRuis,m*vec2(.35,14.)).r;
        k=mix(vec3(.23,.235,.24),vec3(.70,.70,.69),smoothstep(-.4,.7,R.y+.25*R.x))*(.86+.24*s);glans=.24;ruw=40.;
      } else if(vK==${K.WIT}){k=vec3(.70,.69,.66)*(.95+.08*vuil);glans=.08;ruw=44.;}
      else if(vK==${K.ROOD}){k=vec3(.30,.022,.026)*(.9+.2*vuil);glans=.10;ruw=50.;}
      else if(vK==${K.ZWART}){k=vec3(.024,.023,.022)*(.8+.4*fijn);glans=.06;ruw=40.;}
      else if(vK==${K.STEEN}){
        float s=texture(tRuis,m*5.3).r*.35+texture(tRuis,m*19.).r*.65;
        k=mix(vec3(.085,.08,.078),vec3(.24,.225,.21),smoothstep(.35,.75,s))*(.85+.3*vuil);glans=.16;ruw=80.;
      } else if(vK==${K.BORD})k=tekst(${uv(VLAKKEN.bord, `(p.z-(${f(BORD[0])}))/${f(BORD[1] - BORD[0])}`, `(p.y-${f(BORD[2])})/${f(BORD[3] - BORD[2])}`)});
      else if(vK==${K.POSTER})k=tekst(${uv(VLAKKEN.poster, `(p.x-${f(POSTER[0])})/${f(POSTER[1] - POSTER[0])}`, `(p.y-${f(POSTER[2])})/${f(POSTER[3] - POSTER[2])}`)});
      else if(vK==${K.HAM}){
        float a=texture(tRuis,vE.xz*4.+vE.y*3.).r,b=texture(tRuis,vE.xy*11.+vE.z*7.).r;
        k=mix(vec3(.60,.20,.17),vec3(.74,.36,.30),a)*(.86+.24*b);
        // grote stukken hebben buiten een bruine rand
        if(abs(p.x)>5.5&&p.y>1.7&&p.y<2.5&&abs(vE.y-p.y)<.001)k=mix(vec3(.33,.12,.045),vec3(.52,.24,.10),a)*(.8+.4*b);
        glans=.13;ruw=26.;
      } else if(vK==${K.VLEES}){k=vlees(vE.xz*2.+vE.y,.90);glans=.17;ruw=34.;}
      else if(vK==${K.RUND}){
        k=vlees(vE.zy*1.4+vE.x*.7,.91);
        if(vE.y>.093&&abs(p.x-${f(HAK[0])})<.2)k=mix(k,vec3(.70,.56,.42),smoothstep(.093,.105,vE.y)*.85);
        glans=.17;ruw=34.;
      } else if(vK==${K.GEHAKT}){
        float a=texture(tRuis,vE.xz*17.+vE.y*9.).r,b=texture(tRuis,vE.zy*23.).r;
        k=mix(vec3(.42,.055,.045),vec3(.74,.40,.33),smoothstep(.42,.78,a*.6+b*.5))*(.7+.5*b);glans=.12;ruw=24.;
      } else if(vK==${K.WORST}){k=mix(vec3(.25,.052,.022),vec3(.42,.12,.05),fijn)*(.85+.3*vuil);glans=.18;ruw=44.;}
      else if(vK==${K.VET})k=vec3(.72,.60,.48);
      else if(vK==${K.PETER}){k=mix(vec3(.030,.10,.018),vec3(.08,.20,.04),fijn);glans=.05;}
      else if(vK==${K.KAART}){k=vec3(.70,.68,.60);float y=fract(p.y*40.),z=fract(p.z*11.);if(y>.35&&y<.6&&z>.15&&z<.8)k=vec3(.30,.03,.03);}
      else if(vK==${K.PAPIER}){k=vec3(.72,.69,.62)*(.92+.12*fijn);glans=.04;}
      else if(vK==${K.KARTON})k=vec3(.42,.28,.16)*(.85+.3*fijn);
      else if(vK==${K.POT}){k=vec3(.44,.045,.025);glans=.20;ruw=60.;}
      else if(vK==${K.MOSTERD}){k=vec3(.52,.33,.06)*(.8+.4*fijn);glans=.20;ruw=60.;}
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

export class Slagersbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit slagerswinkel.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    this.eigen.uVuil = { value: 0 };
    const { erbij, mat } = this,
      vast = mat(vert, frag, { uVuil: this.eigen.uVuil }),
      los = (vorm) => {
        const q = erbij(vorm.index ? vorm : vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      },
      rij = (vorm, n) => {
        const g = vorm.klaar();
        return Array.from({ length: n }, () => los(g));
      };
    erbij(zaal().klaar(), vast);
    this.slede = los(slede());
    this.rund = los(rund());
    this.mes = los(mes());
    this.bakje = los(bakje());
    this.hoop = los(hoop());
    this.slierten = los(slierten());
    this.tas = los(tas(K.PAPIER, K.ROOD));
    this.plak = rij(plak(), PLAKKEN);
    this.lap = rij(lap(), LAPPEN);
    this.worst = rij(worst(), WORSTEN);
    this.pakje = rij(pakje(), 2);
    for (const q of [this.slede, this.rund, this.mes]) q.visible = true;
    this.sinds = 9;
    this.volk(M, model, GLSL);
    erbij(ruit(glazen()), mat(vert, glasfrag(GLSL, LAMPEN), {}, { transparent: true, depthWrite: false })).renderOrder =
      2;
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      { klant: k, pakjes, bak } = this.W,
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700, uit = 'center') => {
        x.fillStyle = kl;
        x.textAlign = uit;
        x.font = `${dik} ${maat}px Overpass, sans-serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    if (!this.geverfd) {
      this.geverfd = true;
      const [a, b, w, h] = VLAKKEN.bord;
      x.fillStyle = '#1d211f';
      x.fillRect(a, b, w, h);
      zet(t('Vandaag vers'), a + w / 2, b + 62, 54, '#f0c9a0', w - 40);
      SOORTEN.forEach((s, i) => {
        const [q, y] = [a + 50 + (i % 2) * 490, b + 140 + Math.floor(i / 2) * 78];
        zet(NAAM[s](), q, y, 46, '#f4efe4', 250, 400, 'left');
        zet(t('€ {0} per kilo', KILO[s]), q + 430, y, 36, '#f0c9a0', 200, 400, 'right');
      });
      koe(x, VLAKKEN.poster, zet);
    }
    {
      const [a, b, w, h] = VLAKKEN.scherm;
      x.fillStyle = '#2a0d10';
      x.fillRect(a, b, w, h);
      if (k && pakjes.length) {
        let som = 0;
        pakjes.forEach((s, i) => {
          const c = prijs(s, k.lijst[i][1]);
          som += c;
          zet(NAAM[s](), a + 30, b + 65 + i * 62, 40, '#ffffff', 220, 400, 'left');
          zet(euro(c), a + w - 30, b + 65 + i * 62, 40, '#ffffff', 190, 400, 'right');
        });
        zet(euro(som), a + w - 30, b + 235, 64, '#ffd166', 300, 700, 'right');
      }
    }
    const [a, b, w, h] = VLAKKEN.schaal;
    x.fillStyle = '#0c1c14';
    x.fillRect(a, b, w, h);
    const op = bak?.schaal;
    zet(`${op ? Math.round(bak.gram) : 0} g`, a + w - 30, b + 105, 100, '#8dffb0', w - 60, 700, 'right');
    zet(euro(op ? prijs(bak.soort, bak.gram) : 0), a + w - 30, b + 180, 56, '#d8ffe4', w - 60, 400, 'right');
    p.needsUpdate = true;
  }
  /** wat jij net deed */
  deed(wat) {
    this.sinds = 0;
    this.wat = wat;
  }
  /** blik = waar jij staat, in maten van de winkel */
  tik(dt, blik) {
    this.tijd += dt;
    this.sinds += dt;
    const { W, eigen: e, tijd: tt, sinds, wat } = this,
      { bak, klant: k } = W,
      sleutel = `${W.pakjes.length},${k?.nr},${bak?.schaal ? bak.gram : ''}`;
    if (sleutel !== this.was) {
      this.was = sleutel;
      this.schrijf();
    }
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    e.uVuil.value += ((W.vuil ? 1 : 0) - e.uVuil.value) * Math.min(1, dt * 5);
    // de slede gaat heen en weer als je een plak snijdt
    const heen = wat === 'ham' && sinds < 0.5 ? Math.sin((sinds / 0.5) * Math.PI) : 0;
    plaats(this.slede.matrix, [SNIJ[0] - 0.07 + 0.17 * heen, SNIJ[1] + 0.135, SNIJ[2] + 0.108], 0);
    // het mes gaat over het vlees heen en weer tot je snijdt, en dan recht naar beneden
    const wilBief = W.wil?.[0] === 'biefstuk' && !bak?.schaal && !bak?.mee,
      hak = wat === 'biefstuk' && sinds < 0.55 ? Math.sin(Math.min(1, sinds / 0.55) * Math.PI) : 0,
      dik = (g) => 0.012 + (g - 80) * 0.00016;
    if (!hak) this.snee = wilBief ? dik(mesgram(W.klok) + 0) : 0.03;
    const rand = HAK[2] + 0.1;
    plaats(this.rund.matrix, [HAK[0], HAK[1], HAK[2]], 0);
    if (wilBief || hak)
      plaats(this.mes.matrix, [HAK[0] - 0.02, HAK[1] + 0.135 - 0.13 * hak, rand - this.snee * 1.6], 0);
    else plaats(this.mes.matrix, [HAK[0] - 0.02, HAK[1] + 0.012, rand + 0.1], 0.15, Math.PI / 2);
    this.slierten.visible = W.draait;
    if (W.draait) plaats(this.slierten.matrix, [0, 0.004 * Math.sin(tt * 40), 0], 0);
    this.hetBakje(blik, bak);
    // ingepakt op de toonbank
    this.pakje.forEach((q, i) => {
      q.visible = i < W.pakjes.length;
      if (q.visible) plaats(q.matrix, [3.36, BLAD, -0.62 + 0.02 * i - (i ? 0 : 0.0) + (i ? 0.24 : 0)], 0.1 - 0.2 * i);
    });
    this.deKlant(tt, blik);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  /** het schaaltje: bij de werkplek, in je hand of op de weegschaal, met wat erop ligt */
  hetBakje(blik, bak) {
    const { W } = this,
      soort = bak?.soort ?? W.wil?.[0];
    this.bakje.visible = !!soort;
    for (const q of [...this.plak, ...this.lap, ...this.worst, this.hoop]) q.visible = false;
    if (!soort) return;
    let h = 0,
      p = [...BAKJE[bak?.schaal ? 'schaal' : soort]];
    if (bak?.mee) {
      const [a, b] = DEUR.u,
        kijk = this.S.kijk ?? 0,
        wx = -Math.sin(kijk),
        wz = -Math.cos(kijk),
        vl = wx * a + wz * b,
        vr = -wx * b + wz * a;
      p = [blik[0] + vl * 0.55, 1.2 + 0.004 * Math.sin(this.tijd * 2), blik[1] + vr * 0.55];
      h = Math.atan2(vr, vl);
    } else if (soort === 'worst' && !bak?.schaal) h = Math.PI / 2;
    plaats(this.bakje.matrix, p, h);
    if (!bak) return;
    // het laatste stuk valt van boven op het schaaltje
    const [c, s] = [Math.cos(h), Math.sin(h)],
      op = (l, y, r) => [p[0] + l * c - r * s, p[1] + 0.007 + y, p[2] + l * s + r * c],
      val = (i) => (i === bak.stuks.length - 1 && !bak.schaal && !bak.mee ? 0.1 * (1 - zacht(this.sinds / 0.45)) : 0),
      leg = (rij, i, plek, hoek, dikte = 1) => {
        const q = rij[i];
        if (!q) return;
        q.visible = true;
        plaats(q.matrix, plek, hoek);
        if (dikte !== 1) q.matrix.scale(SC.set(1, dikte, 1));
      };
    if (soort === 'gehakt') {
      this.hoop.visible = bak.gram > 5;
      const m = Math.cbrt(Math.min(bak.gram, 1100) / 550);
      plaats(this.hoop.matrix, op(0, 0, 0), h);
      this.hoop.matrix.scale(SC.set(m, m, m));
    } else
      bak.stuks.forEach((g, i) => {
        if (soort === 'ham')
          leg(this.plak, i, op(0.012 * ((i % 3) - 1), 0.005 * i + val(i), -0.06 + 0.017 * (i % 8)), h + 0.3 * (i % 2));
        else if (soort === 'biefstuk')
          leg(
            this.lap,
            i,
            op(0, 0.026 * Math.floor(i / 2) + val(i), i % 2 ? 0.06 : -0.06),
            h,
            0.008 + (g - 80) * 0.0001,
          );
        else leg(this.worst, i, op(-0.05 + 0.046 * (i % 3), 0.04 * Math.floor(i / 3) + val(i), 0), h);
      });
  }
  deKlant(tt, blik) {
    const { W, mensen: m } = this,
      p = W.klant,
      mee = p?.fase === 'weg';
    this.tas.visible = mee;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 4);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        wacht = p.fase === 'wacht',
        op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
        hand = [null, null];
      if (mee) {
        hand[1] = [op(0.06, 0.26, 0.84), 1];
        plaats(this.tas.matrix, op(0.06, 0.28, 0.43), p.h + Math.PI / 2);
      }
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: wacht ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.8, 0.8) : 0,
        knik: wacht ? 0.04 * zacht(Math.sin(tt * 1.7)) : 0,
        buig: 0.012 * Math.sin(tt * 1.4),
        hand,
      });
    }
    m.klaar();
  }
}
/** van losse vierhoeken een vorm voor glas */
function ruit(vlakken) {
  const g = new T.BufferGeometry(),
    P = [],
    N = [],
    I = [];
  for (const q of vlakken) {
    const k = P.length / 3,
      [a, b, d] = [0, 1, 2].map((i) => new T.Vector3(...q[i])),
      n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    for (const e of q) {
      P.push(...e);
      N.push(n.x, n.y, n.z);
    }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('a_n', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('a_k', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1));
  g.setIndex(I);
  return g;
}
/** de poster: een koe van opzij met de delen erop */
function koe(x, [a, b, w, h], zet) {
  x.save();
  x.translate(a, b);
  x.fillStyle = '#efe4cb';
  x.fillRect(0, 0, w, h);
  x.strokeStyle = '#7b1c1c';
  x.lineWidth = 5;
  x.strokeRect(14, 14, w - 28, h - 28);
  zet(t('Het rund'), w / 2, 62, 42, '#7b1c1c', w - 80);
  x.translate(20, 6);
  x.fillStyle = '#8d3a2a';
  x.beginPath();
  x.moveTo(128, 128);
  x.quadraticCurveTo(300, 104, 560, 122);
  x.quadraticCurveTo(622, 126, 628, 190);
  x.lineTo(632, 268);
  x.lineTo(612, 300);
  x.lineTo(608, 384);
  x.lineTo(572, 384);
  x.lineTo(566, 304);
  x.quadraticCurveTo(540, 288, 520, 282);
  x.quadraticCurveTo(380, 322, 262, 288);
  x.lineTo(254, 384);
  x.lineTo(218, 384);
  x.lineTo(210, 284);
  x.quadraticCurveTo(170, 262, 160, 214);
  x.lineTo(110, 232);
  x.lineTo(66, 222);
  x.lineTo(58, 196);
  x.lineTo(92, 146);
  x.lineTo(84, 118);
  x.lineTo(106, 132);
  x.closePath();
  x.fill();
  x.lineWidth = 9;
  x.beginPath();
  x.moveTo(626, 150);
  x.quadraticCurveTo(662, 200, 648, 300);
  x.strokeStyle = '#8d3a2a';
  x.stroke();
  x.strokeStyle = '#efe4cb';
  x.lineWidth = 4;
  x.setLineDash([12, 8]);
  for (const [p, q, r, s] of [
    [226, 114, 214, 286],
    [330, 110, 330, 306],
    [450, 112, 456, 300],
    [540, 118, 534, 290],
    [218, 220, 536, 220],
  ]) {
    x.beginPath();
    x.moveTo(p, q);
    x.lineTo(r, s);
    x.stroke();
  }
  x.setLineDash([]);
  [
    [t('nek'), 188, 190],
    [t('rib'), 276, 176],
    [t('rug'), 392, 176],
    [t('haas'), 494, 176],
    [t('bil'), 584, 210],
    [t('borst'), 276, 268],
    [t('buik'), 392, 272],
    [t('flank'), 494, 262],
  ].forEach(([q, p, r]) => zet(q, p, r, 27, '#fff4dc', 84));
  x.restore();
}
const SC = new T.Vector3();
