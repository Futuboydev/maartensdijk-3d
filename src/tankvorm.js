// De winkel van het tankstation als vormen: de toonbank met de kassa, de koeling, het koffiehoekje, broodjes, spullen voor de auto en
// het schap met snoep. Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { doos, K as E } from './eetvorm.js';
import { buis, neer } from './fietsmaakvorm.js';
import { draai, kussen } from './koffiekamer.js';
import { MEUBELS, ZAAL } from './tankstation.js';
import { Vorm } from './vorm.js';
import { ruit, toeval } from './winkelbeeld.js';

export const K = {
  ...E,
  SCHERM: 40,
  BORDEN: 41, // opschrift boven de koeling, de koffie en de broodjes
  POSTER: 42,
  KRANT: 43,
  KOUD: 44, // licht achterin de koeling
  WARM: 45, // licht in de vitrine
  METER: 46, // hoe vol de beker is
  KOFFIE: 47,
  BEKER: 48,
  BROOD: 49,
  SLA: 50,
  BON: 51,
  PIN: 52,
  PAPIER: 53,
  BLAUW: 54,
  GEEL: 55,
  MAT: 56,
  FLES: 60, // en de vijf erna: flessen
  PAK: 70, // en de elf erna: zakken en doosjes
};
const { diep: D, hoog: Y } = ZAAL;
export const PUI = [0.25, 2.55, 0.5, 2.1];
export const LAMPEN = [
  [1.6, 2.8, -1.7],
  [1.6, 2.8, 1.5],
  [4.0, 2.8, -1.9],
  [4.0, 2.8, 1.2],
  [6.2, 2.8, 0.4],
];
export const BALIE = 1.0,
  /** diepte van en tot, omhoog van en tot, en waar het glas zit */
  SCHERM = [3.52, 4.06, 1.14, 1.47, 1.655],
  TUIT = [6.86, 0.93, 2.0], // hier staat de beker onder de machine
  METER = [1.72, 2.28, 1.44, 1.56, 6.945], // naar rechts, omhoog, en hoe diep
  POSTER = [1.5, 3.1, 1.8, 2.55],
  WASBORD = [2.7, 4.5, 1.62, 2.42],
  KOELKOP = [-1.6, 1.05, 2.02, 2.24, 6.74],
  KOFFIEKOP = [1.45, 2.85, 2.02, 2.24, 7.38],
  BROODKOP = [4.75, 6.25, 1.5, 1.68, -2.44];

const vlakx = (v, x, y0, y1, a, b, s, k) =>
    v.vlak(
      [
        [x, y0, a],
        [x, y0, b],
        [x, y1, b],
        [x, y1, a],
      ],
      [s, 0, 0],
      k,
    ),
  vlakz = (v, z, y0, y1, a, b, s, k) =>
    v.vlak(
      [
        [a, y0, z],
        [b, y0, z],
        [b, y1, z],
        [a, y1, z],
      ],
      [0, 0, s],
      k,
    );

