// De voerplek in beeld: twee sleufsilo's met kuil onder zwart plastic en autobanden, de open koeienschuur, het voer voor het
// hek en de koeien die eten. Waar alles staat weet voerplek.js, wat er gebeurt voerwerk.js.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { Schaduwen } from './verkeer.js';
import { HEK, KOEIEN, KUILEN, SILO, uit } from './voerplek.js';
import { VAKKEN } from './voerwerk.js';
import { Vorm } from './vorm.js';

export const BETON = 0,
  HOUT = 1,
  STAAL = 2,
  DAK = 3,
  PLASTIC = 4,
  BAND = 5,
  MAIS = 6,
  GRAS = 7,
  STRO = 8,
  VOER = 9,
  GLAD = 10;
const VER = 420,
  LANG = SILO.a1 - SILO.a0 - 0.5, // zo lang is een volle kuil
  PER = 4, // punten per meter voer
  DWARS = 7;

export const vert =
  KOP +
  `
    in vec3 position,a_n;
    in float a_k;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    out vec3 vP,vN,vL;
    flat out float vK;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      vP=w.xyz;
      vN=mat3(modelMatrix)*a_n;
      vL=position;
      vK=a_k;
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
export const frag =
  KOP +
  LICHT +
  VLAKTE +
  `
    in vec3 vP,vN,vL;
    flat in float vK;
    uniform float uStroom;
    out vec4 o;
    void main(){
      vec3 N=normalize(vN),V=normalize(uOog-vP),k;
      if(dot(N,V)<0.)N=-N;
      int s=int(vK+.5);
      float ver=distance(vP,uOog),glans=0.,ao=1.;
      vec2 q=abs(N.y)>.6?vP.xz:vec2(vP.x+vP.z*1.3,vP.y);
      vec4 r1=texture(tRuis,q*.13),r2=texture(tRuis,q*.9),r3=texture(tRuis,q*4.3);
      if(s==${BETON}){
        // gestorte wanden: naden, uitgelopen vocht en aanslag onderaan
        float naad=smoothstep(.02,.05,abs(fract(vL.x/2.)-.5)*2.);
        k=vec3(.33,.315,.28)*(.66+.40*r1.r+.26*r2.g)*(.86+.14*naad);
        k*=mix(.55,1.,smoothstep(0.,1.1,vP.y+r1.b*.7-.3));
      } else if(s==${HOUT})k=vec3(.17,.125,.085)*(.55+.9*texture(tRuis,vec2((vL.x+vL.z)*3.3,vL.y*.35)).r);
      else if(s==${STAAL}){k=vec3(.36,.37,.375)*(.72+.42*r2.r);glans=.25;}
      else if(s==${DAK}){
        // golfplaat, met mos aan de lage kant
        float g=sin(vL.x*41.9),f=clamp(1.-ver*.022,0.,1.);
        N=normalize(N+vec3(g*.42*f,0.,0.));
        k=vec3(.115,.130,.125)*(.70+.40*r1.r+.18*r2.g)*(1.-.10*f*(1.-g));
        k=mix(k,vec3(.075,.095,.035),smoothstep(.55,.8,r1.g*.7+r2.b*.35)*.5);
      } else if(s==${PLASTIC}){
        N=normalize(N+vec3(r1.r-.5,0.,r2.r-.5)*.55);
        k=vec3(.016)+.014*r2.g;glans=.32;
      } else if(s==${BAND})k=vec3(.012)*(.7+.6*r2.r);
      else if(s==${MAIS}||s==${GRAS}){
        // het snijvlak: laag op laag aangereden, onderaan donkerder; van boven gezien vers en ruw
        bool boven=vN.y>.6;
        vec2 u=boven?vP.xz:vP.xy+vP.zz*.71;
        float laag=boven?r1.r*.6+r2.g*.4:texture(tRuis,vec2(q.x*.11,vP.y*2.6+r1.r*.4)).r,korrel=texture(tRuis,u*7.).r;
        k=s==${MAIS}?mix(vec3(.150,.122,.056),vec3(.085,.076,.034),laag):mix(vec3(.066,.060,.030),vec3(.034,.033,.017),laag);
        if(boven)k=s==${MAIS}?mix(vec3(.150,.140,.048),vec3(.072,.082,.026),laag):mix(vec3(.080,.092,.034),vec3(.040,.052,.018),laag);
        k*=.62+.75*korrel;
        if(s==${MAIS})k=mix(k,vec3(.42,.31,.09),step(.76,texture(tRuis,u*11.).g)*.75*clamp(1.-ver*.04,0.,1.));
        if(boven)N=normalize(N+vec3(r3.r-.5,0.,r3.b-.5)*.8*clamp(1.-ver*.03,0.,1.));
        ao=boven?1.:mix(.6,1.,smoothstep(0.,.8,vP.y));
      } else if(s==${STRO})k=mix(vec3(.38,.29,.13),vec3(.17,.12,.06),r1.r*.5+r2.g*.5)*(.6+.8*texture(tRuis,vP.xz*vec2(9.,2.)).r);
      else if(s==${VOER}){
        if(uStroom>0.){
          // vallend voer: gaten die meelopen
          if(texture(tRuis,vec2(vL.z*2.3+vL.x*2.,vL.y*1.4+uStroom*1.6)).r<.44+.12*vL.y)discard;
        } else if(vL.y<.082+.03*r3.r)discard;
        k=mix(vec3(.075,.066,.030),vec3(.165,.130,.058),texture(tRuis,vP.xz*6.+vP.y*4.).r)*(.55+.9*texture(tRuis,vP.zx*13.).g);
        N=normalize(N+vec3(r3.r-.5,0.,r3.b-.5)*.9);
      } else k=vec3(.40,.385,.35)*(.72+.36*r1.r+.14*r2.g);
      vec4 l1,l2;
      plek(vP,l1,l2);
      vec3 c=k*(EZ*max(dot(N,uZon),0.)*zonlicht(vP,normalize(vN))+omgevingp(N,l1,l2)*ao)*PI1;
      c+=glans*lin(lucht(reflect(-V,N)*vec3(1.,sign(reflect(-V,N).y),1.),4.))*(.04+.6*pow(1.-max(dot(N,V),0.),5.));
      o=vec4(klaar(c,vP),1.);
    }
  `;

/** muren van de silo's, de schuur en het hek */
function gebouw() {
  const v = new Vorm(),
    { a0, a1, muur, dik } = SILO,
    [m, g] = KUILEN;
  for (const [b0, b1] of [
    [m.b0 - dik, m.b0],
    [m.b1, g.b0],
    [g.b1, g.b1 + dik],
  ]) {
    v.doos(a0, a1 + dik, 0, muur, b0, b1, BETON);
    // schuine neus vooraan
    v.doos(a0 - 0.35, a0, 0, muur * 0.55, b0, b1, BETON);
  }
  v.doos(a1, a1 + dik, 0, muur, m.b0, g.b1, BETON);
  v.doos(a0 - 1, a1, 0, 0.065, m.b0, g.b1, GLAD);
  // de schuur: palen, spanten, dak op een oor, planken achter en opzij
  const { a0: w, a1: o, b, diep } = HEK,
    [voor, achter, y0, y1] = [b - 1.5, b + diep + 0.5, 4.3, 3.05],
    hoog = (q) => y0 + ((y1 - y0) * (q - voor)) / (achter - voor);
  for (let i = 0; i <= 4; i++) {
    const a = w + ((o - w) * i) / 4;
    for (const q of [b + 0.18, b + diep / 2 + 0.6, b + diep - 0.12])
      v.doos(a - 0.1, a + 0.1, 0, hoog(q) - 0.2, q - 0.1, q + 0.1, HOUT);
    const [p, r] = [hoog(voor + 0.1), hoog(achter - 0.1)];
    v.blok(
      [a, (p + r) / 2 - 0.2, (voor + achter) / 2],
      [0.06, 0, 0],
      [0, 0.12, 0],
      [0, (r - p) / 2, (achter - voor) / 2 - 0.1],
      HOUT,
    );
  }
  for (let i = 0; i < 6; i++) {
    const q = voor + 0.3 + ((achter - voor - 0.6) * i) / 5;
    v.doos(w - 0.4, o + 0.4, hoog(q) - 0.09, hoog(q) - 0.02, q - 0.04, q + 0.04, HOUT);
  }
  const n = [0, achter - voor, y0 - y1].map((q) => q / Math.hypot(achter - voor, y0 - y1));
  for (const [y, s] of [
    [0.05, 1],
    [0, -1],
  ])
    v.vlak(
      [
        [w - 0.5, y0 + y, voor],
        [o + 0.5, y0 + y, voor],
        [o + 0.5, y1 + y, achter],
        [w - 0.5, y1 + y, achter],
      ],
      n.map((q) => q * s),
      DAK,
    );
  v.doos(w - 0.5, o + 0.5, y0 - 0.1, y0 + 0.07, voor - 0.03, voor, HOUT);
  for (const a of [w - 0.5, o + 0.47])
    v.blok(
      [a + 0.015, (y0 + y1) / 2 - 0.02, (voor + achter) / 2],
      [0.015, 0, 0],
      [0, 0.09, 0],
      [0, (y1 - y0) / 2, (achter - voor) / 2],
      HOUT,
    );
  // planken met kieren: achter en opzij, op een betonnen rand
  const z1 = b + diep;
  v.doos(w - 0.1, o + 0.1, 0, 0.6, z1 - 0.12, z1, BETON);
  for (let a = w; a < o - 0.05; a += 0.2) v.doos(a, a + 0.17, 0.6, hoog(z1) - 0.25, z1 - 0.05, z1 - 0.02, HOUT);
  for (const a of [w, o]) {
    v.doos(a - 0.08, a + 0.08, 0, 0.6, b + 0.3, z1, BETON);
    for (let q = b + 0.3; q < z1 - 0.05; q += 0.2) v.doos(a - 0.015, a + 0.015, 0.6, 2.2, q, q + 0.17, HOUT);
  }
  v.vlak(
    [
      [w, 0.08, b + 0.1],
      [o, 0.08, b + 0.1],
      [o, 0.12, z1],
      [w, 0.12, z1],
    ],
    [0, 1, 0],
    STRO,
  );
  // het voerhek: een betonnen drempel, een nekbuis en staanders tussen de koeien
  v.doos(w, o, 0, 0.42, b - 0.07, b + 0.08, BETON);
  for (const y of [0.56, 1.5]) v.rol([(w + o) / 2, y, b], 0, 0.03, (o - w) / 2, STAAL, 8);
  for (let i = 0; i <= KOEIEN; i++) {
    const a = w + 0.2 + ((o - w - 0.4) * i) / KOEIEN;
    v.rol([a, 0.96, b], 1, 0.022, 0.55, STAAL, 6);
  }
  v.doos(w - 0.4, o + 0.4, 0, 0.063, b - HEK.strook - 0.1, b - 0.07, GLAD);
  // een drinkbak aan de zijkant
  v.doos(o - 2.2, o - 0.9, 0.35, 0.75, z1 - 0.65, z1 - 0.15, STAAL);
  return v.klaar();
}
/** de kuil zelf: snijvlak vooraan, plastic erover; a = 0 is de voorkant als hij vol is */
function kuil(k) {
  const v = new Vorm(),
    { b0, b1, wat } = KUILEN[k],
    H = SILO.hoog,
    soort = wat === 'mais' ? MAIS : GRAS,
    n = 14,
    m = 9,
    top = (u) => H - 0.12 + 0.3 * (1 - (2 * u - 1) ** 2),
    P = [];
  // een ruw vlak dat iets achterover staat
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const u = i / n,
        t = j / m,
        ruw = 0.05 * Math.sin(i * 2.3 + j * 5.1 + k) + 0.04 * Math.sin(i * 7.7 - j * 3.3);
      P.push([0.06 + t * 0.34 + (j ? ruw : 0), t * top(u), b0 + (b1 - b0) * u]);
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const w = i * (m + 1) + j,
        q = [P[w], P[w + 1], P[w + m + 2], P[w + m + 1]],
        e = q[1].map((x, y) => x - q[0][y]),
        f = q[3].map((x, y) => x - q[0][y]),
        c = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]],
        l = Math.hypot(...c) * (c[0] > 0 ? -1 : 1);
      v.vlak(
        q,
        c.map((x) => x / l),
        soort,
      );
    }
  for (let i = 0; i < n; i++) {
    const [u, w] = [i / n, (i + 1) / n],
      s = -0.6 * (1 - (u + w)) * 2,
      l = Math.hypot(1, s * 0.2);
    // vooraan is het plastic een stukje teruggeslagen
    for (const [x0, x1, kleur, y] of [
      [0.38, 1.0, soort, 0],
      [0.9, LANG, PLASTIC, 0.03],
    ])
      v.vlak(
        [
          [x0, top(u) + y, b0 + (b1 - b0) * u],
          [x0, top(w) + y, b0 + (b1 - b0) * w],
          [x1, top(w) + y, b0 + (b1 - b0) * w],
          [x1, top(u) + y, b0 + (b1 - b0) * u],
        ],
        [0, 1 / l, (s * 0.2) / l],
        kleur,
      );
  }
  return v.klaar();
}
/** een autoband die plat ligt, met een vierkante doorsnede; c = midden onderaan */
export function band(v, c, n = 12) {
  for (let j = 0; j < n; j++) {
    const [h, g] = [(j / n) * 6.2832, ((j + 1) / n) * 6.2832],
      p = (w, r, y) => [c[0] + Math.cos(w) * r, c[1] + y, c[2] + Math.sin(w) * r],
      N = (w, s) => [Math.cos(w) * s, 0, Math.sin(w) * s];
    v.vlak([p(h, 0.31, 0), p(g, 0.31, 0), p(g, 0.3, 0.17), p(h, 0.3, 0.17)], N((h + g) / 2, 1), BAND);
    v.vlak([p(h, 0.3, 0.17), p(g, 0.3, 0.17), p(g, 0.19, 0.17), p(h, 0.19, 0.17)], [0, 1, 0], BAND);
    v.vlak([p(h, 0.19, 0.17), p(g, 0.19, 0.17), p(g, 0.19, 0), p(h, 0.19, 0)], N((h + g) / 2, -1), BAND);
  }
}
/** een rij autobanden dwars over de kuil */
function banden(k, rij) {
  const v = new Vorm(),
    { b0, b1 } = KUILEN[k];
  for (let i = 0; i < 5; i++) {
    const u = (i + 0.5 + 0.22 * Math.sin(rij * 3 + i * 5)) / 5,
      c = [0.25 * Math.sin(rij * 7 + i * 3), SILO.hoog - 0.06 + 0.3 * (1 - (2 * u - 1) ** 2), b0 + (b1 - b0) * u];
    band(v, c);
  }
  return v.klaar();
}

/** een groep die in de maten van de voerplek of het erf staat: x = a, z = b */
export function erfgroep(M, naarDorp = uit) {
  const g = new T.Group(),
    [ox, oz] = naarDorp(0, 0),
    [ax, az] = naarDorp(1, 0),
    [c, s] = [ax - ox, oz - az];
  g.matrixAutoUpdate = false;
  g.matrix.set(c, 0, s, ox, 0, 1, 0, 0, -s, 0, c, oz, 0, 0, 0, 1);
  g.matrixWorldNeedsUpdate = true;
  M.sc.add(g);
  return g;
}
export const materiaal = (M, naam, x) =>
  new T.RawShaderMaterial({
    name: naam,
    glslVersion: T.GLSL3,
    side: T.DoubleSide,
    uniforms: { ...M.U, uStroom: { value: 0 }, ...x },
    vertexShader: vert,
    fragmentShader: frag,
  });
/** dezelfde vorm in de schaduw van de zon */
export function schaduwvorm(M, vorm, matrix) {
  if (!M.sch) return;
  const o = new T.Mesh(
    vorm,
    new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      side: T.DoubleSide,
      uniforms: M.U,
      vertexShader:
        KOP +
        `in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;void main(){gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(position,1.)));}`,
      fragmentShader: KOP + `out vec4 o;void main(){o=vec4(1.);}`,
    }),
  );
  o.matrixAutoUpdate = false;
  o.matrix.copy(matrix);
  o.frustumCulled = false;
  M.sch.add(o);
  M.schp = null;
}

export class Voerbeeld {
  /** werk = Voerwerk, W = Mengwagen */
  constructor(M, werk, W) {
    Object.assign(this, { M, werk, W });
    this.tijd = 0;
    this.g = erfgroep(M);
    const [ox, oz] = uit(0, 0),
      [ax, az] = uit(1, 0);
    this.hoek = Math.atan2(oz - az, ax - ox) + Math.PI / 2;
    this.midden = uit(49, 17);
    this.stroomt = { value: 0 };
    const mat = (x) => materiaal(M, 'Voerplek', x),
      vast = mat(),
      erbij = (g, m = vast) => {
        const o = new T.Mesh(g, m);
        o.frustumCulled = false;
        this.g.add(o);
        return o;
      },
      huis = gebouw();
    erbij(huis);
    schaduwvorm(M, huis, this.g.matrix);
    this.kuilen = KUILEN.map((_, k) => {
      const o = erbij(kuil(k)),
        L = [];
      for (let r = 0; r < 8; r++) {
        const b = erbij(banden(k, r));
        b.position.x = SILO.a0 + 1.9 + r * 1.05;
        L.push(b);
      }
      return { o, L };
    });
    this.maakVoer(erbij, mat);
    this.maakKoeien();
  }
  maakVoer(erbij, mat) {
    const g = new T.BufferGeometry(),
      n = VAKKEN * PER,
      I = [];
    this.P = new T.BufferAttribute(new Float32Array((n + 1) * (DWARS + 1) * 3), 3).setUsage(T.DynamicDrawUsage);
    this.N = new T.BufferAttribute(new Float32Array(this.P.array.length), 3).setUsage(T.DynamicDrawUsage);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < DWARS; j++) {
        const k = i * (DWARS + 1) + j;
        I.push(k, k + 1, k + DWARS + 2, k, k + DWARS + 2, k + DWARS + 1);
      }
    g.setAttribute('position', this.P);
    g.setAttribute('a_n', this.N);
    g.setAttribute('a_k', new T.BufferAttribute(new Float32Array(this.P.count).fill(VOER), 1));
    g.setIndex(I);
    this.voer = erbij(g);
    this.voer.visible = false;
    // het voer dat van de band valt: twee vlakken kruislings
    const v = new Vorm();
    for (const [x, z] of [
      [0.24, 0],
      [0, 0.1],
      [0.2, 0.08],
      [0.2, -0.08],
    ])
      v.vlak(
        [
          [-x, 0, -z],
          [x, 0, z],
          [x, 1, z],
          [-x, 1, -z],
        ],
        [0, 0.6, 0.8],
        VOER,
      );
    this.straal = erbij(v.klaar(), mat({ uStroom: this.stroomt }));
    this.straal.visible = false;
  }
  maakKoeien() {
    const { D } = this.M,
      m = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        uniforms: D.mat.uniforms,
        // de nek buigt vanaf de schoft naar het voer, zoals in schuurbeeld.js; i_b = buiging, kauwen, -, eigen getal
        vertexShader: D.mat.vertexShader.replace(
          'vec3 l=position*.001*i_a.w;',
          `vec3 l=position*.001*i_a.w;
          {
            float b=smoothstep(.52,1.,l.x)*smoothstep(.55,.9,l.y),h=i_b.x*b,c=cos(h),t=sin(h);
            vec2 r=l.xy-vec2(.58,1.10);
            l.xy=vec2(.58,1.10)+vec2(c*r.x+t*r.y,-t*r.x+c*r.y);
            l.z+=i_b.y*b*.02;
          }`,
        ),
        fragmentShader: D.mat.fragmentShader,
      }),
      ruim = (n) => new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage);
    this.K = {};
    for (const p of [1, 4, 5])
      for (const l of [0, 1, 2]) {
        const n = p === 5 ? 4 : KOEIEN,
          q = D.stel(`koe${p}_${l}`, n, m, ruim(n), ruim(n));
        if (!q) continue;
        this.K[`${p}_${l}`] = q;
        this.M.sc.add(q.o);
      }
    this.schaduw = new Schaduwen(this.M, KOEIEN + 4, 0.13);
    this.M.sc.add(this.schaduw.o);
  }
  /** de bergjes voor het hek opnieuw, alleen als er iets veranderde */
  legVoer() {
    const { voer } = this.werk,
      som = voer.reduce((s, v) => s + v, 0);
    if (Math.abs(som - (this.som ?? -1)) < 0.5) return;
    this.som = som;
    this.voer.visible = som > 0.5;
    if (!this.voer.visible) return;
    const { P, N } = this,
      p = P.array,
      n = VAKKEN * PER,
      kg = (i) => voer[Math.max(0, Math.min(VAKKEN - 1, i))] || 0;
    for (let i = 0; i <= n; i++) {
      // tussen twee vakken loopt het in elkaar over
      const u = i / PER - 0.5,
        k = Math.floor(u),
        t = u - k,
        h = 0.5 * Math.sqrt((kg(k) * (1 - t) + kg(k + 1) * t) / 120);
      for (let j = 0; j <= DWARS; j++) {
        const w = j / DWARS,
          q = (i * (DWARS + 1) + j) * 3,
          ruw = 0.75 + 0.25 * Math.sin(i * 2.1 + j * 4.7) * Math.sin(i * 0.9 - j * 1.3);
        p[q] = HEK.a0 + i / PER;
        p[q + 1] = 0.068 + h * ruw * Math.sin(w * Math.PI) ** 0.8;
        p[q + 2] = HEK.b - 0.1 - w * HEK.strook + 0.05 * Math.sin(i * 1.7) * Math.sin(w * Math.PI);
      }
    }
    const r = DWARS + 1;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= DWARS; j++) {
        const y = (a, b) => p[(Math.max(0, Math.min(n, a)) * r + Math.max(0, Math.min(DWARS, b))) * 3 + 1],
          x = (y(i - 1, j) - y(i + 1, j)) * PER * 0.5,
          z = ((y(i, j + 1) - y(i, j - 1)) * DWARS * 0.5) / HEK.strook,
          l = Math.hypot(x, 1, z);
        N.setXYZ(i * r + j, x / l, 1 / l, z / l);
      }
    P.needsUpdate = N.needsUpdate = true;
  }
  tik(dt) {
    this.tijd += dt;
    const { werk, W, kuilen } = this;
    kuilen.forEach(({ o, L }, k) => {
      const weg = werk.weg[k];
      o.scale.x = (LANG - weg) / LANG;
      o.position.x = SILO.a0 + 0.5 + weg;
      for (const b of L) b.visible = b.position.x > o.position.x + 1.3 * o.scale.x;
    });
    this.legVoer();
    const s = W.stroom;
    this.straal.visible = !!s;
    if (s) {
      this.stroomt.value = 1 + this.tijd * 2;
      this.straal.position.set(s[0], 0.08, HEK.b - 0.62);
      this.straal.scale.y = 0.72;
    }
  }
  bij(oog, f) {
    const r = Math.hypot(oog.x - this.midden[0], oog.z - this.midden[1], oog.y);
    this.g.visible = r < VER * Math.max(0.6, f);
    for (const n in this.K) this.K[n].n = 0;
    const S = [];
    if (this.g.visible) {
      const zet = (pose, a, b, hoek, i, nek, kauw) => {
        const [x, z] = uit(a, b),
          d = Math.hypot(x - oog.x, z - oog.z, oog.y),
          q = this.K[`${pose}_${d < 24 * f ? 0 : d < 80 * f ? 1 : 2}`],
          maat = 0.95 + 0.09 * ((i * 0.618) % 1);
        if (!q) return;
        q.IA.setXYZW(q.n, x, z, this.hoek + hoek, maat);
        q.IB.setXYZW(q.n++, nek, kauw, 0, 1 + ((i * 5) % 7));
        S.push({
          x,
          z,
          kijk: this.hoek + hoek - Math.PI / 2,
          v: 0,
          maat: [2, 0.8, pose === 5 ? 0.8 : 1.4],
          fiets: false,
        });
      };
      this.werk.koeien.forEach((k, i) => {
        const e = k.eet * k.eet * (3 - 2 * k.eet),
          t = this.tijd,
          nek = 0.96 * e + 0.05 * Math.sin(t * 0.8 + i * 2) + (e > 0.9 ? 0.05 * Math.sin(t * 2.3 + i) : 0),
          kauw = Math.sin(t * 5.2 + i * 1.7) * (0.4 + 0.6 * e),
          draai = (((i * 7) % 5) - 2) * 0.035 + 0.05 * Math.sin(t * 0.37 + i * 1.9) * (1 - e);
        zet(i % 3 === 1 ? 4 : 1, k.a, HEK.b + 1.55 - 0.76 * e, draai, i, nek, kauw);
      });
      for (const [i, a, h] of [
        [20, 39.5, 1.3],
        [21, 45, -1.5],
        [22, 51.5, 1.8],
      ])
        zet(5, a, HEK.b + 5.1, h, i, 0, 0);
    }
    for (const n in this.K) {
      const q = this.K[n];
      q.g.instanceCount = q.n;
      q.o.visible = q.n > 0;
      if (q.n) q.IA.needsUpdate = q.IB.needsUpdate = true;
    }
    this.schaduw.zet(S, oog);
  }
}
