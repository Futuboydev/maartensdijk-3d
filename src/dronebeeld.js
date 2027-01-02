// De drones, de raketten, het kanon onder de romp en de lichtsporen in beeld. De rook en brokstukken gaan via de flares van de F-35.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';

const vert =
    KOP +
    `
      in vec3 position,a_n,c_kleur;in float a_k;in mat4 instanceMatrix;
      uniform mat4 viewMatrix,projectionMatrix;
      out vec3 vP,vN,vK;out float vG;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        vP=p.xyz;vN=mat3(instanceMatrix)*a_n;vK=c_kleur;vG=a_k;
        gl_Position=projectionMatrix*(viewMatrix*p);
      }
    `,
  // a_k = hoeveel licht hij zelf geeft
  frag =
    KOP +
    LICHT +
    `
      in vec3 vP,vN,vK;in float vG;
      out vec4 o;
      void main(){
        vec3 n=normalize(gl_FrontFacing?vN:-vN);
        vec3 c=vK*(EZ*max(dot(n,uZon),0.)+omgeving(n))*PI1;
        vec3 k=mix(horizon(afwerking(c),vP),vK,vG);
        // nummer 19: verandert snel
        o=vec4(k,1.-19./255.);
      }
    `;

/** verzamelt driehoeken; kleur en gloed per deel */
class Vorm {
  P = [];
  N = [];
  K = [];
  G = [];
  vlak(p, kleur, gloed = 0) {
    const [a, b, c] = p,
      u = b.map((v, i) => v - a[i]),
      w = c.map((v, i) => v - a[i]),
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      l = Math.hypot(...n) || 1;
    for (let i = 1; i < p.length - 1; i++)
      for (const q of [p[0], p[i], p[i + 1]]) {
        this.P.push(...q);
        this.N.push(...n.map((v) => v / l));
        this.K.push(...kleur);
        this.G.push(gloed);
      }
  }
  /** ronde buis langs z: [[z, straal], ...] van voor naar achter */
  buis(ringen, kleur, { x = 0, y = 0, n = 10, plat = 1, gloed = 0 } = {}) {
    for (let i = 1; i < ringen.length; i++)
      for (let k = 0; k < n; k++) {
        const pt = ([z, r], j) => {
          const a = (j / n) * 2 * Math.PI;
          return [x + Math.cos(a) * r, y + Math.sin(a) * r * plat, z];
        };
        const [a, b] = [ringen[i - 1], ringen[i]];
        this.vlak(
          a[1] ? [pt(a, k), pt(b, k), pt(b, k + 1), pt(a, k + 1)].reverse() : [pt(a, k), pt(b, k + 1), pt(b, k)],
          kleur,
          gloed,
        );
      }
  }
  /** vier vinnen in een kruis */
  vinnen(z0, z1, r, uit, kleur, schuin = 0.12) {
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2,
        p = (s, z) => [Math.cos(a) * s, Math.sin(a) * s, z];
      this.vlak([p(r, z0), p(uit, z0 + schuin), p(uit, z1), p(r, z1)], kleur);
    }
  }
  klaar() {
    const g = new T.BufferGeometry(),
      zet = (naam, l, n) => g.setAttribute(naam, new T.Float32BufferAttribute(l, n));
    zet('position', this.P, 3);
    zet('a_n', this.N, 3);
    zet('c_kleur', this.K, 3);
    zet('a_k', this.G, 1);
    return g;
  }
}
const WIT = [0.62, 0.63, 0.62],
  STAAL = [0.2, 0.21, 0.22],
  DONKER = [0.03, 0.032, 0.038],
  ROMP = [0.05, 0.053, 0.06];
