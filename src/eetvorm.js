// Het eethuis als vormen: tafels en stoelen, de werkbank met bakken beleg, de steenoven en de pizza zelf.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { muur, vloer } from './bakkervorm.js';
import { BAK, MEUBELS, TAFELS, ZAAL } from './eethuis.js';
import { STOEL } from './eetzaal.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  HOUT: 3,
  DONKER: 4, // donker hout
  STAAL: 5,
  ZWART: 6,
  RAAM: 7,
  LAMP: 8,
  BORD: 9,
  LIJST: 10,
  STEEN: 11, // bakstenen van de oven
  ROET: 12,
  VUUR: 13,
  MARMER: 14,
  WIT: 15,
  ROOD: 16,
  GROEN: 17,
  BLIK: 18,
  POT: 19,
  KLEED: 20,
  GLOED: 21,
  KAARS: 22,
  ZAK: 23,
  PIZZA: 24,
  SAUS: 25,
  KAAS: 26,
  BAK: 30, // en de vijf erna: beleg in de bakken en op de pizza
};
const { diep: D, links: L, rechts: R, hoog: Y } = ZAAL,
  toeval = (i, q = 0) => {
    const s = Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
/** het glas in de voorgevel: van en tot in hoogte staan op 0, 1 en 3 zoals bij de andere winkels */
export const PUI = [0.5, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [1.5, 1.75, 1.7],
  [1.5, 1.75, 3.6],
  [3.3, 1.75, 3.7],
  [4.75, 2.2, 1.7],
  [4.75, 2.2, 3.4],
  [4.2, 2.6, -0.5],
];
export const BANK = 0.94,
  TAFEL = 0.75,
  OVEN = [7.12, 1.2, 3.1], // midden van de ovenvloer
  STRAAL = 0.165; // van een pizza
export const KAART = [-1.2, 1.2, 1.55, 2.45]; // de kaart op de achterwand
export const LIJSTEN = [
  [1.0, 1.75, 1.45, 1.95],
  [2.15, 2.9, 1.4, 1.9],
  [3.3, 4.05, 1.45, 1.95],
];

/** vloer, muren, plafond en de voorgevel met zwarte kozijnen, voor elke zaal */
export function doos(v, ZAAL, PUI) {
  const { diep: D, links: L, rechts: R, hoog: Y, deur: DB, deurhoog: DH, ruiten } = ZAAL,
    [g0, g1, , gr] = PUI;
  vloer(v, 0, D, L, R, 0, 1, K.VLOER);
  vloer(v, -0.6, 0, -DB, DB, 0, 1, K.VLOER);
  vloer(v, 0, D, L, R, Y, -1, K.PLAFOND);
  const wand = (as, plek, kant, van, tot, gaten = []) => muur(v, as, plek, kant, van, tot, gaten, K.MUUR, Y),
    ruit = (y0, y1, a, b) =>
      v.vlak(
        [
          [-0.13, y0, a],
          [-0.13, y0, b],
          [-0.13, y1, b],
          [-0.13, y1, a],
        ],
        [1, 0, 0],
        K.RAAM,
      );
  wand(0, 0, 1, L, R, [[-DB, DB, 0, g1], ...ruiten.map(([a, b]) => [a, b, g0, g1])]);
  wand(1, L, 1, 0, D);
  wand(1, R, -1, 0, D);
  wand(0, D, -1, L, R);
  for (const [a, b] of ruiten) {
    ruit(g0, g1, a, b);
    for (const z of [a, b]) v.doos(-0.13, 0.03, g0, g1, z - 0.03, z + 0.03, K.ZWART);
    for (const y of [g0, gr, g1]) v.doos(-0.13, 0.03, y - 0.025, y + 0.025, a, b, K.ZWART);
    v.doos(0, 0.16, g0 - 0.04, g0, a - 0.05, b + 0.05, K.HOUT);
  }
  for (const s of [-1, 1]) {
    v.doos(-0.1, 0.02, 0, g1, s * DB - 0.03, s * DB + 0.03, K.ZWART);
    v.doos(-0.09, -0.04, 0.08, DH - 0.03, s * (DB - 0.07) - 0.045, s * (DB - 0.07) + 0.045, K.ZWART);
  }
  for (const y of [DH, g1]) v.doos(-0.1, 0.02, y - 0.03, y + 0.03, -DB, DB, K.ZWART);
  v.doos(-0.09, -0.04, 0.02, 0.36, -DB, DB, K.ZWART);
  v.doos(-0.09, -0.04, DH - 0.14, DH - 0.03, -DB, DB, K.ZWART);
  ruit(0.36, DH - 0.14, -DB, DB);
  ruit(DH + 0.03, g1, -DB, DB);
  staaf(v, [0, 0.9, DB - 0.16], [0, 1.4, DB - 0.16], 0.014, K.STAAL);
}
export function zaal() {
  const v = new Vorm();
  doos(v, ZAAL, PUI);
  // balken en een houten lambrisering
  for (const x of [0.9, 2.4, 3.9, 5.4, 6.9]) v.doos(x - 0.08, x + 0.08, Y - 0.16, Y, L, R, K.DONKER);
  for (const [z, s] of [
    [L, 1],
    [R, -1],
  ]) {
    v.doos(0, D, 0, 0.95, Math.min(z, z + s * 0.025), Math.max(z, z + s * 0.025), K.DONKER);
    v.doos(0, D, 0.95, 0.99, Math.min(z, z + s * 0.045), Math.max(z, z + s * 0.045), K.HOUT);
  }
  TAFELS.forEach((q, i) => tafel(v, q, i));
  werkbank(v);
  oven(v);
  plank(v);
  // schilderijen op de rechterwand
  for (const [a, b, y0, y1] of LIJSTEN) {
    v.doos(a - 0.04, b + 0.04, y0 - 0.04, y1 + 0.04, R - 0.03, R, K.DONKER);
    v.vlak(
      [
        [a, y0, R - 0.032],
        [b, y0, R - 0.032],
        [b, y1, R - 0.032],
        [a, y1, R - 0.032],
      ],
      [0, 0, -1],
      K.LIJST,
    );
  }
  // de kaart
  const [a, b, y0, y1] = KAART;
  v.doos(D - 0.03, D, y0 - 0.04, y1 + 0.04, a - 0.04, b + 0.04, K.HOUT);
  v.vlak(
    [
      [D - 0.032, y0, a],
      [D - 0.032, y0, b],
      [D - 0.032, y1, b],
      [D - 0.032, y1, a],
    ],
    [-1, 0, 0],
    K.BORD,
  );
  // kapstok links, en planten
  v.doos(1.4, 2.6, 1.66, 1.74, L, L + 0.03, K.HOUT);
  for (let i = 0; i < 5; i++)
    staaf(v, [1.55 + i * 0.22, 1.69, L + 0.03], [1.55 + i * 0.22, 1.73, L + 0.11], 0.008, K.STAAL);
  plant(v, 3.5, L + 0.26, 1.25);
  plant(v, 0.42, R - 0.32, 1.0);
  // een snoer lampjes langs de balken
  for (const x of [0.9, 2.4, 3.9])
    for (let i = 0; i < 12; i++) {
      const p = (q) => [x, Y - 0.2 - 0.1 * Math.sin(((q % 4) / 4) * Math.PI), L + 0.1 + (q * (R - L - 0.2)) / 12];
      staaf(v, p(i), i % 4 === 3 ? [x, Y - 0.2, p(i + 1)[2]] : p(i + 1), 0.004, K.ZWART);
      const [, y, z] = p(i + 0.5);
      kussen(v, x - 0.018, x + 0.018, y - 0.05, y - 0.005, z - 0.018, z + 0.018, K.GLOED, 0.9);
    }
  // hanglampen boven de tafels en de werkbank
  for (const [x, y, z] of LAMPEN.slice(0, 5)) {
    staaf(v, [x, y + 0.24, z], [x, Y, z], 0.005, K.ZWART);
    draai(
      v,
      [x, y, z],
      [
        [0.2, 0],
        [0.195, 0.03],
        [0.12, 0.14],
        [0.035, 0.2],
        [0.03, 0.25],
        [0, 0.25],
      ],
      K.GROEN,
      26,
    );
    kussen(v, x - 0.04, x + 0.04, y + 0.0, y + 0.08, z - 0.04, z + 0.04, K.LAMP, 0.9);
  }
  for (const r of [-0.9, 0]) {
    v.rol([4.2, Y - 0.02, r], 1, 0.1, 0.02, K.WIT, 20);
    v.rol([4.2, Y - 0.042, r], 1, 0.08, 0.002, K.LAMP, 20);
  }
  return v;
}
export function plant(v, x, z, m) {
  draai(
    v,
    [x, 0, z],
    [
      [0, 0],
      [0.13, 0],
      [0.18, 0.34],
      [0.155, 0.34],
      [0.15, 0.3],
      [0, 0.3],
    ],
    K.POT,
    22,
  );
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4,
      h = m * (0.35 + 0.6 * toeval(i, 3)),
      uit = 0.1 + 0.2 * toeval(i, 4),
      [c, s] = [Math.cos(a), Math.sin(a)],
      p = (u, w, hh) => [x + (c * u - s * w), 0.28 + hh, z + s * u + c * w],
      n = [c * 0.5, 0.8, s * 0.5];
    v.vlak(
      [p(0.01, -0.008, 0), p(0.01, 0.008, 0), p(uit * 0.7, 0.035, h * 0.8), p(uit * 0.7, -0.035, h * 0.8)],
      n,
      K.GROEN,
    );
    v.vlak(
      [p(uit * 0.7, -0.035, h * 0.8), p(uit * 0.7, 0.035, h * 0.8), p(uit * 1.4, 0.002, h), p(uit * 1.4, -0.002, h)],
      n,
      K.GROEN,
    );
  }
}
function tafel(v, [x, z], nr) {
  const h = 0.36;
  v.doos(x - h, x + h, TAFEL - 0.035, TAFEL - 0.004, z - h, z + h, K.DONKER);
  // geruit kleed, met een stuk dat over de rand hangt
  v.doos(x - h - 0.004, x + h + 0.004, TAFEL - 0.004, TAFEL, z - h - 0.004, z + h + 0.004, K.KLEED);
  for (const s of [-1, 1]) {
    v.doos(x + s * (h + 0.003) - 0.002, x + s * (h + 0.003) + 0.002, TAFEL - 0.17, TAFEL, z - h, z + h, K.KLEED);
    v.doos(x - h, x + h, TAFEL - 0.17, TAFEL, z + s * (h + 0.003) - 0.002, z + s * (h + 0.003) + 0.002, K.KLEED);
  }
  staaf(v, [x, 0.03, z], [x, TAFEL - 0.03, z], 0.035, K.ZWART);
  draai(
    v,
    [x, 0, z],
    [
      [0, 0],
      [0.21, 0],
      [0.21, 0.015],
      [0.05, 0.05],
      [0, 0.05],
    ],
    K.ZWART,
    24,
  );
  // kaars in een glaasje, peper en zout
  const q = [x + 0.24, z + 0.22];
  v.rol([q[0], TAFEL + 0.035, q[1]], 1, 0.032, 0.035, K.ROOD, 16);
  kussen(v, q[0] - 0.007, q[0] + 0.007, TAFEL + 0.066, TAFEL + 0.105, q[1] - 0.007, q[1] + 0.007, K.KAARS, 0.9);
  v.rol([x + 0.25, TAFEL + 0.035, z + 0.12], 1, 0.016, 0.035, K.WIT, 12);
  v.rol([x + 0.25, TAFEL + 0.035, z + 0.07], 1, 0.016, 0.035, K.ZWART, 12);
  for (const s of [-1, 1]) stoel(v, x + s * STOEL, z, s, nr);
}
/** stoel; s = -1 kijkt naar de keuken, 1 naar het raam */
export function stoel(v, x, z, s) {
  const zit = 0.45;
  kussen(v, x - 0.2, x + 0.2, zit - 0.03, zit + 0.012, z - 0.2, z + 0.2, K.HOUT, 0.25);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      staaf(v, [x + a * 0.17, zit - 0.01, z + b * 0.17], [x + a * 0.2, 0, z + b * 0.19], 0.015, K.DONKER);
  for (const b of [-1, 1])
    staaf(v, [x + s * 0.18, zit, z + b * 0.17], [x + s * 0.25, 0.9, z + b * 0.165], 0.014, K.DONKER);
  for (const y of [0.62, 0.74, 0.86]) {
    const q = x + s * (0.18 + ((y - zit) / 0.45) * 0.07);
    v.doos(q - 0.009, q + 0.009, y - 0.03, y + 0.03, z - 0.17, z + 0.17, K.HOUT);
  }
}
function werkbank(v) {
  const [a, b, c, d] = MEUBELS.werkbank;
  v.doos(a + 0.03, b - 0.06, 0, 0.1, c + 0.02, d, K.ZWART);
  v.doos(a + 0.02, b - 0.02, 0.1, BANK - 0.05, c + 0.02, d, K.DONKER);
  v.doos(a, b, BANK - 0.05, BANK, c, d, K.MARMER);
  // latten aan de kant van de gasten
  for (let z = c + 0.09; z < d; z += 0.14) v.doos(a + 0.005, a + 0.02, 0.13, BANK - 0.07, z - 0.05, z + 0.05, K.HOUT);
  // deurtjes aan jouw kant
  for (let i = 0; i < 6; i++) {
    const w = (d - c) / 6,
      z = c + (i + 0.5) * w;
    v.doos(b - 0.025, b - 0.012, 0.13, BANK - 0.08, z - w / 2 + 0.01, z + w / 2 - 0.01, K.HOUT);
    staaf(v, [b, BANK - 0.16, z - 0.08], [b, BANK - 0.16, z + 0.08], 0.007, K.STAAL);
  }
  // een glasplaat tussen de gasten en het beleg staat in glazen(); hier de bakken
  const van = BAK[0] - 0.21,
    tot = BAK[7] + 0.19;
  v.doos(4.43, 4.73, BANK, BANK + 0.06, van, tot, K.STAAL);
  BAK.forEach((z, i) => {
    const w = i < 2 ? 0.17 : 0.145;
    v.doos(4.455, 4.705, BANK + 0.06, BANK + 0.066, z - w, z + w, K.STAAL);
    for (const s of [-1, 1]) {
      v.doos(4.455, 4.705, BANK + 0.06, BANK + 0.1, z + s * w - 0.004, z + s * w + 0.004, K.STAAL);
      v.doos(4.58 + s * 0.125 - 0.004, 4.58 + s * 0.125 + 0.004, BANK + 0.06, BANK + 0.1, z - w, z + w, K.STAAL);
    }
    if (i < 2) {
      kussen(
        v,
        4.46,
        4.7,
        BANK + 0.03,
        BANK + (i ? 0.125 : 0.092),
        z - w + 0.006,
        z + w - 0.006,
        i ? K.KAAS : K.SAUS,
        i ? 0.7 : 0.3,
      );
      if (!i) {
        staaf(v, [4.6, BANK + 0.09, z], [4.72, BANK + 0.27, z + 0.06], 0.007, K.STAAL);
        kussen(v, 4.56, 4.63, BANK + 0.07, BANK + 0.105, z - 0.035, z + 0.035, K.STAAL, 0.8);
      }
    } else
      for (let q = 0; q < 26; q++) {
        const x = 4.485 + 0.19 * toeval(q, i),
          zz = z - w + 0.035 + (2 * w - 0.07) * toeval(q, i + 9);
        stuk(v, i - 2, x, BANK + 0.075 + 0.045 * toeval(q, i + 20), zz, toeval(q, 5) * 6);
      }
  });
  // deegballen op een houten plank, bloem en de deegroller
  v.doos(4.5, 4.86, BANK, BANK + 0.018, 0.62, 0.86, K.HOUT);
  for (let i = 0; i < 6; i++) {
    const [x, z] = [4.56 + 0.12 * (i % 3), 0.685 + 0.115 * Math.floor(i / 3)];
    kussen(v, x - 0.05, x + 0.05, BANK + 0.012, BANK + 0.078, z - 0.05, z + 0.05, K.PIZZA, 0.85);
  }
  draai(
    v,
    [4.62, BANK, 1.3],
    [
      [0, 0],
      [0.075, 0],
      [0.1, 0.09],
      [0.092, 0.09],
      [0.085, 0.07],
      [0, 0.075],
    ],
    K.WIT,
    24,
  );
}
/** een stukje beleg van soort i, plat op [x, y, z], gedraaid naar h */
function stuk(v, i, x, y, z, h) {
  const k = K.BAK + i,
    [c, s] = [Math.cos(h), Math.sin(h)],
    p = (a, b) => [x + c * a - s * b, z + s * a + c * b];
  if (i === 0) v.rol([x, y, z], 1, 0.026, 0.0022, k, 16);
  else if (i === 1) v.blok([x, y + 0.003, z], [0.02 * c, 0, 0.02 * s], [0, 0.0035, 0], [-0.012 * s, 0, 0.012 * c], k);
  else if (i === 2) {
    // doorsnede van een champignon: hoed en steel
    const [a, b] = p(0.006, 0);
    v.rol([a, y, b], 1, 0.02, 0.0022, k, 14);
    const [e, g] = p(-0.02, 0);
    v.blok([e, y, g], [0.014 * c, 0, 0.014 * s], [0, 0.0022, 0], [-0.007 * s, 0, 0.007 * c], k);
  } else if (i === 3) {
    // partje ananas
    const top = [p(0.02, -0.018), p(0.02, 0.018), p(-0.012, 0.009), p(-0.012, -0.009)];
    v.vlak(
      top.map(([a, b]) => [a, y + 0.009, b]),
      [0, 1, 0],
      k,
    );
    top.forEach((q, j) => {
      const w = top[(j + 1) % 4],
        n = [w[1] - q[1], 0, q[0] - w[0]],
        l = Math.hypot(...n);
      v.vlak(
        [
          [q[0], y, q[1]],
          [w[0], y, w[1]],
          [w[0], y + 0.009, w[1]],
          [q[0], y + 0.009, q[1]],
        ],
        n.map((e) => e / l),
        k,
      );
    });
  } else if (i === 4) {
    // een gebogen reep paprika
    for (let q = 0; q < 6; q++) {
      const w = (t) => {
          const e = (t / 6 - 0.5) * 2.2;
          return [0.024 * Math.cos(e) - 0.016, 0.026 * Math.sin(e)];
        },
        [a, b] = [p(...w(q)), p(...w(q + 1))],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        d = [(b[0] - a[0]) / 1.9, (b[1] - a[1]) / 1.9],
        l = Math.hypot(...d);
      v.blok(
        [m[0], y + 0.004, m[1]],
        [d[0], 0, d[1]],
        [0, 0.004, 0],
        [(-d[1] / l) * 0.0035, 0, (d[0] / l) * 0.0035],
        k,
      );
    }
  } else
    draai(
      v,
      [x, y, z],
      [
        [0.006, 0],
        [0.014, 0.0],
        [0.0155, 0.004],
        [0.013, 0.008],
        [0.006, 0.008],
        [0.006, 0],
      ],
      k,
      14,
    );
}
/** het beleg op een pizza: soort i, met het midden op nul */
export function beleg(i) {
  const v = new Vorm(),
    n = [8, 12, 9, 10, 10, 13][i];
  for (let q = 0; q < n; q++) {
    const r = 0.118 * Math.sqrt((q + 0.6) / n),
      h = q * 2.4 + i * 1.1;
    stuk(v, i, r * Math.cos(h), 0.0145 + 0.002 * (i % 3), r * Math.sin(h), h * 1.7);
  }
  return v;
}
/** de pizza: een schijf met een bolle rand, straal STRAAL */
export function pizza() {
  const v = new Vorm(),
    r = STRAAL;
  draai(
    v,
    [0, 0, 0],
    [
      [0, 0],
      [r * 0.93, 0],
      [r, 0.009],
      [r * 0.985, 0.021],
      [r * 0.93, 0.026],
      [r * 0.87, 0.021],
      [r * 0.83, 0.013],
      [r * 0.6, 0.0115],
      [r * 0.3, 0.0115],
      [0, 0.0115],
    ],
    K.PIZZA,
    56,
  );
  return v;
}
/** de bol deeg waar je mee begint */
export function bol() {
  const v = new Vorm();
  kussen(v, -0.06, 0.06, -0.012, 0.075, -0.06, 0.06, K.PIZZA, 0.85);
  return v;
}
export function bord() {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0, 0],
      [0.1, 0],
      [0.185, 0.016],
      [0.186, 0.02],
      [0.13, 0.009],
      [0, 0.008],
    ],
    K.WIT,
    40,
  );
  return v;
}
/** de houten schep; de steel wijst naar -x */
export function schep() {
  const v = new Vorm();
  v.doos(-0.17, 0.18, -0.012, -0.001, -0.175, 0.175, K.HOUT);
  staaf(v, [-0.17, -0.006, 0], [-0.75, -0.02, 0], 0.014, K.HOUT);
  return v;
}
export function roller() {
  const v = new Vorm();
  v.rol([0, 0, 0], 2, 0.03, 0.15, K.HOUT, 22);
  for (const s of [-1, 1]) v.rol([0, 0, s * 0.19], 2, 0.014, 0.04, K.DONKER, 14);
  return v;
}
export function snijwiel() {
  const v = new Vorm();
  v.rol([0, 0.045, 0], 2, 0.045, 0.001, K.STAAL, 30);
  staaf(v, [0, 0.045, 0.006], [-0.1, 0.1, 0.006], 0.006, K.STAAL);
  staaf(v, [-0.09, 0.094, 0.006], [-0.2, 0.15, 0.006], 0.014, K.ZWART);
  return v;
}
function oven(v) {
  const [a, b, c, d] = MEUBELS.oven,
    [, y, z] = OVEN,
    half = 0.42, // halve breedte van de mond
    recht = 0.2, // zo hoog zijn de zijkanten van de mond
    boog = 0.27,
    n = 14,
    top = 2.08;
  // onderkant met een gat voor hout
  v.doos(a, b, 0, 0.12, c, d, K.STEEN);
  v.doos(a, b, 0.62, y - 0.02, c, d, K.STEEN);
  v.doos(a, b, 0.12, 0.62, c, z - 0.5, K.STEEN);
  v.doos(a, b, 0.12, 0.62, z + 0.5, d, K.STEEN);
  v.doos(b - 0.2, b, 0.12, 0.62, z - 0.5, z + 0.5, K.ROET);
  for (let i = 0; i < 15; i++) {
    const q = z - 0.42 + (i % 5) * 0.2 + 0.1 * (Math.floor(i / 5) % 2),
      h = 0.19 + Math.floor(i / 5) * 0.13;
    if (q < z + 0.44) v.rol([a + 0.34, h, q], 0, 0.06 + 0.01 * toeval(i), 0.3, K.HOUT, 12);
  }
  v.doos(a - 0.1, a + 0.02, y - 0.05, y, z - 0.6, z + 0.6, K.MARMER);
  // voorkant rond de mond, met een boog
  v.doos(a, b, y - 0.02, top, c, z - half, K.STEEN);
  v.doos(a, b, y - 0.02, top, z + half, d, K.STEEN);
  const h = (q) => y + recht + boog * Math.sqrt(Math.max(0, 1 - (q / half) ** 2));
  for (let i = 0; i < n; i++) {
    const p = -half * Math.cos((i / n) * Math.PI),
      q = -half * Math.cos(((i + 1) / n) * Math.PI),
      [hp, hq] = [h(p), h(q)];
    v.vlak(
      [
        [a, hp, z + p],
        [a, hq, z + q],
        [a, top, z + q],
        [a, top, z + p],
      ],
      [-1, 0, 0],
      K.STEEN,
    );
    const m = (p + q) / 2,
      nn = [0, -Math.sqrt(1 - Math.min(0.99, (m / half) ** 2)), -m / half];
    v.vlak(
      [
        [a, hp, z + p],
        [a, hq, z + q],
        [b - 0.1, hq, z + q],
        [b - 0.1, hp, z + p],
      ],
      nn,
      K.ROET,
    );
    // stenen van de boog, die iets uitsteken
    const w = ((i + 0.5) / n) * Math.PI,
      c2 = [z - (half + 0.055) * Math.cos(w), y + recht + (boog + 0.055) * Math.sin(w)],
      dir = [-Math.cos(w), Math.sin(w)];
    v.blok(
      [a - 0.005, c2[1], c2[0]],
      [0.02, 0, 0],
      [0, dir[1] * 0.055, dir[0] * 0.055],
      [0, -dir[0] * 0.036, dir[1] * 0.036],
      K.ROOD,
    );
  }
  for (const s of [-1, 1])
    v.vlak(
      [
        [a, y, z + s * (half - 0.005)],
        [b - 0.1, y, z + s * (half - 0.005)],
        [b - 0.1, y + recht + 0.03, z + s * (half - 0.005)],
        [a, y + recht + 0.03, z + s * (half - 0.005)],
      ],
      [0, 0, -s],
      K.ROET,
    );
  v.vlak(
    [
      [b - 0.1, y, z - half],
      [b - 0.1, y, z + half],
      [b - 0.1, y + 0.5, z + half],
      [b - 0.1, y + 0.5, z - half],
    ],
    [-1, 0, 0],
    K.ROET,
  );
  v.doos(a, b, y - 0.02, y, z - half, z + half, K.ROET);
  v.doos(a - 0.03, b, top, top + 0.05, c - 0.03, d + 0.03, K.MARMER);
  kussen(v, a + 0.02, b + 0.3, top - 0.4, top + 0.42, c + 0.15, d - 0.15, K.STEEN, 0.75);
  v.rol([7.15, 2.65, z], 1, 0.13, 0.31, K.STAAL, 26);
  // houtblokken achterin, met vuur
  for (let i = 0; i < 4; i++)
    staaf(
      v,
      [7.36 + 0.03 * i, y + 0.035 + 0.03 * (i % 2), z - 0.36 + 0.03 * i],
      [7.4 - 0.05 * i, y + 0.06, z + 0.05 - 0.04 * i],
      0.032,
      K.GLOED,
    );
  // scheppen tegen de muur
  staaf(v, [7.5, 0.05, 1.8], [7.57, 1.9, 1.78], 0.014, K.HOUT);
  v.blok([7.555, 1.3, 1.79], [0.006, 0, 0], [0.004, 0.16, 0], [0, 0, 0.13], K.HOUT);
}
/** de vlammen: vlakken die het beeld laat bewegen */
export function vlammen() {
  const v = new Vorm(),
    [, y, z] = OVEN;
  for (let i = 0; i < 4; i++) {
    const x = 7.34 + 0.045 * i,
      a = z - 0.4 + 0.02 * i,
      b = z + 0.12 - 0.03 * i;
    v.vlak(
      [
        [x, y + 0.03, a],
        [x, y + 0.03, b],
        [x, y + 0.36, b],
        [x, y + 0.36, a],
      ],
      [-1, 0, 0],
      K.VUUR,
    );
  }
  return v;
}
/** planken achter de werkbank: blikken tomaat, flessen olie en zakken bloem */
function plank(v) {
  const [a, b, c, d] = MEUBELS.plank;
  v.doos(a, b, 0.86, 0.9, c, d, K.HOUT);
  v.doos(a + 0.02, b, 0.1, 0.13, c, d, K.HOUT);
  for (const z of [c, (c + d) / 2 - 0.02, d - 0.04]) v.doos(a + 0.02, b, 0, 0.86, z, z + 0.04, K.DONKER);
  for (let i = 0; i < 4; i++)
    kussen(v, a + 0.06, b - 0.03, 0.13, 0.62 - 0.08 * (i % 2), c + 0.08 + i * 0.36, c + 0.4 + i * 0.36, K.ZAK, 0.45);
  for (let i = 0; i < 4; i++) kussen(v, a + 0.06, b - 0.03, 0.13, 0.55, 0.12 + i * 0.36, 0.44 + i * 0.36, K.ZAK, 0.45);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 2 - (i % 3 === 1); j++)
      v.rol([a + 0.2, 0.96 + j * 0.12, c + 0.12 + i * 0.125], 1, 0.052, 0.058, K.BLIK, 18);
  for (let i = 0; i < 7; i++) {
    const z = -0.05 + i * 0.13;
    draai(
      v,
      [a + 0.2, 0.9, z],
      [
        [0, 0],
        [0.038, 0],
        [0.038, 0.18],
        [0.013, 0.24],
        [0.013, 0.31],
        [0, 0.31],
      ],
      i % 2 ? K.GROEN : K.ROOD,
      16,
    );
  }
  // stapel borden
  for (let i = 0; i < 9; i++) v.rol([a + 0.2, 0.906 + i * 0.012, 1.25], 1, 0.15 + 0.004 * (i % 2), 0.005, K.WIT, 26);
}
/** glazen scherm tussen het beleg en de gasten */
export const glazen = () => [
  [
    [4.4, BANK + 0.04, BAK[0] - 0.22],
    [4.4, BANK + 0.04, 4.58],
    [4.5, BANK + 0.32, 4.58],
    [4.5, BANK + 0.32, BAK[0] - 0.22],
  ],
];
