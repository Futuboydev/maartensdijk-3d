// De koeien in de wei, de kalfjes, hun iglo's en de melkkar in beeld. Wat er gebeurt staat in kudde.js en kalfjes.js.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { bij, DRAAI, HOUDER, IGLO, IGLOS, KAR } from './kalfjes.js';
import { Schaduwen } from './verkeer.js';
import { Vorm } from './vorm.js';

const VER = 320,
  VERHOK = 170,
  POOT = 0.75,
  KALF = 0.56, // zo groot is een kalfje naast een koe
  LOD = [28, 95],
  K = { WIT: 0, STAAL: 1, STRO: 2, MELK: 3, ROOD: 4, ZWART: 5 },
  f = (n) => n.toFixed(2);

/** de koe van bouw/koe.py die loopt, graast, en als kalfje een grotere kop en langere poten heeft; i_b = pas, hoeveel, nek, eigen getal */
const LIJF = `vec3 l=position*.001;
      {
        float kalf=step(i_a.w,.7),h=${f(POOT)},been=smoothstep(h,h*.3,l.y)*smoothstep(.05,.10,abs(l.z)),voor=step(0.,l.x);
        float fase=i_b.x+(l.z>0.?0.:.5)+voor*.25;
        l.x+=been*i_b.y*h*.30*sin(fase*6.2832);
        l.y+=been*i_b.y*h*.10*max(cos(fase*6.2832),0.);
        vec3 kop=vec3(.84,1.2,0.);
        l=mix(l,kop+(l-kop)*1.28,kalf*smoothstep(.66,.95,l.x)*smoothstep(.75,1.,l.y));
        // geen uier, smaller en hoger op de poten
        float uier=kalf*(1.-been)*smoothstep(-.02,-.14,l.x)*smoothstep(-.85,-.7,l.x)*smoothstep(.78,.62,l.y)*step(.3,l.y)*smoothstep(.24,.16,abs(l.z));
        l.y=mix(l.y,.76,uier*.9);
        l.y*=1.+.10*kalf;
        l.z*=1.-.16*kalf;
        float b=smoothstep(.52,1.,l.x)*smoothstep(.55,.9,l.y),a=i_b.z*b,ca=cos(a),sa=sin(a);
        vec2 s=vec2(.58,1.10),r=l.xy-s;
        l.xy=s+vec2(ca*r.x+sa*r.y,-sa*r.x+ca*r.y);
        l.z+=b*(.05*sin(uTijd*.6+i_b.w)+.012*sin(uTijd*5.+i_b.w)*step(.5,i_b.z));
        l*=i_a.w;
      }`;

