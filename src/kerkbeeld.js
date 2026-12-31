// De Dorpskerk van binnen in beeld: muren, gewelf, ramen, banken, preekstoel, koorhek en orgel.
// Alles staat in maten van de kerk: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { Vorm } from './vorm.js';
import { BANKEN, DEUR, MAAT } from './kerk.js';
import {
  PLEISTER,
  GEWELF,
  VLOER,
  EIKEN,
  GLAS,
  STEEN,
  KOPER,
  DEURHOUT,
  BALK,
  lampen,
  inrichting,
} from './kerkinrichting.js';

const ramen = [];

/** spitsboog als lijst punten (s, y), van linksonder via de top naar rechtsonder */
function boog(b, y0, hoog, n = 7) {
  const h = b / 2,
    ys = y0 + hoog - b * 0.866,
    l = [[-h, y0]];
  for (let i = 0; i <= n; i++) {
    const a = ((i / n) * Math.PI) / 3;
    l.push([h - b * Math.cos(a), ys + b * Math.sin(a)]);
  }
  return [...l, ...l.map(([s, y]) => [-s, y]).reverse()];
}
/** raam op een wand: c = [x, z] van het midden, n = [nx, nz] naar binnen */
function raam(v, c, n, b, y0, hoog) {
  const t = [-n[1], n[0]],
    p = (s, y, o) => [c[0] + t[0] * s + n[0] * o, y, c[1] + t[1] * s + n[1] * o],
    N = [n[0], 0, n[1]],
    l = boog(b, y0, hoog),
    m = v.punt(p(0, y0 + hoog * 0.4, 0.02), N, GLAS),
    k = l.map(([s, y]) => v.punt(p(s, y, 0.02), N, GLAS));
  k.forEach((a, i) => v.I.push(m, a, k[(i + 1) % k.length]));
  // stenen omlijsting, en een harnas van stijlen in het glas
  const f = 1 + 0.36 / b,
    rand = l.map(([s, y]) => [s * f, y0 + (y - y0) * (1 + 0.16 / hoog)]);
  for (let i = 0; i < l.length - 1; i++) {
    const [a, d, e, g] = [l[i], l[i + 1], rand[i + 1], rand[i]];
    v.vlak([p(...a, 0.07), p(...d, 0.07), p(...e, 0.07), p(...g, 0.07)], N, STEEN);
    const s = [d[1] - a[1], a[0] - d[0]],
      q = Math.hypot(...s) || 1;
    v.vlak(
      [p(...a, 0.02), p(...d, 0.02), p(...d, 0.07), p(...a, 0.07)],
      [(t[0] * s[0]) / q, s[1] / q, (t[1] * s[0]) / q],
      STEEN,
    );
  }
  const staaf = (s, w, ya, yb, o = 0.05) =>
    v.blok(
      p(s, (ya + yb) / 2, o),
      [t[0] * w, 0, t[1] * w],
      [0, (yb - ya) / 2, 0],
      [n[0] * 0.03, 0, n[1] * 0.03],
      STEEN,
    );
  // Smalle metalen roeden met een hogere middenstijl.
  staaf(0, 0.017, y0, y0 + hoog - 0.03);
  for (const kant of [-1, 1]) staaf(kant * b * 0.25, 0.012, y0, y0 + hoog - b * 0.21);
  staaf(0, b / 2 + 0.24, y0 - 0.14, y0, 0.09);
  ramen.push([...p(0, y0 + hoog * 0.45, 0.1), n[0], n[1], b * hoog]);
}
/** gewelf als spitsboog tussen twee wanden; geeft de hoogte bij elke z */
const gewelf = (h, y0, top) => (z) => {
  // twee cirkelbogen die elkaar in de nok raken
  const d = top - y0,
    r = (h * h + d * d) / (2 * h),
    q = Math.abs(z) + r - h;
  return y0 + Math.sqrt(Math.max(0, r * r - q * q));
};
function kap(v, x0, x1, h, y0, top) {
  const f = gewelf(h, y0, top),
    n = 9,
    lijn = (s) => Array.from({ length: n + 1 }, (_, i) => h * (1 - Math.sin((i / n) * Math.PI * 0.5) ** 1.15) * s);
  for (const s of [-1, 1]) {
    const z = lijn(s),
      no = (q) => {
        const e = 0.01,
          a = Math.min(Math.abs(q), h - 2 * e),
          k = (f(a + e) - f(Math.max(0, a - e))) / (a > e ? 2 * e : e + a),
          l = Math.hypot(k, 1);
        return [0, -1 / l, (k / l) * s];
      };
    for (let i = 0; i < n; i++) {
      const [a, b] = [z[i], z[i + 1]],
        [na, nb] = [no(a), no(b)],
        k = [
          v.punt([x0, f(a), a], na, GEWELF),
          v.punt([x1, f(a), a], na, GEWELF),
          v.punt([x1, f(b), b], nb, GEWELF),
          v.punt([x0, f(b), b], nb, GEWELF),
        ];
      v.I.push(k[0], k[1], k[2], k[0], k[2], k[3]);
    }
    // houten ribben onder het gewelf
    for (let x = x0 + 0.12; x < x1; x += (x1 - x0 - 0.24) / Math.round((x1 - x0) / 2.4))
      for (let i = 0; i < n; i++) {
        const a = [f(z[i]), z[i]],
          b = [f(z[i + 1]), z[i + 1]],
          m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
          d = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2],
          l = Math.hypot(...d);
        v.blok(
          [x, m[0], m[1]],
          [0.08, 0, 0],
          [0, d[0] * 1.04, d[1] * 1.04],
          [0, (-d[1] / l) * 0.1, (d[0] / l) * 0.1],
          BALK,
        );
      }
  }
  return f;
}
/** dwarsmuur op x, met opening; s = kant waar hij heen kijkt */
function dwars(v, x, s, h, top, open = 0, boven = () => 0, soort = PLEISTER) {
  const n = 48,
    d = [-h, -open, open, h],
    zs = [...new Set([...d, ...Array.from({ length: n + 1 }, (_, i) => -h + (2 * h * i) / n)])].sort((a, b) => a - b);
  for (let i = 0; i < zs.length - 1; i++) {
    const [a, b] = [zs[i], zs[i + 1]],
      in_ = open && Math.abs((a + b) / 2) < open,
      y = (z) => (in_ ? boven(Math.min(open, Math.abs(z))) : 0);
    v.vlak(
      [
        [x, y(a), a],
        [x, y(b), b],
        [x, Math.max(top(b), y(b)), b],
        [x, Math.max(top(a), y(a)), a],
      ],
      [s, 0, 0],
      soort,
    );
  }
}
/** de dikte van een opening in een dwarsmuur */
function dag(v, x0, x1, open, boven, k = STEEN) {
  const zs = Array.from({ length: 17 }, (_, i) => -open + (open * i) / 8);
  for (const s of [-1, 1])
    v.vlak(
      [
        [x0, 0, s * open],
        [x1, 0, s * open],
        [x1, boven(open), s * open],
        [x0, boven(open), s * open],
      ],
      [0, 0, -s],
      k,
    );
  for (let i = 0; i < 16; i++) {
    const [a, b] = [zs[i], zs[i + 1]],
      [p, q] = [boven(Math.abs(a)), boven(Math.abs(b))],
      l = Math.hypot(b - a, q - p);
    v.vlak(
      [
        [x0, p, a],
        [x1, p, a],
        [x1, q, b],
        [x0, q, b],
      ],
      [0, -(b - a) / l, (q - p) / l],
      k,
    );
  }
}
const wand = (v, x0, x1, z, y0, y1, s, k = PLEISTER) =>
  v.vlak(
    [
      [x0, y0, z],
      [x1, y0, z],
      [x1, y1, z],
      [x0, y1, z],
    ],
    [0, 0, s],
    k,
  );