/** een zelfbedachte drone: een dikke pijlvleugel met een oog, twee schuine staarten en een rood licht. Neus naar -z */
function drone() {
  const V = new Vorm();
  for (const k of [1, -1]) {
    const p = (x, y, z) => [x * k, y, z],
      f = (l) => (k > 0 ? l : l.reverse()),
      neus = p(0, 0.05, -2.7),
      tip = p(3.5, 0.12, 1.5),
      tipA = p(3.5, 0.12, 2.1),
      rug = p(0, 0.62, -0.3),
      staart = p(0, 0.28, 2.1),
      buik = p(0, -0.42, -0.2),
      onder = p(0, -0.15, 2.1);
    V.vlak(f([neus, rug, tip]), ROMP);
    V.vlak(f([rug, staart, tipA, tip]), ROMP);
    V.vlak(f([neus, tip, buik]), DONKER);
    V.vlak(f([buik, tip, tipA, onder]), DONKER);
    V.vlak([p(1.1, 0.3, 1), p(1.6, 1.35, 1.9), p(1.6, 1.35, 2.35), p(1.1, 0.2, 2.1)], ROMP);
    // een oranje baan over de vleugel, zodat je hem ook tegen de lucht herkent
    V.vlak(f([p(2.3, 0.33, 0.6), p(2.2, 0.36, 1.95), p(2.75, 0.27, 2), p(2.8, 0.25, 1)]), [1, 0.3, 0.04], 0.75);
  }
  V.buis(
    [
      [2, 0.34],
      [2.5, 0.26],
    ],
    STAAL,
  );
  V.buis(
    [
      [2.42, 0],
      [2.44, 0.34],
    ],
    [1, 0.5, 0.18],
    { gloed: 1 },
  );
  // het oog onder de neus
  V.buis(
    [
      [-2.15, 0],
      [-2.05, 0.17],
      [-1.8, 0.24],
      [-1.5, 0.12],
    ],
    [1, 0.08, 0.04],
    { y: -0.26, gloed: 0.9 },
  );
  return V.klaar();
}
/** AIM-120: 3,65 m lang, 18 cm dik, vier vinnen halverwege en vier achteraan */
function amraam() {
  const V = new Vorm();
  V.buis(
    [
      [-1.83, 0],
      [-1.6, 0.05],
      [-1.35, 0.085],
      [-1.25, 0.09],
    ],
    WIT,
  );
  V.buis(
    [
      [-1.25, 0.09],
      [1.82, 0.09],
    ],
    [0.42, 0.43, 0.43],
  );
  V.vinnen(0.05, 0.42, 0.09, 0.26, STAAL, 0.3);
  V.vinnen(1.45, 1.8, 0.09, 0.3, STAAL, 0.2);
  V.buis(
    [
      [1.82, 0],
      [1.821, 0.08],
    ],
    DONKER,
  );
  return V.klaar();
}
/** AIM-9X: 3 m lang, 13 cm dik, een glazen neus en kleine vinnen */
function sidewinder() {
  const V = new Vorm();
  V.buis(
    [
      [-1.51, 0],
      [-1.49, 0.04],
      [-1.44, 0.058],
    ],
    [0.02, 0.025, 0.035],
  );
  V.buis(
    [
      [-1.44, 0.058],
      [-1.2, 0.064],
      [1.51, 0.064],
    ],
    WIT,
  );
  V.vinnen(-0.95, -0.72, 0.064, 0.15, STAAL, 0.14);
  V.vinnen(1.15, 1.48, 0.064, 0.22, STAAL, 0.12);
  return V.klaar();
}
/** het kanon in een kuip onder de romp, met vier lopen */
function kanon() {
  const V = new Vorm();
  V.buis(
    [
      [-1.7, 0.1],
      [-1.2, 0.27],
      [0.7, 0.3],
      [2, 0],
    ],
    [0.12, 0.13, 0.14],
    { plat: 0.8, n: 14 },
  );
  for (const [x, y] of [
    [0.05, 0],
    [-0.05, 0],
    [0, 0.05],
    [0, -0.05],
  ])
    V.buis(
      [
        [-2.1, 0.022],
        [-1.6, 0.022],
      ],
      STAAL,
      { x, y, n: 6 },
    );
  return V.klaar();
}
function lichtspoor() {
  const V = new Vorm();
  V.buis(
    [
      [-0.5, 0],
      [-0.4, 0.5],
      [0.5, 0],
    ],
    [1, 0.72, 0.25],
    { n: 5, gloed: 1 },
  );
  return V.klaar();
}
/** een zwarte plek op de grond */
function schroeiplek() {
  const V = new Vorm(),
    n = 14;
  V.vlak(
    [...Array(n)].map((_, i) => {
      const a = (-i / n) * 2 * Math.PI,
        r = 1 + 0.18 * Math.sin(i * 5.3);
      return [Math.cos(a) * r, 0, Math.sin(a) * r];
    }),
    [0.02, 0.018, 0.015],
  );
  return V.klaar();
}
const MEEST = 8, // zwarte plekken tegelijk
  LANG = 90, // en zo lang zie je ze, in seconden
  ROOKT = 12;
