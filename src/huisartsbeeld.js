// De huisartsenpraktijk in beeld: de kamer, de patiënt die zit en loopt, de meter boven de bank en wat jij vasthoudt. De vormen staan in
// huisartsvorm.js, wat er gebeurt in huisarts.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { BREEDTE, DEUR, MEUBELS, MIDDEN, SPULLEN, ZAAL } from './huisarts.js';
import { BORDJE, BRIEF, K, LAMPEN, METER, OGEN, POSTER, PUI, SCHERM, SPUL, zaal } from './huisartsvorm.js';
import { t } from './taal.js';
import { f, klem, plaats, PLEIN, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

/** op het bordje boven de kast */
export const NAAM = {
    thermometer: () => t('Thermometer'),
    oorlamp: () => t('Oorlampje'),
    stethoscoop: () => t('Stethoscoop'),
    bloeddruk: () => t('Bloeddrukmeter'),
    pleister: () => t('Pleisters'),
  },
  KLACHT = {
    oor: () => t('Oorpijn'),
    koorts: () => t('Warm hoofd'),
    knie: () => t('Zere knie'),
    hoest: () => t('Hoesten'),
    duizelig: () => t('Duizelig'),
  };
const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.66,1.60,1.46)',
  om: ['vec3(.23,.225,.21)', 'vec3(.34,.335,.32)'],
});
const VLAKKEN = {
  scherm: [0, 0, 560, 340],
  meter: [0, 350, 780, 336],
  bordjes: [0, 700, 1024, 54],
  ogen: [800, 0, 200, 286],
  poster: [0, 764, 390, 260],
  brief: [800, 300, 200, 280],
};
const [SZ0, SZ1, SY0, SY1] = SCHERM,
  [MX0, MX1, MY0, MY1] = METER,
  [OX0, OX1, OY0, OY1] = OGEN,
  [PX0, PX1, PY0, PY1] = POSTER,
  [BH, BY0, BY1] = BORDJE;

