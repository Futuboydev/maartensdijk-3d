// De kuilplaat in beeld: betonnen wanden, een stapel autobanden en de twee kuilen die groeien. Waar en hoe hoog weet kuilplaat.js.
import * as T from 'three';
import { uit } from './erf.js';
import { PLAAT, VAK } from './kuilplaat.js';
import { band, BETON, erfgroep, GRAS, MAIS, materiaal, schaduwvorm } from './voerbeeld.js';
import { Vorm } from './vorm.js';

const LANGS = 66, // punten in de lengte en opzij
  DWARS = 14,
  VER = 420;

function wanden() {
  const v = new Vorm(),
    { a0, a1, half, dik, muur } = PLAAT,
    [m, g] = [VAK.mais.b, VAK.gras.b],
    n = 11; // losse elementen van twee meter, met een voeg ertussen
  for (const [b0, b1] of [
    [m - half - dik, m - half],
    [m + half, g - half],
    [g + half, g + half + dik],
  ]) {
    for (let i = 0; i < n; i++) {
      const s = (a1 - a0) / n;
      v.doos(a0 + i * s + 0.012, a0 + (i + 1) * s - 0.012, 0, muur + 0.012 * Math.sin(i * 5 + b0), b0, b1, BETON);
    }
    // aan beide koppen loopt de wand af
    for (const [x0, x1] of [
      [a0 - 0.4, a0],
      [a1, a1 + 0.4],
    ])
      v.doos(x0, x1, 0, muur * 0.5, b0, b1, BETON);
  }
  // de banden voor op het plastic liggen klaar in een stapel naast de wand
  for (const [a, b, hoog] of [
    [-41.8, 12.6, 6],
    [-41.1, 12.5, 5],
    [-40.4, 12.65, 6],
    [-39.7, 12.5, 3],
    [-41.45, 11.95, 4],
    [-40.7, 11.9, 2],
  ])
    for (let k = 0; k < hoog; k++)
      band(v, [a + 0.05 * Math.sin(k * 3 + a), k * 0.172, b + 0.05 * Math.cos(k * 5 + a)], 10);
  return v.klaar();
}

export class Kuilbeeld {
  constructor(M, plaat) {
    this.plaat = plaat;
    this.g = erfgroep(M);
    this.midden = uit((PLAAT.a0 + PLAAT.a1) / 2, 21);
    const mat = materiaal(M, 'Kuilplaat'),
      zet = (g) => {
        const o = new T.Mesh(g, mat);
        o.frustumCulled = false;
        this.g.add(o);
        return o;
      },
      vorm = wanden();
    zet(vorm);
    schaduwvorm(M, vorm, this.g.matrix);
    this.kuilen = Object.keys(VAK).map((wat) => {
      const g = new T.BufferGeometry(),
        n = (LANGS + 1) * (DWARS + 1),
        I = [];
      for (let i = 0; i < LANGS; i++)
        for (let j = 0; j < DWARS; j++) {
          const k = i * (DWARS + 1) + j;
          I.push(k, k + 1, k + DWARS + 2, k, k + DWARS + 2, k + DWARS + 1);
        }
      for (const naam of ['position', 'a_n'])
        g.setAttribute(naam, new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('a_k', new T.BufferAttribute(new Float32Array(n).fill(wat === 'mais' ? MAIS : GRAS), 1));
      g.setIndex(I);
      const o = zet(g);
      o.visible = false;
      return { wat, o, h: -1 };
    });
  }
  /** de bovenkant opnieuw: ruw voer met twee sporen van de banden erin */
  leg(k) {
    const { position: P, a_n: N } = k.o.geometry.attributes,
      { h } = this.plaat.stand[k.wat],
      { a0, a1, half } = PLAAT,
      { b } = VAK[k.wat],
      sa = (a1 - a0) / LANGS,
      sb = (2 * half) / DWARS,
      y = (a, d) => {
        const op = this.plaat.op(k.wat, a),
          spoor = Math.exp(-(((Math.abs(d) - 0.95) / 0.32) ** 2)),
          ruw = Math.sin(a * 3.1 + d * 2.3) * Math.sin(a * 1.3 - d * 4.1) + 0.6 * Math.sin(a * 7.7 + d * 6.1);
        // tegen de wanden blijft het iets hoger liggen; aan de uiteinden zakt het onder het beton weg
        return (
          op +
          0.05 +
          Math.min(1, op * 4) * (0.035 * ruw - 0.05 * spoor + 0.1 * (d / half) ** 4) -
          (op < 0.02 ? 0.06 : 0)
        );
      };
    k.h = h;
    k.o.visible = h > 0.015;
    if (!k.o.visible) return;
    for (let i = 0; i <= LANGS; i++)
      for (let j = 0; j <= DWARS; j++) {
        const a = a0 + i * sa,
          d = -half + j * sb,
          n = i * (DWARS + 1) + j,
          x = (y(a - 0.15, d) - y(a + 0.15, d)) / 0.3,
          z = (y(a, d - 0.15) - y(a, d + 0.15)) / 0.3,
          l = Math.hypot(x, 1, z);
        P.setXYZ(n, a, y(a, d), b + d);
        N.setXYZ(n, x / l, 1 / l, z / l);
      }
    P.needsUpdate = N.needsUpdate = true;
  }
  tik() {
    for (const k of this.kuilen) if (Math.abs(this.plaat.stand[k.wat].h - k.h) > 0.004) this.leg(k);
  }
  bij(oog, f) {
    this.g.visible = Math.hypot(oog.x - this.midden[0], oog.z - this.midden[1], oog.y) < VER * Math.max(0.6, f);
  }
}
