// Een passagier van de taxi of de helikopter in beeld: wachten en zwaaien, lopen, de deur open doen, instappen, zitten en weer uitstappen. Waarheen
// en wanneer zegt taxiklus.js. Alles in de auto is gerekend vanaf de auto: x = rechts, y = omhoog, z = naar achteren.
import * as T from 'three';
import { Loper } from './medespeler.js';
import { laadModel } from './voertuig.js';

const NR = 19, // nummer voor wat snel verandert, zie beeld.js
  HEUP = 0.93,
  NEK = 0.56, // boven de heup
  LOOP = 1.45, // m/s
  JASSEN = [
    [0.03, 0.1, 0.24],
    [0.24, 0.035, 0.03],
    [0.05, 0.12, 0.06],
    [0.3, 0.25, 0.17],
    [0.05, 0.05, 0.06],
    [0.3, 0.14, 0.02],
  ],
  // hier sta je om de deur open te doen, achter de draai van de deur, en hier voor het gat
  BUITEN = [1.38, 1.62],
  GAT = [1.24, 1.12],
  // de houding tijdens het instappen: tijd, plek [x, heuphoogte, z], draai (1 = met je gezicht naar de auto), romp voorover en opzij,
  // en per been (links, rechts) bovenbeen en knie
  STAP = [
    [0, [1.24, 0.93, 1.12], 1, -0.05, 0, [0, -0.06], [0, -0.06]],
    [0.28, [1.02, 0.88, 1.1], 0.55, -0.5, 0.1, [1.15, -1.3], [0.1, -0.3]],
    [0.55, [0.7, 0.72, 1.11], 0.15, -0.72, 0.16, [1.6, -1.35], [0.75, -1.1]],
    [0.8, [0.44, 0.585, 1.13], 0, -0.35, 0.04, [1.85, -1.5], [1.75, -1.75]],
    [1, [0.36, 0.535, 1.12], 0, 0.33, 0, [1.8, -1.45], [1.78, -1.45]],
  ];
const vloei = (k) => k * k * (3 - 2 * k),
  mix = (a, b, k) => (Array.isArray(a) ? a.map((q, i) => mix(q, b[i], k)) : a + (b - a) * k),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  R = new T.Quaternion(),
  OP = new T.Vector3(0, 1, 0);

/** hetzelfde voor de helikopter: over de schaats de cabine in, voor wie rechts instapt; links is het spiegelbeeld */
export const HELISTAP = [
  [0, [1.4, 0.93, 0.55], 1, -0.05, 0, [0, -0.06], [0, -0.06]],
  [0.2, [1.27, 0.95, 0.55], 1, -0.25, 0, [1.05, -1.3], [0, -0.15]],
  [0.45, [0.98, 1.14, 0.57], 0.88, -0.78, 0, [1.55, -1.6], [0.15, -0.45]],
  [0.72, [0.55, 1.22, 0.66], 0.42, -0.82, 0, [1.7, -1.6], [1.05, -1.6]],
  [0.9, [0.32, 1.13, 0.72], 0.1, -0.3, 0, [1.7, -1.5], [1.6, -1.7]],
  [1, [0.27, 1.06, 0.73], 0, 0.27, 0, [1.7, -1.55], [1.66, -1.53]],
];
/** de houding op k (0 = ernaast, 1 = zit) */
export function houding(k, STAPPEN = STAP) {
  const i = Math.max(
      1,
      STAPPEN.findIndex((s) => s[0] >= k),
    ),
    [a, b] = [STAPPEN[i - 1], STAPPEN[i]],
    q = vloei(Math.max(0, Math.min(1, (k - a[0]) / (b[0] - a[0]))));
  return a.slice(1).map((w, j) => mix(w, b[j + 1], q));
}
/** een plek naast of in de auto, op de grond: [x, z] in de wereld */
export function naast(v, [x, z]) {
  const s = Math.sin(v.kijk),
    c = Math.cos(v.kijk);
  return [v.x + c * x + s * z, v.z - s * x + c * z];
}
export const DEURPLEK = BUITEN,
  GATPLEK = GAT;

