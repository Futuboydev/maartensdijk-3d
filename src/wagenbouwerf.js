// De wagenbouw van buiten: roldeuren, ramen en een kantoortje tegen de hal die er al stond, en het terrein vol wagens. Waar de
// open deur zit weet wagenbouw.js. De indeling van de gevel en welke wagens er staan zijn verzonnen.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { grof, stofNr, Voertuig } from './voertuig.js';
import { schaduwvorm, vert } from './voerbeeld.js';
import { Vorm } from './vorm.js';
import { DEUR, MAAT, naarDorp, naarHal } from './wagenbouw.js';

const DEURTJE = 0,
  GLAS = 1,
  KADER = 2,
  BINNEN = 3,
  STAAL = 4,
  WIT = 5,
  STREEP = 6,
  PLINT = 7,
  LAMP = 8,
  VLAG = 9,
  VER = 620,
  DICHT = 46,
  NR = 19, // nummer voor de bewegingsvector, net als andere dingen die stilstaan
  ROL = [
    // dichte roldeuren: midden, halve breedte, hoogte
    [-9.6, 2.1, 4.3],
    [9.6, 2.1, 4.3],
    [17, 2.1, 4.3],
    [30, 2.5, 5.4],
  ];

/** alles tegen de gevel: x = naar binnen, dus buiten is min */
function gevel() {
  const v = new Vorm(),
    vlak = (x, a, b, y0, y1, k) =>
      v.vlak(
        [
          [x, y0, a],
          [x, y0, b],
          [x, y1, b],
          [x, y1, a],
        ],
        [-1, 0, 0],
        k,
      ),
    kader = (a, b, y0, y1, d = 0.07) => {
      for (const z of [a, b]) v.doos(-0.16, 0, y0, y1 + d, z - d, z + d, KADER);
      v.doos(-0.16, 0, y1 - d, y1 + d, a, b, KADER);
      if (y0 > 0.2) v.doos(-0.2, 0, y0 - 0.05, y0 + 0.02, a - 0.1, b + 0.1, WIT);
    };
  // de open deur
  vlak(-0.05, -MAAT.deur, MAAT.deur, 0, MAAT.deurhoog, BINNEN);
  for (const [m, h, y, open] of [[0, MAAT.deur, MAAT.deurhoog, true], ...ROL]) {
    kader(m - h, m + h, 0, y, 0.12);
    if (!open) vlak(-0.06, m - h, m + h, 0, y, DEURTJE);
    // kast van de rol, een lamp en gele palen
    v.doos(-0.42, 0, y + 0.12, y + 0.62, m - h - 0.12, m + h + 0.12, KADER);
    v.doos(-0.55, -0.4, y + 0.24, y + 0.36, m - 0.3, m + 0.3, LAMP);
    for (const s of [-1, 1]) {
      v.rol([-0.6, 0.5, m + s * (h + 0.28)], 1, 0.075, 0.5, STREEP, 12);
      v.rol([-0.6, 1.0, m + s * (h + 0.28)], 1, 0.072, 0.012, STAAL, 12);
    }
  }
  // ramen boven in de hal, op dezelfde plek als binnen
  for (const a of [-6.4, 4.2, 12.6, 20.2 - 0.2])
    if (a !== 12.6) {
      vlak(-0.06, a, a + 1.9, 2.7, 3.9, GLAS);
      kader(a, a + 1.9, 2.7, 3.9);
    }
  // het kantoor: een glazen ingang en twee rijen ramen
  for (let i = 0; i < 6; i++) {
    const a = -33.4 + i * 2.75;
    for (const [y0, y1] of [
      [0.95, 2.35],
      [3.95, 5.25],
    ]) {
      if (i === 3 && y0 < 1) continue;
      vlak(-0.06, a, a + 2, y0, y1, GLAS);
      kader(a, a + 2, y0, y1);
      v.doos(-0.12, 0, y0, y1, a + 0.97, a + 1.03, KADER);
    }
  }
  const e = -33.4 + 3 * 2.75;
  vlak(-0.06, e, e + 2, 0.05, 2.5, GLAS);
  kader(e, e + 2, 0.05, 2.5);
  v.doos(-0.14, 0, 0.05, 2.5, e + 0.96, e + 1.04, KADER);
  for (const s of [-0.1, 0.1]) v.rol([-0.2, 1.15, e + 1 + s], 1, 0.015, 0.3, STAAL, 8);
  v.doos(-1.5, 0, 2.72, 2.86, e - 0.4, e + 2.4, KADER);
  v.doos(-1.2, -0.05, 0, 0.12, e - 0.2, e + 2.2, PLINT);
  // plint, dakrand en regenpijpen
  let p = -34.4;
  for (const [a, b] of [[e, e + 2], [-MAAT.deur, MAAT.deur], ...ROL.map(([m, h]) => [m - h, m + h]), [36.4, 36.4]].sort(
    (q, w) => q[0] - w[0],
  )) {
    v.doos(-0.05, 0, 0, 0.55, p, a, PLINT);
    p = b;
  }
  v.doos(-0.12, 0.04, 6.02, 6.34, -34.4, 24.6, KADER);
  v.doos(-0.12, 0.04, 7.76, 8.1, 24.5, 36.5, KADER);
  for (const r of [-34, -17.4, -13.6, 6.9, 13.3, 22.4]) {
    v.rol([-0.13, 3.05, r], 1, 0.05, 3.0, STAAL, 10);
    for (const y of [0.9, 3, 5.2]) v.doos(-0.2, 0, y, y + 0.05, r - 0.07, r + 0.07, STAAL);
  }
  // twee vlaggenmasten bij de weg, met effen vlaggen
  for (const [k, r] of [-15.5, -12.2].entries()) {
    v.rol([-29.5, 4, r], 1, 0.05, 4, WIT, 12);
    v.rol([-29.5, 8.03, r], 1, 0.08, 0.05, STAAL, 12);
    for (let i = 0; i < 8; i++) {
      const z = (n) => 0.09 * Math.sin(n * 0.95 + k) * Math.min(1, n / 2),
        [a, b] = [i * 0.13, (i + 1) * 0.13],
        n = [z(i) - z(i + 1), 0, 0.13].map((q) => q / Math.hypot(z(i) - z(i + 1), 0.13));
      v.vlak(
        [
          [-29.44 + a, 4.6, r + z(i)],
          [-29.44 + b, 4.6, r + z(i + 1)],
          [-29.44 + b, 7.8, r + z(i + 1)],
          [-29.44 + a, 7.8, r + z(i)],
        ],
        n,
        VLAG,
      );
    }
  }
  return v.klaar();
}