const MAAT = 1.6; // de drone is elf meter breed, dan zie je hem ook van een afstand
// waar alles hangt aan het toestel: rechts, omhoog, achteruit
const HAKEN = {
  amraam: [
    [2.5, 1.42, 1.1],
    [-2.5, 1.42, 1.1],
    [3.35, 1.5, 1.5],
    [-3.35, 1.5, 1.5],
  ],
  sidewinder: [
    [4.35, 1.62, 1.9],
    [-4.35, 1.62, 1.9],
  ],
  kanon: [[0, 0.78, 0.2]],
};

export class Dronebeeld {
  /** W = de drones uit drones.js */
  constructor(M, W) {
    this.W = W;
    this.g = new T.Group();
    const stof = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: M.U,
        side: T.DoubleSide,
      }),
      veel = (vorm, n) => {
        const m = new T.InstancedMesh(vorm, stof, n);
        m.instanceMatrix.setUsage(T.DynamicDrawUsage);
        m.frustumCulled = false;
        m.count = 0;
        this.g.add(m);
        return m;
      };
    this.m = {
      drone: veel(drone(), 8),
      amraam: veel(amraam(), 8),
      sidewinder: veel(sidewinder(), 4),
      kanon: veel(kanon(), 1),
      kogel: veel(lichtspoor(), 48),
      plek: veel(schroeiplek(), MEEST),
    };
    M.voertuigen.add(this.g);
    this.M4 = new T.Matrix4();
    this.q = new T.Quaternion();
    this.e = new T.Euler(0, 0, 0, 'YXZ');
    [this.p, this.s, this.r] = [new T.Vector3(), new T.Vector3(1, 1, 1), new T.Vector3()];
    this.voor = new T.Vector3(0, 0, -1);
    this.plekken = [];
  }
  /** is er nog iets te zien zonder toestel */
  get bezig() {
    return this.plekken.length > 0;
  }
  /** een inslag op de grond: rook, en op kale grond een zwarte plek */
  raakt({ x, y, z, los }, kaal, v) {
    if (los) this.stof({ x, y, z }, v, 8);
    else this.knal({ x, y: y + 1, z, vx: 0, vz: 0 }, v);
    this.plekken.push({ x, y, z, s: los ? 1.2 : 3.4, t: 0, kaal });
    if (this.plekken.length > MEEST) this.plekken.shift();
  }
  /** opspattende aarde */
  stof({ x, y, z }, v, n = 1) {
    for (let i = 0; i < n; i++)
      v?.sporen.puf(x, y + 0.4, z, {
        ...{ vx: (Math.random() - 0.5) * 6, vy: 3 + Math.random() * 4, vz: (Math.random() - 0.5) * 6 },
        ...{ duur: 0.8, van: 0.5, tot: 2.6, dek: 0.5, stof: 1 },
      });
  }
  /** v = de F-35 als jij erin vliegt, anders niets; rook = het toestel waar de rooksporen aan hangen */
  tik(dt, v, rook = v) {
    const { W, m, M4, q, e, p, s, r } = this,
      zet = (wat) => {
        const k = m[wat];
        if (k.count < k.instanceMatrix.count) k.setMatrixAt(k.count++, M4);
      };
    for (const k of Object.values(m)) k.count = 0;
    s.set(MAAT, MAAT, MAAT);
    for (const d of W.drones)
      M4.compose(p.set(d.x, d.y, d.z), q.setFromEuler(e.set(d.neig, d.kijk, d.rol)), s) && zet('drone');
    s.set(1, 1, 1);
    for (const w of W.raketten) {
      q.setFromUnitVectors(this.voor, r.set(w.vx, w.vy, w.vz).normalize());
      M4.compose(p.set(w.x, w.y, w.z), q, s);
      zet(w.soort);
      if (rook && !w.los && w.t > 0.35)
        for (let i = 0; i < 2; i++) {
          const k = i / 2;
          rook.sporen.puf(w.x - w.vx * dt * k - r.x * 2, w.y - w.vy * dt * k - r.y * 2, w.z - w.vz * dt * k - r.z * 2, {
            ...{ vy: 0.3, duur: 1.6, van: 0.3, tot: 1.7, dek: 0.45, gloed: 1 },
          });
        }
    }
    for (const k of W.kogels) {
      q.setFromUnitVectors(this.voor, r.set(k.vx, k.vy, k.vz).normalize());
      M4.compose(p.set(k.x, k.y, k.z), q, k.puls ? s.set(1.3, 1.3, 2.4) : s.set(0.16, 0.16, 9));
      zet('kogel');
    }
    for (const k of this.plekken) {
      k.t += dt;
      // aan het eind trekt hij weg
      const g = k.s * Math.min(1, (LANG - k.t) / 8);
      if (k.kaal) {
        M4.compose(p.set(k.x, k.y + 0.08, k.z), q.identity(), s.set(g, 1, g));
        zet('plek');
      }
      if (k.t < ROOKT && dt && Math.random() < dt * 5)
        rook?.sporen.puf(k.x, k.y + 0.5, k.z, { vy: 3, duur: 2.6, van: 0.8, tot: 4, dek: 0.35, stof: 0.3 });
    }
    this.plekken = this.plekken.filter((k) => k.t < LANG);
    s.set(1, 1, 1);
    if (v)
      for (const [wat, haken] of Object.entries(HAKEN))
        haken.forEach((h, i) => {
          if (wat !== 'kanon' && i >= W.over[wat]) return;
          M4.compose(v.plek(p, ...h), v.g.quaternion, s);
          zet(wat);
        });
    for (const k of Object.values(m)) {
      k.visible = k.count > 0;
      k.instanceMatrix.needsUpdate = true;
    }
  }
  /** een drone spat uit elkaar: een vuurbal, zwarte rook en brandende stukken die in de lucht opbranden */
  knal(d, v) {
    if (!v) return;
    const { sporen } = v,
      los = (n) => (Math.random() - 0.5) * n;
    for (let i = 0; i < 26; i++)
      sporen.puf(d.x + los(4), d.y + los(4), d.z + los(4), {
        ...{ vx: d.vx * 0.4 + los(26), vy: los(20) + 4, vz: d.vz * 0.4 + los(26) },
        ...{ duur: 1.2 + Math.random() * 1.4, van: 1.6, tot: 8, dek: 0.7, gloed: 5, stof: 0.5 },
      });
    for (let i = 0; i < 7; i++)
      sporen.schiet(this.p.set(d.x, d.y, d.z), this.r.set(d.vx + los(60), d.vy + los(50) + 12, d.vz + los(60)));
  }
  vonk(d, v) {
    v?.sporen.puf(d.x, d.y, d.z, { vy: 1, duur: 0.7, van: 0.6, tot: 2.4, dek: 0.5, gloed: 4, stof: 0.3 });
  }
}