export class Passagier {
  static async laad(M, nr) {
    await M.laadDak();
    return new Passagier(M, await laadModel(M.L, 'speler'), nr);
  }
  constructor(M, model, nr) {
    this.M = M;
    const p = (this.p = new Loper(M, model, NR, nr));
    p.U.uLak.value.set(...JASSEN[nr % JASSEN.length]);
    p.toon(false);
    M.voertuigen.add(p.g);
    this.x = this.z = this.kijk = this.tijd = 0;
    this.pad = null;
    this.tempo = LOOP;
  }
  get ziet() {
    return this.p.g.visible;
  }
  toon(a) {
    if (this.ziet !== a) this.p.toon(a);
  }
  kleed(n) {
    this.p.U.uLak.value.set(...JASSEN[n % JASSEN.length]);
  }
  zet(x, z, kijk) {
    Object.assign(this, { x, z, kijk, pad: null });
    this.p.s.kijk = kijk;
    this.p.sprong = true;
  }
  /** langs deze punten lopen, en daarna die kant op kijken */
  loop(pad, eind) {
    this.pad = pad.slice();
    this.eind = eind;
  }
  /** te voet: staan, zwaaien of lopen. Geeft of hij er is */
  staat(dt, { zwaai = 0, reik = 0 } = {}) {
    const { p, M } = this,
      { s } = p,
      hoofd = p.romp.children[1];
    let v = 0;
    hoofd.rotation.x *= 1 - Math.min(1, dt * 8);
    hoofd.position.multiplyScalar(1 - Math.min(1, dt * 8));
    this.tijd += dt;
    if (this.pad?.length) {
      const [x, z] = this.pad[0],
        d = Math.hypot(x - this.x, z - this.z),
        m = Math.min(d, this.tempo * dt);
      if (d > 0.02) {
        this.kijk = Math.atan2(this.x - x, this.z - z);
        this.x += ((x - this.x) / d) * m;
        this.z += ((z - this.z) / d) * m;
        v = this.tempo;
      }
      if (d - m < 0.03) this.pad.shift();
      if (!this.pad.length && this.eind !== undefined) this.kijk = this.eind;
    }
    s.v = v;
    s.loop = (s.loop || 0) + v * dt;
    s.kijk += Math.atan2(Math.sin(this.kijk - s.kijk), Math.cos(this.kijk - s.kijk)) * (1 - Math.exp(-dt * 8));
    s.duik = s.x = s.z = 0;
    // de armen van de vorige keer niet vasthouden: beweeg() trekt ze zelf weer recht
    p.beweeg(this.x, this.z, M.ophoging?.(this.x, this.z, 0) || 0, this.tijd, dt, {});
    if (zwaai || reik) {
      const q = p.arm[1];
      if (zwaai) {
        q.h.rotation.x = 2.75 * zwaai;
        q.h.rotation.z = 0.25 + 0.3 * Math.sin(this.tijd * 7) * zwaai;
        q.n.rotation.x = 0.5;
      } else {
        q.h.rotation.x += (1.15 - q.h.rotation.x) * reik;
        q.n.rotation.x += (0.35 - q.n.rotation.x) * reik;
      }
      p.g.updateMatrixWorld(true);
    }
    return !this.pad?.length;
  }
  /** aan boord of halverwege: k van 0 (ernaast) tot 1 (zit), reik = arm naar de deur, kant = 1 rechts of -1 links */
  inAuto(dt, v, k, reik = 0, stappen = STAP, kant = 1) {
    const { p } = this,
      [[x, y, z], om, voor, zij, ...been] = houding(k, stappen),
      bak = v.kast || v.g;
    if (kant < 0) been.reverse();
    this.tijd += dt;
    v.g.updateMatrixWorld(true);
    // zolang hij nog buiten staat, staat hij op straat en niet op de vering
    bak.matrixWorld.decompose(P, Q, new T.Vector3());
    P.set(x * kant, y - HEUP, z).applyMatrix4(bak.matrixWorld);
    R.setFromAxisAngle(OP, (om * kant * Math.PI) / 2);
    Q.multiply(R);
    const na = 1 - Math.exp(-dt * 16),
      naar = (o, as, w) => void (o[as] += (w - o[as]) * na);
    p.lijf.rotation.set(0, 0, 0);
    p.op = p.hang = p.leun = 0;
    naar(p.romp.rotation, 'x', voor + 0.012 * Math.sin(this.tijd * 1.7) * k);
    naar(p.romp.rotation, 'z', zij * kant);
    naar(p.romp.rotation, 'y', 0);
    // achterover in de bank, maar met zijn hoofd rechtop
    const hoofd = p.romp.children[1],
      a = -0.8 * p.romp.rotation.x;
    hoofd.rotation.x = a;
    hoofd.position.set(0, NEK * (1 - Math.cos(a)), -NEK * Math.sin(a));
    p.been.forEach((q, i) => {
      naar(q.h.rotation, 'x', been[i][0]);
      naar(q.h.rotation, 'z', -q.k * 0.06);
      naar(q.n.rotation, 'x', been[i][1]);
    });
    p.arm.forEach((q, i) => {
      const r = i === (kant > 0 ? 1 : 0) ? reik : 0;
      naar(q.h.rotation, 'x', mix(mix(0.15, 0.62, k), 1.1, r));
      naar(q.h.rotation, 'z', mix(-q.k * 0.1, 0.75 * kant, r));
      naar(q.n.rotation, 'x', mix(mix(0.3, 1.0, k), 0.3, r));
    });
    // een beetje rondkijken onderweg
    p.zet(P, Q);
    [this.x, this.z] = [P.x, P.z];
    this.kijk = p.s.kijk = v.kijk + (om * kant * Math.PI) / 2;
  }
}
