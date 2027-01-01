// De ijssalon in beeld: bakken vol ijs, een schep die een bolletje haalt, softijs dat omhoog draait, en ijs dat langzaam smelt. De vormen
// staan in ijsvorm.js, wat er gebeurt in ijssalon.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { BAKR, DEUR, MEUBELS, PLEK, SMAKEN, TOP, ZAAL } from './ijssalon.js';
import {
  bakje,
  BANK,
  BLAD,
  BORD,
  druppel,
  hoorn,
  ijsje,
  IJSHOOG,
  K,
  LAMPEN,
  PUI,
  ruit,
  schep,
  softijs,
  softmaat,
  spikkels,
  STAPEL,
  STRAAL,
  streng,
  toef,
  TOREN,
  TUIT,
  zaal,
} from './ijsvorm.js';
import { t } from './taal.js';
import { BUITEN, f, glasfrag, klem, plaats, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

export const NAAM = {
  vanille: () => t('vanille'),
  chocola: () => t('chocola'),
  aardbei: () => t('aardbei'),
  munt: () => t('munt'),
  citroen: () => t('citroen'),
  bosbes: () => t('bosbes'),
  spikkels: () => t('spikkels'),
  saus: () => t('chocoladesaus'),
  slagroom: () => t('slagroom'),
};
const KLEUR = [
    [0.8, 0.66, 0.38],
    [0.085, 0.031, 0.014],
    [0.74, 0.25, 0.28],
    [0.38, 0.67, 0.5],
    [0.8, 0.68, 0.16],
    [0.2, 0.085, 0.3],
  ],
  SPIK = [
    [0.75, 0.06, 0.1],
    [0.8, 0.55, 0.03],
    [0.05, 0.3, 0.62],
    [0.1, 0.5, 0.14],
    [0.78, 0.76, 0.7],
  ],
  GROOT = 1.45; // het ijsje is wat groter, dan zie je wat je doet
const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.42,1.30,1.10)',
  om: ['vec3(.23,.205,.19)', 'vec3(.32,.305,.29)'],
  // de lichtbalk boven het ijs
  extra: `{
      vec3 d=vec3(${f(MEUBELS.vitrine[0] + 0.33)},1.29,clamp(p.z,-2.5,.9))-p;float q=dot(d,d)+.04;d/=sqrt(q);
      vec3 e=vec3(.30,.29,.27)/(q+.12)*step(p.y,1.3);
      L+=e*max(dot(n,d)*.85+.15,0.);S+=e*pow(max(dot(R,d),0.),ruw)*.6;
    }`,
});
const VLAKKEN = {
  bord: [0, 0, 1024, 232],
  kaart: [0, 250, 1020, 76],
  scherm: [0, 400, 480, 330],
};
const lijst = (rij) => rij.map((c) => `vec3(${c.map(f)})`).join(',');
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec4 uIJs; // hoogte van het softijs, saus, smelten
    out vec4 o;
    const vec3 SMAAK[6]=vec3[6](${lijst(KLEUR)});
    const vec3 SPIK[5]=vec3[5](${lijst(SPIK)});
    ${BUITEN}
    float rond(vec2 p){return texture(tRuis,p).r;}
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=rond(m*.21),fijn=rond(m*2.3);
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(3.6,3.3,2.85));return;}
      if(vK==${K.NEON}){licht(vec3(2.1,1.15,.30)*(.93+.07*sin(uKlok*3.)));return;}
      if(vK==${K.VUUR}){licht(vec3(2.3,.22,.55));return;}
      if(vK==${K.GLOED}){licht(vec3(.22,1.6,1.0));return;}
      if(vK==${K.SCHERM}){licht(tekst(${uv(VLAKKEN.scherm, '1.-(p.z-1.26)/.22', '(p.y-1.11)/.147')})*1.5);return;}
      if(vK==${K.BORD}){licht(tekst(${uv(VLAKKEN.bord, `(p.z-${f(BORD[0])})/${f(BORD[1] - BORD[0])}`, `(p.y-${f(BORD[2])})/${f(BORD[3] - BORD[2])}`)})*1.15);return;}
      if(vK==${K.VLOER}){
        // zachtroze en witte tegels, schuin gelegd
        vec2 g=mat2(.7071,-.7071,.7071,.7071)*p.xz/.32,c=floor(g);
        float r=fract(sin(dot(c,vec2(12.9,78.2)))*437.5);
        k=mix(vec3(.60,.575,.53),vec3(.56,.335,.31),step(.5,fract((c.x+c.y)*.5)))*(.90+.08*r+.08*fijn)*(.93+.12*vuil);
        k=mix(k,vec3(.34,.31,.29),max(naad(g.x,.012),naad(g.y,.012)));
        glans=.10;ruw=70.;
      } else if(vK==${K.MUUR})k=vec3(.74,.61,.53)*(.95+.08*vuil);
      else if(vK==${K.PLAFOND})k=vec3(.70,.69,.66)*(.96+.06*vuil);
      else if(vK==${K.HOUT}||vK==${K.DONKER}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=rond(vec2(u.x*3.1,u.y*.22)),r=rond(vec2(u.x*11.,u.y*.6)+.3);
        k=vec3(.50,.33,.18)*(.70+.36*q+.22*r);glans=.06;ruw=40.;
      } else if(vK==${K.STAAL}){
        vec3 R=reflect(-V,n);
        k=mix(vec3(.17,.17,.175),vec3(.78,.77,.75),smoothstep(-.4,.7,R.y+.25*R.x));glans=.28;ruw=60.;
      } else if(vK==${K.ROET}){k=vec3(.03);}
      else if(vK==${K.ZWART}){
        // de kozijnen zijn wit, net als buiten
        k=p.x<.1?vec3(.68,.67,.64):vec3(.035)*(.85+.3*fijn);glans=.08;ruw=40.;
      } else if(vK==${K.WIT}){k=vec3(.72,.71,.67)*(.96+.06*vuil);glans=.08;ruw=50.;}
      else if(vK==${K.ROZE}){k=vec3(.70,.27,.27)*(.93+.10*fijn);glans=.07;ruw=40.;}
      else if(vK==${K.MINT}){
        k=vec3(.33,.55,.45)*(.95+.08*vuil);
        if(p.x<6.9)k*=1.-.45*naad(p.x/.11,.05);
        glans=.05;ruw=30.;
      } else if(vK==${K.STEEN}){
        // marmer
        float a=rond(m*.9+vuil*.35);
        k=mix(vec3(.46,.45,.44),vec3(.74,.73,.70),smoothstep(.0,.07,abs(a-.5)))*(.95+.08*fijn);glans=.14;ruw=80.;
      } else if(vK==${K.TEGEL}){
        vec2 g=vec2(p.z/.15,p.y/.075);g.x+=.5*mod(floor(g.y),2.);
        float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5);
        k=mix(vec3(.64,.63,.59),vec3(.72,.71,.67),r);
        k=mix(k,vec3(.44,.42,.39),max(naad(g.x,.018),naad(g.y,.036)));glans=.16;ruw=90.;
      } else if(vK==${K.KOORD}){k=vec3(.50,.29,.085)*(.85+.2*fijn);glans=.30;ruw=50.;}
      else if(vK==${K.WAFEL}){
        // ruitjes schuin om het hoorntje
        float a=atan(vE.z,vE.x);vec3 w=vE;float s=1.;
        if(vL.x<1.05&&vL.x>.45&&vL.z>1.8&&vL.y<1.02){a=atan(p.z-2.1,p.x-.75);w=vec3(0.,(p.y-1.)/7.2,0.);}
        else if(vL.x>7.&&vL.z<-1.8&&vL.y>.93){vec2 c=vec2(7.17+.16*step(7.25,p.x),-2.28+.12*floor((p.z+2.34)/.12));a=atan(p.z-c.y,p.x-c.x);w=vec3(0.,p.y*1.,0.);}
        vec2 g=vec2(a*2.55+w.y*55.,a*2.55-w.y*55.);
        float r=max(smoothstep(.34,.5,abs(fract(g.x)-.5)),smoothstep(.34,.5,abs(fract(g.y)-.5)));
        k=mix(vec3(.50,.25,.075),vec3(.70,.42,.155),r)*(.85+.25*rond(vec2(a,w.y*9.)));glans=.04;
      } else if(vK==${K.KARTON}){
        // wit met roze strepen
        float a=vK==${K.KARTON}&&length(vE.xz)<.2?atan(vE.z,vE.x)*2.546:-1.;
        k=vec3(.74,.72,.67);
        if(a>-1.||length(vE.xz)<.2)k=mix(k,vec3(.68,.20,.23),smoothstep(.45,.55,abs(fract(a)-.5)*2.)*step(vE.y,-.003));
      } else if(vK==${K.SOFT}){
        if(vE.y>uIJs.x*${f(TOREN)}&&vE.y<.2&&length(vE)<.2)discard;
        k=vec3(.80,.74,.60)*(.97+.05*fijn);glans=.13;ruw=40.;
        ao=.72+.28*smoothstep(-.4,.5,n.y);
        float a=atan(vE.z,vE.x),h=vE.y/${f(TOREN)};
        float s=smoothstep(-.02,.02,h-.50-.22*sin(a*3.)-.12*sin(a*7.+1.))*uIJs.y*step(vE.y,.2);
        k=mix(k,vec3(.075,.028,.012),s);glans=mix(glans,.32,s);ruw=mix(ruw,90.,s);
      } else if(vK==${K.ROOM}){k=vec3(.82,.80,.75);ao=.75+.25*smoothstep(-.1,.7,n.y);glans=.05;}
      else if(vK==${K.KERS}){k=vec3(.50,.012,.02);glans=.35;ruw=120.;}
      else if(vK==${K.SAUS}){k=vec3(.11,.042,.018);glans=.25;ruw=80.;}
      else if(vK==${K.DRUP}){k=vec3(.72,.58,.44);glans=.3;ruw=90.;}
      else if(vK>=${K.KAARTJE}&&vK<${K.KAARTJE}+6){
        float i=float(vK-${K.KAARTJE}),z=(p.z-(-2.22+i*.57))/.2;
        k=tekst(${uv(VLAKKEN.kaart, '(i+.5+(p.x>4.4?-z:z))/6.', '(p.y-.88)/.075')});
        // de achterkant is blanco
        if((uOogK.x>p.x)!=(p.x>4.4))k=vec3(.68,.66,.60);
      } else if(vK>=${K.TUB}&&vK<${K.IJS}+6){
        int i=vK>=${K.IJS}?vK-${K.IJS}:vK-${K.TUB};
        bool bol=vK>=${K.IJS};
        vec3 q=bol?vE*1.6:p*.62;
        vec2 u=bol?vec2(atan(q.z,q.x)*.05,q.y):q.xz;
        if(!bol&&an.y<.4)u=q.xy+q.zy;
        k=SMAAK[i];
        // korrelig en een beetje gescheurd, zoals echt schepijs
        float a=rond(u*5.),b=rond(u*13.+.4),c=rond(u*31.);
        n=normalize(n+(vec3(a,b,c)-.5)*.55);
        k*=.80+.24*a+.16*b;ao=.84+.28*b;
        if(i==0)k=mix(k,vec3(.10,.05,.02),step(.80,c)*.5);
        if(i==2)k=mix(k,vec3(.55,.03,.05),smoothstep(.66,.72,b)*.8);
        if(i==3)k=mix(k,vec3(.05,.022,.012),smoothstep(.64,.68,rond(u*9.+.7)));
        if(i==5)k=mix(k,vec3(.10,.03,.16),smoothstep(.62,.70,b)*.8);
        glans=.07+.14*clamp(uIJs.z,0.,1.)*float(bol);ruw=40.;
        if(bol){
          float h=vE.y/${f(STRAAL)},w=atan(vE.z,vE.x);
          ao*=.62+.38*smoothstep(-.9,-.1,h);
          float s=smoothstep(-.04,.04,h-.22-.26*sin(w*3.+float(i))-.14*sin(w*7.+1.))*uIJs.y;
          k=mix(k,vec3(.075,.028,.012),s);glans=mix(glans,.32,s);ruw=mix(ruw,90.,s);
          if(s>.5)n=normalize(vN);
        }
      } else if(vK>=${K.SPIK}&&vK<${K.SPIK}+5){k=SPIK[vK-${K.SPIK}];glans=.08;}
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

