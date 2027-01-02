// De deuren van alle gebouwen waar je in kunt. Kom je aanlopen, dan gaan ze vanzelf open en kijk je naar binnen; loop je weg, dan
// gaan ze weer dicht. Elke deur is een kozijn met twee of een vleugel, voor de getekende deur in de gevel. Wat je erdoor ziet
// wordt per beeldpunt uitgerekend, net als achter een winkelruit: er wordt niets van het gebouw voor geladen.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { Vorm } from './vorm.js';
import { WINKEL } from './winkelruit.js';
import { DEUR as koffie } from './koffieplek.js';
import { DEUR as stal } from './stal.js';
import { DEUR as school } from './klas.js';
import { DEUR as sport } from './sporthal.js';
import { DEUR as brandweer } from './brandweer.js';
import { DEUR as kantine } from './kantine.js';
import { DEUR as maarten } from './maartenskerk.js';
import { DEUR as kerk } from './kerk.js';
import { DEUR as raadhuis } from './raadhuis.js';
import { DEUR as slagerij } from './slagerij.js';
import { DEUR as bakker } from './bakker.js';
import { DEUR as bloemist } from './bloemist.js';
import { DEUR as boekwinkel } from './boekwinkel.js';
import { DEUR as kapper } from './kapper.js';
import { DEUR as bibliotheek } from './bibliotheek.js';
import { DEUR as tankstation } from './tankstation.js';
import { DEUR as fietsenmaker } from './fietsenmaker.js';
import { DEUR as dierenarts } from './dierenarts.js';
import { DEUR as ijssalon } from './ijssalon.js';
import { DEUR as pannenkoek } from './pannenkoek.js';
import { DEUR as drogist } from './drogist.js';
import { DEUR as kledingwinkel } from './kledingwinkel.js';
import { DEUR as eethuis } from './eethuis.js';
import { DEUR as slagerswinkel } from './slagerswinkel.js';
import { DEUR as snackbar } from './snackbar.js';
import { DEUR as supermarkt } from './supermarkt.js';

/** van hoe ver je de deuren ziet, en vanaf hoe ver ze opengaan */
export const VER = 70,
  BIJ = 7.5;
const WIJD = 1.83, // zo ver draait een vleugel open
  DUUR = 0.55,
  DRAAI = 0,
  SCHUIF = 1,
  ROL = 2;
const GAT = 0,
  KOZIJN = 1,
  VERF = 2,
  STAAL = 3,
  WIT = 4,
  MAT = 5,
  LOOD = 6;
/** kamers die geen winkel zijn: muur, vloer, meubels langs het gangpad, [halve breedte, diep, hoog, halve breedte van het pad], [hoogte van de meubels, steek] */
const KAMERS = [
  ['.55,.52,.42', '.34,.24,.13', '.42,.29,.15', '3.6,8.,3.,1.2', '.72,1.5'], // klas
  ['.44,.47,.46', '.10,.27,.33', '.40,.25,.12', '9.,19.,6.,8.6', '.45,3.'], // sporthal
  ['.50,.50,.48', '.24,.24,.24', '.45,.05,.03', '4.6,12.,4.4,3.3', '2.7,1.1'], // brandweer
  ['.58,.53,.44', '.25,.20,.15', '.24,.13,.06', '4.6,17.,6.5,1.1', '.95,1.05'], // kerk
  ['.50,.43,.30', '.30,.045,.035', '.25,.14,.07', '4.2,12.,4.4,1.2', '.9,1.2'], // raadhuis
  ['.30,.23,.16', '.33,.31,.28', '.47,.34,.12', '5.5,19.,5.,1.7', '.6,2.4'], // stal
];
const KAMER = 20,
  [KLAS, HAL, KAZERNE, KERK, RAADHUIS, STAL] = KAMERS.map((_, i) => KAMER + i);

