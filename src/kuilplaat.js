// De sleufsilo's naast de lange stal, op de plek waar ze in het echt ook liggen: twee vakken tussen betonnen wanden, open aan beide kanten. In het ene ligt maïs, in het
// andere gras. Elke vracht valt als losse berg op de kuil; rijd je eroverheen, dan druk je hem aan en wordt de kuil hoger.
// Maten in a en b, zie erf.js. Alleen rekenen; het beeld staat in kuilbeeld.js.
import { naar, START, uit } from './erf.js';

export const PLAAT = { a0: 55, a1: 77, half: 3.5, dik: 0.3, muur: 2 };
/** b = het midden van het vak */
export const VAK = { mais: { b: -1 }, gras: { b: 6.3 } };
const HIER = 63, // op deze a valt de vracht
  RAND = 7, // zo lang is de helling aan beide kanten
  HOOGST = 1.4,
  WEN = 3.4, // vrachten; na zoveel is hij op twee derde
  RUIM = [4.5, 2.4], // zoveel mag je ernaast staan, in de lengte en opzij
  ROL = 6, // meter rijden om een hele vracht aan te drukken
  { max, min, abs, exp } = Math,
  glad = (t) => t * t * (3 - 2 * t),
  klem = (v) => max(0, min(1, v));

/** het punt waar de lading valt; kijk = de kant op die je rijdt */
export const losplek = (wat) => {
  const [x, z] = uit(HIER, VAK[wat].b);
  return { x, z, kijk: START[2] };
};
/** zo hoog ligt het voer na n vrachten, als het is aangereden */
export const dikte = (n) => HOOGST * (1 - exp(-max(0, n) / WEN));

/** staat hier een wand? */
export function wand(x, z, h = 0) {
  if (h > PLAAT.muur + 0.1) return false;
  const [a, b] = naar(x, z);
  if (a < PLAAT.a0 - 0.05 || a > PLAAT.a1 + 0.05) return false;
  const { half, dik } = PLAAT,
    [m, g] = [VAK.mais.b, VAK.gras.b];
  return (b > m - half - dik && b < m - half) || (b > m + half && b < g - half) || (b > g + half && b < g + half + dik);
}

export class Kuilplaat {
  constructor() {
    /** alles met wielen dat over de kuil kan rijden: x, z en v */
    this.wagens = () => [];
    // vrachten = alles wat er ligt, los = wat daarvan nog niet is aangereden, h = de hoogte die je nu ziet
    this.eigen = { mais: 0, gras: 0 }; // alles wat jij hier bracht, ook als de kamer meer heeft
    this.stand = { mais: { vrachten: 0, los: 0, h: 0 }, gras: { vrachten: 0, los: 0, h: 0 } };
  }
  /** op de kuilplaat of er een wagenlengte omheen */
  dichtbij(x, z) {
    const [a, b] = naar(x, z);
    return a > PLAAT.a0 - 12 && a < PLAAT.a1 + 12 && b > VAK.mais.b - 8 && b < VAK.gras.b + 8;
  }
  /** staat dit punt goed boven een vak om te lossen? */
  boven(wat, x, z) {
    const [a, b] = naar(x, z);
    return abs(a - HIER) < RUIM[0] && abs(b - VAK[wat].b) < RUIM[1];
  }
  /** er glijdt lading uit de bak */
  erbij(wat, n) {
    const s = this.stand[wat];
    s.vrachten += n;
    this.eigen[wat] += n;
    s.los = min(1, s.los + n);
  }
  /** in een kamer telt wat iedereen samen bracht */
  zet(wat, vrachten) {
    const s = this.stand[wat];
    s.vrachten = vrachten;
    s.los = min(s.los, vrachten);
  }
  /** een wiel rijdt een stukje over de kuil */
  rol(x, z, meter) {
    const [a, b] = naar(x, z);
    if (abs(a - HIER) > 3) return;
    for (const wat in VAK) {
      const s = this.stand[wat];
      if (s.los && abs(b - VAK[wat].b) < PLAAT.half) s.los = max(0, s.los - meter / ROL);
    }
  }
  /** hoogte van een kuil in de lengte, zonder de losse berg */
  op(wat, a) {
    const { a0, a1 } = PLAAT;
    return this.stand[wat].h * glad(klem((a - a0 - 0.4) / RAND)) * glad(klem((a1 - 0.4 - a) / RAND));
  }
  /** zoveel hoger is de grond hier */
  hoogte(x, z) {
    const [a, b] = naar(x, z);
    if (a < PLAAT.a0 || a > PLAAT.a1) return 0;
    for (const wat in VAK) {
      const d = b - VAK[wat].b,
        s = this.stand[wat];
      if (abs(d) > PLAAT.half) continue;
      const berg = s.los ? 0.5 * Math.cbrt(s.los) * exp(-((a - HIER) ** 2 + d * d) / 4) : 0;
      return this.op(wat, a) + berg;
    }
    return 0;
  }
  tik(dt) {
    for (const w of this.wagens()) if (abs(w.v) > 0.1) this.rol(w.x, w.z, abs(w.v) * dt);
    for (const s of Object.values(this.stand)) {
      const doel = dikte(s.vrachten - s.los);
      s.h += (doel - s.h) * min(1, dt * 1.5);
      if (abs(doel - s.h) < 1e-4) s.h = doel;
    }
  }
}