const f = (q) => q.toFixed(3),
  frag =
    KOP +
    LICHT +
    VLAKTE +
    `
    in vec3 vP,vN,vL;
    flat in float vK;
    uniform vec3 uOogH;
    out vec4 o;
    /** door de open deur kijk je de hal in: een doos met lampen, en de wagen */
    vec3 kijkin(vec3 p,vec3 d){
      vec3 lo=vec3(0.,0.,${f(MAAT.links)}),hi=vec3(${f(MAAT.diep)},${f(MAAT.hoog)},${f(MAAT.rechts)});
      p.x=.01;
      vec3 t3=mix((lo-p)/d,(hi-p)/d,step(0.,d));
      float t=min(min(t3.x,t3.y),t3.z);
      vec3 q=p+d*t,c;
      if(t==t3.y)c=d.y<0.?vec3(.20,.195,.185)*(.75+.4*texture(tRuis,q.xz*.2).r):vec3(.30)+vec3(1.1)*step(abs(q.x-8.2),5.)*step(abs(abs(mod(q.z+2.9,5.2)-2.6)-2.6),.55);
      else c=mix(vec3(.24),vec3(.42,.43,.42),step(1.,q.y))*(t==t3.x?1.:.8);
      vec3 a=vec3(4.2,.55,-1.15),b=vec3(11.7,3.3,1.15),u=(a-p)/d,v=(b-p)/d,m=min(u,v),n=max(u,v);
      float in_=max(max(m.x,m.y),m.z),uit=min(min(n.x,n.y),n.z);
      if(in_<uit&&in_>0.){
        q=p+d*in_;
        if(q.x<5.9&&q.y>2.75)in_=0.;
        else {
          c=q.x<5.9?vec3(.30,.30,.29):vec3(.52);
          if(q.x<4.3&&q.y>1.55&&abs(q.z)<1.&&q.y<2.45)c=vec3(.05,.06,.07);
          if(q.x<4.3){
            // de neus: donkere bumper, grille en twee koplampen
            if(q.y<1.02)c=vec3(.05);
            else if(q.y<1.42&&abs(q.z)<.62)c=vec3(.09)*step(.35,fract(q.y*12.));
            if(q.y>1.02&&q.y<1.25&&abs(abs(q.z)-.88)<.15)c=vec3(.9,.9,.85);
            if(q.y>2.5)c*=1.15;
          }
          if(q.y<1.&&q.x>5.9)c=vec3(.03);
          c*=q.x<4.3?1.1:.7;
        }
      }
      return c*.62;
    }
    void main(){
      vec3 N=normalize(vN),V=normalize(uOog-vP),k,licht=vec3(0.);
      if(dot(N,V)<0.)N=-N;
      int s=int(vK+.5);
      float glans=0.,nacht=smoothstep(.06,-.04,uZon.y),r1=texture(tRuis,vec2(vL.z*.31,vL.y*.11)).r,r2=texture(tRuis,vL.zy*1.7).g;
      if(s==${BINNEN}){
        vec3 c=kijkin(vL,normalize(vL-uOogH));
        o=vec4(klaar(c,vP),1.);
        return;
      }
      if(s==${DEURTJE}){
        // sectiedeur: panelen van een halve meter, met een rij ruitjes
        float y=vL.y/.54,q=fract(y),fw=fwidth(y),z=vL.z;
        k=vec3(.50,.51,.50)*(.86+.18*r1);
        k*=1.-.45*smoothstep(.03+fw,.01,min(q,1.-q));
        k*=1.-.12*smoothstep(.3,.5,abs(fract(vL.y/.09)-.5))*clamp(1.3-fwidth(vL.y/.09)*2.,0.,1.);
        k*=mix(.72,1.,smoothstep(0.,.7,vL.y+r2*.3));
        float m=mod(z+.5,1.);
        if(y>3.&&y<4.&&q>.2&&q<.8&&m>.14&&m<.86){k=vec3(.02,.025,.028);glans=1.;licht=vec3(.5,.46,.38)*nacht;}
      } else if(s==${GLAS}){
        k=vec3(.018,.023,.026);glans=1.;
        // een streep licht van binnen en 's avonds een brandende lamp
        k+=vec3(.05)*smoothstep(.35,.7,texture(tRuis,vec2(vL.z*.6,vL.y*.4)).r);
        licht=vec3(.75,.66,.48)*nacht*(.5+.5*step(.45,fract(sin(floor(vL.z/2.75)*7.3+floor(vL.y/3.))*43.7)));
      } else if(s==${KADER}){k=vec3(.035,.04,.045)*(.8+.4*r1);glans=.2;}
      else if(s==${STAAL}){k=vec3(.33,.34,.35)*(.8+.35*r1);glans=.2;}
      else if(s==${STREEP})k=mix(vec3(.015),vec3(.60,.36,.01),step(.5,fract(vL.y*3.)));
      else if(s==${PLINT})k=vec3(.27,.26,.24)*(.65+.45*r1+.2*r2);
      else if(s==${LAMP}){k=vec3(.5);licht=vec3(2.6,2.3,1.7)*nacht;}
      else if(s==${VLAG}){
        // effen banen, zonder naam
        k=mix(vec3(.02,.12,.36),vec3(.62),smoothstep(.0,.02,abs(vL.y-6.2)-.35));
      } else k=vec3(.58)*(.85+.2*r1);
      vec4 l1,l2;
      plek(vP,l1,l2);
      vec3 c=k*(EZ*max(dot(N,uZon),0.)*zonlicht(vP,N)+omgevingp(N,l1,l2))*PI1+licht;
      if(glans>0.){
        vec3 R=reflect(-V,N);
        c+=glans*lin(lucht(vec3(R.x,max(R.y,.03),R.z),2.))*(.04+.8*pow(1.-max(dot(N,V),0.),5.))*smoothstep(-.05,.08,R.y);
      }
      o=vec4(klaar(c,vP),1.);
    }
  `;

