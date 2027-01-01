// De huisartsenpraktijk als vormen: de wachthoek, het bureau, de onderzoeksbank, de kast met instrumenten en wat je vasthoudt.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken of namen.
import { doos, K as E, plant } from './eetvorm.js';
import { buis, neer } from './fietsmaakvorm.js';
import { MEUBELS, MIDDEN, SPULLEN, ZAAL } from './huisarts.js';
import { bol, draai, kussen } from './koffiekamer.js';
import { Vorm } from './vorm.js';
import { toeval } from './winkelbeeld.js';

export const K = {
  ...E,
  SCHERM: 40, // op het bureau
  METER: 41, // boven de bank
  BORDJES: 42, // namen boven de kast
  OGEN: 43, // de letterkaart
  POSTER: 44,
  BRIEF: 45,
  BLAUW: 46,
  LICHTBLAUW: 47,
  GEEL: 48,
  PAPIER: 49,
  HUID: 50,
  GLAS: 51,
  LENGTE: 52, // meetlat
  MAT: 53,
  WIJZER: 54, // cijfers op de thermometer
  TIJD: 55, // blaadjes in de wachthoek
  BLOK: 60, // en de vijf erna: speelgoed
};
const { diep: D, rechts: R, hoog: Y } = ZAAL;
export const PUI = [0.85, 2.5, 0.5, 2.05];
export const LAMPEN = [
  [1.9, 2.7, -2.4],
  [1.9, 2.7, 1.9],
  [5.4, 2.7, -2.0],
  [5.4, 2.7, 2.0],
  [7.1, 2.7, 0.3],
];
const BLAD = 0.92, // de kast
  TAFEL = 0.75; // het bureau