// ---- spullen, met de onderkant op 0 ----
function fles(k, r = 0.033, h = 0.24, n = 10) {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [r, 0],
      [r, h * 0.68],
      [r * 0.42, h * 0.87],
      [r * 0.42, h * 0.91],
    ],
    k,
    n,
  );
  draai(
    v,
    [0, 0, 0],
    [
      [r * 0.48, h * 0.91],
      [r * 0.48, h],
      [0, h],
    ],
    k === K.FLES ? K.BLAUW : K.ROOD,
    n,
  );
  return v;
}
function zakje(k, w = 0.085, h = 0.19, d = 0.03) {
  const v = new Vorm();
  kussen(v, -w, w, 0.01, h, -d, d, k, 0.5);
  for (const y of [0.0, h - 0.012]) v.doos(-w * 0.96, w * 0.96, y, y + 0.022, -0.004, 0.004, k);
  return v;
}
function kan(k, r = 0.07) {
  const v = new Vorm();
  kussen(v, -r * 1.25, r * 1.25, 0, 0.27, -r * 0.72, r * 0.72, k, 0.3);
  v.rol([r * 0.55, 0.285, 0], 1, 0.02, 0.025, K.ZWART, 12);
  // handvat
  buis(v, [-r * 0.9, 0.24, 0], [-r * 0.3, 0.315, 0], 0.012, k);
  buis(v, [-r * 0.3, 0.315, 0], [r * 0.4, 0.27, 0], 0.012, k);
  v.doos(-r * 0.9, r * 0.9, 0.07, 0.18, -r * 0.74, r * 0.74, K.PAPIER);
  v.doos(-r * 0.9, r * 0.9, 0.1, 0.13, -r * 0.755, r * 0.755, K.ROOD);
  return v;
}
function broodje() {
  const v = new Vorm();
  kussen(v, -0.095, 0.095, 0, 0.035, -0.037, 0.037, K.BROOD, 0.5);
  kussen(v, -0.1, 0.1, 0.028, 0.045, -0.044, 0.044, K.SLA, 0.5);
  v.doos(-0.085, 0.085, 0.043, 0.05, -0.039, 0.039, K.GEEL);
  kussen(v, -0.095, 0.095, 0.045, 0.092, -0.037, 0.037, K.BROOD, 0.6);
  return v;
}
/** de beker, en los daarvan de koffie erin: een eenheid hoog */
export function beker(deksel) {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0, 0.002],
      [0.029, 0.002],
      [0.03, 0],
      [0.041, 0.105],
      [0.043, 0.108],
      [0.039, 0.108],
      [0.029, 0.005],
    ],
    K.BEKER,
    28,
  );
  if (deksel)
    draai(
      v,
      [0, 0, 0],
      [
        [0.045, 0.104],
        [0.045, 0.112],
        [0.039, 0.12],
        [0.036, 0.115],
        [0, 0.115],
      ],
      K.ZWART,
      28,
    );
  return v;
}
export function koffie() {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0.038, 0],
      [0, 0.0005],
    ],
    K.KOFFIE,
    24,
  );
  return v;
}
export function straal() {
  const v = new Vorm();
  v.rol([0, 0.5, 0], 1, 0.005, 0.5, K.KOFFIE, 10);
  return v;
}
function bon() {
  const v = new Vorm();
  v.doos(-0.002, 0.002, 0, 0.17, -0.045, 0.045, K.BON);
  return v;
}
/** wat je in je hand hebt, met het midden op 0 */
export const SPUL = {
  koffie: () => beker(true),
  water: () => fles(K.FLES, 0.036, 0.25, 24),
  broodje,
  vloeistof: () => kan(K.BLAUW),
  snoep: () => zakje(K.PAK + 2),
  was: bon,
};