/** wat er op het terrein staat: [naar binnen, naar rechts, kijkt naar buiten, opbouw, kleur]; de rijbaan voor de deur blijft vrij */
const OP = ['kast', 'laadbak', 'laadbak', 'kipper', 'kast', null, 'laadbak', 'kast', 'kipper', null],
  VERF = ['lak2', 'lak2', 'remklauw', 'lak2', 'lak', 'velg', 'lak2'];
export const WAGENS = [];
for (const [rij, l, van, tot, uit] of [
  [0, -25.6, 6.6, 22, 0],
  [1, -16.4, 6.6, 22, 1],
  [2, 29, -20, 26, 1],
  [3, 38.5, -20, 26, 0],
])
  for (let r = van, i = 0; r <= tot; r += 3.55, i++) {
    const n = i * 3 + rij * 4;
    if ((n * 7) % 11 !== 5)
      WAGENS.push([
        l + 0.35 * Math.sin(n * 2.3),
        r + 0.12 * Math.cos(n * 3.1),
        uit,
        OP[n % 10],
        VERF[(n * 5 + rij) % 7],
      ]);
  }
/** en links van de deur, voor het kantoor langs, staat er maar een rij */
for (const [i, r] of [-30, -26.4, -22.8, -19.2].entries()) WAGENS.push([-21.5, r, i % 2, OP[i * 3], VERF[i + 1]]);