/** schermen en platen: twee maten breed, twee maten hoog, en waar het vlak zit */
export const SCHERM = [2.62, 3.18, 0.98, 1.32, 4.055],
  METER = [4.95, 6.25, 1.68, 2.24, -4.14],
  BORDJE = [0.42, 1.62, 1.84, 8.17], // half breed
  OGEN = [6.45, 7.15, 1.05, 2.05, 4.18],
  POSTER = [1.1, 2.3, 1.4, 2.2, -4.18],
  BRIEF = [0.15, 0.21];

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
/** een buis langs punten */
const slang = (v, L, r, k, n = 8) => L.slice(1).forEach((p, i) => buis(v, L[i], p, r, k, n));
const boog = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// ---- wat je vasthoudt: x is van je af, met het midden op 0 ----
function thermometer() {
  const v = new Vorm();
  kussen(v, -0.085, 0.045, -0.014, 0.014, -0.019, 0.019, K.WIT, 0.45);
  buis(v, [0.03, 0, 0], [0.1, 0, 0], 0.0075, K.WIT, 14, 0.005);
  buis(v, [0.1, 0, 0], [0.122, 0, 0], 0.005, K.STAAL, 14, 0.0035);
  v.doos(-0.045, 0.01, 0.0135, 0.0146, -0.011, 0.011, K.WIJZER);
  v.rol([-0.064, 0.0135, 0], 1, 0.007, 0.0022, K.BLAUW, 16);
  return v;
}
function oorlamp() {
  const v = new Vorm();
  // een handvat met een kop erop en een trechtertje opzij
  v.rol([0, -0.035, 0], 1, 0.0135, 0.07, K.ZWART, 20);
  for (let i = 0; i < 6; i++) v.rol([0, -0.09 + i * 0.012, 0], 1, 0.0143, 0.002, K.STAAL, 20);
  v.rol([0, 0.042, 0], 1, 0.011, 0.01, K.STAAL, 18);
  buis(v, [-0.022, 0.066, 0], [0.018, 0.066, 0], 0.021, K.ZWART, 22);
  buis(v, [0.018, 0.066, 0], [0.056, 0.066, 0], 0.016, K.ZWART, 20, 0.0035);
  v.rol([-0.022, 0.066, 0], 0, 0.021, 0.002, K.GLAS, 22);
  return v;
}
function stethoscoop() {
  const v = new Vorm(),
    oog = (s) =>
      slang(
        v,
        boog(10, (e) => [-0.005 - 0.02 * Math.sin(e * 3.1), 0.06 + 0.13 * e, s * (0.01 + 0.055 * Math.sin(e * 2.3))]),
        0.0042,
        K.STAAL,
      );
  for (const s of [-1, 1]) {
    oog(s);
    bol(v, [-0.006, 0.194, s * 0.051], [0.008, 0.009, 0.009], K.ZWART);
  }
  slang(
    v,
    boog(18, (e) => [0.02 * Math.sin(e * 6), 0.06 - 0.2 * e + 0.05 * e * e, 0.055 * Math.sin(e * 3.14)]),
    0.0065,
    K.BLAUW,
  );
  v.rol([0.0, -0.098, 0.0], 0, 0.023, 0.006, K.STAAL, 26);
  v.rol([0.008, -0.098, 0.0], 0, 0.019, 0.0025, K.WIT, 26);
  return v;
}
function bloeddruk() {
  const v = new Vorm();
  // de band om de arm, met een slang naar het knijpballetje en de wijzerplaat
  draai(
    v,
    [0, -0.02, 0],
    [
      [0.05, 0],
      [0.056, 0.01],
      [0.057, 0.11],
      [0.05, 0.12],
      [0.046, 0.11],
      [0.046, 0.01],
      [0.05, 0],
    ],
    K.BLAUW,
    30,
  );
  v.doos(0.052, 0.06, 0.0, 0.08, -0.02, 0.02, K.LICHTBLAUW);
  slang(
    v,
    boog(12, (e) => [-0.05 - 0.03 * Math.sin(e * 3.1), 0.02 - 0.1 * Math.sin(e * 1.6), 0.03 + 0.08 * e]),
    0.005,
    K.ZWART,
  );
  bol(v, [-0.05, -0.105, 0.115], [0.02, 0.032, 0.02], K.ZWART, 16);
  v.rol([-0.065, 0.03, 0.09], 0, 0.026, 0.008, K.STAAL, 26);
  v.rol([-0.074, 0.03, 0.09], 0, 0.023, 0.001, K.WIT, 26);
  buis(v, [-0.076, 0.03, 0.09], [-0.076, 0.045, 0.078], 0.0012, K.ROOD, 5);
  return v;
}
function pleister() {
  const v = new Vorm();
  v.doos(-0.03, 0.03, -0.05, 0.04, -0.06, 0.06, K.WIT);
  v.doos(-0.031, 0.031, -0.02, 0.01, -0.061, 0.061, K.ROOD);
  // een paar pleisters steken eruit
  for (const [x, z, h] of [
    [-0.012, -0.02, 0.035],
    [0.008, 0.015, 0.05],
  ]) {
    v.doos(x - 0.0012, x + 0.0012, 0.03, 0.04 + h, z - 0.012, z + 0.012, K.HUID);
    v.rol([x, 0.04 + h, z], 0, 0.012, 0.0012, K.HUID, 16);
    v.doos(x - 0.0016, x + 0.0016, 0.045, 0.045 + h * 0.4, z - 0.008, z + 0.008, K.PAPIER);
  }
  return v;
}
function briefje() {
  const v = new Vorm(),
    [b, h] = BRIEF;
  v.doos(-0.0015, 0.0015, -h / 2, h / 2, -b / 2, b / 2, K.BRIEF);
  return v;
}
export const SPUL = { thermometer, oorlamp, stethoscoop, bloeddruk, pleister, briefje };