const plat = (v, x0, x1, z0, z1, y, s, k) =>
  v.vlak(
    [
      [x0, y, z0],
      [x1, y, z0],
      [x1, y, z1],
      [x0, y, z1],
    ],
    [0, s, 0],
    k,
  );

function gebouw(v) {
  const { hal, schip, arm, koor, doorgang } = MAAT,
    H = 5.2,
    A = 4.7;
  // torenhal
  plat(v, -0.4, hal[1], -hal[2], hal[2], 0, 1, VLOER);
  plat(v, -0.4, hal[1], -hal[2], hal[2], 4.3, -1, GEWELF);
  for (let x = 0.5; x < 4.4; x += 0.95) v.doos(x - 0.08, x + 0.08, 4.1, 4.3, -hal[2], hal[2], EIKEN);
  for (const s of [-1, 1]) wand(v, 0, hal[1], s * hal[2], 0, 4.3, -s);
  dwars(v, 0, 1, hal[2], () => 4.3);
  v.doos(-0.05, 0.07, 0, 2.75, -0.85, 0.85, DEURHOUT);
  for (const s of [-1, 1]) v.doos(0, 0.12, 0, 2.9, s * 0.95 - 0.1, s * 0.95 + 0.1, STEEN);
  v.doos(0, 0.12, 2.75, 2.95, -1.05, 1.05, STEEN);
  v.rol([0.12, 1.15, -0.12], 0, 0.045, 0.05, KOPER, 10);
  // het deurtje naar de trap van de toren
  v.doos(1.98, 2.82, 0, 1.95, hal[2] - 0.05, hal[2], EIKEN);
  for (const y of [0.25, 1.6]) v.doos(2.2, 2.82, y, y + 0.07, hal[2] - 0.06, hal[2], KOPER);
  for (const x of [1.92, 2.88]) v.doos(x - 0.07, x + 0.07, 0, 2.02, hal[2] - 0.09, hal[2], STEEN);
  v.doos(1.85, 2.95, 1.95, 2.1, hal[2] - 0.09, hal[2], STEEN);
  v.rol([2.12, 1.02, hal[2] - 0.08], 2, 0.035, 0.03, KOPER, 10);
  // van de hal naar het schip
  const poort = gewelf(doorgang, 2.1, 3.5);
  dwars(v, hal[1] - 0.3, -1, hal[2], () => 4.3, doorgang, poort);
  dag(v, hal[1] - 0.3, schip[0], doorgang, poort);
  // schip met een houten tongewelf en trekbalken
  plat(v, hal[1] - 0.4, schip[1], -schip[2], schip[2], 0, 1, VLOER);
  const f = kap(v, schip[0], schip[1], schip[2], H, 9.4);
  dwars(v, schip[0], 1, schip[2], f, doorgang, poort);
  for (const s of [-1, 1]) {
    const z = s * schip[2];
    wand(v, schip[0], arm[0], z, 0, H, -s);
    wand(v, arm[1], schip[1], z, 0, H, -s);
    wand(v, arm[0], arm[1], z, A, H, -s);
    v.doos(schip[0], schip[1], H - 0.16, H + 0.04, z - 0.09, z + 0.09, BALK);
    for (const x of [6.3, 9, 11.7]) raam(v, [x, z], [0, -s], 1.52, 1.77, 3.04);
    // dwarsarm
    plat(v, arm[0], arm[1], z, s * arm[2], 0, 1, VLOER);
    plat(v, arm[0], arm[1], z, s * arm[2], A, -1, GEWELF);
    for (let x = arm[0] + 0.7; x < arm[1]; x += 0.94)
      v.doos(x - 0.06, x + 0.06, A - 0.15, A, Math.min(z, s * arm[2]), Math.max(z, s * arm[2]), EIKEN);
    wand(v, arm[0], arm[1], s * arm[2], 0, A, -s);
    for (const [x, n] of [
      [arm[0], 1],
      [arm[1], -1],
    ])
      v.vlak(
        [
          [x, 0, z],
          [x, 0, s * arm[2]],
          [x, A, s * arm[2]],
          [x, A, z],
        ],
        [n, 0, 0],
        PLEISTER,
      );
    raam(v, [(arm[0] + arm[1]) / 2, s * arm[2]], [0, -s], 2, 1.3, 3.1);
    // koor
    wand(v, koor[0], koor[1], s * koor[2], 0, 4.7, -s);
    for (const x of [20.4, 22.3]) raam(v, [x, s * koor[2]], [0, -s], 1, 1.6, 2.8);
    v.doos(koor[0] + 0.4, koor[1], 4.56, 4.72, s * koor[2] - 0.08, s * koor[2] + 0.08, EIKEN);
  }
  for (const x of [8.9, 13.2, 17.4]) v.doos(x - 0.13, x + 0.13, H, H + 0.3, -schip[2], schip[2], BALK);
  const spits = gewelf(MAAT.koorboog, 3.7, 7.1);
  dwars(v, schip[1], -1, schip[2], f, MAAT.koorboog, spits);
  dag(v, schip[1], koor[0] + 0.45, MAAT.koorboog, spits);
  plat(v, schip[1], koor[1], -koor[2], koor[2], 0, 1, VLOER);
  const g = kap(v, koor[0] + 0.45, koor[1], koor[2], 4.7, 7.6);
  dwars(v, koor[0] + 0.45, 1, koor[2], g, MAAT.koorboog, spits);
  dwars(v, koor[1], -1, koor[2], g);
}