/** een groep wagens als een enkel net: cel = hoe grof, in meters */
function rij(model, lijst, cel, midden) {
  const P = [],
    N = [],
    Q = [],
    U = [],
    I = [],
    [a, b] = DEUR.u,
    lak = stofNr('lak'),
    zij = (naam, s) => {
      const [ax, breed, r] = model.wielen[naam];
      return [naam + 'wiel', s * breed, r, -ax, s > 0];
    };
  for (const [l, r, uit, opbouw, kleur] of lijst) {
    const [x, z] = naarDorp(l, r),
      s = uit ? 1 : -1, // neus naar buiten of naar binnen
      delen = [['chassis'], ['cabine'], ['glas'], zij('voor', -1), zij('voor', 1), zij('achter', -1), zij('achter', 1)];
    if (opbouw) delen.push([opbouw]);
    if (opbouw === 'kipper') delen.push(['zand']);
    for (const [naam, dx = 0, dy = 0, dz = 0, om = false] of delen) {
      // wielen zijn rond en kosten het meest, dus die zijn wat grover
      const g = grof(model.delen[naam], naam.endsWith('wiel') ? cel * 1.3 : cel),
        { a_p: p, a_n: n, a_m: m, a_u: u } = g.attributes,
        nieuw = new Map(),
        q = om ? -1 : 1;
      for (const i of g.index.array) {
        if (!nieuw.has(i)) {
          nieuw.set(i, P.length / 4);
          // op het model wijst z naar achteren; in de hal is dat naar binnen als hij naar buiten kijkt
          const mx = q * p.getX(i) + dx * 4000,
            mz = q * p.getZ(i) + dz * 4000,
            nx = q * n.getX(i),
            nz = q * n.getZ(i),
            dl = s * mz,
            dr = -s * mx;
          P.push(
            (x - midden[0]) * 4000 + dl * a - dr * b,
            p.getY(i) + dy * 4000,
            (z - midden[1]) * 4000 + dl * b + dr * a,
            0,
          );
          N.push(s * (nz * a + nx * b), n.getY(i), s * (nz * b - nx * a), n.getW(i));
          let [m1, m2] = [m.getX(i), m.getY(i)];
          if (naam === 'glas') m1 = m2 = stofNr('pianolak');
          if (m1 === lak) m1 = stofNr(kleur);
          if (m2 === lak) m2 = stofNr(kleur);
          Q.push(m1, m2, 0, m.getW(i));
          if (naam === 'glas') U.push(1, 1);
          else U.push(u.getX(i), u.getY(i));
        }
        I.push(nieuw.get(i));
      }
    }
  }
  const g = new T.BufferGeometry();
  for (const [naam, w, n] of [
    ['a_p', P, 4],
    ['a_n', N, 4],
    ['a_m', Q, 4],
    ['a_u', U, 2],
  ])
    g.setAttribute(naam, new T.Float32BufferAttribute(w, n));
  g.setIndex(I);
  g.boundingSphere = new T.Sphere(new T.Vector3(), 30);
  return g;
}