// ---- meubels ----
function toonbank(v) {
  const [a, b, c, d] = MEUBELS.balie;
  v.doos(a + 0.03, b - 0.03, 0.08, BALIE - 0.04, c + 0.05, d, K.WIT);
  v.doos(a + 0.05, b - 0.05, 0, 0.08, c + 0.09, d, K.ZWART);
  v.doos(a, b, BALIE - 0.04, BALIE, c - 0.02, d + 0.03, K.DONKER);
  v.doos(a + 0.03, b - 0.03, 0.72, 0.84, c + 0.035, c + 0.06, K.ROOD);
  // lades aan jouw kant
  for (let i = 0; i < 4; i++) {
    const x = a + 0.1 + i * 0.58;
    v.doos(x, x + 0.54, 0.62, 0.9, d, d + 0.015, K.WIT);
    buis(v, [x + 0.17, 0.78, d + 0.035], [x + 0.37, 0.78, d + 0.035], 0.006, K.STAAL);
  }
  // de kassa: een scherm op een voet, een lade en een bonprinter
  const [x0, x1, y0, y1, z] = SCHERM,
    m = (x0 + x1) / 2;
  v.doos(m - 0.2, m + 0.2, BALIE, BALIE + 0.09, 1.45, 1.86, K.ZWART);
  v.doos(m - 0.04, m + 0.04, BALIE + 0.09, 1.25, z - 0.09, z - 0.04, K.ZWART);
  v.doos(x0 - 0.02, x1 + 0.02, y0 - 0.02, y1 + 0.02, z - 0.045, z - 0.003, K.ZWART);
  vlakz(v, z, y0, y1, x0, x1, 1, K.SCHERM);
  v.doos(3.14, 3.34, BALIE, BALIE + 0.14, 1.5, 1.74, K.ZWART);
  v.doos(3.18, 3.3, BALIE + 0.14, BALIE + 0.2, 1.6, 1.603, K.PAPIER);
  // pinapparaat aan de kant van de klant
  v.doos(3.7, 3.79, BALIE, BALIE + 0.04, 1.38, 1.47, K.ZWART);
  v.blok([3.745, BALIE + 0.09, 1.4], [0.045, 0, 0], [0, 0.05, 0.05], [0, 0.012, -0.012], K.ZWART);
  v.blok([3.745, BALIE + 0.125, 1.408], [0.034, 0, 0], [0, 0.017, 0.017], [0, 0.0135, -0.0135], K.PIN);
  // lolly's in een pot en een bakje kauwgom
  v.rol([2.75, BALIE + 0.07, 1.55], 1, 0.06, 0.07, K.STAAL, 20);
  for (let i = 0; i < 14; i++) {
    const h = i * 2.4,
      r = 0.012 + 0.045 * toeval(i, 3),
      p = [2.75 + Math.cos(h) * r, BALIE + 0.2 + 0.05 * toeval(i, 4), 1.55 + Math.sin(h) * r];
    buis(v, [2.75 + Math.cos(h) * r * 0.5, BALIE + 0.08, 1.55 + Math.sin(h) * r * 0.5], p, 0.0025, K.PAPIER, 6);
    draai(
      v,
      [p[0], p[1] - 0.015, p[2]],
      [
        [0, 0],
        [0.012, 0.004],
        [0.016, 0.016],
        [0.011, 0.028],
        [0, 0.032],
      ],
      K.PAK + (i % 12),
      10,
    );
  }
  for (let j = 0; j < 3; j++) {
    const y = BALIE + j * 0.075,
      z0 = 1.38 + j * 0.06;
    v.doos(4.25, 4.8, y, y + 0.02, z0, z0 + 0.14, K.WIT);
    for (let i = 0; i < 9; i++)
      v.doos(
        4.265 + i * 0.06,
        4.312 + i * 0.06,
        y + 0.02,
        y + 0.075,
        z0 + 0.01,
        z0 + 0.12,
        K.PAK + (((i >> 1) + j * 3) % 12),
      );
  }
  // kastjes achter je, met het bord van de wasstraat erboven
  const [p, q, r] = MEUBELS.achter;
  v.doos(p, q, 0.1, 0.9, r, 3, K.WIT);
  v.doos(p, q, 0.9, 0.93, r - 0.02, 3, K.DONKER);
  for (let i = 1; i < 4; i++)
    v.doos(p + (i * (q - p)) / 4 - 0.003, p + (i * (q - p)) / 4 + 0.003, 0.12, 0.88, r - 0.004, r, K.ZWART);
  for (let i = 0; i < 22; i++) {
    const x = p + 0.08 + i * 0.108,
      h = 0.12 + 0.12 * toeval(i >> 2, 5);
    if (toeval(i, 71) > 0.12) v.doos(x, x + 0.095, 0.93, 0.93 + h, 2.89, 2.98, K.PAK + (((i >> 2) * 5 + 1) % 12));
  }
  const [w0, w1, w2, w3] = WASBORD;
  v.doos(w0 - 0.03, w1 + 0.03, w2 - 0.03, w3 + 0.03, 2.965, 3, K.ZWART);
  vlakz(v, 2.963, w2, w3, w0, w1, -1, K.POSTER);
}
function koeling(v) {
  const [a, b, c, d] = MEUBELS.koeling,
    n = 3,
    w = (d - c) / n;
  v.doos(a, b, 0, 0.14, c, d, K.ZWART);
  v.doos(a, b, 2.0, 2.26, c, d, K.ZWART);
  for (const z of [c, d]) v.doos(a, b, 0.14, 2.0, z - 0.02, z + 0.02, K.WIT);
  vlakx(v, b - 0.03, 0.14, 2.0, c, d, -1, K.KOUD);
  const [k0, k1, k2, k3, kx] = KOELKOP;
  vlakx(v, kx, k2, k3, k0, k1, -1, K.BORDEN);
  const S = Array.from({ length: 6 }, (_, i) => [fles(K.FLES + i), i]);
  for (let j = 0; j < 5; j++) {
    const y = 0.17 + j * 0.365;
    v.doos(a + 0.07, b - 0.04, y - 0.018, y, c + 0.02, d - 0.02, K.STAAL);
    for (let i = 0; i < 30; i++) {
      const z = c + 0.075 + i * 0.0895;
      if (toeval(i, j + 20) < 0.07) continue;
      for (const x of [a + 0.13, a + 0.23]) neer(v, S[(Math.floor(i / 5) + j * 2) % 6][0], [x, y, z]);
    }
  }
  for (let i = 0; i < n; i++) {
    const z0 = c + i * w + 0.012,
      z1 = z0 + w - 0.024;
    for (const z of [z0, z1 - 0.035]) v.doos(a - 0.035, a, 0.15, 1.99, z, z + 0.035, K.ZWART);
    for (const y of [0.15, 1.95]) v.doos(a - 0.035, a, y, y + 0.04, z0, z1, K.ZWART);
    buis(v, [a - 0.07, 0.95, z1 - 0.06], [a - 0.07, 1.35, z1 - 0.06], 0.01, K.STAAL);
    for (const y of [0.97, 1.33]) buis(v, [a - 0.07, y, z1 - 0.06], [a - 0.02, y, z1 - 0.03], 0.007, K.STAAL);
  }
}
function koffiehoek(v) {
  const [a, b, c, d] = MEUBELS.koffie,
    [, h, z] = TUIT;
  v.doos(a + 0.03, b, 0.08, 0.86, c, d, K.HOUT);
  v.doos(a + 0.06, b, 0, 0.08, c, d, K.ZWART);
  v.doos(a - 0.01, b, 0.86, 0.9, c - 0.01, d + 0.01, K.WIT);
  for (const q of [c + 0.5, c + 1.0]) v.doos(a + 0.026, a + 0.03, 0.1, 0.85, q - 0.003, q + 0.003, K.ZWART);
  // de machine: een nis met de tuit, en daarboven de meter
  v.doos(6.95, 7.34, 0.9, 1.62, z - 0.33, z + 0.33, K.ZWART);
  v.doos(6.81, 6.95, 1.18, 1.26, z - 0.07, z + 0.07, K.STAAL);
  v.doos(6.935, 6.95, 0.95, 1.4, z - 0.3, z + 0.3, K.STAAL);
  v.doos(6.78, 6.95, 0.9, h, z - 0.3, z + 0.3, K.STAAL);
  for (let i = -6; i <= 6; i++) v.doos(6.79, 6.94, h, h + 0.002, z + i * 0.044 - 0.006, z + i * 0.044 + 0.006, K.ZWART);
  for (const q of [-0.018, 0.018]) v.rol([TUIT[0], 1.155, z + q], 1, 0.011, 0.03, K.ZWART, 12);
  const [m0, m1, m2, m3, mx] = METER;
  vlakx(v, mx, m2, m3, m0, m1, -1, K.METER);
  v.rol([7.15, 1.74, z], 1, 0.12, 0.12, K.DONKER, 24); // bonen
  // bekers, deksels en roerstaafjes
  const B = beker();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) neer(v, B, [7.1, 0.9 + j * 0.022, c + 0.1 + i * 0.1]);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 9; j++) v.rol([7.05, 0.908 + j * 0.011, z + 0.46 + i * 0.11], 1, 0.046, 0.0035, K.ZWART, 18);
  v.rol([7.26, 0.95, z + 0.6], 1, 0.035, 0.05, K.STAAL, 16);
  for (let i = 0; i < 9; i++)
    buis(
      v,
      [7.26, 0.92, z + 0.6],
      [7.26 + 0.02 * Math.cos(i * 2), 1.06, z + 0.6 + 0.02 * Math.sin(i * 2)],
      0.002,
      K.HOUT,
      5,
    );
  const [k0, k1, k2, k3, kx] = KOFFIEKOP;
  vlakx(v, kx, k2, k3, k0, k1, -1, K.BORDEN);
}
function vitrine(v) {
  const [a, b, c, d] = MEUBELS.broodjes;
  v.doos(a, b, 0, 0.1, c, d - 0.04, K.ZWART);
  v.doos(a, b, 0.1, 0.62, c, d, K.WIT);
  v.doos(a, b, 1.42, 1.72, c, d, K.ZWART);
  for (const x of [a, b - 0.03]) v.doos(x, x + 0.03, 0.62, 1.42, c, d, K.ZWART);
  vlakz(v, c + 0.02, 0.62, 1.42, a, b, 1, K.WARM);
  const [k0, k1, k2, k3, kz] = BROODKOP;
  vlakz(v, kz, k2, k3, k0, k1, 1, K.BORDEN);
  const B = broodje();
  for (let j = 0; j < 3; j++) {
    const y = 0.64 + j * 0.27;
    v.doos(a + 0.03, b - 0.03, y - 0.012, y, c + 0.03, d - 0.05 - j * 0.03, K.STAAL);
    for (let i = 0; i < 11; i++)
      for (const z of [d - 0.17 - j * 0.03, d - 0.37 - j * 0.03])
        if (toeval(i, j * 3 + z) > 0.1)
          neer(v, B, [a + 0.13 + i * 0.134, y, z], Math.PI / 2 + 0.12 * (toeval(i, j) - 0.5));
  }
}
function autoschap(v) {
  const [a, b, c, d] = MEUBELS.autospul;
  v.doos(a, b, 0, 2.0, c, c + 0.02, K.DONKER);
  for (const x of [a, (a + b) / 2, b - 0.03]) v.doos(x, x + 0.03, 0, 2.0, c, d - 0.03, K.ZWART);
  const S = [
    kan(K.BLAUW),
    kan(K.ZWART, 0.06),
    kan(K.GEEL, 0.06),
    fles(K.FLES + 3, 0.035, 0.27, 12),
    zakje(K.PAK + 4, 0.07, 0.17, 0.04),
  ];
  [0.14, 0.58, 1.02, 1.46].forEach((y, j) => {
    v.doos(a, b, y - 0.03, y, c, d, K.STAAL);
    vlakz(v, d + 0.002, y - 0.032, y + 0.004, a, b, 1, K.ROOD);
    let x = a + 0.13;
    for (let i = 0; x < b - 0.1; i++) {
      // op ooghoogte staat wat klanten vragen
      const s = j === 2 ? 0 : [1, 3, 2, 4][(Math.floor(i / 4) + j) % 4],
        w = s < 3 ? 0.2 : s === 3 ? 0.09 : 0.16;
      if (toeval(i, j + 9) > 0.06) neer(v, S[s], [x, y, d - 0.1], s < 3 ? 0.06 * (toeval(i, j) - 0.5) : 0);
      if (s !== 4) neer(v, S[s], [x + 0.01, y, d - 0.24]);
      x += w;
    }
  });
  // ruitenwissers aan haakjes
  for (let i = 0; i < 9; i++) {
    const x = a + 0.35 + i * 0.28;
    buis(v, [x, 1.78, c + 0.02], [x, 1.78, c + 0.12], 0.004, K.STAAL, 6);
    v.doos(x - 0.035, x + 0.035, 1.5 + 0.02, 1.8, c + 0.08, c + 0.09, i % 3 ? K.PAPIER : K.GEEL);
    v.doos(x - 0.008, x + 0.008, 1.53, 1.77, c + 0.09, c + 0.1, K.ZWART);
  }
}
function snoepschap(v) {
  const [kop, b, c, d] = MEUBELS.eiland,
    a = kop + 0.13,
    m = (c + d) / 2;
  v.doos(a, b, 0, 0.1, c + 0.02, d - 0.02, K.ZWART);
  v.doos(a, b, 0.1, 1.42, m - 0.012, m + 0.012, K.WIT);
  for (const x of [a, b - 0.025]) v.doos(x, x + 0.025, 0.1, 1.42, c + 0.06, d - 0.06, K.WIT);
  const Z = Array.from({ length: 12 }, (_, i) => zakje(K.PAK + i, 0.075 + 0.012 * (i % 3), 0.17 + 0.02 * (i % 4)));
  for (const s of [-1, 1])
    [0.14, 0.47, 0.8, 1.13].forEach((y, j) => {
      const diep = 0.31 - j * 0.035,
        voor = m + s * diep;
      v.doos(a + 0.025, b - 0.025, y - 0.02, y, Math.min(m, voor), Math.max(m, voor), K.WIT);
      vlakz(v, voor + s * 0.002, y - 0.022, y + 0.01, a, b, s, K.ROOD);
      for (let i = 0; i < 11; i++) {
        const x = a + 0.15 + i * 0.2,
          k = (Math.floor(i / 2) + j * 3 + (s > 0 ? 2 : 7)) % 12;
        if (toeval(i, j + s * 5) < 0.06) continue;
        for (const q of [0.06, 0.13]) neer(v, Z[k], [x, y, voor - s * q], 0.1 * (toeval(i, j + 30) - 0.5), 1, -s * 0.1);
      }
    });
  // de kop van het schap, naar de deur toe: rood paneel met doosjes op plankjes
  v.doos(a - 0.005, a + 0.02, 0.1, 1.5, c + 0.03, d - 0.03, K.ROOD);
  for (let j = 0; j < 4; j++) {
    const y = 0.16 + j * 0.33;
    v.doos(a - 0.13, a, y - 0.015, y, c + 0.05, d - 0.05, K.WIT);
    for (let i = 0; i < 6; i++) {
      const z = c + 0.075 + i * 0.094,
        h = 0.15 + 0.07 * toeval(i >> 1, j);
      if (toeval(i, j + 60) > 0.08)
        v.doos(a - 0.115, a - 0.03, y, y + h, z, z + 0.082, K.PAK + (((i >> 1) * 5 + j * 7) % 12));
    }
  }
}
function kranten(v) {
  const [a, b, c, d] = MEUBELS.krant;
  for (const z of [c, d - 0.03]) v.doos(a, b, 0, 0.5, z, z + 0.03, K.ZWART);
  for (let j = 0; j < 2; j++) {
    const x = b - 0.1 - j * 0.24,
      y = 0.28 + j * 0.24;
    v.doos(x - 0.14, x + 0.08, y - 0.02, y, c, d, K.ZWART);
    for (let i = 0; i < 4; i++) {
      const z = c + 0.19 + i * 0.34;
      v.blok([x - 0.02, y + 0.14, z], [0.045, 0.13, 0], [0, 0, 0.135], [0.02, -0.007, 0], K.KRANT);
    }
  }
}
export function zaal() {
  const v = new Vorm();
  doos(v, ZAAL, PUI);
  v.doos(0.05, 1.05, 0.001, 0.012, -0.7, 0.7, K.MAT);
  // lichtbakken
  for (const [x, , z] of LAMPEN) {
    v.doos(x - 0.33, x + 0.33, Y - 0.03, Y, z - 0.63, z + 0.63, K.STAAL);
    v.doos(x - 0.3, x + 0.3, Y - 0.034, Y - 0.03, z - 0.6, z + 0.6, K.LAMP);
  }
  // plinten
  v.doos(D - 0.015, D, 0, 0.1, -3, 3, K.ZWART);
  for (const s of [-1, 1]) v.doos(0, D, 0, 0.1, Math.min(s * 3, s * 2.985), Math.max(s * 3, s * 2.985), K.ZWART);
  // een rode band langs de muren
  for (const s of [-1, 1]) v.doos(0, D, 2.64, 2.72, Math.min(s * 3, s * 2.992), Math.max(s * 3, s * 2.992), K.ROOD);
  v.doos(D - 0.008, D, 2.64, 2.72, -3, 3, K.ROOD);
  toonbank(v);
  koeling(v);
  koffiehoek(v);
  vitrine(v);
  autoschap(v);
  snoepschap(v);
  kranten(v);
  // een deur naar achteren, en een afvalbak
  v.doos(D - 0.03, D, 0, 2.08, -2.75, -1.85, K.ZWART);
  v.doos(D - 0.05, D - 0.01, 0.02, 2.04, -2.71, -1.89, K.WIT);
  buis(v, [D - 0.1, 1.05, -2.0], [D - 0.1, 1.05, -2.12], 0.01, K.STAAL);
  buis(v, [D - 0.1, 1.05, -2.0], [D - 0.04, 1.05, -2.0], 0.01, K.STAAL);
  v.rol([0.3, 0.35, -2.7], 1, 0.17, 0.35, K.STAAL, 24);
  v.rol([0.3, 0.71, -2.7], 1, 0.175, 0.015, K.ZWART, 24);
  return v;
}
/** glas voor de koeling en de vitrine */
export function glas() {
  const [a, , c, d] = MEUBELS.koeling,
    [p, q, , r] = MEUBELS.broodjes;
  return ruit([
    [
      [a - 0.015, 0.16, c],
      [a - 0.015, 0.16, d],
      [a - 0.015, 1.98, d],
      [a - 0.015, 1.98, c],
    ],
    [
      [p, 0.62, r - 0.01],
      [q, 0.62, r - 0.01],
      [q, 1.42, r - 0.06],
      [p, 1.42, r - 0.06],
    ],
  ]);
}