function iglo() {
  const v = new Vorm(),
    { half, achter, voor, hek } = IGLO,
    n = 22,
    hoog = 1.38;
  // een tunnel met een bolle achterkant: ringen langs z, elk een hoefijzer van de grond tot de grond
  const ringen = [
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i / 7) * (Math.PI / 2);
      return [-achter + 0.6 * (1 - Math.cos(a)), Math.max(0.002, Math.sin(a) ** 0.75)];
    }),
    // ribbels in de wand
    ...[0, 0.06, 0.12, 0.45, 0.51, 0.57, 0.9, 0.96, 1.02, 1.27, 1.3].map((z, i) => [
      -achter + 0.6 + z,
      i % 3 === 1 && i < 10 ? 1.045 : 1,
    ]),
  ];
  const o = v.K.length,
    plek = (z, s, j) => {
      const a = (j / n) * Math.PI,
        c = Math.cos(a),
        q = Math.sin(a);
      // rechte zijkanten, ronde bovenkant
      return [Math.sign(c) * Math.abs(c) ** 0.62 * half * s, q ** 0.8 * hoog * (0.25 + 0.75 * s), z];
    };
  ringen.forEach(([z, s], i) => {
    for (let j = 0; j <= n; j++) {
      const p = plek(z, s, j),
        q = plek(z, s, Math.min(n, j + 1)),
        r = plek(z, s, Math.max(0, j - 1)),
        N = [q[1] - r[1], r[0] - q[0], i < 7 ? (-(7 - i) / 7) * 1.2 : 0],
        l = Math.hypot(...N) || 1;
      v.punt(
        p,
        N.map((e) => e / l),
        K.WIT,
      );
      if (i < ringen.length - 1 && j < n) {
        const b = o + i * (n + 1) + j;
        v.I.push(b, b + 1, b + n + 1, b + 1, b + n + 2, b + n + 1);
      }
    }
  });
  // de voorkant, met een ronde opening
  const z0 = voor,
    p0 = v.K.length;
  for (let j = 0; j <= n; j++) {
    const [x, y] = plek(z0, 1, j),
      a = (j / n) * Math.PI,
      c = Math.cos(a);
    v.punt([x, y, z0], [0, 0, 1], K.WIT);
    v.punt([Math.sign(c) * Math.abs(c) ** 0.5 * 0.42, Math.sin(a) ** 0.7 * 1.12, z0], [0, 0, 1], K.WIT);
    if (j < n) v.I.push(p0 + j * 2, p0 + j * 2 + 1, p0 + j * 2 + 2, p0 + j * 2 + 1, p0 + j * 2 + 3, p0 + j * 2 + 2);
  }
  // luchtrooster achterin het dak
  v.rol([0, hoog * 1.0, -0.25], 1, 0.09, 0.03, K.ZWART, 12);
  // stro in het rennetje en in de iglo
  v.doos(-half + 0.03, half - 0.03, -0.1, 0.085, -achter + 0.6, hek - 0.03, K.STRO);
  // hekje: staanders en liggers, met een gat waar het kalf zijn kop door steekt
  const buis = (x0, x1, y, za, zb) =>
    za === zb
      ? v.rol([(x0 + x1) / 2, y, za], 0, 0.014, Math.abs(x1 - x0) / 2, K.STAAL, 8)
      : v.rol([x0, y, (za + zb) / 2], 2, 0.014, Math.abs(zb - za) / 2, K.STAAL, 8);
  for (const s of [-1, 1]) {
    for (const y of [0.25, 0.48, 0.71, 0.94]) buis(s * half, s * half, y, voor, hek);
    for (const z of [voor + 0.02, (voor + hek) / 2, hek]) v.rol([s * half, 0.48, z], 1, 0.018, 0.5, K.STAAL, 8);
  }
  for (const y of [0.2, 0.4, 0.6]) buis(-half, half, y, hek, hek);
  for (const s of [-1, 1]) buis(s * 0.2, s * half, 0.94, hek, hek);
  for (const x of [-0.2, 0.2]) v.rol([x, 0.77, hek], 1, 0.014, 0.17, K.STAAL, 8);
  // houder voor de fles
  v.rol([0.2, 0.95, HOUDER + 0.12], 2, 0.012, 0.16, K.STAAL, 8);
  v.rol([0.1, 0.95, HOUDER + 0.27], 0, 0.012, 0.11, K.STAAL, 8);
  return v;
}
/** een grote fles met een speen, schuin in de houder */
function fles() {
  const v = new Vorm();
  v.rol([0, 0.14, 0], 1, 0.056, 0.14, K.MELK, 14);
  v.rol([0, -0.02, 0], 1, 0.04, 0.03, K.ROOD, 12);
  v.rol([0, -0.075, 0], 1, 0.014, 0.035, K.ROOD, 8);
  return v;
}
/** de melkkar: een tank op wielen met een slang */
function kar() {
  const v = new Vorm();
  v.rol([0, 0.74, 0], 0, 0.34, 0.55, K.STAAL, 24);
  for (const s of [-1, 1]) {
    v.rol([s * 0.57, 0.74, 0], 0, 0.3, 0.03, K.STAAL, 24);
    for (const x of [-0.42, 0.42]) v.rol([x, 0.2, s * 0.34], 2, 0.2, 0.045, K.ZWART, 18);
    v.rol([0, 0.38, s * 0.28], 0, 0.02, 0.62, K.STAAL, 8);
    for (const x of [-0.42, 0.42]) v.rol([x, 0.32, s * 0.28], 1, 0.02, 0.14, K.STAAL, 8);
    v.rol([-0.72, 0.86, s * 0.28], 1, 0.018, 0.5, K.STAAL, 8);
  }
  v.rol([-0.72, 1.34, 0], 2, 0.022, 0.3, K.ZWART, 10);
  v.rol([0.05, 1.1, 0], 1, 0.16, 0.04, K.ROOD, 18);
  v.rol([0.3, 0.52, 0.37], 1, 0.03, 0.1, K.ROOD, 10);
  return v;
}