/** de binnenkant als eigen wereld; tekenen gaat via Motor.zaal */
export class KerkBeeld {
  constructor(M) {
    const v = new Vorm();
    ramen.length = 0;
    gebouw(v);
    inrichting(v);
    const g = v.klaar(),
      n = ramen.length,
      nl = lampen.length,
      plek = new Float32Array(n * 4),
      kant = new Float32Array(n * 2);
    ramen.forEach((r, i) => {
      plek.set([r[0], r[1], r[2], r[5]], i * 4);
      kant.set([r[3], r[4]], i * 2);
    });
    this.driehoeken = v.I.length / 3;
    this.oog = new T.Vector3();
    const [a, b] = DEUR.u;
    /** het licht van de zaal, ook voor de mensen in kerkgangers.js */
    this.eigen = {
      uRaam: { value: plek },
      uKant: { value: kant },
      uLamp: { value: lampen.map((q) => new T.Vector3(...q)) },
      uOogK: { value: this.oog },
    };
    const m = new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      side: T.DoubleSide,
      uniforms: {
        ...M.U,
        ...this.eigen,
      },
      vertexShader:
        KOP +
        `
          in vec3 position,a_n;
          in float a_k;
          uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
          out vec3 vL,vN;
          flat out int vK;
          void main(){
            vL=position;
            vN=a_n;
            vK=int(a_k+.5);
            gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(position,1.)));
          }
        `,
      fragmentShader:
        KOP +
        LICHT +
        `
          in vec3 vL,vN;
          flat in int vK;
          uniform vec4 uRaam[${n}];
          uniform vec2 uKant[${n}];
          uniform vec3 uLamp[${nl}];
          uniform vec3 uOogK;
          out vec4 o;
          float h1(float a){return fract(sin(a*91.7)*43758.5);}
          // strepen die van ver tot hun gemiddelde vervagen, zodat ze niet flikkeren
          float naad(float a,float w){
            float f=fwidth(a),d=abs(fract(a)-.5)-.5+w;
            return smoothstep(-f,f,d)*clamp(1.6-f*3.,0.,1.);
          }
          vec3 hout(vec3 k,vec2 u,float s){
            float a=texture(tRuis,vec2(u.x*.09,u.y*1.9)+s).r,b=texture(tRuis,vec2(u.x*.31,u.y*5.3)+s*1.7).r;
            return k*(.62+.5*a+.34*b);
          }
          void main(){
            vec3 n=normalize(vN),V=normalize(uOogK-vL);
            if(dot(n,V)<0.)n=-n;
            vec3 p=vL,k=vec3(.7),gl=vec3(0.);
            float glans=0.,ruw=40.,ao=1.;
            vec3 an=abs(n);
            // hout loopt langs de langste kant: goed genoeg op planken van een paar centimeter
            vec2 u=an.y>.6?p.zx:an.x>an.z?vec2(p.y,p.z):p.xy;
            if(vK==0){
              float r=texture(tRuis,vec2(p.x+p.z,p.y)*.11).r,q=texture(tRuis,vec2(p.x+p.z,p.y)*.9).r;
              k=vec3(.80,.775,.72)*(.9+.13*r+.06*q);
              // onderaan een grijze plint
              k=mix(vec3(.30,.31,.31),k,smoothstep(.40,.41,p.y));
            }else if(vK==1){
              float b=(an.y>.99?p.z:p.y*1.1+abs(p.z)*.55)*6.;
              k=hout(vec3(.135,.052,.025),vec2(p.x,b*.3),h1(floor(b)))*(.86+.28*h1(floor(b)+7.));
              k*=1.-.45*naad(b,.035);
            }else if(vK==2){
              vec2 g=vec2(p.x*2.2,p.z*2.2);
              g.x+=.5*mod(floor(g.y),2.);
              vec2 c=floor(g);
              float r=texture(tRuis,p.xz*.37+h1(c.x+c.y*17.)).r;
              k=mix(vec3(.235,.25,.262),vec3(.33,.325,.30),h1(c.x*3.1+c.y*7.7))*(.78+.4*r);
              k*=1.-.45*max(naad(g.x,.02),naad(g.y,.02));
              glans=.16;ruw=60.;
              float bank=step(${BANKEN.van.toFixed(1)}-.2,p.x)*step(p.x,${(BANKEN.tot + 0.5).toFixed(1)})*smoothstep(${BANKEN.r0.toFixed(2)}-.25,${BANKEN.r0.toFixed(2)}+.2,abs(p.z))*(1.-smoothstep(${BANKEN.r1.toFixed(2)}-.2,${BANKEN.r1.toFixed(2)}+.25,abs(p.z)));
              ao=1.-.62*bank;
            }else if(vK==3){
              k=hout(vec3(.205,.072,.032),u,.3);glans=.24;ruw=34.;
            }else if(vK==4){
              // Helder glas met een rechthoekige roedeverdeling.
              float s=abs(n.z)>.5?p.x:p.z;
              vec2 g=vec2(s*2.6,p.y*2.75);
              float lood=max(naad(g.x,.021),naad(g.y,.021));
              vec3 glas=mix(vec3(.009,.02,.055),grauw(vec3(1.17,1.43,1.65)),uDaglicht.x);
              glas*=mix(.67,1.2,smoothstep(1.6,4.6,p.y))*(.77+.38*texture(tRuis,g*.11).r);
              o=vec4(afwerking(mix(glas,vec3(.025,.034,.038),lood)),1.);
              return;
            }else if(vK==5){
              k=vec3(.60,.545,.44)*(.84+.3*texture(tRuis,vec2(p.x+p.z,p.y)*.8).r);
            }else if(vK==6){
              k=hout(vec3(.29,.103,.043),u,.7);glans=.3;ruw=40.;
            }else if(vK==7){
              k=vec3(.125,.14,.17);glans=1.9;ruw=36.;
              gl=vec3(.02);
            }else if(vK==8){
              k=vec3(.48,.26,.065);glans=1.7;ruw=30.;
              gl=vec3(.05,.035,.012);
            }else if(vK==9){
              o=vec4(afwerking(vec3(9.,5.4,2.2)*(.92+.08*sin(uTijd*11.+p.x*40.+p.z*70.))),1.);
              return;
            }else if(vK==10){
              k=vec3(.78,.76,.68);glans=.3;ruw=70.;
            }else if(vK==11){
              k=vec3(.022,.02,.019);glans=.1;
            }else if(vK==12){
              k=vec3(.035,.115,.065)*(.8+.4*texture(tRuis,vec2(p.z*3.,p.y*.3)).r);
              k*=1.-.6*naad(p.z*7.,.05);
              k=mix(k,vec3(.62,.61,.57),step(abs(abs(p.y-1.35)-.95),.07));
              glans=.15;
            }else if(vK==13){
              k=vec3(.024,.135,.18);glans=.12;
            }else if(vK==14){
              k=vec3(.018,.083,.05);
            }else if(vK==15){
              k=vec3(.35,.47,.54);glans=1.1;ruw=54.;
            }else{
              k=hout(vec3(.036,.033,.031),u,.7);
            }
            // strooilicht van muren, vloer en gewelf
            vec3 L=mix(vec3(.62,.55,.45),vec3(.80,.78,.76),n.y*.5+.5)*.62;
            L*=mix(.55,1.,smoothstep(3.6,6.,p.x));
            L*=mix(vec3(.26,.26,.33),vec3(1.),uDaglicht.x);
            vec3 S=vec3(0.),R=reflect(-V,n);
            for(int i=0;i<${n};i++){
              vec3 d=uRaam[i].xyz-p;
              float q=dot(d,d)+.5;
              d/=sqrt(q);
              float w=uRaam[i].w/q,a=max(-dot(d.xz,uKant[i]),0.),b=max(dot(n,d)*.75+.25,0.);
              vec3 c=grauw(vec3(1.28,1.30,1.26))*uStrooi*w*a;
              L+=c*b;
              S+=c*pow(max(dot(R,d),0.),ruw*.5);
            }
            for(int i=0;i<${nl};i++){
              vec3 d=uLamp[i]-p;
              float q=dot(d,d)+.35;
              d/=sqrt(q);
              vec3 c=vec3(1.88,1.18,.63)*(1.+uDaglicht.z*.4)/q;
              L+=c*max(dot(n,d)*.8+.2,0.);
              S+=c*pow(max(dot(R,d),0.),ruw);
            }
            // Werp de zuidramen op de vloer, banken en wanden, met de echte stand van de spelzon.
            vec3 zon=vec3(dot(uZon.xz,vec2(${a},${b})),uZon.y,dot(uZon.xz,vec2(${-b},${a})));
            vec2 raam=p.xy+zon.xy*((${MAAT.schip[2]}-p.z)/max(.02,zon.z));
            float s=raam.x-clamp(round((raam.x-6.3)/2.7),0.,2.)*2.7-6.3;
            float rand=min(.76-abs(s),min(raam.y-1.77,4.81-raam.y-.95*pow(abs(s),1.6)));
            float schijn=smoothstep(.05,.2,zon.z)*smoothstep(-.05,.05,rand)*step(p.z,${MAAT.schip[2]});
            float roeden=max(naad(raam.x*2.6,.04),naad(raam.y*2.75,.04));
            L+=EZ*(.45*schijn*(1.-.63*roeden)*max(dot(n,zon),0.));
            float fr=pow(1.-max(dot(n,V),0.),4.);
            // laag bij de grond komt minder licht, en onder banken nog minder
            if(vK==3)ao*=mix(.45,1.,smoothstep(.1,.9,p.y));
            vec3 c=k*L*ao+S*glans*(vK==7||vK==8?k:vec3(1.))*(1.+fr)*ao+gl*L;
            c+=L*glans*fr*.12;
            o=vec4(afwerking(c*.36),1.);
          }
        `,
    });
    this.g = new T.Mesh(g, m);
    this.g.frustumCulled = false;
    this.g.matrixAutoUpdate = false;
    this.g.matrix.set(a, 0, -b, DEUR.x, 0, 1, 0, 0, b, 0, a, DEUR.z, 0, 0, 0, 1);
    this.terug = this.g.matrix.clone().invert();
    this.sc = new T.Scene();
    this.sc.add(this.g);
    // de matrix staat al goed; de motor werkt matrices niet zelf bij
    this.g.matrixWorld.copy(this.g.matrix);
    this.sc.matrixWorldAutoUpdate = false;
  }
  /** vlak voor het tekenen: waar is het oog, in maten van de kerk */
  bij(p) {
    this.oog.copy(p).applyMatrix4(this.terug);
  }
}
