// Mensen in de slagerij: collega's in een witte jas die aan de tafel werken, en je eigen armen als je iets draagt. Het model is
// hetzelfde als dat van de spelers; slagerijbeeld.js geeft het materiaal.
import * as T from 'three';
import { stofNr, Voertuig } from './voertuig.js';

/** een stap in het model van een mens, in meters */
export const AFSTAND = 0.00025;

const A = new T.Vector3(),
  B = new T.Vector3(),
  C = new T.Vector3(),
  Q = new T.Quaternion(),
  Q2 = new T.Quaternion(),
  NEER = new T.Vector3(0, -1, 0),
  klem = (v, a, b) => Math.max(a, Math.min(b, v));

const WIT = [0.62, 0.63, 0.62],
  NET = [0.5, 0.56, 0.62],
  HANDSCHOEN = [0.05, 0.19, 0.46];

/** zo lang is de onderarm tot in de palm */
function onderarm(model) {
  const p = model.delen.onderarm.getAttribute('a_p');
  let laagst = 0;
  for (let i = 0; i < p.count; i++) laagst = Math.min(laagst, p.getY(i));
  return -laagst * AFSTAND - 0.05;
}
/** materialen per lichaamsdeel; maak(kleuren, mouw) komt uit slagerijbeeld.js */
function kleding(M, model, maak, huid) {
  const bron = new Voertuig(M, model, 0).U.uMa.value,
    kleed = (zet, mouw = 0) => {
      // alles wit: ook de laarzen en de riem; alleen huid en haarnetje houden hun kleur
      const L = bron.map((q) => q.clone().set(...WIT, 0.9));
      for (const [n, k] of Object.entries(zet)) L[stofNr(n)].set(...k, 0.9);
      return maak(L, mouw);
    };
  return {
    boven: kleed({ huid, haar: NET, jas: WIT }),
    mouw: kleed({ huid: WIT, jas: WIT }, 0.3),
    onderarm: kleed({ huid: HANDSCHOEN, jas: WIT }, 0.2),
    onder: kleed({ huid: WIT, broek: WIT, jas: WIT }),
  };
}
const mesh = (g, m, ouder) => {
  const q = new T.Mesh(g, m);
  q.frustumCulled = false;
  ouder.add(q);
  return q;
};

export class Collega {
  /** ouder = groep in maten van de hal; plek = [l, r], kijk = richting in radialen, werk(t, i) geeft waar hand i is: [vooruit, hoog, opzij] */
  constructor(M, model, maak, ouder, { plek, kijk, werk, huid = [0.52, 0.29, 0.2], hoofd = 0, maat = 1, ritme = 1 }) {
    Object.assign(this, { model, werk, ritme });
    const { boven, mouw, onderarm: arm, onder } = kleding(M, model, maak, huid),
      groep = ([x, y, z], bij) => {
        const g = new T.Group();
        g.position.set(-y, z, -x);
        bij.add(g);
        return g;
      };
    this.g = new T.Group();
    this.g.position.set(plek[0], 0, plek[1]);
    this.g.rotation.y = kijk;
    this.g.scale.setScalar(maat);
    ouder.add(this.g);
    this.romp = groep([0, 0, model.heup[2]], this.g);
    mesh(model.delen.romp, boven, this.romp);
    this.hoofd = mesh(model.delen['hoofd' + hoofd], boven, this.romp);
    for (const k of [1, -1]) {
      const h = groep([0, model.heup[1] * k, model.heup[2]], this.g),
        n = groep([0, 0, -model.dij], h);
      h.rotation.x = 0.04 * k;
      h.rotation.z = -k * 0.05;
      n.rotation.x = -0.05;
      mesh(model.delen.dij, onder, h);
      mesh(model.delen.scheen, onder, n);
    }
    this.L1 = model.boven;
    this.L2 = onderarm(model);
    this.arm = [1, -1].map((k) => {
      const h = groep([0, model.schouder[1] * k, model.schouder[2] - model.heup[2]], this.romp),
        n = groep([0, 0, -model.boven], h);
      mesh(model.delen.bovenarm, mouw, h);
      mesh(model.delen.onderarm, arm, n);
      return { k, h, n };
    });
    this.tijd = plek[0] * 3;
  }
  tik(dt, blik) {
    this.tijd += dt * this.ritme;
    const { romp, hoofd, tijd: t, L1, L2 } = this;
    romp.rotation.x = -0.16 + 0.02 * Math.sin(t * 1.3);
    romp.rotation.z = 0.02 * Math.sin(t * 0.7);
    // kijkt naar het werk, en soms even naar jou
    const [bx, bz] = blik,
      naar = Math.atan2(this.g.position.x - bx, this.g.position.z - bz) - this.g.rotation.y,
      om = Math.atan2(Math.sin(naar), Math.cos(naar)),
      ver = Math.hypot(this.g.position.x - bx, this.g.position.z - bz),
      zien = Math.abs(om) < 1.25 && ver < 5 && Math.sin(t * 0.35) > 0.35 ? 1 : 0,
      na = 1 - Math.exp(-dt * 4);
    hoofd.rotation.y += (om * zien * 0.8 - hoofd.rotation.y) * na;
    hoofd.rotation.x += ((zien ? 0.1 : -0.3) - hoofd.rotation.x) * na;
    romp.updateMatrix();
    this.terug = (this.terug || new T.Matrix4()).copy(romp.matrix).invert();
    this.arm.forEach((q, i) => {
      const [voor, hoog, opzij] = this.werk(t, i);
      // naar de schouder toe gerekend: de elleboog buigt zoveel als nodig is
      A.set(opzij, hoog, -voor).applyMatrix4(this.terug).sub(q.h.position);
      const l = klem(A.length(), 0.14, L1 + L2 - 0.004),
        buig = Math.PI - Math.acos(klem((L1 * L1 + L2 * L2 - l * l) / (2 * L1 * L2), -1, 1));
      B.set(0, -L1 - L2 * Math.cos(buig), -L2 * Math.sin(buig)).normalize();
      Q.setFromUnitVectors(B, A.normalize());
      Q.premultiply(Q2.setFromAxisAngle(A, -q.k * 0.4));
      q.h.quaternion.copy(Q);
      q.n.rotation.x = buig;
    });
  }
}

/** je eigen armen, met de handen op twee plekken */
export class Armen {
  constructor(M, model, maak, ouder) {
    const { onderarm: arm } = kleding(M, model, maak, [0.52, 0.29, 0.2]);
    this.L2 = onderarm(model);
    this.q = [0, 1].map(() => mesh(model.delen.onderarm, arm, ouder));
  }
  /** P = [[hand, elleboog], [hand, elleboog]] als Vector3 in maten van de hal, of niets */
  zet(P) {
    this.q.forEach((q, i) => {
      q.visible = !!P;
      if (!P) return;
      const [hand, elleboog] = P[i];
      C.copy(elleboog).sub(hand).normalize();
      q.position.copy(hand).addScaledVector(C, this.L2);
      q.quaternion.setFromUnitVectors(NEER, C.negate());
    });
  }
}