const winkel = (plek, kamer, kleur, meer) => ({
  plek,
  kamer,
  kleur,
  half: 0.5,
  hoog: 2.14,
  voor: 0.13,
  glas: true,
  ...meer,
});
const LICHTGRIJS = [0.6, 0.62, 0.63],
  ZWART = [0.035, 0.037, 0.04],
  GRIJS = [0.13, 0.13, 0.13],
  GROEN = [0.018, 0.075, 0.045];
/** kamer = soort winkel uit winkelruit.js of een van KAMERS, half en hoog = de opening, naast = midden van de deur naast dat van de ingang */
export const DEUREN = [
  winkel(koffie, 7, LICHTGRIJS, { half: 0.82, voor: 0.46, dubbel: true, soort: SCHUIF }),
  {
    plek: stal,
    kamer: STAL,
    kleur: [0.6, 0.6, 0.56],
    verf: GROEN,
    half: 2.25,
    hoog: 3.6,
    voor: 0.36,
    dubbel: true,
    kruis: true,
  },
  winkel(school, KLAS, GRIJS, { half: 0.9, hoog: 2.2, voor: 0.32, dubbel: true }),
  winkel(sport, HAL, LICHTGRIJS, { half: 1, voor: 0.33, dubbel: true, soort: SCHUIF }),
  {
    plek: brandweer,
    kamer: KAZERNE,
    kleur: GRIJS,
    verf: [0.68, 0.67, 0.62],
    half: 1.95,
    hoog: 3.65,
    voor: 0.34,
    soort: ROL,
  },
  winkel(kantine, 7, GRIJS, { half: 0.9, voor: 0.33, dubbel: true, soort: SCHUIF }),
  {
    plek: maarten,
    kamer: KERK,
    kleur: [0.1, 0.055, 0.025],
    verf: [0.26, 0.145, 0.066],
    half: 0.94,
    hoog: 2.34,
    voor: 0.23,
    dubbel: true,
    lood: true,
  },
  { plek: kerk, kamer: KERK, kleur: [0.5, 0.48, 0.42], verf: GROEN, half: 0.74, hoog: 2.5, voor: 0.14, dubbel: true },
  {
    plek: raadhuis,
    kamer: RAADHUIS,
    kleur: [0.62, 0.6, 0.54],
    verf: [0.06, 0.24, 0.11],
    half: 0.5,
    hoog: 2.3,
    voor: 0.26,
    naast: -0.1,
  },
  winkel(slagerij, 8, ZWART, { half: 0.9, dubbel: true }),
  winkel(bakker, 1, LICHTGRIJS),
  winkel(bloemist, 2, LICHTGRIJS),
  winkel(boekwinkel, 5, LICHTGRIJS),
  winkel(kapper, 3, LICHTGRIJS),
  winkel(bibliotheek, 5, LICHTGRIJS, { half: 0.8, voor: 0.33, dubbel: true, soort: SCHUIF }),
  winkel(tankstation, 0, GRIJS),
  winkel(fietsenmaker, 11, GRIJS),
  winkel(dierenarts, 10, LICHTGRIJS),
  winkel(ijssalon, 7, LICHTGRIJS),
  winkel(pannenkoek, 7, ZWART),
  winkel(drogist, 4, [0.7, 0.7, 0.67]),
  winkel(kledingwinkel, 6, ZWART),
  winkel(eethuis, 7, ZWART),
  winkel(slagerswinkel, 8, LICHTGRIJS),
  winkel(snackbar, 7, LICHTGRIJS),
  winkel(supermarkt, 0, [0.42, 0.37, 0.32], { half: 0.93, dubbel: true, soort: SCHUIF }),
];

/** hoe ver (x, z) van deur d staat, en hoe ver naar binnen */
export function afstand({ plek }, x, z) {
  const a = x - plek.x,
    b = z - plek.z;
  return [Math.hypot(a, b), a * plek.u[0] + b * plek.u[1]];
}
/** gaat deur d open voor iemand op (x, z); een open deur blijft iets langer open, zodat hij niet klappert */
export function gaatOpen(d, x, z, open = false) {
  const [ver, diep] = afstand(d, x, z);
  return diep < 0.8 && ver < BIJ + (d.half > 1.5 ? 3 : 0) + (open ? 1.5 : 0);
}

