// De bovenleiding op de lijn over Bilthoven: stalen palen naast de sporen, met een balk eroverheen. Bij het station liggen
// de sporen te ver uit elkaar voor een balk, daar heeft elk spoor zijn eigen paal met een arm.
import * as T from 'three';
import { DRAAD, draden, KABEL, RAIL } from './bovenleiding.js';
import { inStukken } from './inbeeld.js';
import { vastMat } from './perron.js';
import { Vorm } from './vorm.js';

const AF = 58, // meter tussen twee palen
  UIT = 2.95, // paal, meters uit het hart van het buitenste spoor
  BALK = 8.95 + RAIL,
  BREED = 21, // breder dan dit is er geen balk
  DICHTBIJ = 1400;

export class Spoorpalen {
  /** lijnen = [naar het westen, naar het oosten], los = sporen zonder trein, station = meters langs lijnen[1] */
  constructor(M, lijnen, los, wegen, station) {
    this.M = M;
    this.g = new T.Group();
    this.palen = [];
    const [a, b] = lijnen,
      onder = (x, z) => (M.dek?.bij(x, z) || []).filter((p) => p.y > 5),
      hangt = [...lijnen, ...los].map(() => []),
      V = new Vorm();
    for (let s = 12; s < b.lang - 8; s += AF) {
      const u = b.op(s, 0, {});
      if (onder(u.x, u.z).some((q) => q.d < q.b + 7)) continue;
      // niet midden op een weg
      if (wegen.some(([x, z]) => Math.hypot(x - u.x, z - u.z) < 14)) continue;
      const S = [a, b, ...los].map((l, i) => {
        const [t, , e] = l.bij(u.x, u.z);
        if (e > (i ? 14 : 18) || t < 3 || t > l.lang - 3) return null;
        const p = l.op(t, 0, {});
        // naar rechts van het oostelijke spoor
        return { i, t, o: (p.x - u.x) * -u.dz + (p.z - u.z) * u.dx };
      });
      this.portaal(V, u, S.filter(Boolean));
      for (const q of S) if (q) hangt[q.i].push(q.t);
    }
    for (const H of hangt) H.sort((p, q) => p - q);
    const mat = vastMat(M);
    for (const g of inStukken(V.klaar(), 400, 1)) this.g.add(new T.Mesh(g, mat));
    const alle = [...lijnen, ...los];
    this.g.add(
      ...draden(M, alle, hangt, onder, (s, i) => {
        const u = alle[i].op(s, 0, {});
        return Math.abs(b.bij(u.x, u.z)[0] - station) < 900;
      }),
    );
  }
  /** u = plek op het oostelijke spoor, S = de sporen met o = meters naar rechts daarvan */
  portaal(V, u, S) {
    const staaf = (o0, y0, o1, y1, dik, k) => {
        const l = Math.hypot(o1 - o0, y1 - y0) / 2,
          c = (o1 - o0) / 2,
          h = (y1 - y0) / 2,
          m = (o0 + o1) / 2,
          dwars = (q, y) => [-u.dz * q, y, u.dx * q];
        V.blok(
          [u.x - u.dz * m, (y0 + y1) / 2, u.z + u.dx * m],
          dwars(c, h),
          [u.dx * dik, 0, u.dz * dik],
          dwars((-h / l) * dik, (c / l) * dik),
          k,
        );
      },
      O = S.map((q) => q.o),
      l = Math.min(...O) - UIT,
      r = Math.max(...O) + UIT,
      balk = r - l < BREED;
    for (const o of [l, r]) {
      staaf(o, 0, o, BALK + 0.12, 0.12, 0);
      staaf(o, 0, o, 0.45, 0.34, 9);
      this.palen.push([u.x - u.dz * o, u.z + u.dx * o]);
    }
    if (balk) {
      staaf(l, BALK, r, BALK, 0.11, 0);
      staaf(l, BALK - 0.55, r, BALK - 0.55, 0.05, 0);
      const n = Math.round((r - l) / 1.6);
      for (let i = 0; i < n; i++) {
        const x = l + ((r - l) * i) / n,
          y = l + ((r - l) * (i + 1)) / n;
        staaf(x, i % 2 ? BALK : BALK - 0.55, y, i % 2 ? BALK - 0.55 : BALK, 0.025, 0);
      }
    }
    for (const { o } of S) {
      // de arm komt van de dichtstbijzijnde paal
      const k = o - l < r - o ? -1 : 1,
        p = balk ? o + k * 1.5 : k < 0 ? l : r;
      if (balk) {
        staaf(p, BALK - 0.55, p, DRAAD + 0.35, 0.04, 0);
        staaf(o, BALK - 0.55, o, KABEL, 0.03, 1);
      } else staaf(p, BALK - 0.9, o, KABEL, 0.035, 0);
      staaf(p, DRAAD + 0.45, p - k * 0.45, DRAAD + 0.42, 0.06, 1);
      staaf(p, DRAAD + 0.45, o, DRAAD + 0.03, 0.02, 0);
    }
  }
  bij(oog) {
    for (const o of this.g.children) {
      const b = o.geometry.boundingSphere;
      if (b) o.visible = Math.hypot(b.center.x - oog.x, b.center.z - oog.z) < DICHTBIJ + b.radius;
    }
  }
  /** sta je tegen een paal aan? */
  raak(x, z) {
    return this.palen.some(([a, b]) => Math.abs(x - a) < 0.36 && Math.abs(z - b) < 0.36) ? this : null;
  }
}