const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec2 uStand; // waar de wijzer staat (onder 0 = uit) en het midden van het groene stuk
    out vec4 o;
    ${PLEIN}
    float ruis(vec2 p){return texture(tRuis,p).r;}
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n),R=reflect(-V,n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=ruis(m*.21),fijn=ruis(m*2.3);
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(3.4,3.25,2.9));return;}
      if(vK==${K.SCHERM}){licht(tekst(${uv(VLAKKEN.scherm, `1.-(p.z-${f(SZ0)})/${f(SZ1 - SZ0)}`, `(p.y-${f(SY0)})/${f(SY1 - SY0)}`)})*1.3);return;}
      if(vK==${K.METER}){
        vec2 u=vec2((p.x-${f(MX0)})/${f(MX1 - MX0)},(p.y-${f(MY0)})/${f(MY1 - MY0)});
        vec3 c=tekst(${uv(VLAKKEN.meter, 'u.x', 'u.y')});
        // de balk: een groen stuk en een wijzer die heen en weer gaat
        float x=(u.x-.06)/.88;
        if(uStand.x>=0.&&x>0.&&x<1.&&u.y>.14&&u.y<.50){
          bool goed=abs(x-uStand.y)<${f(BREEDTE / 2)};
          c=goed?vec3(.03,.48,.12):vec3(.05,.10,.14);
          if(goed&&abs(uStand.x-uStand.y)<${f(BREEDTE / 2)})c=vec3(.10,1.2,.30);
          if(abs(x-uStand.x)<.012)c=vec3(1.7);
        }
        licht(c*1.2);return;
      }
      if(vK==${K.BORDJES}){
        int j=int(clamp(floor((p.z-${f(MIDDEN[0])})/${f(MIDDEN[1] - MIDDEN[0])}+.5),0.,4.));
        float u=(p.z-${f(MIDDEN[0])}-float(j)*${f(MIDDEN[1] - MIDDEN[0])}+${f(BH)})/${f(2 * BH)};
        k=tekst(${uv(VLAKKEN.bordjes, '(float(j)+clamp(u,.004,.996))/5.', `(p.y-${f(BY0)})/${f(BY1 - BY0)}`)});
      } else if(vK==${K.OGEN})k=tekst(${uv(VLAKKEN.ogen, `1.-(p.x-${f(OX0)})/${f(OX1 - OX0)}`, `(p.y-${f(OY0)})/${f(OY1 - OY0)}`)});
      else if(vK==${K.POSTER})k=tekst(${uv(VLAKKEN.poster, `(p.x-${f(PX0)})/${f(PX1 - PX0)}`, `(p.y-${f(PY0)})/${f(PY1 - PY0)}`)});
      else if(vK==${K.BRIEF})k=tekst(${uv(VLAKKEN.brief, `.5-vE.z/${f(BRIEF[0])}`, `vE.y/${f(BRIEF[1])}+.5`)});
      else if(vK==${K.VLOER}){
        // linoleum met zachte vlekjes
        k=vec3(.40,.47,.46)*(.84+.16*ruis(p.xz*.5)+.14*ruis(p.xz*5.)+.10*ruis(p.xz*17.));
        k*=1.-.18*naad(p.z/2.+.5,.003);
        glans=.10;ruw=50.;
      } else if(vK==${K.MUUR}){k=(p.x>${f(ZAAL.diep - 0.05)}?vec3(.42,.58,.58):vec3(.76,.75,.70))*(.96+.06*vuil);}
      else if(vK==${K.PLAFOND}){
        vec2 g=p.xz/.6;
        k=vec3(.74,.74,.72)*(.95+.06*fijn)*(1.-.22*max(naad(g.x,.012),naad(g.y,.012)));
      } else if(vK==${K.HOUT}||vK==${K.DONKER}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=ruis(vec2(u.x*3.1,u.y*.22)),r=ruis(vec2(u.x*11.,u.y*.6)+.3);
        k=vec3(.60,.42,.24)*(.78+.26*q+.16*r);glans=.06;ruw=36.;
      } else if(vK==${K.STAAL}||vK==${K.BLIK}){k=mix(vec3(.15),vec3(.78,.78,.77),smoothstep(-.45,.7,R.y+.25*R.x));glans=.28;ruw=70.;}
      else if(vK==${K.ZWART}){k=p.x<.1?vec3(.05,.20,.28):vec3(.032)*(.85+.3*fijn);glans=.09;ruw=40.;}
      else if(vK==${K.WIT}){k=vec3(.73,.73,.71)*(.96+.06*vuil);glans=.08;ruw=40.;}
      else if(vK==${K.PAPIER}){k=vec3(.76,.76,.73)*(.9+.14*fijn);}
      else if(vK==${K.ROOD}){k=vec3(.50,.045,.035);glans=.09;ruw=40.;}
      else if(vK==${K.BLAUW}){k=vec3(.045,.20,.34)*(.94+.1*fijn);glans=.10;ruw=34.;}
      else if(vK==${K.LICHTBLAUW}){k=vec3(.30,.48,.55)*(.95+.08*vuil);glans=.06;ruw=34.;}
      else if(vK==${K.GEEL}){k=vec3(.66,.45,.12)*(.72+.5*ruis(vE.xz*7.));}
      else if(vK==${K.HUID})k=vec3(.62,.40,.27);
      else if(vK==${K.GLAS}){k=vec3(.55,.66,.66)*(.9+.2*fijn);glans=.16;ruw=60.;}
      else if(vK==${K.LENGTE}){
        // streepjes om de centimeter, langer bij de tien
        float c=p.y*100.,d=abs(fract(c*.5)-.5)*2.,e=abs(fract(c*.1)-.5)*10.;
        k=mix(vec3(.72,.66,.40),vec3(.03),max(step(.72,d)*step(5.91,p.x),step(4.6,e)*step(5.88,p.x)));
      } else if(vK==${K.MAT})k=vec3(.04)*(.6+.9*ruis(p.xz*9.));
      else if(vK==${K.WIJZER})k=vec3(.10,.20,.14);
      else if(vK==${K.TIJD}){
        float r=floor(vE.y/.005);
        k=.25+.3*cos(6.28*(r*.31+vec3(0.,.33,.66)));
        k=mix(k,vec3(.75),step(.62,ruis(vE.xz*1.9+r*.3)));glans=.12;
      } else if(vK>=${K.BLOK}){
        int i=vK-${K.BLOK};
        k=i==0?vec3(.55,.05,.035):i==1?vec3(.05,.22,.50):i==2?vec3(.68,.42,.04):i==3?vec3(.07,.34,.10):i==4?vec3(.60,.22,.03):vec3(.28,.09,.36);glans=.08;
      }
      else if(vK==${K.GROEN}){k=mix(vec3(.030,.115,.030),vec3(.065,.19,.05),fijn)*(.8+.4*vuil);glans=.07;}
      else if(vK==${K.POT})k=vec3(.60,.58,.52)*(.85+.3*fijn);
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