// ---- meubels ----
function wachthoek(v) {
  const [a, b, c, d] = MEUBELS.stoelen;
  // vier stoelen op een rij
  for (let i = 0; i < 4; i++) {
    const x = a + 0.29 + i * 0.575;
    kussen(v, x - 0.235, x + 0.235, 0.42, 0.475, c + 0.13, d + 0.02, i % 2 ? K.LICHTBLAUW : K.BLAUW, 0.3);
    kussen(v, x - 0.225, x + 0.225, 0.5, 0.9, c + 0.1, c + 0.15, i % 2 ? K.LICHTBLAUW : K.BLAUW, 0.3);
    for (const s of [-1, 1]) {
      buis(v, [x + s * 0.2, 0, d - 0.04], [x + s * 0.2, 0.42, d - 0.06], 0.011, K.STAAL);
      buis(v, [x + s * 0.2, 0, c + 0.12], [x + s * 0.2, 0.9, c + 0.09], 0.011, K.STAAL);
    }
  }
  // tafeltje met blaadjes
  const [p, q, r, s] = MEUBELS.lectuur,
    [mx, mz] = [(p + q) / 2, (r + s) / 2];
  v.rol([mx, 0.43, mz], 1, 0.3, 0.015, K.HOUT, 36);
  v.rol([mx, 0.21, mz], 1, 0.03, 0.21, K.STAAL, 16);
  v.rol([mx, 0.01, mz], 1, 0.19, 0.01, K.STAAL, 28);
  for (let i = 0; i < 5; i++) {
    const h = 0.5 + i * 1.3,
      m = [mx + 0.11 * Math.cos(i * 2.1), 0.448 + i * 0.005, mz + 0.11 * Math.sin(i * 2.1)];
    v.blok(
      m,
      [0.075 * Math.cos(h), 0, 0.075 * Math.sin(h)],
      [0, 0.0022, 0],
      [-0.1 * Math.sin(h), 0, 0.1 * Math.cos(h)],
      K.TIJD,
    );
  }
  // wand met matglas tussen wachten en onderzoeken
  const [w0, w1, w2, w3] = MEUBELS.wand;
  v.doos(w0 + 0.02, w1 - 0.02, 0, 1.1, w2, w3, K.WIT);
  v.doos(w0 + 0.045, w1 - 0.045, 1.1, 2.1, w2, w3, K.GLAS);
  v.doos(w0, w1, 1.08, 1.13, w2, w3, K.HOUT);
  v.doos(w0, w1, 2.1, 2.15, w2, w3, K.HOUT);
  v.doos(w0, w1, 0, 2.15, w3 - 0.05, w3, K.HOUT);
  v.doos(w0 + 0.03, w1 - 0.03, 1.1, 2.1, (w2 + w3) / 2 - 0.02, (w2 + w3) / 2 + 0.02, K.HOUT);
  const [x0, x1, y0, y1, pz] = POSTER;
  v.doos(x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, -4.2, pz - 0.002, K.HOUT);
  vlakz(v, pz, y0, y1, x0, x1, 1, K.POSTER);
  plant(v, 0.47, -3.72, 1.1);
  // speelhoek: een kleed, een laag tafeltje en blokken
  const [s0, s1, s2, s3] = MEUBELS.speel,
    [tx, tz] = [(s0 + s1) / 2, (s2 + s3) / 2];
  v.rol([tx, 0.006, tz], 1, 0.85, 0.006, K.GEEL, 48);
  v.rol([tx, 0.4, tz], 1, 0.42, 0.018, K.WIT, 40);
  for (let i = 0; i < 4; i++) {
    const h = (i * Math.PI) / 2 + 0.78;
    buis(
      v,
      [tx + 0.34 * Math.cos(h), 0, tz + 0.34 * Math.sin(h)],
      [tx + 0.27 * Math.cos(h), 0.39, tz + 0.27 * Math.sin(h)],
      0.02,
      K.HOUT,
      12,
    );
  }
  for (const [i, [x, y, z]] of [
    [-0.12, 0, -0.1],
    [-0.02, 0, -0.13],
    [-0.07, 1, -0.11],
    [0.16, 0, 0.1],
    [0.02, 0, 0.18],
    [-0.19, 0, 0.12],
  ].entries()) {
    const h = i * 0.7,
      m = 0.036;
    v.blok(
      [tx + x, 0.418 + m + y * 2 * m, tz + z],
      [m * Math.cos(h), 0, m * Math.sin(h)],
      [0, m, 0],
      [-m * Math.sin(h), 0, m * Math.cos(h)],
      K.BLOK + (i % 6),
    );
  }
  // kralen op een gebogen draad
  const draad = boog(24, (e) => [
    tx + 0.12 + 0.05 * Math.sin(e * 9),
    0.42 + 0.2 * Math.sin(e * 3.14),
    tz - 0.18 + 0.26 * e,
  ]);
  slang(v, draad, 0.004, K.ROOD);
  for (const i of [4, 5, 6, 7, 16, 17]) bol(v, draad[i], [0.016, 0.016, 0.016], K.BLOK + (i % 6), 10);
}
function bureau(v) {
  const [a, b, c, d] = MEUBELS.bureau;
  v.doos(a, b, TAFEL - 0.035, TAFEL, c, d, K.HOUT);
  v.doos(a + 0.02, a + 0.05, 0.08, TAFEL - 0.035, c + 0.04, d, K.WIT);
  v.doos(a + 0.04, b - 0.04, 0, TAFEL - 0.035, c + 0.02, c + 0.06, K.WIT);
  v.doos(a + 0.08, b - 0.04, 0.06, TAFEL - 0.05, d - 0.5, d - 0.02, K.WIT);
  for (let i = 0; i < 3; i++) {
    const y = 0.09 + i * 0.205;
    v.doos(b - 0.04, b - 0.025, y, y + 0.19, d - 0.49, d - 0.03, K.LICHTBLAUW);
    buis(v, [b - 0.01, y + 0.14, d - 0.33], [b - 0.01, y + 0.14, d - 0.19], 0.005, K.STAAL);
  }
  const [z0, z1, y0, y1, x] = SCHERM,
    m = (z0 + z1) / 2;
  v.doos(x - 0.04, x - 0.003, y0 - 0.015, y1 + 0.015, z0 - 0.015, z1 + 0.015, K.ZWART);
  vlakx(v, x, y0, y1, z0, z1, 1, K.SCHERM);
  v.doos(x - 0.07, x - 0.035, TAFEL, 1.15, m - 0.025, m + 0.025, K.STAAL);
  v.doos(x - 0.13, x + 0.05, TAFEL, TAFEL + 0.012, m - 0.12, m + 0.12, K.STAAL);
  // toetsenbord, muis, telefoon en een printer
  v.doos(4.14, 4.28, TAFEL, TAFEL + 0.018, m - 0.2, m + 0.2, K.ZWART);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 13; j++)
      v.doos(
        4.15 + i * 0.031,
        4.175 + i * 0.031,
        TAFEL + 0.018,
        TAFEL + 0.024,
        m - 0.19 + j * 0.0293,
        m - 0.166 + j * 0.0293,
        K.PAPIER,
      );
  kussen(v, 4.17, 4.27, TAFEL, TAFEL + 0.03, m - 0.32, m - 0.26, K.ZWART, 0.6);
  v.doos(3.7, 4.1, TAFEL, TAFEL + 0.2, 3.62, 4.08, K.WIT);
  v.doos(4.1, 4.2, TAFEL + 0.05, TAFEL + 0.06, 3.7, 4.0, K.ZWART);
  v.doos(4.02, 4.19, TAFEL + 0.06, TAFEL + 0.066, 3.74, 3.95, K.PAPIER);
  v.doos(3.72, 4.0, TAFEL + 0.2, TAFEL + 0.205, 3.66, 4.04, K.ZWART);
  v.doos(3.74, 3.94, TAFEL, TAFEL + 0.05, 2.06, 2.22, K.ZWART);
  kussen(v, 3.73, 3.95, TAFEL + 0.06, TAFEL + 0.1, 2.07, 2.12, K.ZWART, 0.4);
  v.rol([3.8, TAFEL + 0.05, 2.38], 1, 0.035, 0.05, K.BLAUW, 20);
  for (let i = 0; i < 5; i++)
    buis(
      v,
      [3.8, TAFEL + 0.02, 2.38],
      [3.8 + 0.03 * Math.cos(i * 2.4), TAFEL + 0.17, 2.38 + 0.03 * Math.sin(i * 2.4)],
      0.004,
      K.BLOK + i,
      8,
    );
  // jouw kruk, aan de kant
  v.rol([5.0, 0.52, 3.85], 1, 0.19, 0.035, K.BLAUW, 30);
  v.rol([5.0, 0.28, 3.85], 1, 0.025, 0.22, K.STAAL, 14);
  for (let i = 0; i < 5; i++) {
    const h = i * 1.2566;
    buis(v, [5.0, 0.08, 3.85], [5.0 + 0.21 * Math.cos(h), 0.05, 3.85 + 0.21 * Math.sin(h)], 0.014, K.STAAL);
    bol(v, [5.0 + 0.21 * Math.cos(h), 0.025, 3.85 + 0.21 * Math.sin(h)], [0.025, 0.025, 0.025], K.ZWART, 8);
  }
}
function onderzoek(v) {
  const [a, b, c, d] = MEUBELS.bank,
    h = 0.58;
  for (const x of [a + 0.15, b - 0.15])
    for (const z of [c + 0.1, d - 0.12]) buis(v, [x, 0, z], [x, h - 0.1, z], 0.022, K.STAAL, 12);
  for (const z of [c + 0.1, d - 0.12]) buis(v, [a + 0.15, 0.2, z], [b - 0.15, 0.2, z], 0.016, K.STAAL);
  v.doos(a + 0.03, b - 0.03, h - 0.12, h - 0.08, c + 0.03, d - 0.03, K.WIT);
  kussen(v, a + 0.6, b, h - 0.08, h, c, d, K.BLAUW, 0.22);
  // het hoofdeind staat schuin omhoog
  const e = new Vorm();
  kussen(e, -0.3, 0.3, -0.04, 0.04, -0.375, 0.375, K.BLAUW, 0.22);
  const eerste = v.K.length,
    [cc, ss] = [Math.cos(-0.5), Math.sin(-0.5)];
  neer(v, e, [a + 0.33, h + 0.1, (c + d) / 2]);
  for (let i = eerste; i < v.K.length; i++) {
    const draait = (A, mx, my) => {
      const x = A[3 * i] - mx,
        y = A[3 * i + 1] - my;
      A[3 * i] = mx + x * cc - y * ss;
      A[3 * i + 1] = my + x * ss + y * cc;
    };
    draait(v.P, a + 0.33, h + 0.1);
    draait(v.N, 0, 0);
  }
  // schoon papier eroverheen
  v.doos(a + 0.62, b - 0.04, h, h + 0.004, c + 0.1, d - 0.08, K.PAPIER);
  // een opstapje
  v.doos(6.2, 6.6, 0, 0.18, d + 0.0, d + 0.02, K.STAAL);
  const [x0, x1, y0, y1, z] = METER;
  v.doos(x0 - 0.04, x1 + 0.04, y0 - 0.04, y1 + 0.04, -4.2, z - 0.003, K.ZWART);
  vlakz(v, z, y0, y1, x0, x1, 1, K.METER);
  // een lamp op een arm
  buis(v, [4.3, 0, -3.95], [4.3, 1.7, -3.95], 0.016, K.STAAL);
  v.rol([4.3, 0.015, -3.95], 1, 0.16, 0.015, K.STAAL, 24);
  buis(v, [4.3, 1.7, -3.95], [4.62, 1.95, -3.75], 0.011, K.STAAL);
  buis(v, [4.62, 1.95, -3.75], [4.78, 1.8, -3.6], 0.03, K.WIT, 20, 0.085);
  v.blok([4.786, 1.794, -3.594], [0.04, 0.03, 0], [0, 0.03, 0.03], [0.005, -0.005, 0.005], K.LAMP);
}
function kast(v) {
  const [a, b, c, d] = MEUBELS.kast;
  v.doos(a + 0.05, b, 0, 0.1, c + 0.02, d - 0.02, K.ZWART);
  v.doos(a + 0.03, b, 0.1, BLAD - 0.04, c, d, K.WIT);
  v.doos(a, b, BLAD - 0.04, BLAD, c - 0.02, d + 0.02, K.HOUT);
  const [half, y0, y1, x] = BORDJE;
  SPULLEN.forEach((s, i) => {
    const z = MIDDEN[i];
    for (const [q, w] of [
      [0.13, 0.38],
      [0.4, 0.63],
      [0.65, 0.86],
    ]) {
      v.doos(a + 0.012, a + 0.03, q, w, z - 0.47, z + 0.47, K.LICHTBLAUW);
      buis(v, [a - 0.01, w - 0.06, z - 0.09], [a - 0.01, w - 0.06, z + 0.09], 0.006, K.STAAL);
    }
    v.doos(x, b, y0 - 0.02, y1 + 0.02, z - half - 0.02, z + half + 0.02, K.HOUT);
    vlakx(v, x - 0.002, y0, y1, z - half, z + half, -1, K.BORDJES);
    // een blad van staal met het instrument erop
    v.doos(a + 0.1, a + 0.44, BLAD, BLAD + 0.008, z - 0.2, z + 0.2, K.STAAL);
    v.doos(a + 0.1, a + 0.44, BLAD + 0.008, BLAD + 0.02, z - 0.2, z - 0.192, K.STAAL);
    v.doos(a + 0.1, a + 0.44, BLAD + 0.008, BLAD + 0.02, z + 0.192, z + 0.2, K.STAAL);
    const ding = SPUL[s](),
      y = { thermometer: 0.023, oorlamp: 0.13, stethoscoop: 0.13, bloeddruk: 0.15, pleister: 0.06 }[s];
    neer(
      v,
      ding,
      [a + 0.26, BLAD + y, z],
      s === 'thermometer' ? 1.3 : s === 'pleister' ? 0.3 : 0.5,
      s === 'thermometer' ? 1.3 : 1,
    );
  });
  // potjes met watten en spatels ertussen
  for (let i = 0; i < 4; i++) {
    const z = (MIDDEN[i] + MIDDEN[i + 1]) / 2;
    v.rol([a + 0.4, BLAD + 0.07, z], 1, 0.055, 0.07, i % 2 ? K.STAAL : K.WIT, 24);
    v.rol([a + 0.4, BLAD + 0.148, z], 1, 0.058, 0.008, i % 2 ? K.ZWART : K.BLAUW, 24);
  }
  // planken met mappen en doosjes
  v.doos(b - 0.28, b, 2.05, 2.08, c, d, K.HOUT);
  for (let i = 0; i < 60; i++) {
    const z = c + 0.06 + i * 0.082;
    if (toeval(i, 3) < 0.1) continue;
    v.doos(
      b - 0.25,
      b - 0.03,
      2.08,
      2.3 + 0.1 * toeval(i >> 2, 8),
      z,
      z + 0.07,
      [K.BLAUW, K.WIT, K.LICHTBLAUW, K.GEEL, K.ROOD][(i >> 2) % 5],
    );
  }
}
function rechterkant(v) {
  // de letterkaart en een weegschaal met een meetlat
  const [x0, x1, y0, y1, z] = OGEN;
  v.doos(x0 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, z + 0.002, R, K.STAAL);
  vlakz(v, z, y0, y1, x0, x1, -1, K.OGEN);
  const [a, b, c, d] = MEUBELS.weeg,
    m = (a + b) / 2;
  kussen(v, a + 0.08, b - 0.08, 0, 0.08, c + 0.04, d - 0.15, K.WIT, 0.3);
  v.doos(a + 0.13, b - 0.13, 0.08, 0.085, c + 0.08, d - 0.2, K.ZWART);
  v.doos(m - 0.035, m + 0.035, 0.05, 2.0, d - 0.06, d - 0.03, K.LENGTE);
  v.doos(m - 0.06, m + 0.06, 1.3, 1.33, d - 0.3, d - 0.02, K.BLAUW);
  // wasbak met een kraan, een pompje en een rol papier
  const [p, q, r, s] = MEUBELS.wasbak;
  v.doos(p + 0.03, q, 0.1, 0.82, r + 0.02, s, K.WIT);
  v.doos(p, q, 0.82, 0.86, r, s, K.HOUT);
  kussen(v, p + 0.1, q - 0.14, 0.84, 0.95, r + 0.2, s - 0.25, K.WIT, 0.3);
  v.rol([(p + q) / 2 - 0.03, 0.949, (r + s) / 2], 1, 0.14, 0.004, K.STAAL, 28);
  slang(
    v,
    [
      [q - 0.08, 0.86, (r + s) / 2],
      [q - 0.08, 1.14, (r + s) / 2],
      [q - 0.14, 1.19, (r + s) / 2],
      [q - 0.26, 1.18, (r + s) / 2],
      [q - 0.28, 1.13, (r + s) / 2],
    ],
    0.014,
    K.STAAL,
    12,
  );
  v.rol([q - 0.12, 0.93, r + 0.1], 1, 0.035, 0.07, K.LICHTBLAUW, 20);
  buis(v, [q - 0.12, 1.0, r + 0.1], [q - 0.12, 1.05, r + 0.1], 0.006, K.WIT);
  buis(v, [q - 0.12, 1.05, r + 0.1], [q - 0.18, 1.045, r + 0.1], 0.006, K.WIT);
  v.doos(q - 0.02, q - 0.005, 1.25, 2.0, r + 0.15, s - 0.2, K.STAAL);
  v.doos(q - 0.13, q, 1.25, 1.55, r - 0.02, r + 0.13, K.WIT);
  v.rol([q - 0.3, 0.3, r - 0.2 + 0.03], 1, 0.14, 0.3, K.STAAL, 24);
}
export function zaal() {
  const v = new Vorm();
  doos(v, ZAAL, PUI);
  v.doos(0.05, 1.0, 0.001, 0.012, -0.65, 0.65, K.MAT);
  for (const [x, , z] of LAMPEN) {
    v.doos(x - 0.33, x + 0.33, Y - 0.025, Y, z - 0.33, z + 0.33, K.STAAL);
    v.doos(x - 0.3, x + 0.3, Y - 0.029, Y - 0.025, z - 0.3, z + 0.3, K.LAMP);
  }
  // houten plinten
  v.doos(D - 0.015, D, 0, 0.09, -R, R, K.WIT);
  for (const s of [-1, 1])
    v.doos(0, D, 0, 0.09, Math.min(s * R, s * (R - 0.015)), Math.max(s * R, s * (R - 0.015)), K.WIT);
  // deur naar de andere kamer
  v.doos(D - 0.03, D, 0, 2.1, -3.45, -2.5, K.HOUT);
  v.doos(D - 0.05, D - 0.01, 0.02, 2.05, -3.4, -2.55, K.LICHTBLAUW);
  buis(v, [D - 0.1, 1.05, -2.64], [D - 0.1, 1.05, -2.78], 0.01, K.STAAL);
  buis(v, [D - 0.1, 1.05, -2.64], [D - 0.04, 1.05, -2.64], 0.01, K.STAAL);
  wachthoek(v);
  bureau(v);
  onderzoek(v);
  kast(v);
  rechterkant(v);
  return v;
}