export class Wagenbouwerf {
  constructor(M) {
    this.M = M;
    const [a, b] = DEUR.u,
      g = (this.g = new T.Group());
    g.matrixAutoUpdate = false;
    g.matrix.set(a, 0, -b, DEUR.x, 0, 1, 0, 0, b, 0, a, DEUR.z, 0, 0, 0, 1);
    g.matrixWorldNeedsUpdate = true;
    M.sc.add(g);
    this.terug = g.matrix.clone().invert();
    this.oog = new T.Vector3();
    const vorm = gevel(),
      o = new T.Mesh(
        vorm,
        new T.RawShaderMaterial({
          name: 'Wagenbouw',
          glslVersion: T.GLSL3,
          side: T.DoubleSide,
          uniforms: { ...M.U, uOogH: { value: this.oog } },
          vertexShader: vert,
          fragmentShader: frag,
        }),
      );
    o.frustumCulled = false;
    g.add(o);
    schaduwvorm(M, vorm, g.matrix);
    this.groepen = [];
  }
  /** de wagens erbij, als het model er is */
  zetWagens(model) {
    if (this.v) return;
    const { M } = this,
      v = (this.v = new Voertuig(M, model, NR));
    v.U.uLak.value.set(0.012, 0.06, 0.24);
    for (const keur of [
      (q) => q[0] < 0 && q[1] > 0,
      (q) => q[0] < 0 && q[1] < 0,
      (q) => q[0] > 0 && q[1] < 3,
      (q) => q[0] > 0 && q[1] >= 3,
    ]) {
      const lijst = WAGENS.filter(keur),
        som = (i) => lijst.reduce((s, q) => s + q[i], 0) / lijst.length,
        midden = naarDorp(som(0), som(1)),
        [dicht, ver] = [0.1, 0.3].map((cel) => rij(model, lijst, cel, midden)),
        o = new T.Mesh(dicht, v.mat),
        s = new T.Mesh(ver, v.diep);
      for (const q of [o, s]) q.position.set(midden[0], 0.02, midden[1]);
      M.sc.add(o);
      s.frustumCulled = false;
      M.sch?.add(s);
      M.schp = null;
      this.groepen.push({ o, dicht, ver, midden });
    }
  }
  /** voor motor.js, vlak voor het tekenen */
  bij(oog, ver = 1) {
    const d = Math.hypot(oog.x - DEUR.x, oog.z - DEUR.z, oog.y);
    this.g.visible = d < VER * Math.max(0.6, ver);
    this.dichtbij = d < VER;
    if (this.g.visible) this.oog.copy(oog).applyMatrix4(this.terug);
    for (const { o, dicht, ver: grofst, midden } of this.groepen) {
      const e = Math.hypot(oog.x - midden[0], oog.z - midden[1], oog.y);
      o.visible = e < VER * Math.max(0.6, ver);
      o.geometry = e < DICHT ? dicht : grofst;
    }
  }
  dingen() {
    return [];
  }
  /** staat hier een geparkeerde wagen, een paal of een vlaggenmast? */
  raak(x, z, h = 0) {
    if (h > 3) return null;
    const [l, r] = naarHal(x, z);
    if (l < -32 || l > 45 || Math.abs(r) > 36) return null;
    const wagen =
      this.v &&
      WAGENS.some(([a, b, uit]) => {
        const dl = (l - a) * (uit ? 1 : -1);
        return Math.abs(r - b) < 1.3 && dl > -3.4 && dl < 4.1;
      });
    const paal =
      l > -0.75 && l < -0.45 && [[0, MAAT.deur], ...ROL].some(([m, b]) => Math.abs(Math.abs(r - m) - b - 0.28) < 0.12);
    return wagen || paal || (Math.abs(l + 29.5) < 0.1 && [-15.5, -12.2].some((q) => Math.abs(r - q) < 0.1))
      ? { x, z, v: 0, vast: true }
      : null;
  }
}
