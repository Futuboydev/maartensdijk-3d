// Het eethuis in beeld: een steenoven met vuur, geruite kleden en een pizza die je zelf belegt, bakt en snijdt. De vormen staan in
// eetvorm.js, wat er gebeurt in eethuis.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { ETEN } from './eetzaal.js';
import { BELEG, DEUR, GOED, MEUBELS, TAFELS, ZAAL } from './eethuis.js';
import {
  BANK,
  beleg,
  bol,
  bord,
  glazen,
  K,
  KAART,
  LAMPEN,
  LIJSTEN,
  OVEN,
  pizza,
  PUI,
  roller,
  schep,
  snijwiel,
  STRAAL,
  TAFEL,
  vlammen,
  zaal,
} from './eetvorm.js';
import { KOP, LICHT } from './glsl.js';
import { t } from './taal.js';
import { f, glasfrag, klem, plaats, PLEIN, ruit, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

export const NAAM = {
  salami: () => t('salami'),
  ham: () => t('ham'),
  champignon: () => t('champignons'),
  ananas: () => t('ananas'),
  paprika: () => t('paprika'),
  olijf: () => t('olijven'),
};
const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.55,1.13,.66)',
  om: ['vec3(.20,.14,.09)', 'vec3(.27,.21,.145)'],
  // het vuur in de oven
  extra: `{
      vec3 d=vec3(7.2,1.40,2.95)-p;float q=dot(d,d)+.05;d/=sqrt(q);
      float w=.85+.15*sin(uKlok*9.)*sin(uKlok*5.3+1.);
      // het licht komt alleen door de mond naar buiten
      float m=p.x>6.6?1.:smoothstep(.55,.95,d.x);
      vec3 e=vec3(2.1,.80,.20)*w*m/(q+.16);
      L+=e*max(dot(n,d)*.8+.2,0.);S+=e*pow(max(dot(R,d),0.),ruw)*.6;
    }`,
});
const VLAKKEN = { kaart: [0, 0, 1024, 384], lijst: [0, 400, 340, 230] };
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec4 uPizza; // saus, kaas, hoe gaar, en welk deel al op is
    uniform float uSnee;
    out vec4 o;
    ${PLEIN}
    /** geraspte kaas: dunne sliertjes die alle kanten op liggen */
    float slierten(vec2 p){
      float w=0.;
      for(int i=0;i<4;i++){
        float h=.4+float(i)*.83;
        vec2 q=mat2(cos(h),-sin(h),sin(h),cos(h))*p;
        w=max(w,texture(tRuis,q*vec2(8.,37.)+float(i)*.23).r);
      }
      return w;
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      bool los=abs(vE.x)<.3&&abs(vE.z)<.3; // de pizza zelf, niet het deeg en beleg op de werkbank
      if(los&&(vK==${K.PIZZA}||vK>=${K.BAK})){
        float h=atan(vE.z,vE.x)/6.2832+.5;
        if(h<uPizza.w)discard;
      }
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(4.6,3.5,2.1));return;}
      if(vK==${K.VUUR}){
        // vlammen die omhoog likken
        float u=(p.z-${f(OVEN[2] - 0.16)})/.27,v=(p.y-${f(OVEN[1] + 0.03)})/.33,s=p.x*9.;
        float a=texture(tRuis,vec2(p.z*1.1+s,v*.35-uKlok*.55)).r,b=texture(tRuis,vec2(p.z*2.7-s,v*.8-uKlok*1.1)).r;
        float g=(1.-u*u)*(.55+1.1*a*b*2.)-v*(.9+.5*b);
        if(g<.12)discard;
        licht(mix(vec3(.95,.12,.008),mix(vec3(1.9,.52,.045),vec3(3.2,1.75,.42),smoothstep(.55,1.05,g)),smoothstep(.12,.5,g)));
        return;
      }
      if(vK==${K.KAARS}){licht(mix(vec3(3.2,1.1,.2),vec3(5.5,3.6,1.3),fract(p.y*9.)));return;}
      if(vK==${K.GLOED}){
        if(p.x>7.){float g=texture(tRuis,m*3.+uKlok*.02).r;licht(mix(vec3(.05,.02,.01),vec3(2.6,.62,.08),smoothstep(.42,.72,g)));}
        else licht(vec3(3.6,2.5,1.2));
        return;
      }
      if(vK==${K.VLOER}){
        // terracotta tegels
        vec2 g=p.xz/.32,c=floor(g);
        float r=fract(sin(dot(c,vec2(12.9,78.2)))*437.5);
        k=mix(vec3(.30,.115,.055),vec3(.42,.19,.095),r)*(.72+.45*fijn)*(.9+.2*vuil);
        k=mix(k,vec3(.24,.20,.16),max(naad(g.x,.022),naad(g.y,.022)));
        if(p.x<.0)k=vec3(.10,.085,.065)*(.7+.6*fijn);
        glans=.07;ruw=40.;
      } else if(vK==${K.MUUR}){k=mix(vec3(.60,.30,.115),vec3(.68,.40,.18),vuil)*(.90+.16*fijn);}
      else if(vK==${K.PLAFOND})k=vec3(.62,.54,.42)*(.94+.1*vuil);
      else if(vK==${K.HOUT}||vK==${K.DONKER}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.yz:p.yx;
        float q=texture(tRuis,vec2(u.x*2.6,u.y*.12)).r,r=texture(tRuis,vec2(u.x*8.,u.y*.4)+.3).r;
        k=(vK==${K.HOUT}?vec3(.36,.205,.10):vec3(.125,.060,.030))*(.64+.42*q+.28*r);glans=.07;ruw=40.;
        if(vK==${K.DONKER}&&an.z>.6&&p.y<.95&&abs(p.z)>1.&&(p.z<-1.4||p.z>4.5))k*=1.-.6*naad(p.x/.14,.04);
      } else if(vK==${K.STAAL}||vK==${K.BLIK}){
        vec3 R=reflect(-V,n);
        k=mix(vec3(.20,.195,.185),vec3(.72,.70,.66),smoothstep(-.4,.7,R.y+.25*R.x))*(.9+.16*fijn);glans=.22;ruw=44.;
        if(vK==${K.BLIK}&&an.y<.5){float y=fract((p.y-.9)/.12);if(y>.14&&y<.86)k=y>.35&&y<.65?vec3(.66,.62,.50):vec3(.45,.035,.025);}
      } else if(vK==${K.ZWART}){k=vec3(.026,.024,.022)*(.8+.4*fijn);glans=.06;ruw=40.;}
      else if(vK==${K.BORD})k=tekst(${uv(VLAKKEN.kaart, `(p.z-(${f(KAART[0])}))/${f(KAART[1] - KAART[0])}`, `(p.y-${f(KAART[2])})/${f(KAART[3] - KAART[2])}`)});
      else if(vK==${K.LIJST}){
        vec4 q=p.x<2.?vec4(${LIJSTEN[0].map(f)}):p.x<3.1?vec4(${LIJSTEN[1].map(f)}):vec4(${LIJSTEN[2].map(f)});
        float i=p.x<2.?0.:p.x<3.1?1.:2.;
        k=tekst(${uv(VLAKKEN.lijst, '(p.x-q.x)/(q.y-q.x)', '(p.y-q.z)/(q.w-q.z)')}+vec2(i*${f(342 / 1024)},0.));
      } else if(vK==${K.STEEN}||vK==${K.ROOD}&&p.x>6.){
        // bakstenen, met roet boven de mond
        vec2 g=(an.y>.6?p.zx:m)/vec2(.21,.065);g.x+=.5*mod(floor(g.y),2.);
        float r=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5),v=max(naad(g.x,.03),naad(g.y,.09));
        k=mix(vec3(.30,.10,.05),vec3(.46,.20,.11),r)*(.75+.4*fijn);
        if(vK==${K.STEEN})k=mix(k,vec3(.46,.40,.32)*(.8+.3*fijn),v);
        else k=mix(vec3(.24,.075,.04),vec3(.36,.13,.07),fijn);
        float e=length((p.zy-vec2(${f(OVEN[2])},${f(OVEN[1] + 0.42)}))*vec2(1.,.8));
        if(p.y>1.35)k*=1.-.72*smoothstep(.62,.12,e+.2*(fijn-.5));
      } else if(vK==${K.ROET})k=vec3(.075,.050,.036)*(.6+.8*fijn);
      else if(vK==${K.MARMER}){
        float a=texture(tRuis,m*.9+vuil*.3).r,b=abs(a-.5);
        k=mix(vec3(.42,.40,.37),vec3(.70,.68,.63),smoothstep(.0,.07,b))*(.93+.1*fijn);
        // bloem waar je het deeg uitrolt
        if(an.y>.6&&p.x<5.2){float e=length((p.xz-vec2(4.9,1.02))*vec2(1.1,.8));k=mix(k,vec3(.80,.77,.70),smoothstep(.36,.12,e+.25*(fijn-.5))*.85);}
        glans=.12;ruw=60.;
      } else if(vK==${K.WIT}){
        k=vec3(.70,.68,.62)*(.95+.08*vuil);glans=.11;ruw=60.;
        if(los){
          // een bord: een rand, en vegen saus en kruimels
          float r=length(vE.xz);
          k*=1.-.16*smoothstep(.012,.0,abs(r-.125));
          float a=texture(tRuis,vE.xz*5.).r,b=texture(tRuis,vE.xz*29.).r;
          k=mix(k,vec3(.44,.09,.03),smoothstep(.60,.74,a)*step(r,.13)*.6);
          k=mix(k,vec3(.34,.17,.06),smoothstep(.74,.78,b)*step(r,.15)*.8);
        }
      }
      else if(vK==${K.ROOD}){k=vec3(.42,.028,.022)*(.9+.2*vuil);glans=.16;ruw=60.;}
      else if(vK==${K.GROEN}){k=mix(vec3(.022,.085,.030),vec3(.045,.14,.045),fijn)*(.8+.4*vuil);glans=.10;ruw=50.;}
      else if(vK==${K.POT}){k=vec3(.40,.175,.09)*(.85+.3*fijn);}
      else if(vK==${K.ZAK}){k=vec3(.58,.49,.34)*(.8+.3*fijn);if(abs(fract(p.y*2.4)-.5)<.07)k=vec3(.34,.05,.04);}
      else if(vK==${K.KLEED}){
        vec2 g=step(.5,fract(p.xz/.12+.25));
        if(an.x>.6)g=vec2(.5,step(.5,fract(p.z/.12+.25)));if(an.z>.6)g=vec2(step(.5,fract(p.x/.12+.25)),.5);
        k=mix(vec3(.74,.70,.62),vec3(.46,.03,.028),(g.x+g.y)*.5)*(.88+.2*fijn);
      } else if(vK==${K.PIZZA}){
        // deeg, met saus en kaas zover als je bent
        float r=length(vE.xz)/${f(STRAAL)},a=texture(tRuis,vE.xz*4.).r,b=texture(tRuis,vE.xz*13.+.3).r;
        float gaar=los?uPizza.z:0.;
        vec3 rauw=vec3(.72,.60,.42)*(.92+.14*b),korst=mix(vec3(.62,.36,.13),vec3(.34,.13,.035),smoothstep(.45,.8,a*.5+b*.5));
        k=mix(rauw,korst,smoothstep(.15,1.,gaar)*(.55+.45*smoothstep(.4,.7,b)));
        if(los&&n.y>.1&&vE.y>.010&&uPizza.x>0.){
          float s=smoothstep(.02,-.02,r+.10*(a-.5)-.84*uPizza.x);
          k=mix(k,mix(vec3(.50,.060,.022),vec3(.33,.035,.015),b),s);
          if(s>.5){glans=.10;ruw=30.;}
          float c=smoothstep(.02,-.02,r+.14*(a-.5)-.82*uPizza.y);
          // rauw: losse sliertjes; gebakken: gesmolten met bruine plekken
          float w=slierten(vE.xz);
          float rauwe=smoothstep(.60,.66,w),smelt=smoothstep(.30,.42,a*.55+b*.45);
          vec3 kaas=mix(vec3(.80,.70,.42),vec3(.78,.55,.20),gaar*.6);
          kaas=mix(kaas,vec3(.42,.19,.05),smoothstep(.62,.74,b*.6+a*.4)*smoothstep(.5,1.1,gaar));
          k=mix(k,kaas,c*mix(rauwe,smelt,smoothstep(.1,.7,gaar))*.96);
        }
        k=mix(k,vec3(.022,.016,.012),smoothstep(1.15,1.75,gaar)*(.55+.45*a));
        if(los&&uSnee>.5&&uPizza.w<1.){
          float h=(atan(vE.z,vE.x)/6.2832+.5)*8.,e=abs(fract(h)-.5);
          e=(.5-e)*6.2832/8.*r*${f(STRAAL)};
          k*=1.-.75*smoothstep(.0028,.0010,e);
        }
      } else if(vK==${K.SAUS}){k=mix(vec3(.50,.060,.022),vec3(.34,.035,.015),fijn);glans=.14;ruw=30.;}
      else if(vK==${K.KAAS}){float w=slierten(vE.xz);k=mix(vec3(.52,.42,.22),vec3(.82,.73,.46),smoothstep(.42,.62,w));}
      else {
        int i=vK-${K.BAK};
        float b=texture(tRuis,vE.xz*23.+vE.y*9.).r;
        k=i==0?mix(vec3(.42,.045,.035),vec3(.70,.36,.28),smoothstep(.60,.70,b)):
          i==1?mix(vec3(.66,.27,.23),vec3(.78,.42,.36),b):
          i==2?mix(vec3(.62,.52,.38),vec3(.76,.68,.55),b):
          i==3?mix(vec3(.80,.54,.06),vec3(.86,.68,.18),b):
          i==4?mix(vec3(.10,.27,.03),vec3(.16,.38,.05),b):vec3(.030,.026,.030);
        if(los){k=mix(k,k*vec3(.72,.55,.42),smoothstep(.4,1.,uPizza.z));k=mix(k,vec3(.02,.015,.012),smoothstep(1.15,1.75,uPizza.z)*.8);}
        glans=.11;ruw=34.;
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;

export class Eetbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit eethuis.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    Object.assign(this.eigen, { uPizza: { value: new T.Vector4() }, uSnee: { value: 0 } });
    const { erbij, mat, eigen: e } = this,
      vast = mat(vert, frag, { uPizza: e.uPizza, uSnee: e.uSnee }),
      los = (vorm) => {
        const q = erbij(vorm.index ? vorm : vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    erbij(vlammen().klaar(), vast);
    this.pizza = los(pizza());
    this.bol = los(bol());
    this.beleg = BELEG.map((_, i) => los(beleg(i)));
    const b = bord().klaar();
    this.borden = TAFELS.map(() => los(b));
    this.schep = los(schep());
    this.roller = los(roller());
    this.wiel = los(snijwiel());
    this.roller.visible = this.wiel.visible = true;
    this.plek = new T.Vector3(4.9, BANK, 1.0);
    this.sinds = 9;
    this.volk(M, model, GLSL);
    erbij(ruit(glazen()), mat(vert, glasfrag(GLSL, LAMPEN), {}, { transparent: true, depthWrite: false })).renderOrder =
      2;
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700) => {
        x.fillStyle = kl;
        x.font = `${dik} ${maat}px Georgia, serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    const [a, b, w, h] = VLAKKEN.kaart;
    x.fillStyle = '#20261f';
    x.fillRect(a, b, w, h);
    x.strokeStyle = '#c99a4e';
    x.lineWidth = 5;
    x.strokeRect(a + 14, b + 14, w - 28, h - 28);
    zet(t('Pizza uit de steenoven'), a + w / 2, b + 78, 58, '#f3d9a4', w - 80);
    BELEG.forEach((q, i) => {
      const [c, d] = [a + 190 + (i % 3) * 322, b + 170 + Math.floor(i / 3) * 78];
      zet(NAAM[q](), c, d, 44, '#f7f0df', 300, 400);
    });
    zet(t('Kies zelf wat erop gaat'), a + w / 2, b + 332, 34, '#d6a45a', w - 100, 400);
    [zee, bergen, wijn].forEach((teken, i) => {
      const [c, d, e, g] = VLAKKEN.lijst;
      x.save();
      x.translate(c + i * 342, d);
      x.beginPath();
      x.rect(0, 0, e, g);
      x.clip();
      teken(x, e, g);
      x.restore();
    });
    p.needsUpdate = true;
  }
  /** wat jij net deed */
  deed(wat) {
    this.sinds = 0;
    this.wat = wat;
  }
  /** blik = waar jij staat, in maten van het eethuis */
  tik(dt, blik) {
    this.tijd += dt;
    this.sinds += dt;
    const { W, eigen: e, tijd: tt } = this,
      k = W.klant;
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    this.dePizza(dt, blik, W.pizza, k);
    this.borden.forEach((q, i) => {
      q.visible = W.vuil.has(i) || (k?.tafel === i && W.pizza?.plek === 'tafel');
      if (q.visible) plaats(q.matrix, [TAFELS[i][0] - 0.12, TAFEL, TAFELS[i][1]], 0);
    });
    this.deKlant(tt, blik);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  dePizza(dt, blik, p, k) {
    const { eigen: e, sinds, wat, tijd: tt, plek } = this,
      bezig = (naam, duur) => (wat === naam && sinds < duur ? sinds / duur : -1),
      naar = (q, doel, tempo) => q + (doel - q) * (1 - Math.exp(-dt * tempo)),
      deeg = [4.9, BANK, 1.0];
    // roller en snijwiel liggen klaar en bewegen als je ze gebruikt
    const r = bezig('rol', 0.55),
      s = bezig('snij', 0.9);
    if (r >= 0) plaats(this.roller.matrix, [deeg[0] + 0.12 * Math.sin(r * Math.PI * 4), BANK + 0.05, deeg[2]], 0);
    else plaats(this.roller.matrix, [4.62, BANK + 0.031, 1.0 + 0.02], 0.1);
    if (s >= 0) {
      const n = Math.min(3, Math.floor(s * 4)),
        d = (s * 4 - n) * 2 - 1,
        h = (n * Math.PI) / 4 + 0.0001,
        // de sneden lopen over de punten van de acht stukken
        [c, z] = [Math.cos(h), Math.sin(h)];
      plaats(this.wiel.matrix, [plek.x + c * d * 0.15, plek.y + 0.012, plek.z + z * d * 0.15], h);
    } else plaats(this.wiel.matrix, [5.0, BANK + 0.003, 0.68], 0.4, Math.PI / 2);
    this.pizza.visible = !!p && p.rol > 0;
    this.bol.visible = p?.rol === 0;
    this.schep.visible = false;
    this.beleg.forEach((q, i) => (q.visible = !!p?.beleg.includes(BELEG[i])));
    if (!p) {
      this.maat = 0.42;
      e.uPizza.value.set(0, 0, 0, 0);
      plek.set(...deeg);
      return;
    }
    const u = e.uPizza.value;
    this.maat = naar(this.maat, [0.42, 0.6, 0.8, 1][p.rol], 9);
    u.x = p.saus ? Math.min(1, u.x + dt * 1.8) : 0;
    u.y = p.kaas ? Math.min(1, u.y + dt * 2) : 0;
    u.z = p.gaar < GOED[0] ? (p.gaar / GOED[0]) * 0.75 : 0.75 + (p.gaar - GOED[0]) * 0.066;
    u.w = p.plek === 'tafel' && k ? Math.floor((k.eet / ETEN) * 8 + 0.001) / 8 : 0;
    e.uSnee.value = p.snee && (s < 0 || s > 0.8) ? 1 : 0;
    // op de werkbank schuift hij met je mee; loop je weg, dan ligt hij op de schep
    const kijk = this.S.kijk ?? 0,
      [a, b] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      bank = blik[0] > 5.2 && blik[0] < 5.85 && blik[1] > 0.55;
    let h = 0,
      hand = false,
      doel = deeg;
    if (p.plek === 'oven') doel = [OVEN[0] - 0.1, OVEN[1] + 0.003, OVEN[2] + 0.13];
    else if (p.plek === 'tafel') doel = [TAFELS[k.tafel][0] - 0.12, TAFEL + 0.01, TAFELS[k.tafel][1]];
    else if (p.rol === 3 && !(p.gaar && !p.snee && bank) && s < 0) {
      if (bank) doel = [4.92, BANK, klem(blik[1], 1.0, 4.25)];
      else {
        hand = true;
        doel = [blik[0] + vl * 0.6, 1.2 + 0.004 * Math.sin(tt * 2), blik[1] + vr * 0.6];
        h = Math.atan2(vr, vl);
      }
    }
    V.set(...doel);
    if (hand && this.inHand) plek.copy(V);
    else plek.lerp(V, 1 - Math.exp(-dt * 9));
    if (plek.distanceTo(V) < 0.04) this.inHand = hand;
    else if (!hand) this.inHand = false;
    const val = wat === 'beleg' ? 0.09 * (1 - zacht(sinds / 0.35)) : 0,
      punt = [plek.x, plek.y, plek.z];
    plaats(this.pizza.matrix, punt, h);
    this.pizza.matrix.scale(SC.set(this.maat, 1 + (1 - this.maat) * 1.6, this.maat));
    plaats(this.bol.matrix, [punt[0], punt[1] + 0.012, punt[2]], h);
    this.beleg.forEach((q, i) => {
      if (q.visible) plaats(q.matrix, [punt[0], punt[1] + (BELEG[i] === p.beleg.at(-1) ? val : 0), punt[2]], h);
    });
    if (hand) {
      this.schep.visible = true;
      plaats(this.schep.matrix, punt, h);
    }
  }
  deKlant(tt, blik) {
    gast(this, tt, blik, 6);
  }
}
/** een gast die loopt, zit en eet; kl = welke kleren de eerste krijgt */
export function gast(beeld, tt, blik, kl) {
  const { W, mensen: m } = beeld,
    p = W.klant;
  if (!p) m.weg(0);
  else {
    beeld.kleed(p, p.nr + kl);
    const c = Math.cos(p.h),
      s = Math.sin(p.h),
      zit = zacht(p.zit),
      kijkt = p.fase === 'wacht' || p.fase === 'klaar',
      op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
      hand = [null, null];
    if (zit > 0.5) {
      // handen op tafel, en bij het eten gaat er een naar de mond
      const hap = p.fase === 'eet' ? zacht(Math.sin(p.eet * ((Math.PI * 2 * 8) / ETEN) - 1.2) * 1.6) : 0,
        q = zacht(zit * 2 - 1);
      hand[0] = [op(0.34, -0.17, 0.79), q];
      hand[1] = [op(0.36 - 0.17 * hap, 0.14 - 0.1 * hap, 0.8 + 0.38 * hap), q];
    }
    m.zet(0, {
      l: p.l,
      r: p.r,
      h: p.h,
      zit,
      stap: p.stap,
      loopt: p.loopt,
      draai: kijkt ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.9, 0.9) : 0,
      knik: p.fase === 'eet' ? -0.12 : kijkt ? 0.04 * zacht(Math.sin(tt * 1.7)) : 0,
      buig: 0.012 * Math.sin(tt * 1.4) + (p.fase === 'eet' ? 0.08 : 0),
      hand,
    });
  }
  m.klaar();
}
/** drie geschilderde prentjes */
function zee(x, w, h) {
  lucht(x, w, h, '#f0b26a', '#f8dfa8');
  x.fillStyle = '#e8653a';
  x.beginPath();
  x.arc(w * 0.68, h * 0.5, 26, 0, 7);
  x.fill();
  x.fillStyle = '#2d6f8e';
  x.fillRect(0, h * 0.55, w, h);
  x.fillStyle = '#f3c07a';
  for (let i = 0; i < 7; i++) x.fillRect(w * 0.68 - 26 + i * 3, h * 0.59 + i * 13, 52 - i * 6, 4);
  x.fillStyle = '#fff7e6';
  x.beginPath();
  x.moveTo(90, 60);
  x.lineTo(90, 140);
  x.lineTo(140, 140);
  x.fill();
  x.fillStyle = '#8a3322';
  x.beginPath();
  x.moveTo(60, 146);
  x.lineTo(150, 146);
  x.lineTo(132, 166);
  x.lineTo(76, 166);
  x.fill();
}
function bergen(x, w, h) {
  lucht(x, w, h, '#9cc7d8', '#f4e7c4');
  [
    ['#7d8ba0', 0.72, 60],
    ['#5f7a5c', 0.62, 38],
    ['#8b9a3f', 0.5, 20],
  ].forEach(([kl, y, m], j) => {
    x.fillStyle = kl;
    x.beginPath();
    x.moveTo(0, h);
    for (let i = 0; i <= 12; i++)
      x.lineTo((i * w) / 12, h * (1 - y * 0.8) + m * Math.sin(i * (1.1 + j * 0.3) + j * 2) * 0.8);
    x.lineTo(w, h);
    x.fill();
  });
  x.fillStyle = '#2f4a2a';
  for (const a of [40, 62, 250, 276, 300]) {
    x.beginPath();
    x.ellipse(a, h * 0.72, 7, 38, 0, 0, 7);
    x.fill();
  }
  x.fillStyle = '#d99a62';
  x.fillRect(150, h * 0.62, 60, 34);
  x.fillStyle = '#b5482c';
  x.beginPath();
  x.moveTo(143, h * 0.62);
  x.lineTo(180, h * 0.62 - 20);
  x.lineTo(217, h * 0.62);
  x.fill();
}
function wijn(x, w, h) {
  lucht(x, w, h, '#efe2c4', '#e6cf9f');
  x.fillStyle = '#6a8a34';
  x.beginPath();
  x.ellipse(112, 62, 40, 22, -0.5, 0, 7);
  x.fill();
  x.fillStyle = '#5b2a63';
  for (const [n, y] of [
    [5, 80],
    [5, 100],
    [4, 120],
    [3, 140],
    [2, 160],
    [1, 178],
  ])
    for (let i = 0; i < n; i++) {
      x.beginPath();
      x.arc(170 + (i - (n - 1) / 2) * 23, y, 13, 0, 7);
      x.fill();
    }
  x.strokeStyle = '#6b4526';
  x.lineWidth = 6;
  x.beginPath();
  x.moveTo(170, 70);
  x.lineTo(182, 30);
  x.stroke();
}
function lucht(x, w, h, a, b) {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
}
const SC = new T.Vector3(),
  V = new T.Vector3();