const vert =
  KOP +
  `
    in vec3 position,a_n;
    in float a_k;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    out vec3 vP,vN,vL;
    flat out int vK;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      vP=w.xyz;
      vN=mat3(modelMatrix)*a_n;
      vL=position;
      vK=int(a_k+.5);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const frag =
  KOP +
  LICHT +
  VLAKTE +
  `
    in vec3 vP,vN,vL;
    flat in int vK;
    out vec4 o;
    // halmen: plukken stro, elk een eigen kant op, zoals in schuurbeeld.js
    float halm(vec2 p){
      float a=0.;
      for(int i=0;i<4;i++){
        float e=float(i);
        vec2 q=p*(1.5+.17*e)+vec2(e*3.71,e*1.93),c=floor(q),u=fract(q)-.5;
        float w=fract(sin((c.x*1.7+c.y*5.3+e*9.1)*91.7)*43758.5),g=w*6.283+u.x*.7,r=1.-smoothstep(.22,.52,length(u));
        u=mat2(cos(g),sin(g),-sin(g),cos(g))*u;
        a=max(a,(texture(tRuis,vec2(u.x*.22+w,u.y*2.6+w*3.)).r*.85+w*.12)*r);
      }
      return a;
    }
    void main(){
      vec3 N=normalize(vN),k;
      bool binnen=dot(N,normalize(uOog-vP))<0.;
      if(binnen)N=-N;
      vec4 r2=texture(tRuis,vP.xz*.31+vP.y*.4),r3=texture(tRuis,(vP.xz+vP.y)*1.7);
      float ao=1.;
      if(vK==${K.WIT}){
        // wit polyester met groene aanslag onderaan
        k=vec3(.74,.75,.72)*(.86+.2*r2.r);
        k=mix(k,vec3(.20,.22,.12),smoothstep(.34,.0,vL.y)*(.35+.5*r3.r));
        if(binnen)ao=.45;
      } else if(vK==${K.STAAL})k=vec3(.40,.41,.42)*(.72+.45*r3.r);
      else if(vK==${K.STRO}){
        k=mix(vec3(.20,.13,.045),vec3(.66,.49,.20),smoothstep(.38,.92,halm(vP.xz*1.9)*.7+halm(vP.zx*1.2+3.)*.35))*(.7+.5*r2.r);
        if(vL.z<${f(IGLO.voor)})ao=.4;
      } else if(vK==${K.MELK})k=vec3(.80,.78,.72);
      else if(vK==${K.ROOD})k=vec3(.48,.035,.02);
      else k=vec3(.025)*(.7+.6*r3.r);
      vec4 l1,l2;
      plek(vP,l1,l2);
      vec3 c=k*(EZ*max(dot(N,uZon),0.)*zonlicht(vP,N)*(binnen?.15:1.)+omgevingp(N,l1,l2)*ao)*PI1;
      if(vK==${K.STAAL}){
        vec3 R=reflect(normalize(vP-uOog),N);
        c+=omgevingp(R,l1,l2)*.10;
      }
      o=vec4(klaar(c,vP),1.);
    }
  `;

export class Koeienerfbeeld {
  /** kudde en kalfjes = wat er gebeurt */
  constructor(M, kudde, kalfjes) {
    Object.assign(this, { M, kudde, kalfjes });
    const mat = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: M.U,
        side: T.DoubleSide,
        vertexShader: vert,
        fragmentShader: frag,
      }),
      diep = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader:
          KOP +
          `in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;void main(){gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(position,1.)));}`,
        fragmentShader: KOP + `out vec4 o;void main(){o=vec4(1.);}`,
      }),
      zet = (g, stof, x, y, z, waar = M.sc) => {
        const m = new T.Mesh(g, stof);
        m.matrixAutoUpdate = false;
        m.matrix.makeRotationY(DRAAI).setPosition(x, y, z);
        m.matrixWorld.copy(m.matrix);
        waar.add(m);
        return m;
      },
      G = iglo().klaar(),
      W = kar().klaar(),
      F = fles().klaar();
    this.vast = [...IGLOS.map((p) => [G, p]), [W, KAR]].map(([g, p]) => {
      zet(g, diep, p.x, 0.03, p.z, M.sch);
      return zet(g, mat, p.x, 0.03, p.z);
    });
    this.flessen = IGLOS.map((p) => {
      const m = zet(F, mat, 0, 0, 0);
      const q = bij(p, -0.04, HOUDER + 0.21);
      m.matrix.makeRotationY(DRAAI).multiply(new T.Matrix4().makeRotationX(0.85)).setPosition(q.x, 0.99, q.z);
      m.matrixWorld.copy(m.matrix);
      return m;
    });
    M.schp = null; // de vaste schaduwkaart opnieuw
    // de dieren
    const { D } = M,
      koe = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader: D.mat.vertexShader
          .replace('uniform mat4 projectionMatrix', 'uniform float uTijd;uniform mat4 projectionMatrix')
          .replace('vec3 l=position*.001*i_a.w;', LIJF),
        fragmentShader: D.mat.fragmentShader,
        uniforms: D.mat.uniforms,
        side: T.DoubleSide,
      });
    this.g = new T.Group();
    M.voertuigen.add(this.g);
    this.L = {};
    for (const pose of [1, 4])
      for (let l = 0; l <= LOD.length; l++) {
        const n = kudde.koeien.length + IGLOS.length,
          ruim = () => new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage),
          q = D.stel(`koe${pose}_${l}`, n, koe, ruim(), ruim());
        if (!q) continue;
        this.g.add(q.o);
        this.L[`${pose}_${l}`] = q;
      }
    this.schaduw = new Schaduwen(M, kudde.koeien.length + IGLOS.length);
    this.g.add(this.schaduw.o);
    this.kalf = IGLOS.map((p, i) => ({
      ...bij(p, -0.04, 1.72),
      kijk: DRAAI + Math.PI,
      pose: i % 2 ? 4 : 1,
      schaal: KALF + 0.02 * (i % 3),
      v: 0,
      pas: 0,
      nek: 0,
    }));
  }
  bij(oog, f = 1) {
    const [x, z] = [170, 160],
      zien = Math.hypot(oog.x - x, oog.z - z, oog.y) < (VER + 40) * f;
    // de hokken en de kar zijn klein: van ver zie je ze niet meer
    const dicht = Math.hypot(oog.x - KAR.x, oog.z - KAR.z, oog.y) < VERHOK * f;
    for (const m of this.vast) m.visible = dicht;
    this.g.visible = zien;
    this.flessen.forEach((m, i) => (m.visible = zien && this.kalfjes.L[i].fles > 0));
    if (!zien) return;
    for (const n in this.L) this.L[n].n = 0;
    const t = this.M.tijd,
      vlek = [];
    this.kalf.forEach((k, i) => {
      const { fles, vol } = this.kalfjes.L[i];
      // drinken met stootjes, honger = de kop omhoog, vol = een snuffel in het stro
      k.nek = fles
        ? -0.14 + 0.05 * Math.sin(t * 9 + i)
        : vol
          ? 0.75 + 0.1 * Math.sin(t * 0.7 + i)
          : -0.1 + 0.12 * Math.sin(t * 1.3 + i);
      k.loop = fles ? 0.12 : 0;
      k.pas = fles ? t * 1.4 : 0;
    });
    for (const k of [...this.kudde.koeien, ...this.kalf]) {
      if (k.binnen) continue;
      const r = Math.hypot(k.x - oog.x, k.z - oog.z, oog.y);
      let l = LOD.findIndex((m) => r < m * f);
      if (l < 0) l = LOD.length;
      const q = this.L[`${k.pose}_${l}`];
      if (!q) continue;
      // het model kijkt naar +x, de rest van de wereld naar -z
      q.IA.setXYZW(q.n, k.x, k.z, k.kijk + Math.PI / 2, k.schaal);
      q.IB.setXYZW(
        q.n++,
        k.pas % 1,
        k.loop ?? Math.min(1, k.v / 0.9),
        k.schaal < 0.7 ? k.nek : k.nek * 1.18,
        (k.schaal * 971) % 6.28,
      );
      const s = k.schaal;
      vlek.push({ x: k.x, z: k.z, kijk: k.kijk, v: 0, maat: [2 * s, 0.85 * s, 1.45 * s], fiets: false });
    }
    for (const n in this.L) {
      const q = this.L[n];
      q.g.instanceCount = q.n;
      q.o.visible = q.n > 0;
      if (q.n) q.IA.needsUpdate = q.IB.needsUpdate = true;
    }
    this.schaduw.zet(vlek, oog);
  }
}
