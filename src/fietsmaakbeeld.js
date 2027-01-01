// De fietsenmaker in beeld: de fiets van de klant op de standaard, de band in het water en wat jij in je hand hebt. De vormen staan in
// fietsmaakvorm.js, wat er gebeurt in fietsenmaker.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { bubbelt, DEUR, gat, MEUBELS, PAKT, SLAG, ZAAL } from './fietsenmaker.js';
import {
  ACHTER,
  BAK,
  BANK,
  BORD,
  DEEL,
  DING,
  K,
  LAMPEN,
  POMPPLEK,
  POSTERS,
  PUI,
  PUNT,
  SCHERM,
  STAND,
  TRAP,
  VOOR,
  WATER,
  zaal,
} from './fietsmaakvorm.js';
import { KOP, LICHT } from './glsl.js';
import { t } from './taal.js';
import { f, klem, plaats, PLEIN, toeval, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

const KWAAL = {
    lek: () => t('lekke band'),
    ketting: () => t('ketting eraf'),
    donker: () => t('lampje stuk'),
    rem: () => t('remt niet'),
    bel: () => t('geen bel'),
  },
  /** de fiets van de klant */
  LAK = [
    [0.03, 0.17, 0.33],
    [0.42, 0.045, 0.03],
    [0.035, 0.2, 0.09],
    [0.5, 0.3, 0.05],
  ];
// de koplamp van de fiets op de standaard schijnt naar links
const GLSL =
  'uniform vec2 uFiets; // brandt de lamp, hoeveel bar\n' +
  winkellicht({
    zaal: ZAAL,
    pui: PUI,
    lampen: LAMPEN,
    meubels: MEUBELS,
    lamp: 'vec3(1.62,1.55,1.40)',
    om: ['vec3(.215,.205,.19)', 'vec3(.31,.305,.29)'],
    extra: `if(uFiets.x>.2){
      vec3 d=vec3(${f(STAND[0])},${f(STAND[1] + PUNT.lamp[1])},${f(STAND[2] - PUNT.lamp[0] - 0.06)})-p;
      float q=dot(d,d)+.05;d/=sqrt(q);
      float kegel=smoothstep(.80,.95,dot(d,normalize(vec3(0.,.22,1.))));
      L+=vec3(17.,15.5,11.5)*uFiets.x*kegel*(.25+max(dot(n,d),0.))/(q+.4);
    }`,
  });
const VLAKKEN = {
  bord: [0, 0, 1024, 100],
  scherm: [0, 110, 480, 270],
  fiets: [0, 400, 640, 320],
  licht: [0, 730, 448, 288],
};
const [SX, SY0, SY1, , , SB] = SCHERM,
  [[PA, PB, PC, PD], [QA, QB, QC, QD]] = POSTERS;

const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec3 uLak;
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
      if(vK==${K.LAMP}){licht(vec3(3.6,3.45,3.1));return;}
      if(vK==${K.SCHERM}){licht(tekst(${uv(VLAKKEN.scherm, `(p.x-${f(SX - SB / 2)})/${f(SB)}`, `(p.y-${f(SY0)})/${f(SY1 - SY0)}`)})*1.3);return;}
      if(vK==${K.BRANDT}&&uFiets.x>.01){licht(mix(vec3(.5),vec3(4.2,4.,3.3),uFiets.x));return;}
      if(vK==${K.METER}){
        // een wijzerplaat van 0 tot 8 bar, groen rond de 4
        vec2 q=vE.zy-vec2(0.,.1);
        float r=length(q),h=atan(-q.x,-q.y),nu=-2.3+uFiets.y/8.*4.6;
        if(r>.0395)k=vec3(.03);
        else{
          k=vec3(.80,.80,.77);
          float s=(h+2.3)/4.6*8.;
          if(r>.028&&s>0.&&s<8.)k=mix(k,abs(s-4.)<.6?vec3(.06,.42,.10):vec3(.1),abs(s-4.)<.6?1.:step(.44,abs(fract(s)-.5)));
          vec2 w=vec2(-sin(nu),-cos(nu));
          float l=dot(q,w),d=abs(q.x*w.y-q.y*w.x);
          k=mix(k,vec3(.55,.02,.02),smoothstep(.0026,.0014,d)*step(-.006,l)*step(l,.031));
        }
      }
      else if(vK==${K.BORD})k=tekst(${uv(VLAKKEN.bord, `(p.z-${f(BORD[0])})/${f(BORD[1] - BORD[0])}`, `(p.y-${f(BORD[2])})/${f(BORD[3] - BORD[2])}`)});
      else if(vK==${K.POSTER})k=tekst(${uv(VLAKKEN.fiets, `(p.x-${f(PA)})/${f(PB - PA)}`, `(p.y-${f(PC)})/${f(PD - PC)}`)});
      else if(vK==${K.POSTER + 1})k=tekst(${uv(VLAKKEN.licht, `1.-(p.x-${f(QA)})/${f(QB - QA)}`, `(p.y-${f(QC)})/${f(QD - QC)}`)});
      else if(vK==${K.VLOER}){
        // gevlinderd beton met een paar zaagsneden
        float a=ruis(p.xz*.13),b=ruis(p.xz*.9+.3),c=ruis(p.xz*5.1);
        k=vec3(.33,.325,.31)*(.72+.34*a+.16*b+.10*c);
        k=mix(k,vec3(.13),max(naad(p.x/2.7+.5,.0016),naad(p.z/2.6+.35,.0016)));
        glans=.10;ruw=70.;
      } else if(vK==${K.MUUR}){
        k=vec3(.70,.69,.65)*(.95+.07*vuil);
        if(p.x>${f(ZAAL.diep - 0.05)}){
          // achter de werkbank geschilderde baksteen
          vec2 b=vec2(p.z/.215,p.y/.0625);
          b.x+=.5*mod(floor(b.y),2.);
          float q=fract(sin(dot(floor(b),vec2(12.9,78.2)))*437.5);
          k=vec3(.13,.20,.25)*(.86+.22*q+.12*fijn)*(1.-.38*max(naad(b.x,.022),naad(b.y,.07)));glans=.05;
        }
      } else if(vK==${K.PLAFOND})k=vec3(.66,.66,.63)*(.96+.06*vuil);
      else if(vK==${K.HOUT}||vK==${K.DONKER}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=ruis(vec2(u.x*3.1,u.y*.22)),r=ruis(vec2(u.x*11.,u.y*.6)+.3);
        k=(vK==${K.HOUT}?vec3(.50,.33,.18):vec3(.17,.10,.055))*(.66+.38*q+.26*r);glans=.07;ruw=36.;
        if(p.x>7.3&&an.y>.6)k*=.84+.2*smoothstep(.30,.70,ruis(p.xz*.7)); // gebruikte werkbank
      } else if(vK==${K.STAAL}||vK==${K.BLIK}||vK==${K.VELG}){
        k=mix(vec3(.13,.13,.135),vec3(.78,.78,.77),smoothstep(-.45,.7,R.y+.25*R.x));glans=.30;ruw=70.;
        if(vK==${K.VELG})k=mix(k,vec3(.52),.35);
      } else if(vK==${K.ROET})k=vec3(.09,.08,.07)*(.6+.8*fijn);
      else if(vK==${K.ZWART}){
        k=p.x<.1?vec3(.022):vec3(.034)*(.85+.3*fijn);glans=.09;ruw=40.;
      } else if(vK==${K.RUBBER}){
        k=vec3(.026)*(.8+.4*fijn);glans=.05;ruw=16.;
      } else if(vK==${K.MAT}){
        vec2 g=abs(fract(p.xz/.04)-.5);
        k=vec3(.045)*(.7+.6*smoothstep(.22,.30,length(g)))*(.8+.4*vuil);glans=.04;
      } else if(vK==${K.ZADEL}){k=vec3(.20,.085,.035)*(.8+.35*ruis(vE.xz*4.));glans=.14;ruw=30.;}
      else if(vK==${K.KETTING}){k=vec3(.20,.17,.135)*(.7+.6*smoothstep(-.3,.6,R.y));glans=.22;ruw=50.;}
      else if(vK==${K.WIT}){k=vec3(.70,.70,.68)*(.96+.06*vuil);glans=.08;ruw=50.;}
      else if(vK==${K.ROOD}){k=vec3(.44,.035,.03);glans=.13;ruw=50.;}
      else if(vK==${K.PLAKKER}){k=vec3(.58,.06,.035);glans=.12;ruw=50.;}
      else if(vK==${K.BLAUW}){k=vec3(.035,.19,.34);glans=.13;ruw=50.;}
      else if(vK==${K.ACHTERLICHT}){vec2 g=abs(fract((p.xy+p.z)*90.)-.5);k=vec3(.50,.012,.012)*(.6+1.1*g.x+.6*g.y);glans=.28;ruw=60.;}
      else if(vK==${K.KOPLAMP}||vK==${K.BRANDT}){vec2 g=abs(fract((p.zy+p.x)*80.)-.5);k=vec3(.56,.58,.58)*(.55+.6*g.x+.5*g.y);glans=.30;ruw=70.;}
      else if(vK==${K.BEL}){k=vec3(.62,.72,.76);glans=.5;ruw=60.;}
      else if(vK==${K.WATER}){
        // rimpels rond de band
        vec2 c=p.xz-vec2(${f(BAK[0])},${f(BAK[2])});
        float s=0.;
        for(int i=-1;i<2;i+=2)s+=sin(length(c-vec2(0.,.255*float(i)))*95.-uKlok*7.)*exp(-length(c-vec2(0.,.255*float(i)))*9.);
        n=normalize(vec3(s*.10+.05*(ruis(p.xz*3.+uKlok*.03)-.5),1.,s*.09));
        vec3 Q=reflect(-V,n);
        k=vec3(.075,.27,.35)*(.85+.25*s);glans=.35;ruw=120.;
        k+=.16*smoothstep(.2,.9,Q.y)*pow(1.-max(dot(n,V),0.),2.);
      } else if(vK==${K.GAATJES}){
        vec2 g=(fract(p.zy/.05)-.5)*.05;
        k=mix(vec3(.02),vec3(.53,.50,.44)*(.93+.1*vuil),smoothstep(.0052,.0068,length(g)));
      } else if(vK>=${K.DOOSJE}&&vK<${K.DOOSJE}+4){
        int i=vK-${K.DOOSJE};
        k=i==0?vec3(.46,.07,.045):i==1?vec3(.06,.22,.36):i==2?vec3(.55,.37,.08):vec3(.60,.59,.55);
        float y=fract(vE.x/.15);
        if(an.y<.5)k=mix(k,vec3(.68),step(abs(fract(p.y*5.+.2)-.5),.14));
        k*=.88+.2*fijn;glans=.08;
      } else if(vK>=${K.LAK}&&vK<${K.LAK}+6){
        int i=vK-${K.LAK};
        k=i==0?vec3(.05,.24,.22):i==1?vec3(.022):i==2?vec3(.50,.09,.03):i==3?vec3(.05,.10,.24):i==4?vec3(.58,.56,.50):uLak;
        // glanzende lak
        k*=.75+.45*smoothstep(-.5,.8,R.y);glans=.20;ruw=110.;
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

const A = new T.Matrix4(),
  B = new T.Matrix4(),
  SC = new T.Vector3(),
  NUL = [0, 0, 0],
  ruim = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Fietsbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit fietsenmaker.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    const e = this.eigen;
    e.uLak = { value: new T.Vector3() };
    e.uFiets = { value: new T.Vector2() };
    const { erbij, mat } = this,
      vast = mat(vert, frag, { uLak: e.uLak, uFiets: e.uFiets }),
      los = (maak) => {
        const q = erbij(maak().klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      },
      alle = (rij) => Object.fromEntries(Object.entries(rij).map(([d, maak]) => [d, los(maak)]));
    erbij(zaal().klaar(), vast);
    this.fiets = alle(DEEL);
    this.ding = alle(DING);
    this.bubbels = Array.from({ length: 16 }, () => los(DING.bubbel));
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
      lijn = (kl, dik, ...P) => {
        x.strokeStyle = kl;
        x.lineWidth = dik;
        x.lineCap = x.lineJoin = 'round';
        x.beginPath();
        P.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
        x.stroke();
      },
      kring = (kl, dik, a, b, r) => {
        x.strokeStyle = kl;
        x.lineWidth = dik;
        x.beginPath();
        x.arc(a, b, r, 0, 7);
        x.stroke();
      },
      /** een fiets van opzij, a en b = de trapas */
      tekening = (a, b, m, kl, band, dik = 9) => {
        const op = (u, w) => [a + u * m, b - w * m];
        for (const u of [-0.47, 0.63]) kring(band, dik * 0.9, ...op(u, 0.055), 0.335 * m);
        lijn(kl, dik, op(-0.47, 0.055), op(0, 0), op(-0.2, 0.52), op(-0.47, 0.055));
        lijn(kl, dik, op(0, 0), op(0.43, 0.44), op(-0.18, 0.46));
        lijn(kl, dik, op(0.63, 0.055), op(0.46, 0.4), op(0.35, 0.72), op(0.16, 0.76));
        lijn(band, dik * 1.5, op(-0.34, 0.65), op(-0.12, 0.65));
        lijn(kl, dik * 0.7, op(-0.2, 0.52), op(-0.24, 0.65));
        kring(band, dik * 0.6, ...op(0, 0), 0.085 * m);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    {
      const [a, b, w] = VLAKKEN.bord;
      vlak(VLAKKEN.bord, '#14242d');
      zet(t('Fietsenmaker'), a + w / 2, b + 46, 42, '#ffd166', 500);
      zet(
        [t('lek: plakken'), t('ketting: olie'), t('donker: lampje'), t('remt niet: blokjes')].join('  ·  '),
        a + w / 2,
        b + 84,
        27,
        '#f4f1e8',
        w - 40,
        400,
      );
    }
    {
      const [a, b, w, h] = VLAKKEN.scherm;
      vlak(VLAKKEN.scherm, '#10303a');
      zet(t('Reparatie'), a + w / 2, b + 66, 42, '#8fd6c8', w - 40);
      if (k) {
        zet(KWAAL[k.kwaal](), a + w / 2, b + 150, 52, '#fff', w - 40);
        zet(t('banden: 4 bar'), a + w / 2, b + h - 46, 34, '#ffd166', w - 40, 400);
      }
    }
    {
      const [a, b, w, h] = VLAKKEN.fiets;
      vlak(VLAKKEN.fiets, '#f2b84b');
      x.fillStyle = '#f9dfa8';
      x.beginPath();
      x.arc(a + w / 2 + 20, b + h * 0.66, 150, Math.PI, 0);
      x.fill();
      tekening(a + w / 2 - 14, b + h - 82, 196, '#1f5a6b', '#1c2226');
      zet(t('Lekker fietsen!'), a + w / 2, b + 52, 40, '#1c3a44', w - 40);
    }
    {
      const [a, b, w, h] = VLAKKEN.licht;
      vlak(VLAKKEN.licht, '#162338');
      x.fillStyle = '#ffe9a0';
      x.beginPath();
      x.moveTo(a + 262, b + 142);
      x.lineTo(a + w, b + 96);
      x.lineTo(a + w, b + 232);
      x.fill();
      tekening(a + 176, b + 206, 150, '#dfe7ee', '#8fa1b5', 7);
      x.fillStyle = '#ff4136';
      x.beginPath();
      x.arc(a + 70, b + 118, 9, 0, 7);
      x.fill();
      zet(t('Licht aan? Dan zien ze je!'), a + w / 2, b + 44, 30, '#fff', w - 30);
      zet(t('Voor wit, achter rood'), a + w / 2, b + h - 10, 24, '#fff', w - 30, 400);
    }
    p.needsUpdate = true;
  }
  /** wat je net deed, met het ding of of het goed was */
  deed(wat, soort) {
    this.wat = wat;
    this.soort = soort;
    this.sinds = 0;
    if (wat === 'klaar') this.hard = soort;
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
      this.op = this.vaart = this.rol = 0;
      this.schrijf();
    }
    for (const q of [...Object.values(this.fiets), ...Object.values(this.ding), ...this.bubbels]) q.visible = false;
    this.klant(tt, blik, k);
    if (k) this.zijnFiets(dt, k);
    this.band(k);
    this.pomp(blik, k);
    this.hand(blik);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  klant(tt, blik, p) {
    const { mensen: m } = this;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 7);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        kijkt = p.fase === 'wacht',
        op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
        houdt = 1 - zacht(this.op * 2.5);
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: kijkt ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.9, 0.9) : 0,
        knik: 0.08 + 0.04 * Math.sin(tt * 1.3),
        buig: 0.02 + 0.012 * Math.sin(tt * 1.4),
        // met twee handen aan het stuur, dat rechts naast hem is
        hand: [
          [op(0.34, 0.12, 1.02), houdt * 0.9],
          [op(0.3, 0.3, 1.02), houdt],
        ],
      });
    }
    m.klaar();
  }
  zijnFiets(dt, k) {
    const { eigen: e, fiets: d, W, wat, soort, sinds } = this,
      kwaal = k.kwaal,
      // met een haak: de lamp brandt en het wiel draait pas als het gemaakt is
      klaar = k.werk === 'pomp' || k.werk === 'reken' || k.fase === 'pakt' || k.fase === 'weg',
      naarop = k.fase === 'wacht' || (k.fase === 'pakt' && k.pakt < PAKT * 0.25);
    this.op = klem(this.op + (naarop ? dt : -dt) * 1.15);
    const u = zacht(this.op),
      c = Math.cos(k.h),
      s = Math.sin(k.h),
      // naast de klant, met het stuur bij zijn handen
      naast = [k.l + 0.16 * c - 0.46 * s, 0, k.r + 0.16 * s + 0.46 * c],
      plek = naast.map((q, i) => q + (STAND[i] - q) * u);
    plek[1] += 0.16 * Math.sin(u * Math.PI);
    plaats(A, plek, k.h + ruim(-Math.PI / 2 - k.h) * u);
    e.uLak.value.set(...LAK[k.kleur]);
    // de wielen rollen mee; na het maken draait het achterwiel een poosje
    if (k.loopt > 0.05 && u < 0.05) this.rol -= (dt * 1.25 * k.loopt) / 0.345;
    if (wat === 'zet' && soort === 'olie' && klaar && sinds < 1.6) this.vaart = 9 * zacht(sinds / 0.8);
    else this.vaart *= Math.exp(-dt * 0.9);
    const draait = (this.rolA = (this.rolA ?? 0) - dt * this.vaart) + this.rol;
    const erop = (q, p = NUL, rol = 0, scheef = 0) => {
      q.visible = true;
      B.makeRotationZ(rol);
      if (scheef) B.premultiply(M_.makeRotationY(scheef));
      B.setPosition(...p);
      q.matrix.multiplyMatrices(A, B);
    };
    erop(k.heren ? d.heren : d.dames);
    erop(d.achter, ACHTER, draait);
    erop(d.voor, VOOR, this.rol);
    const eraf = kwaal === 'lek' && (k.werk === 'zoek' || k.werk === 'plak' || k.werk === 'leg');
    // is de binnenband eruit, dan hangt de buitenband scheef om het wiel
    erop(d.voorband, eraf ? [VOOR[0], VOOR[1] - 0.012, 0.012] : VOOR, this.rol, eraf ? 0.085 : 0);
    erop(d.kruk, TRAP, this.vaart > 0.3 ? draait * 0.42 : -0.5);
    const gemaakt = (q) => kwaal !== q || (klaar && !(wat === 'zet' && sinds < 0.55));
    erop(gemaakt('ketting') ? d.ketting : d.los);
    erop(d.koplamp);
    if (gemaakt('bel')) erop(d.bel);
    if (gemaakt('rem')) erop(d.blokken);
    // een kapotte lamp flikkert nog net
    const tt = this.tijd,
      aan = gemaakt('donker')
        ? kwaal === 'donker'
          ? 1
          : 0
        : 0.05 * Math.max(0, Math.sin(tt * 23) * Math.sin(tt * 3.1));
    e.uFiets.value.x = aan * (u > 0.98 || aan < 0.2 ? 1 : 0.19);
    // wat je erbij houdt
    if (wat === 'zet' && sinds < 1 && PUNT[soort]) {
      const r = zacht(sinds / 0.3) * (1 - zacht((sinds - 0.7) / 0.3)),
        [x, y, z] = PUNT[soort],
        q = this.ding[soort];
      q.visible = true;
      q.matrix
        .multiplyMatrices(
          A,
          plaats(
            B,
            [
              x,
              y + (soort === 'olie' ? 0.16 : 0.02) + 0.1 * (1 - r),
              z + 0.25 * (1 - r) + (soort === 'olie' ? 0.1 : 0.03),
            ],
            0,
            soort === 'olie' ? -2.3 * r : 0,
          ),
        )
        .scale(SC.setScalar(1.15));
    }
  }
  /** de binnenband: in het water, op de werkbank of in je hand (zie hand) */
  band(k) {
    const { W, ding, wat, sinds, tijd: tt } = this;
    this.ligt = false;
    if (!k || W.hand !== 'band') return;
    const zet = (q, p, h, rol) => {
      q.visible = true;
      B.makeRotationZ(rol)
        .premultiply(M_.makeRotationY(-h))
        .setPosition(...p);
      q.matrix.copy(B);
    };
    if (W.zoekt != null) {
      this.ligt = true;
      const a = gat(W.zoekt) * 2 * Math.PI,
        mid = [BAK[0], WATER + 0.035, BAK[2]];
      zet(ding.band, mid, Math.PI / 2, a);
      if (bubbelt(W.zoekt))
        // waar het gat zit, komen de bellen omhoog
        this.bubbels.forEach((q, i) => {
          const s = (tt * 1.9 + i / 16) % 1,
            z = mid[2] - 0.255 * Math.sin(a) + 0.06 * Math.sin(i * 2.4);
          q.visible = true;
          plaats(q.matrix, [mid[0] + 0.045 * Math.cos(i * 1.9), WATER + 0.004 + 0.03 * s, z], 0).scale(
            SC.setScalar(0.4 + (0.5 + 0.5 * toeval(i, 2)) * s),
          );
        });
    } else if (wat === 'plak' && sinds < 2.2) {
      // plat op de werkbank, en dan de plakker erop
      this.ligt = true;
      const p = [7.66, BANK + 0.016, 0.5],
        s = zacht((sinds - 0.5) / 0.5);
      ding.band.visible = true;
      B.makeRotationX(Math.PI / 2).premultiply(M_.makeRotationY(Math.PI / 2));
      ding.band.matrix.copy(B).setPosition(...p);
      ding.plakker.visible = s > 0;
      ding.plakker.matrix.copy(B).setPosition(p[0], p[1] + 0.16 * (1 - s), p[2]);
    }
  }
  /** de pomp op zijn plek of bij het voorwiel; de hendel gaat op en neer */
  pomp(blik, k) {
    const { W, ding, eigen: e } = this,
      bezig = W.pompt != null,
      vast = W.hand === 'pomp' && !bezig;
    e.uFiets.value.y = bezig ? W.druk : 0;
    let p = [7.7, 0, 4.32];
    if (bezig) p = POMPPLEK;
    else if (vast) {
      const [x, , z, h] = this.voor(blik, 0.55, 0.3);
      plaats(ding.pomp.matrix, [x, 0.52, z], h);
      plaats(ding.hendel.matrix, [x, 0.52, z], h);
      ding.pomp.visible = ding.hendel.visible = true;
      return;
    }
    const op = bezig ? 0.3 * (0.5 - 0.5 * Math.cos((W.pompt / SLAG) * 2 * Math.PI)) : 0;
    // de meter kijkt naar jou
    const h = bezig ? Math.PI + 0.25 : 0;
    plaats(ding.pomp.matrix, p, h);
    plaats(ding.hendel.matrix, [p[0], op, p[2]], h);
    ding.pomp.visible = ding.hendel.visible = true;
    if (bezig) ding.slang.visible = true;
  }
  /** een plek voor je, in maten van de winkel: [diepte, hoogte, rechts, richting] */
  voor(blik, ver, opzij) {
    const kijk = this.S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a;
    return [blik[0] + vl * ver - vr * opzij, 0, blik[1] + vr * ver + vl * opzij, Math.atan2(vr, vl)];
  }
  /** wat je vasthoudt, rechts voor je */
  hand(blik) {
    const { W, ding, tijd: tt } = this;
    if (!W.hand || W.hand === 'pomp' || this.ligt) return;
    const band = W.hand === 'band',
      [x, , z, h] = this.voor(blik, band ? 0.62 : 0.5, band ? 0.27 : 0.15),
      p = [x, (band ? 1.18 : 1.33) + 0.004 * Math.sin(tt * 2), z],
      q = ding[W.hand];
    q.visible = true;
    if (!band) return plaats(q.matrix, p, h + 0.35).scale(SC.setScalar(1.3));
    // de band dwars voor je, met de plakker als die erop zit
    plaats(q.matrix, p, h + Math.PI / 2 - 0.35);
    if (W.klant?.werk === 'leg') {
      ding.plakker.visible = true;
      ding.plakker.matrix.copy(q.matrix);
    }
  }
}
const M_ = new T.Matrix4();