export class Huisartsbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit huisarts.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    const e = this.eigen;
    e.uStand = { value: new T.Vector2(-1, 0.5) };
    const { erbij, mat } = this,
      vast = mat(vert, frag, { uStand: e.uStand }),
      los = (vorm) => {
        const q = erbij(vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    this.mijn = Object.fromEntries(Object.entries(SPUL).map(([s, maak]) => [s, los(maak())]));
    this.zijn = los(SPUL.briefje());
    this.sinds = 9;
    this.volk(M, model, GLSL);
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      k = this.W.klant,
      bank = k && k.plek === 'bank' && k.fase === 'wacht',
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
    vlak(VLAKKEN.scherm, '#eaf2f3');
    vlak([0, 0, 560, 74], '#1d5a70');
    zet(t('Huisarts'), 280, 54, 46, '#fff', 520);
    if (!k || k.fase !== 'wacht') zet(t('Geen afspraak'), 280, 205, 48, '#7d9298', 520, 400);
    else {
      zet(k.werk === 'roep' ? t('Volgende patiënt') : t('Bij de dokter'), 280, 136, 38, '#33525c', 520, 400);
      vlak([40, 164, 480, 88], k.werk === 'roep' ? '#d98a1e' : '#2b7f8f');
      zet(KLACHT[k.klacht](), 280, 226, 50, '#fff', 460);
      if (k.werk === 'print' || k.werk === 'geef') zet(t('Briefje klaar'), 280, 308, 38, '#1f7a43', 520);
    }
    {
      const [a, b, w, h] = VLAKKEN.meter;
      vlak(VLAKKEN.meter, '#0f2b36');
      zet(bank ? KLACHT[k.klacht]() : t('Onderzoek'), a + w / 2, b + 104, 70, bank ? '#ffd98a' : '#9fc9d4', w - 50);
      if (bank && k.werk !== 'meet' && k.werk !== 'haal') zet(t('Klaar'), a + w / 2, b + h - 70, 76, '#7fe0a0', w - 50);
    }
    {
      const [a, b, w, h] = VLAKKEN.bordjes;
      vlak(VLAKKEN.bordjes, '#1d5a70');
      SPULLEN.forEach((s, i) => zet(NAAM[s](), a + ((i + 0.5) * w) / 5, b + h - 17, 23, '#fff', w / 5 - 10));
    }
    {
      const [a, b, w, h] = VLAKKEN.ogen;
      vlak(VLAKKEN.ogen, '#fbfbf7');
      let y = b + 12;
      ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D', 'E D F C Z P', 'F E L O P Z D'].forEach((r, i) => {
        const m = [66, 44, 32, 24, 18, 14, 10][i];
        y += m * 0.78;
        zet(r, a + w / 2, y, m, '#16181a', w - 16);
        y += 9;
      });
      void h;
    }
    {
      // handen wassen: een kraan, druppels en een hand
      const [a, b, w, h] = VLAKKEN.poster;
      vlak(VLAKKEN.poster, '#d7ecef');
      zet(t('Was je handen'), a + w / 2, b + 48, 36, '#1d5a70', w - 24);
      x.strokeStyle = '#5d747b';
      x.lineWidth = 20;
      x.lineCap = x.lineJoin = 'round';
      x.beginPath();
      x.moveTo(a + 90, b + 96);
      x.lineTo(a + 190, b + 96);
      x.quadraticCurveTo(a + 216, b + 96, a + 216, b + 122);
      x.stroke();
      x.fillStyle = '#3d9fc4';
      for (const [q, r] of [
        [204, 152],
        [226, 166],
        [212, 184],
      ]) {
        x.beginPath();
        x.ellipse(a + q, b + r, 7, 11, 0, 0, 7);
        x.fill();
      }
      x.strokeStyle = '#e0a67c';
      for (const [q, r, m] of [
        [160, 226, 30],
        [250, 226, -30],
      ]) {
        x.lineWidth = 32;
        x.beginPath();
        x.moveTo(a + q - m, b + r);
        x.lineTo(a + q + m, b + r - 14);
        x.stroke();
      }
      void h;
    }
    {
      const [a, b, w, h] = VLAKKEN.brief;
      vlak(VLAKKEN.brief, '#fdfdf9');
      vlak([a, b, w, 44], '#1d5a70');
      zet(t('Huisarts'), a + w / 2, b + 32, 26, '#fff', w - 16);
      if (k) zet(KLACHT[k.klacht](), a + w / 2, b + 92, 28, '#22333a', w - 20);
      for (let i = 0; i < 5; i++) vlak([a + 20, b + 122 + i * 22, (w - 40) * (i === 4 ? 0.5 : 1), 6], '#a9b7bd');
      x.strokeStyle = '#27408a';
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(a + 104, b + h - 24);
      x.bezierCurveTo(a + 120, b + h - 60, a + 130, b + h, a + 148, b + h - 34);
      x.bezierCurveTo(a + 156, b + h - 50, a + 160, b + h - 8, a + 182, b + h - 30);
      x.stroke();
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
      k = W.klant,
      nu = k ? k.nr + k.werk + k.fase : '';
    this.sinds += dt;
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    if (this.nu !== nu) {
      this.nu = nu;
      this.schrijf();
    }
    e.uStand.value.set(W.stand ?? -1, k?.groen ?? 0.5);
    for (const q of [...Object.values(this.mijn), this.zijn]) q.visible = false;
    this.patient(tt, blik, k);
    this.hand(tt, blik, k);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  patient(tt, blik, p) {
    const { mensen: m } = this;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 1);
      const z = zacht(p.zit),
        // op de bank zit hij iets naar achteren en hoger dan op een stoel
        op = p.plek === 'bank' && p.fase !== 'komt' ? z : 0,
        r = p.r - 0.16 * op,
        rust = [p.l + 0.19, p.l - 0.19].map((l) => [[l, 0.66 + 0.1 * op, r + 0.34], z]),
        hoest =
          p.klacht === 'hoest' && p.werk !== 'print' && p.werk !== 'geef'
            ? Math.max(0, Math.sin(tt * 1.1) - 0.86) * 7
            : 0,
        kijkt = z > 0.9;
      // wie hoest houdt een hand voor zijn mond, wie duizelig is aan zijn hoofd
      if (hoest > 0.1) rust[0] = [[p.l + 0.03, 1.2 + 0.1 * op, r + 0.24], klem(hoest)];
      if (p.klacht === 'duizelig' && kijkt && ['roep', 'haal', 'meet'].includes(p.werk))
        rust[0] = [[p.l + 0.12, 1.33 + 0.1 * op, r + 0.12], 0.9];
      if (p.klacht === 'oor' && kijkt && ['roep', 'haal'].includes(p.werk))
        rust[0] = [[p.l + 0.14, 1.28 + 0.1 * op, r + 0.04], 0.9];
      m.zet(0, {
        l: p.l,
        r,
        y: 0.1 * op,
        h: p.h,
        zit: z,
        stap: p.stap,
        loopt: p.loopt * (1 - z),
        draai: kijkt ? klem(p.h - Math.atan2(blik[1] - r, blik[0] - p.l), -0.8, 0.8) : 0,
        knik: 0.06 + 0.03 * Math.sin(tt * 1.3) + 0.12 * klem(hoest),
        buig: 0.02 + 0.012 * Math.sin(tt * 1.4) + 0.16 * klem(hoest) * Math.abs(Math.sin(tt * 9)),
        hand:
          p.fase === 'weg'
            ? [
                [[0, 0, 0], 0],
                [this.mee(p), 1 - z],
              ]
            : z > 0.02
              ? rust
              : [],
      });
      if (p.fase === 'weg' && z < 0.3) {
        this.zijn.visible = true;
        plaats(this.zijn.matrix, this.mee(p, 0.05), p.h);
      }
    }
    m.klaar();
  }
  /** waar hij het briefje vasthoudt */
  mee(p, op = 0) {
    const c = Math.cos(p.h),
      s = Math.sin(p.h);
    return [p.l + 0.33 * c - 0.16 * s, 1.1 + op, p.r + 0.33 * s + 0.16 * c];
  }
  hand(tt, blik, k) {
    const { W, S } = this;
    if (!W.hand) return;
    const q = this.mijn[W.hand],
      kijk = S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      // tijdens het onderzoek beweegt het instrument naar de patiënt toe
      naar = W.meet == null || !k ? 0 : zacht(W.meet * 1.5) * 0.14;
    q.visible = true;
    plaats(
      q.matrix,
      [blik[0] + vl * (0.5 + naar) - vr * 0.2, 1.33 + 0.004 * Math.sin(tt * 2), blik[1] + vr * (0.5 + naar) + vl * 0.2],
      Math.atan2(vr, vl) + (W.hand === 'briefje' ? Math.PI + 0.15 : -0.35),
      0,
      W.hand === 'thermometer' ? 0.35 : 0,
    );
  }
}
