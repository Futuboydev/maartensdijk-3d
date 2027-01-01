// De drogist in beeld: schappen vol spullen, een fles die je vult, kleurt en roert, en een cadeautje met een strik. De vormen staan in
// drogistvorm.js, wat er gebeurt in drogist.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { DEUR, DRUPPELS, GEUREN, MEUBELS, ROER, SOORTEN, ZAAL } from './drogist.js';
import {
  BANK,
  BLAD,
  BORD,
  cadeau,
  dop,
  druppel,
  glas,
  inhoud,
  K,
  KRAAN,
  LAMPEN,
  MAAT,
  pipet,
  PUI,
  roerstaaf,
  streep,
  strik,
  stroom,
  tas,
  zaal,
} from './drogistvorm.js';
import { KOP, LICHT } from './glsl.js';
import { t } from './taal.js';
import { f, glasfrag, klem, plaats, PLEIN, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

/** zoals in 'badzout met lavendel' */
export const NAAM = {
    zeep: () => t('handzeep'),
    badzout: () => t('badzout'),
    shampoo: () => t('shampoo'),
  },
  GEUR = {
    lavendel: () => t('lavendel'),
    citroen: () => t('citroen'),
    roos: () => t('roos'),
    munt: () => t('munt'),
  };
const KLEUR = [
    [0.3, 0.17, 0.56],
    [0.76, 0.56, 0.05],
    [0.7, 0.15, 0.25],
    [0.1, 0.46, 0.27],
  ],
  PAK = [
    [0.1, 0.24, 0.5],
    [0.6, 0.12, 0.2],
    [0.07, 0.34, 0.3],
    [0.66, 0.44, 0.08],
    [0.5, 0.24, 0.5],
    [0.66, 0.63, 0.57],
    [0.22, 0.46, 0.16],
    [0.62, 0.28, 0.12],
  ],
  GROOT = 1.6; // wat je maakt is wat groter, dan zie je wat je doet
const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.75,1.72,1.60)',
  om: ['vec3(.25,.24,.215)', 'vec3(.34,.34,.33)'],
});
const VLAKKEN = { bord: [0, 0, 1024, 128], scherm: [0, 140, 480, 330], etiket: [500, 140, 420, 200] };
const lijst = (rij) => rij.map((c) => `vec3(${c.map(f)})`).join(',');
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec4 uMeng; // druppels, roeren, draaien, soort
    uniform vec3 uGeur;
    out vec4 o;
    const vec3 GEUR[4]=vec3[4](${lijst(KLEUR)});
    const vec3 PAK[8]=vec3[8](${lijst(PAK)});
    ${PLEIN}
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(3.7,3.7,3.5));return;}
      if(vK==${K.SCHERM}){licht(tekst(${uv(VLAKKEN.scherm, '1.-(p.z-2.505)/.29', '(p.y-1.09)/.2')})*1.5);return;}
      if(vK==${K.VLOER}){
        // grote lichte tegels
        vec2 g=p.xz/.6;
        float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5);
        k=mix(vec3(.42,.415,.39),vec3(.49,.48,.45),r)*(.88+.16*fijn)*(.92+.14*vuil);
        k=mix(k,vec3(.24,.235,.22),max(naad(g.x,.006),naad(g.y,.006)));
        glans=.09;ruw=60.;
      } else if(vK==${K.MUUR}){
        k=vec3(.66,.66,.61)*(.95+.08*vuil);
        // de groene band die je ook van buiten ziet
        if(an.y<.5&&p.x>.02&&p.y>2.08&&p.y<2.42)k=vec3(.085,.30,.065)*(.92+.12*vuil);
      } else if(vK==${K.PLAFOND}){
        vec2 g=p.xz/.6;k=vec3(.70,.70,.68)*(1.-.35*max(naad(g.x+.17,.012),naad(g.y+.5,.012)));
      } else if(vK==${K.HOUT}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=texture(tRuis,vec2(u.x*3.1,u.y*.22)).r,r=texture(tRuis,vec2(u.x*11.,u.y*.6)+.3).r;
        k=vec3(.45,.29,.155)*(.68+.38*q+.24*r);glans=.07;ruw=40.;
      } else if(vK==${K.STAAL}){
        vec3 R=reflect(-V,n);
        k=mix(vec3(.18,.18,.185),vec3(.76,.75,.74),smoothstep(-.4,.7,R.y+.25*R.x));glans=.28;ruw=60.;
      } else if(vK==${K.ZWART}||vK==${K.RUBBER}){k=vec3(.028)*(.85+.3*fijn);glans=.08;ruw=40.;}
      else if(vK==${K.WIT}){k=vec3(.70,.70,.67)*(.96+.06*vuil);glans=.08;ruw=50.;}
      else if(vK==${K.STEEN}){
        float a=texture(tRuis,m*1.1+vuil*.3).r;
        k=mix(vec3(.50,.49,.46),vec3(.70,.69,.66),smoothstep(.0,.08,abs(a-.5)))*(.94+.1*fijn);glans=.12;ruw=70.;
      } else if(vK==${K.BRUIN}){k=vec3(.13,.045,.010);glans=.22;ruw=90.;}
      else if(vK==${K.PAPIER}){k=vec3(.66,.62,.52)*(.92+.12*fijn);
        // prijskaartjes op de schapranden
        if(p.x<4.6&&an.z>.6)k=mix(k,vec3(.80,.79,.74),step(fract(p.x/.294),.28));
      } else if(vK==${K.BLAD}){k=mix(vec3(.045,.13,.035),vec3(.09,.22,.05),fijn);glans=.05;}
      else if(vK==${K.TEGEL}){
        if(p.x>7.38){
          vec2 g=vec2(p.z/.15,p.y/.075);g.x+=.5*mod(floor(g.y),2.);
          float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5);
          k=mix(vec3(.30,.47,.40),vec3(.38,.55,.47),r);k=mix(k,vec3(.62,.62,.58),max(naad(g.x,.018),naad(g.y,.036)));glans=.16;ruw=90.;
        } else {
          // dik glas in de kast: licht aan de rand
          float r=1.-max(dot(n,V),0.);
          k=mix(vec3(.34,.42,.40),vec3(.75,.80,.78),r*r);glans=.25;ruw=110.;
        }
      } else if(vK==${K.BORD})k=tekst(${uv(VLAKKEN.bord, `(p.z-${f(BORD[0])})/${f(BORD[1] - BORD[0])}`, `(p.y-${f(BORD[2])})/${f(BORD[3] - BORD[2])}`)});
      else if(vK==${K.INHOUD}){
        vec3 basis=uMeng.w<.5?vec3(.68,.62,.44):uMeng.w<1.5?vec3(.78,.77,.74):vec3(.74,.69,.64);
        // de geur zakt in slierten naar beneden en mengt als je roert
        float h=uMeng.z+vE.y*18.*uMeng.y,c=cos(h),s=sin(h);
        vec2 q=mat2(c,-s,s,c)*vE.xz;
        float a=texture(tRuis,vec2(q.x*9.+q.y*7.,vE.y*(6.-4.*uMeng.y))+.13).r,b=texture(tRuis,vec2(atan(q.y,q.x)*.9,vE.y*5.)).r;
        float slier=smoothstep(.72-.30*uMeng.x,.80-.22*uMeng.x,a*.6+b*.4+.25*smoothstep(.02,.16,vE.y)*uMeng.x);
        float mate=mix(slier,1.,uMeng.y)*step(.01,uMeng.x);
        k=mix(basis,mix(basis,uGeur,.78)*1.05,mate*(.35+.65*uMeng.x));
        if(uMeng.w>.5&&uMeng.w<1.5){float w=texture(tRuis,vE.xy*vec2(41.,41.)+vE.z*37.).r;k*=.62+.75*w;glans=.12;}
        else{k*=1.05;glans=.16;ruw=80.;}
      } else if(vK==${K.ETIKET}){
        float a=atan(vE.z,-vE.x)/.62*.5+.5;
        float h=uMeng.w<.5?.13:uMeng.w<1.5?.11:.175;
        k=tekst(${uv(VLAKKEN.etiket, 'a', '(vE.y-h*.2)/(h*.55)')});
      } else if(vK==${K.CADEAU}){
        // streepjes en stippen in de kleur van de geur
        vec2 g=(an.x>.6?vE.zy:an.z>.6?vE.xy:vE.xz)/.032;
        if(p.z>.35&&p.z<.9&&p.y>.98&&p.y<1.11&&p.x>5.38)g=p.zy/.03;
        g.x+=.5*mod(floor(g.y),2.);
        k=mix(vec3(.10,.30,.27),vec3(.78,.74,.62),smoothstep(.25,.21,length(fract(g)-.5)));glans=.05;
      } else if(vK==${K.LINT}){k=vec3(.62,.07,.09)*(.85+.3*fijn);glans=.14;ruw=36.;}
      else if(vK==${K.DRUPPEL}){k=uGeur;glans=.2;ruw=90.;}
      else if(vK==${K.STROOM}){k=uMeng.w<.5?vec3(.72,.66,.46):uMeng.w<1.5?vec3(.82,.81,.78):vec3(.78,.73,.68);k*=.85+.3*texture(tRuis,vec2(vE.x*40.,p.y*3.+uKlok*3.)).r;glans=.1;}
      else if(vK<${K.PAK}){k=GEUR[vK-${K.GEUR}]*(.85+.3*fijn);glans=.05;}
      else {
        // spullen in het schap: een licht etiket met wat streepjes, zonder merk
        k=PAK[vK-${K.PAK}]*(.92+.14*fijn);glans=.09;ruw=40.;
        float h=p.y<2.?mod(p.y-.14,.375):9.;
        if(an.y<.5&&p.x>1.&&p.x<4.6&&h>.035&&h<.085){
          k=mix(vec3(.70,.69,.63),k,.15+.75*step(.5,fract(h*55.))*step(.045,h)*step(h,.072));
        }
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

export class Drogistbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit drogist.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    Object.assign(this.eigen, { uMeng: { value: new T.Vector4() }, uGeur: { value: new T.Vector3() } });
    const { erbij, mat, eigen: e } = this,
      vast = mat(vert, frag, { uMeng: e.uMeng, uGeur: e.uGeur }),
      helder = mat(vert, glasfrag(GLSL, LAMPEN), {}, { transparent: true, depthWrite: false }),
      los = (vorm, m = vast) => {
        const q = erbij(vorm.klaar(), m);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    this.delen = Object.fromEntries(
      SOORTEN.map((s) => [
        s,
        { inhoud: los(inhoud(s)), streep: los(streep(s)), dop: los(dop(s)), glas: los(glas(s), helder) },
      ]),
    );
    for (const d of Object.values(this.delen)) d.glas.renderOrder = 2;
    this.druppel = los(druppel());
    this.stroom = los(stroom());
    this.pipet = los(pipet());
    this.staaf = los(roerstaaf());
    this.cadeau = los(cadeau());
    this.strik = los(strik());
    this.tas = los(tas());
    this.plek = new T.Vector3(6.98, BANK, -2.7);
    this.sinds = 9;
    this.meng = [0, 0, 0];
    this.volk(M, model, GLSL);
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      q = this.W.fles,
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700) => {
        x.fillStyle = kl;
        x.font = `${dik} ${maat}px Arial, sans-serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    {
      const [a, b, w, h] = VLAKKEN.bord;
      x.fillStyle = '#245c3a';
      x.fillRect(a, b, w, h);
      zet(t('Zelf gemaakt: zeep, badzout en shampoo'), a + w / 2, b + 80, 44, '#fff', w - 60);
    }
    {
      const [a, b, w, h] = VLAKKEN.scherm;
      x.fillStyle = '#12203a';
      x.fillRect(a, b, w, h);
      zet(t('Kassa'), a + w / 2, b + 74, 48, '#9fc3ff', w - 40);
      if (q?.dop) {
        zet(NAAM[q.soort](), a + w / 2, b + 170, 54, '#fff', w - 40);
        zet(GEUR[q.geur](), a + w / 2, b + 240, 46, '#fff', w - 40, 400);
      }
    }
    {
      const [a, b, w, h] = VLAKKEN.etiket;
      x.fillStyle = '#f4efe0';
      x.fillRect(a, b, w, h);
      x.strokeStyle = '#3b5c47';
      x.lineWidth = 6;
      x.strokeRect(a + 12, b + 12, w - 24, h - 24);
      if (q?.geur) {
        zet(NAAM[q.soort](), a + w / 2, b + 96, 58, '#24402f', w - 60);
        zet(GEUR[q.geur](), a + w / 2, b + 156, 44, '#5d7566', w - 60, 400);
      }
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
    const { W, eigen: e, tijd: tt } = this,
      k = W.klant;
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    this.deFles(dt, blik, W.fles);
    this.deKlant(tt, blik, k);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  deFles(dt, blik, q) {
    const { eigen: e, sinds, wat, tijd: tt, plek, meng, S, W } = this,
      bezig = (naam, duur) => (wat === naam && sinds < duur ? sinds / duur : -1);
    for (const d of Object.values(this.delen)) for (const m of Object.values(d)) m.visible = false;
    for (const m of ['druppel', 'stroom', 'pipet', 'staaf', 'cadeau', 'strik', 'tas']) this[m].visible = false;
    if (!q) {
      this.nieuw = true;
      return;
    }
    const naar = (a, b, tempo) => a + (b - a) * (1 - Math.exp(-dt * tempo)),
      kijk = S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      bank = !q.dop && blik[0] > 5.75 && blik[1] > -3.15 && blik[1] < 1.7,
      kraan = W.loopt || (bank && q.vol < 0.93 && Math.abs(blik[1] - KRAAN[2]) < 0.6),
      balie = q.pak > 0,
      hand = !bank && !balie;
    V.set(
      ...(kraan
        ? [KRAAN[0], BANK, KRAAN[2]]
        : bank
          ? [6.95, BANK, klem(blik[1], -2.3, 0.7)]
          : balie
            ? [5.2, BLAD, 1.22]
            : [blik[0] + vl * 0.55 - vr * 0.08, 1.1 + 0.004 * Math.sin(tt * 2), blik[1] + vr * 0.55 + vl * 0.08]),
    );
    if (this.nieuw || (hand && this.inHand)) plek.copy(V);
    else plek.lerp(V, 1 - Math.exp(-dt * 9));
    this.nieuw = false;
    this.inHand = hand && plek.distanceTo(V) < 0.05;
    const punt = [plek.x, plek.y, plek.z],
      d = this.delen[q.soort],
      { h: hoog, top } = MAAT[q.soort],
      h = hand ? Math.atan2(vr, vl) : balie ? Math.PI : 0;
    // mengen: de druppels zakken uit, en roeren maakt het egaal
    if (!q.druppels) meng.fill(0);
    meng[0] = naar(meng[0], q.druppels / DRUPPELS, 3);
    meng[1] = naar(meng[1], q.roer / ROER, 3);
    const roert = bezig('roer', 0.9);
    if (roert >= 0) meng[2] += dt * 9;
    e.uMeng.value.set(...meng, SOORTEN.indexOf(q.soort));
    if (q.geur) e.uGeur.value.set(...KLEUR[GEUREN.indexOf(q.geur)]);
    // zolang het pakje er nog niet omheen zit, zie je de fles
    const dicht = balie && !(q.pak === 1 && sinds < 0.35) && !(wat === 'tas' && sinds < 0.5),
      cad = W.klant?.wil.cadeau;
    if (!dicht) {
      const vol = Math.max(0.02, Math.min(q.vol, 1.24));
      d.glas.visible = d.streep.visible = true;
      d.inhoud.visible = q.vol > 0;
      d.dop.visible = q.dop;
      // in de tas
      const val = wat === 'tas' && balie ? 0.5 * Math.sin(Math.min(1, sinds / 0.5) * Math.PI) : 0;
      punt[1] += val;
      for (const m of Object.values(d)) plaats(m.matrix, punt, h).scale(SC.setScalar(GROOT));
      d.inhoud.matrix.scale(SC.set(1, vol, 1));
      if (wat === 'dop' && sinds < 0.35) {
        plaats(d.dop.matrix, [punt[0], punt[1] + 0.25 * (1 - zacht(sinds / 0.35)), punt[2]], h).scale(
          SC.setScalar(GROOT),
        );
      }
    }
    if (W.loopt) {
      const van = BANK + Math.min(q.vol, 1.24) * hoog * GROOT;
      this.stroom.visible = true;
      plaats(this.stroom.matrix, [KRAAN[0], van, KRAAN[2]], 0).scale(SC.set(1, KRAAN[1] - 0.04 - van, 1));
    }
    const drup = bezig('druppel', 0.7),
      rand = punt[1] + top * GROOT;
    if (drup >= 0 && !q.dop) {
      this.pipet.visible = this.druppel.visible = true;
      plaats(this.pipet.matrix, [punt[0], rand + 0.08, punt[2]], 0, 0.15);
      const u = zacht(drup * 1.5);
      plaats(this.druppel.matrix, [punt[0], rand + 0.075 - u * u * (0.07 + (top - hoog) * GROOT), punt[2]], 0);
      this.druppel.visible = drup < 0.66;
    }
    if (bank && q.druppels === DRUPPELS && q.roer < ROER + 1 && !q.dop) {
      const c = roert >= 0 ? roert * Math.PI * 4 : 0.7;
      this.staaf.visible = true;
      plaats(this.staaf.matrix, [punt[0], punt[1] + 0.01, punt[2]], c, 0.11, 0);
      this.staaf.matrix.scale(SC.set(1, 1.35, 1));
    }
    if (balie && cad) {
      const maat = SC.set(1.35, (top * GROOT + 0.03) / 0.25 + (q.soort === 'zeep' ? 0.3 : 0.1), 1.35),
        groei = q.pak === 1 ? zacht((sinds - 0.1) / 0.35) : 1;
      this.cadeau.visible = groei > 0.01;
      plaats(this.cadeau.matrix, punt, 0.2).scale(maat);
      this.cadeau.matrix.scale(SC.set(1, groei, 1));
      this.strik.visible = q.pak === 2;
      plaats(this.strik.matrix, punt, 0.2).scale(
        SC.set(1.35, (top * GROOT + 0.03) / 0.25 + (q.soort === 'zeep' ? 0.3 : 0.1), 1.35),
      );
    } else if (balie) {
      this.tas.visible = true;
      plaats(this.tas.matrix, [5.2, BLAD, 1.22], Math.PI / 2).scale(SC.set(1.7, 1.25, 1.05));
    }
  }
  deKlant(tt, blik, p) {
    const { mensen: m } = this;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 4);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        kijkt = p.fase === 'wacht',
        op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
        weg = p.fase === 'weg',
        pakje = weg && p.wil.cadeau;
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: kijkt ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.9, 0.9) : 0,
        knik: kijkt ? 0.04 * zacht(Math.sin(tt * 1.7)) : 0,
        buig: 0.012 * Math.sin(tt * 1.4),
        hand: pakje
          ? [
              [op(0.3, -0.1, 1.05), 1],
              [op(0.3, 0.1, 1.05), 1],
            ]
          : [],
      });
      if (pakje)
        for (const q of [this.cadeau, this.strik]) {
          q.visible = true;
          plaats(q.matrix, op(0.33, 0, 1.02), p.h).scale(SC.setScalar(1.2));
        }
      else if (weg) {
        this.tas.visible = true;
        plaats(this.tas.matrix, op(0.06, 0.34, 0.36), p.h).scale(SC.set(1.5, 1.05, 1.1));
      }
    }
    m.klaar();
  }
}
const SC = new T.Vector3(),
  V = new T.Vector3();