export class IJsbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit ijssalon.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    this.eigen.uIJs = { value: new T.Vector4() };
    const { erbij, mat, eigen: e } = this,
      vast = mat(vert, frag, { uIJs: e.uIJs }),
      los = (vorm) => {
        const q = erbij(vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    const g = erbij(ruit().klaar(), mat(vert, glasfrag(GLSL, LAMPEN), {}, { transparent: true, depthWrite: false }));
    g.renderOrder = 3;
    this.smaken = SMAKEN.map((_, i) => ijsje(i).klaar());
    this.bollen = [0, 1, 2].map(() => los(ijsje(0)));
    this.hap = los(ijsje(0)); // onderweg in de schep
    this.hoorn = los(hoorn());
    this.bak = los(bakje());
    this.soft = los(softijs());
    this.spikbol = [0, 1, 2].map(() => los(spikkels(false)));
    this.spiksoft = los(spikkels(true));
    this.toef = los(toef());
    this.schep = los(schep());
    this.druppels = [0, 1].map(() => los(druppel()));
    this.streng = los(streng());
    this.plek = new T.Vector3(6.9, 1.1, -2);
    this.sinds = 9;
    this.volk(M, model, GLSL);
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      q = this.W.ijs,
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700) => {
        x.fillStyle = kl;
        x.font = `${dik} ${maat}px Georgia, serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    {
      const [a, b, w, h] = VLAKKEN.bord;
      x.fillStyle = '#fbf3e6';
      x.fillRect(a, b, w, h);
      zet(t('Zelfgemaakt ijs'), a + w / 2, b + 64, 52, '#a8323e', w - 60);
      SMAKEN.forEach((s, i) =>
        zet(NAAM[s](), a + 180 + (i % 3) * 332, b + 118 + 46 * Math.floor(i / 3), 36, '#2f5d4b', 300),
      );
      zet(t('softijs') + ' · ' + TOP.map((s) => NAAM[s]()).join(' · '), a + w / 2, b + 214, 29, '#7a5a3c', w - 60, 400);
    }
    {
      const [a, b, w, h] = VLAKKEN.kaart;
      x.fillStyle = '#fffaf0';
      x.fillRect(a, b, w, h);
      SMAKEN.forEach((s, i) => zet(NAAM[s](), a + ((i + 0.5) * w) / 6, b + 50, 35, '#3a2a22', w / 6 - 14));
    }
    {
      const [a, b, w, h] = VLAKKEN.scherm;
      x.fillStyle = '#12203a';
      x.fillRect(a, b, w, h);
      zet(t('Kassa'), a + w / 2, b + 74, 48, '#9fc3ff', w - 40);
      (q?.soft ? [t('softijs')] : (q?.bollen ?? []).map((s) => NAAM[s]())).forEach((s, i) =>
        zet(s, a + w / 2, b + 150 + i * 62, 46, '#fff', w - 40, 400),
      );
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
    for (const q of [...this.bollen, ...this.spikbol, ...this.druppels]) q.visible = false;
    for (const q of ['hap', 'hoorn', 'bak', 'soft', 'spiksoft', 'toef', 'schep', 'streng']) this[q].visible = false;
    if (W.ijs) this.jouwijs(dt, blik, W.ijs);
    else this.nieuw = true;
    this.deKlant(tt, blik, k);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  /** teken een ijsje met de rand op punt; laatste = of het nieuwste bolletje er al op ligt */
  toon(q, punt, h, maat, smelt, laatste = true, kantel = 0) {
    const e = this.eigen.uIJs.value,
      c = Math.cos(h),
      s = Math.sin(h),
      zak = klem(smelt, 0, 2),
      op = ([x, y, z]) => [punt[0] + maat * (x * c - z * s), punt[1] + maat * y, punt[2] + maat * (x * s + z * c)];
    e.set(q.soft >= 1 ? 1 : q.soft, q.top === 'saus' ? 1 : 0, zak, 0);
    const houder = this[q.houder];
    houder.visible = true;
    plaats(houder.matrix, punt, h, 0, kantel).scale(SC.setScalar(maat));
    const n = q.bollen.length - (laatste ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const b = this.bollen[i],
        [x, y, z] = STAPEL[q.houder][i],
        sp = q.top === 'spikkels' && this.spikbol[i];
      b.geometry = this.smaken[SMAKEN.indexOf(q.bollen[i])];
      for (const d of sp ? [b, sp] : [b]) {
        d.visible = true;
        plaats(d.matrix, op([x, y * (1 - 0.1 * zak), z]), h + i * 2.1).scale(
          SC.set(maat * (1 + 0.05 * zak), maat * (1 - 0.14 * zak), maat * (1 + 0.05 * zak)),
        );
      }
    }
    let boven = n
      ? STAPEL[q.houder][n - 1].map((w, i) => (i === 1 ? w * (1 - 0.1 * zak) + STRAAL * (1 - 0.14 * zak) * 0.9 : w))
      : null;
    if (q.soft) {
      const hoog = Math.max(1, q.soft),
        breed = (q.houder === 'bak' ? 1.3 : 1) * (1 + 0.06 * zak);
      this.soft.visible = true;
      plaats(this.soft.matrix, op([0, 0.006, 0]), h, 0, q.soft > 1.1 ? (q.soft - 1.1) * 0.9 : 0).scale(
        SC.set(maat * breed, maat * hoog * (1 - 0.12 * zak), maat * breed),
      );
      if (q.top === 'spikkels') {
        this.spiksoft.visible = true;
        this.spiksoft.matrix.copy(this.soft.matrix);
      }
      boven = [0, 0.006 + TOREN * hoog * (1 - 0.12 * zak) * 0.8, 0];
    }
    if (q.top === 'slagroom' && boven) {
      // in een bakje met drie bolletjes ligt de toef in het midden
      if (q.houder === 'bak' && !q.soft) boven = [-0.006, 0.034 * (1 - 0.1 * zak), 0];
      this.toef.visible = true;
      plaats(this.toef.matrix, op(boven), h).scale(SC.setScalar(maat * (1 - 0.06 * zak)));
    }
    if (zak > 0.85)
      this.druppels.forEach((d, i) => {
        const u = (this.tijd * 0.55 + i * 0.5) % 1,
          a = i * 2.6 + 0.6,
          r = q.houder === 'hoorn' ? 0.033 : 0.055;
        d.visible = true;
        plaats(
          d.matrix,
          op([r * Math.cos(a), u < 0.6 ? -0.02 * u : -0.012 - 1.6 * (u - 0.6) ** 2 * 4, r * Math.sin(a)]),
          0,
        ).scale(SC.setScalar(maat));
      });
  }
  jouwijs(dt, blik, q) {
    const { sinds, wat, tijd: tt, plek, S, W } = this,
      kijk = S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      onder =
        W.loopt ||
        (!q.bollen.length &&
          !q.top &&
          (W.klant?.wil.soft || q.soft) &&
          Math.hypot(blik[0] - 6.5, blik[1] - TUIT[2]) < 0.55),
      hoog = TOREN * GROOT * klem(q.soft, 0.1, 1.5);
    V.set(
      ...(onder
        ? [TUIT[0], TUIT[1] - 0.03 - hoog, TUIT[2]]
        : [blik[0] + vl * 0.5 - vr * 0.13, 1.27 + 0.004 * Math.sin(tt * 2), blik[1] + vr * 0.5 + vl * 0.13]),
    );
    if (this.nieuw || (!onder && this.inHand)) plek.copy(V);
    else plek.lerp(V, 1 - Math.exp(-dt * 12));
    this.nieuw = false;
    this.inHand = !onder && plek.distanceTo(V) < 0.04;
    const punt = [plek.x, plek.y, plek.z],
      h = onder ? 0 : Math.atan2(vr, vl),
      bezig = wat === 'schep' && q.bollen.length && sinds < 0.85,
      i = SMAKEN.indexOf(q.bollen.at(-1));
    this.toon(q, punt, h, GROOT, W.smelt, !bezig);
    if (bezig) {
      // de schep gaat door de bak, en zet het bolletje neer
      const [x, y, z] = STAPEL[q.houder][q.bollen.length - 1],
        doel = [
          punt[0] + GROOT * (x * Math.cos(h) - z * Math.sin(h)),
          punt[1] + GROOT * y,
          punt[2] + GROOT * (x * Math.sin(h) + z * Math.cos(h)),
        ],
        van = [4.62, IJSHOOG + 0.03, BAKR(i)],
        u = zacht((sinds - 0.38) / 0.4),
        haal = zacht(sinds / 0.38),
        p = [
          van[0] + (1 - haal) * -0.16 * (1 - u) + (doel[0] - van[0]) * u,
          van[1] + 0.05 * Math.abs(haal - 0.5) + (doel[1] - van[1]) * u + 0.13 * Math.sin(u * Math.PI),
          van[2] + (doel[2] - van[2]) * u,
        ];
      this.schep.visible = true;
      plaats(this.schep.matrix, [p[0], p[1] + 0.012, p[2]], Math.PI - 0.7, 0, -0.4 * (1 - u)).scale(
        SC.setScalar(GROOT),
      );
      if (haal > 0.45) {
        this.hap.visible = true;
        this.hap.geometry = this.smaken[i];
        plaats(this.hap.matrix, p, h + 1).scale(SC.setScalar(GROOT * (0.55 + 0.45 * zacht((haal - 0.45) * 2))));
      }
    }
    if (W.loopt) {
      const top = punt[1] + (0.006 + TOREN * Math.min(q.soft, 1)) * GROOT;
      this.streng.visible = TUIT[1] > top;
      plaats(this.streng.matrix, [TUIT[0], top, TUIT[2]], 0).scale(SC.set(1, TUIT[1] + 0.01 - top, 1));
    }
  }
  deKlant(tt, blik, p) {
    const { mensen: m } = this;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 2);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        kijkt = p.fase === 'wacht',
        op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
        lik = 0.02 * Math.sin(tt * 3.2);
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: kijkt ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.9, 0.9) : 0,
        knik: kijkt ? 0.04 * zacht(Math.sin(tt * 1.7)) : p.mee ? 0.08 : 0,
        buig: 0.012 * Math.sin(tt * 1.4),
        hand: p.mee ? [null, [op(0.32, 0.12, 1.2 + lik), 1]] : [],
      });
      if (p.mee) this.toon(p.mee, op(0.35, 0.12, 1.28 + lik), p.h, 1.3, Math.min(p.mee.oud / 30, 2));
    }
    m.klaar();
  }
}
const SC = new T.Vector3(),
  V = new T.Vector3();
