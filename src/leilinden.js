// Leilinden voor de boerderijen van Westbroek en Groenekan. De vorm komt uit dorpswegje.js, de plekken uit bouw/kernbouw.py.
import * as T from 'three';
import { leilinde, stof } from './dorpswegje.js';
import { Vorm } from './vorm.js';

const DICHT = 36, // tot zo ver al het blad, daarachter minder en grotere bladeren; in meters
  VER = 240,
  BREED = [2.6, 4.2], // de twee vormen: langs latten en geknot
  LAAG = 2,
  HOOG = 3.4;

export class Leilinden {
  /** lijst = [x, z, richting van het scherm, breedte, geknot] van elke boom */
  constructor(M, lijst) {
    this.M = M;
    const { mat, diep } = stof(M, true),
      zet = (g, m, waar) => {
        const o = new T.InstancedMesh(g, m, lijst.length);
        o.instanceMatrix.setUsage(T.DynamicDrawUsage);
        o.frustumCulled = o.matrixAutoUpdate = false;
        o.count = 0;
        waar.add(o);
        return o;
      };
    this.vormen = [0, 1].map((knot) => {
      const [dicht, ver] = [1, 9].map((grof) => {
        const v = new Vorm();
        leilinde(v, BREED[knot], LAAG, HOOG, knot, 3 + knot, grof);
        const g = v.klaar();
        g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
        return g;
      });
      return { dicht: zet(dicht, mat, M.sc), ver: zet(ver, mat, M.sc), schaduw: zet(ver, diep, M.sch) };
    });
    this.bomen = lijst.map(([x, z, r, breed, knot], i) => {
      // om en om de andere kant op, dan zie je niet dat ze gelijk zijn
      const s = (breed / BREED[knot]) * (i % 2 ? -1 : 1),
        c = Math.cos(r),
        d = Math.sin(r);
      return { x, z, knot, m: new T.Matrix4().set(c * s, 0, d, x, 0, 1, 0, 0, -d * s, 0, c, z, 0, 0, 0, 1) };
    });
    M.schp = null; // de vaste schaduwkaart opnieuw
    M.leven.push(this);
  }
  /** elk beeld: alleen wat dichtbij en in beeld is; de schaduw telt ook als de boom zelf achter je staat */
  bij(oog) {
    const alle = this.vormen.flatMap((v) => Object.values(v)),
      zet = (o, m) => o.setMatrixAt(o.count++, m);
    for (const o of alle) o.count = 0;
    for (const { x, z, knot, m } of this.bomen) {
      const d = Math.hypot(x - oog.x, z - oog.z),
        v = this.vormen[knot];
      if (d > VER) continue;
      zet(v.schaduw, m);
      if (this.M.blik.ziet(x, 1.8, z, 3)) zet(d < DICHT ? v.dicht : v.ver, m);
    }
    for (const o of alle) {
      o.visible = o.count > 0;
      if (o.visible) o.instanceMatrix.needsUpdate = true;
    }
  }
}