/** de deur als blokken: x = naar binnen, z = naar rechts; a_d = bij welke vleugel het hoort, 0 = staat vast */
function vorm(d) {
  const v = new Vorm(),
    { half: W, hoog: H, voor: F } = d,
    D = [],
    af = (kant) => {
      while (D.length < v.K.length) D.push(kant);
    },
    doos = v.doos.bind(v);
  v.vlak(
    [
      [-F + 0.01, 0.01, -W],
      [-F + 0.01, 0.01, W],
      [-F + 0.01, H, W],
      [-F + 0.01, H, -W],
    ],
    [-1, 0, 0],
    GAT,
  );
  for (const s of [-1, 1]) doos(-F - 0.03, 0, 0, H + 0.07, ...(s > 0 ? [W, W + 0.07] : [-W - 0.07, -W]), KOZIJN);
  doos(-F - 0.03, 0, H, H + 0.07, -W, W, KOZIJN);
  doos(-F - 0.95, -F - 0.1, 0, 0.03, -W * 0.85, W * 0.85, MAT);
  af(0);
  const x1 = -F - 0.005,
    x0 = x1 - 0.045;
  for (const s of d.dubbel ? [-1, 1] : [-1]) {
    // k = meter vanaf het scharnier
    const breed = d.dubbel ? W : 2 * W,
      z = (k) => s * (W - k),
      b = (a, e, y0, y1, k, x = x0, xx = x1) => doos(x, xx, y0, y1, Math.min(z(a), z(e)), Math.max(z(a), z(e)), k);
    if (d.glas) {
      b(0.01, 0.07, 0.03, H - 0.01, KOZIJN);
      b(breed - 0.07, breed - 0.005, 0.03, H - 0.01, KOZIJN);
      b(0.07, breed - 0.07, 0.03, 0.2, KOZIJN);
      b(0.07, breed - 0.07, H - 0.09, H - 0.01, KOZIJN);
    } else b(0.01, breed - 0.005, 0.03, H - 0.01, VERF);
    if (d.kruis) {
      for (const y of [0.05, H / 2 - 0.1, H - 0.22]) b(0.02, breed - 0.02, y, y + 0.17, WIT, x0 - 0.02, x0);
      for (const a of [0.02, breed - 0.19]) b(a, a + 0.17, 0.05, H - 0.05, WIT, x0 - 0.02, x0);
      for (const [y0, y1] of [
        [0.22, H / 2 - 0.1],
        [H - 0.22, H / 2 + 0.07],
      ]) {
        const u = [0, (y1 - y0) / 2, (z(breed - 0.15) - z(0.15)) / 2],
          l = Math.hypot(...u);
        v.blok(
          [x0 - 0.008, (y0 + y1) / 2, (z(0.15) + z(breed - 0.15)) / 2],
          [0.01, 0, 0],
          u,
          [0, (-u[2] / l) * 0.08, (u[1] / l) * 0.08],
          WIT,
        );
      }
    }
    if (d.lood) b(0.42, 0.53, 1.05, 2.05, LOOD, x0 - 0.01, x1 + 0.01);
    if (d.soort !== ROL)
      for (const x of [x0 - 0.05, x1 + 0.05]) {
        v.rol([x, 1.1, z(breed - 0.12)], 1, 0.014, 0.24, STAAL, 8);
        for (const y of [0.92, 1.28]) v.rol([(x + (x0 + x1) / 2) / 2, y, z(breed - 0.12)], 0, 0.008, 0.03, STAAL, 6);
      }
    af(s);
  }
  const g = v.klaar();
  g.setAttribute('a_d', new T.BufferAttribute(new Float32Array(D), 1));
  g.boundingSphere = new T.Sphere(new T.Vector3(-F, H / 2, 0), Math.hypot(H / 2, 2 * W + 0.2));
  return g;
}

const rij = (naam, soort, i) =>
  `const ${soort} ${naam}[${KAMERS.length}]=${soort}[${KAMERS.length}](${KAMERS.map((k) => `${soort}(${k[i]})`)});\n`;
const vert =
  KOP +
  `
    in vec3 position,a_n;
    in float a_k,a_d;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    uniform vec4 uDeur; // halve breedte, hoogte, hoe ver naar voren, hoe ver open
    uniform int uSoort;
    out vec3 vP,vN,vL;
    flat out int vK;
    void main(){
      vec3 p=position,n=a_n;
      vL=p;
      if(a_d!=0.){
        if(uSoort==${SCHUIF})p.z+=a_d*uDeur.w*(uDeur.x-.1);
        else if(uSoort==${ROL})p.y+=uDeur.w*(uDeur.y-.12);
        else{
          // om het scharnier, naar buiten
          float h=uDeur.w*${WIJD},c=cos(h),s=sin(h),x0=-uDeur.z-.005,k=(uDeur.x-a_d*p.z),x=p.x-x0;
          p.x=x0-s*k+c*x;
          p.z=a_d*(uDeur.x-c*k-s*x);
          n=vec3(c*n.x+a_d*s*n.z,n.y,c*n.z-a_d*s*n.x);
        }
      }
      vec4 w=modelMatrix*vec4(p,1.);
      vP=w.xyz;
      vN=mat3(modelMatrix)*n;
      vK=int(a_k+.5);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const frag =
  KOP +
  LICHT +
  VLAKTE +
  WINKEL +
  rij('KMUUR', 'vec3', 0) +
  rij('KVLOER', 'vec3', 1) +
  rij('KHOUT', 'vec3', 2) +
  rij('KMAAT', 'vec4', 3) +
  rij('KBANK', 'vec2', 4) +
  `
    in vec3 vP,vN,vL;
    flat in int vK;
    uniform mat4 modelMatrix;
    uniform vec4 uDeur;
    uniform vec3 uKoz,uVerf;
    uniform int uSoort,uKamer;
    uniform float uGlas;
    out vec4 o;
    /** een eenvoudige kamer: z naar binnen, meubels aan weerszijden van het pad, lampen aan het plafond */
    vec3 kamer(int n,vec3 O,vec3 v,vec3 dag,float w){
      vec4 m=KMAAT[n];
      vec2 b=KBANK[n];
      v=mix(v,vec3(1e-4),vec3(lessThan(abs(v),vec3(1e-4))));
      float tx=((v.x>0.?m.x:-m.x)-O.x)/v.x,ty=((v.y>0.?m.z:0.)-O.y)/v.y,tz=m.y/v.z,t=min(tx,min(ty,tz));
      vec3 p=O+v*t,k=KMUUR[n],licht=vec3(0.);
      if(t>=ty&&v.y<0.){
        k=KVLOER[n]*(.8+.4*texture(tRuis,p.xz*vec2(1.1,.23)).r);
        k*=1.-.3*bin(.01-abs(fract(p.x/.6)-.5)*.6,w)*min(1.,.02/w);
        if(n==1)k=mix(k,vec3(.75),bin(.03-min(abs(abs(p.x)-3.),abs(p.z-9.)),w));
      } else if(t>=ty){
        vec2 q=abs(fract(p.xz/vec2(2.4,3.)+vec2(.5,.2))-.5)*vec2(2.4,3.);
        k*=.8;
        licht=vec3(2.4,2.1,1.65)*bin(.16-q.x,w)*bin(.6-q.y,w);
      } else if(t>=tz){
        float x=abs(p.x);
        if(n==0)k=mix(k,vec3(.035,.11,.07),bin(min(1.7-x,min(p.y-.95,2.25-p.y)),w));
        else if(n==1)k=mix(k,vec3(.55,.20,.05),bin(.04-abs(abs(x-1.2)-.9),w)+bin(.04-abs(p.y-2.6),w)*step(x,2.1));
        else if(n==3){
          // een hoog raam met licht erachter
          float r=min(.9-x,min(p.y-1.9,4.6-.6*x*x-p.y));
          licht=(.5+.5*cos(6.2832*(wr(floor(p.xy*vec2(3.3,2.6)))+vec3(0.,.33,.67))))*.9*bin(r,w);
        } else if(n==4)k=mix(k,mix(vec3(.45,.30,.08),vec3(.06,.10,.13),bin(min(.9-x,.55-abs(p.y-2.1)),w)),bin(min(1.-x,.65-abs(p.y-2.1)),w));
        else if(n==5)licht=vec3(.9,1.,1.1)*bin(min(1.6-x,3.2-p.y),w);
      } else{
        if(n==1)k=mix(k,KHOUT[n],step(p.y,2.4)*(.45+.55*step(.5,fract(p.y/.28))));
        else if(n==3||n==4){
          float s=abs(fract(p.z/3.2)-.5)*3.2;
          licht=vec3(.75,.85,.95)*bin(min(.5-s,min(p.y-1.6,(n==3?4.4:3.)-p.y)),w);
        } else k*=1.-.35*step(p.y,1.1);
      }
      // banken, tafels of hokken: de kant aan het pad en de bovenkant
      float a=((v.x>0.?m.w:-m.w)-O.x)/v.x,d=(b.x-O.y)/v.y,h=1e4;
      vec3 q=O+v*a;
      float f=fract(q.z/b.y);
      if(a<t&&q.y<b.x&&q.z>1.3&&f<(n==2||n==5?1.:.6))h=a;
      vec3 r=O+v*d;
      if(d>0.&&d<t&&abs(r.x)>m.w&&r.z>1.3&&fract(r.z/b.y)<(n==2||n==5?1.:.6)&&d<h)h=d;
      if(h<t){
        p=O+v*h;
        licht=vec3(0.);
        k=KHOUT[n]*(h==d?1.25:.8)*(.75+.5*texture(tRuis,p.zy*vec2(.6,2.3)+p.x).r);
        if(n==2&&h!=d){
          // de zijkant van een brandweerwagen: gele streep, ramen, rolluiken en wielen
          k=mix(vec3(.42,.035,.025),vec3(.75,.68,.12),bin(.07-abs(p.y-1.25),w));
          k=mix(k,vec3(.30,.31,.32)*(.7+.5*step(.5,fract(p.y/.12))),bin(min(1.8-abs(p.z-6.2),.3-abs(p.y-1.75)),w));
          k=mix(k,vec3(.03,.045,.055),bin(min(.75-abs(p.z-2.9),.36-abs(p.y-2.)),w));
          float e=min(length(vec2(p.z-3.,p.y-.5)),length(vec2(p.z-7.,p.y-.5)));
          k=mix(k,mix(vec3(.35),vec3(.015),bin(e-.26,w)),bin(.5-e,w));
          k=mix(k,vec3(.02),bin(.28-p.y,w)*step(.5,e));
        }
      }
      return k*(vec3(.50,.45,.37)*(.62+.38*smoothstep(0.,.6,p.y))+dag*.9*exp(-.55*p.z))+licht*.8;
    }
    void main(){
      vec3 N=normalize(vN),V=uOog-vP;
      float ds=length(V);
      V/=ds;
      if(dot(N,V)<0.)N=-N;
      if(uSoort==${ROL}&&vK!=${KOZIJN}&&vP.y-modelMatrix[3].y>uDeur.y)discard;
      if(vK==${GAT}){
        vec3 d=-V*mat3(modelMatrix),O=vec3(vL.z,vL.y,0.),v=vec3(d.z,d.y,max(d.x,.03)),dag=omgeving(N)*PI1;
        float w=max(fwidth(vL.y),fwidth(vL.z))/ds;
        vec3 c=uKamer<${KAMER}?winkel(uKamer,O.xy+vec2(3.2,0.),v,7.,float(uKamer)*5.+3.,w,ds,dag,true):kamer(uKamer-${KAMER},O,v,dag,w*(ds+4.));
        // glas spiegelt zolang de deur dicht is
        vec3 R=reflect(-V,N);
        float fr=uGlas*(1.-uDeur.w)*(.03+.6*pow(1.-max(dot(N,V),0.),5.));
        c=mix(c*(1.+.18*uDeur.w),lin(lucht(vec3(R.x,max(R.y,.02),R.z),3.)),fr);
        o=vec4(klaar(c,vP),1.);
        return;
      }
      vec3 k=uKoz;
      float glans=.05;
      vec4 l1,l2;
      plek(vP,l1,l2);
      if(vK==${VERF}){
        float m=uSoort==${ROL}?vL.y/.52:vL.z/.155,f=fwidth(m),g=abs(fract(m)-.5);
        k=uVerf*(.82+.36*texture(tRuis,vec2(vL.y*.3,vL.z*3.)).r);
        k*=1.-.5*smoothstep(.47-f,.49,g)*clamp(1.5-2.*f,0.,1.);
      } else if(vK==${STAAL}){k=uGlas>.5?vec3(.42):vec3(.04);glans=.5;}
      else if(vK==${WIT})k=vec3(.58,.58,.54);
      else if(vK==${MAT}){k=vec3(.045,.042,.038)*(.7+.6*texture(tRuis,vP.xz*3.).r);glans=0.;}
      float zl=zonlicht(vP,normalize(vN));
      vec3 licht=vec3(0.);
      if(vK==${LOOD}){
        float r=floor(vL.y*6.5+vL.z*3.);
        k=vec3(.02);
        licht=(.5+.5*cos(6.2832*(fract(sin(r*12.9)*43758.5)+vec3(0.,.67,.33))))*.26;
      }
      // door de open deur valt lamplicht op de mat
      if(vK==${MAT})licht+=k*vec3(.9,.75,.5)*uDeur.w*smoothstep(-1.1,0.,vL.x+uDeur.z);
      vec3 c=k*(EZ*max(dot(N,uZon),0.)*zl+omgevingp(N,l1,l2))*PI1+licht;
      c+=glans*EZ*zl*pow(max(dot(reflect(-V,N),uZon),0.),40.);
      o=vec4(klaar(c,vP),1.);
    }
  `;

/** alle deuren in het dorp */
export class Opendeuren {
  constructor(M) {
    this.lijst = DEUREN.map((d) => {
      const { plek, kamer, kleur, verf = kleur, half, hoog, voor, naast = 0, soort = DRAAI } = d,
        [a, b] = plek.u,
        stand = new T.Vector4(half, hoog, voor, 0),
        m = new T.Mesh(
          vorm(d),
          new T.RawShaderMaterial({
            glslVersion: T.GLSL3,
            uniforms: {
              ...M.U,
              uDeur: { value: stand },
              uKoz: { value: new T.Vector3(...kleur) },
              uVerf: { value: new T.Vector3(...verf) },
              uSoort: { value: soort },
              uKamer: { value: kamer },
              uGlas: { value: d.glas ? 1 : 0 },
            },
            side: T.DoubleSide,
            vertexShader: vert,
            fragmentShader: frag,
          }),
        );
      m.matrixAutoUpdate = false;
      m.matrix.set(a, 0, -b, plek.x - b * naast, 0, 1, 0, 0, b, 0, a, plek.z + a * naast, 0, 0, 0, 1);
      m.matrixWorld.copy(m.matrix);
      m.visible = false;
      M.sc.add(m);
      return { d, m, stand, t: 0, open: false };
    });
    M.leven.push({
      bij: (oog) => {
        for (const { d, m } of this.lijst) m.visible = Math.hypot(oog.x - d.plek.x, oog.z - d.plek.z) < VER;
      },
    });
  }
  /** s = waar je loopt, mag(plek) = kun je hier naar binnen; geeft of er net een deur openging */
  tik(dt, s, mag) {
    let net = false;
    for (const q of this.lijst) {
      const open = gaatOpen(q.d, s.x, s.z, q.open) && mag(q.d.plek);
      if (open && !q.open) net = true;
      q.open = open;
      if (q.t === +open) continue;
      q.t = open ? Math.min(1, q.t + dt / DUUR) : Math.max(0, q.t - dt / DUUR);
      q.stand.w = q.t * q.t * (3 - 2 * q.t);
    }
    return net;
  }
}
