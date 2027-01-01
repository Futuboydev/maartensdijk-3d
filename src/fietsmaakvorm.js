// De fietsenmaker als vormen: fietsen in losse delen, de standaard, de werkbank met gereedschap en de bak water. Maten in de winkel:
// x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Een fiets heeft eigen maten: x = vooruit, z = rechts. Alles is bedacht,
// zonder merken.
import { doos, K as E } from './eetvorm.js';
import { MEUBELS, PLEK, ZAAL } from './fietsenmaker.js';
import { bol, draai, kussen } from './koffiekamer.js';
import { Vorm } from './vorm.js';
import { toeval } from './winkelbeeld.js';

export const K = {
  ...E,
  LAK: 40, // en de vijf erna; nummer 5 is de fiets van de klant
  RUBBER: 46,
  ZADEL: 47,
  VELG: 48,
  KETTING: 49,
  ACHTERLICHT: 50,
  KOPLAMP: 51, // in de winkel: uit
  BRANDT: 52, // de lamp van de fiets van de klant
  WATER: 53,
  SCHERM: 54,
  POSTER: 55, // en de volgende
  GAATJES: 57, // het bord met gereedschap
  BLAUW: 58, // kunststof bak en handvatten
  PLAKKER: 59,
  DOOSJE: 60, // en de drie erna
  METER: 64,
  BEL: 65, // luchtbel
  MAT: 66,
};
const { diep: D, links: L, rechts: R, hoog: Y } = ZAAL;
export const PUI = [0.5, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [1.9, 2.72, 0.9],
  [1.9, 2.72, 3.6],
  [5.0, 2.72, 4.4],
  [5.9, 2.72, 1.0],
  [6.5, 2.72, 2.9],
];
export const BANK = 0.92, // bovenkant werkbank
  TOON = 1.0,
  BORD = [-0.9, 3.5, 2.08, 2.5],
  SCHERM = [3.86, 1.16, 1.44, -1.16, -0.94, 0.5], // op de toonbank: midden, van en tot omhoog
  POSTERS = [
    [3.3, 4.9, 1.45, 2.25], // op de linkermuur: van en tot in de diepte, van en tot omhoog
    [5.6, 7.0, 1.2, 2.1], // op de rechtermuur
  ],
  STAND = [5.4, 0.34, 1.97], // hier hangt de fiets, zo hoog van de vloer
  BAK = [7.68, BANK, PLEK.bak[1]], // midden van de bak water
  WATER = BANK + 0.2,
  MAATBAK = [0.25, 0.42, 0.27]; // half diep, half breed, hoog

// ---- bouwstenen ----
/** ronde buis van a naar b */
export function buis(v, a, b, r, k, n = 8, r2 = r) {
  const d = b.map((q, i) => q - a[i]),
    l = Math.hypot(...d),
    e = d.map((q) => q / l),
    w = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
    kruis = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
    x = kruis(e, w),
    lx = Math.hypot(...x),
    u = x.map((q) => q / lx),
    t = kruis(e, u),
    eerste = v.K.length;
  for (let i = 0; i <= n; i++) {
    const h = (i / n) * 2 * Math.PI,
      m = u.map((q, j) => q * Math.cos(h) + t[j] * Math.sin(h));
    v.punt(
      a.map((q, j) => q + m[j] * r),
      m,
      k,
    );
    v.punt(
      b.map((q, j) => q + m[j] * r2),
      m,
      k,
    );
  }
  for (let i = 0; i < n; i++) {
    const q = eerste + i * 2;
    v.I.push(q, q + 1, q + 3, q, q + 3, q + 2);
  }
}
/** gebogen buis door de punten, met vloeiende bochten */
function bocht(v, P, r, k, n = 8, fijn = 5) {
  const q = (i) => P[Math.max(0, Math.min(P.length - 1, i))],
    S = [];
  for (let i = 0; i < P.length - 1; i++)
    for (let j = 0; j < fijn; j++) {
      const t = j / fijn;
      S.push(
        [0, 1, 2].map((a) => {
          const [p0, p1, p2, p3] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]];
          return (
            0.5 *
            (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)
          );
        }),
      );
    }
  S.push(P.at(-1));
  for (let i = 0; i < S.length - 1; i++) buis(v, S[i], S[i + 1], r, k, n);
}
/** ring om as z: straal R, dikte r, van hoek a tot b; plat rekt hem uit langs de as */
function ring(v, [x, y, z], R_, r, k, { n = 48, m = 8, a = 0, b = 2 * Math.PI, plat = 1 } = {}) {
  const eerste = v.K.length;
  for (let i = 0; i <= n; i++) {
    const h = a + ((b - a) * i) / n,
      [c, s] = [Math.cos(h), Math.sin(h)];
    for (let j = 0; j <= m; j++) {
      const g = (j / m) * 2 * Math.PI,
        [p, q] = [Math.cos(g), Math.sin(g)],
        d = R_ + r * p,
        l = Math.hypot(p, q / plat);
      v.punt([x + c * d, y + s * d, z + q * r * plat], [(c * p) / l, (s * p) / l, q / plat / l], k);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const q = eerste + i * (m + 1) + j;
      v.I.push(q, q + m + 1, q + m + 2, q, q + m + 2, q + 1);
    }
}
/** zet een vorm met eigen maten op plek p, gedraaid naar h, op schaal m en schuin (leunt opzij) */
export function neer(v, w, [l, y, r], h = 0, m = 1, schuin = 0) {
  const [c, s] = [Math.cos(h), Math.sin(h)],
    [cs, ss] = [Math.cos(schuin), Math.sin(schuin)],
    eerste = v.K.length,
    om = (a, b, d) => {
      const e = b * cs - d * ss,
        g = b * ss + d * cs;
      return [a * c - g * s, e, a * s + g * c];
    };
  for (let i = 0; i < w.K.length; i++) {
    const p = om(w.P[3 * i], w.P[3 * i + 1], w.P[3 * i + 2]);
    v.punt([l + p[0] * m, y + p[1] * m, r + p[2] * m], om(w.N[3 * i], w.N[3 * i + 1], w.N[3 * i + 2]), w.K[i]);
  }
  for (const q of w.I) v.I.push(q + eerste);
}
const maak = (f, ...q) => {
  const v = new Vorm();
  f(v, ...q);
  return v;
};

// ---- de fiets; x = vooruit, 0 = de trapas, y = vanaf de grond ----
export const WIEL = 0.345,
  ACHTER = [-0.47, WIEL, 0],
  VOOR = [0.63, WIEL, 0],
  TRAP = [0, 0.29, 0];
const ZIT = [-0.2, 0.8, 0], // bovenkant zitbuis
  HOOFD = [0.39, 0.86, 0], // bovenkant balhoofd
  NEK = [0.445, 0.69, 0], // onderkant
  STUUR = [0.345, 1.02, 0];
/** waar je iets doet, en waar het lampje en de bel zitten */
export const PUNT = {
  olie: [-0.22, 0.34, 0.06],
  lamp: [0.515, 0.755, 0],
  blokjes: [0.56, 0.69, 0],
  belletje: [0.335, 1.075, 0.15],
  ventiel: [VOOR[0], WIEL - 0.3, 0.02],
};
function frame(v, k, heren) {
  const b = (p, q, r, kk = k) => buis(v, p, q, r, kk, 10);
  b(TRAP, ZIT, 0.016);
  b(NEK, HOOFD, 0.02);
  b([0.4, 0.875, 0], [0.392, 0.855, 0], 0.024, K.STAAL);
  b([0.452, 0.675, 0], [0.444, 0.695, 0], 0.024, K.STAAL);
  if (heren) {
    b([-0.187, 0.77, 0], [0.397, 0.835, 0], 0.016);
    b(TRAP, [0.432, 0.725, 0], 0.019);
  } else {
    bocht(v, [TRAP, [0.2, 0.36, 0], [0.35, 0.53, 0], [0.435, 0.72, 0]], 0.018, k, 10);
    bocht(
      v,
      [
        [-0.1, 0.45, 0],
        [0.16, 0.49, 0],
        [0.31, 0.63, 0],
        [0.41, 0.8, 0],
      ],
      0.014,
      k,
      10,
    );
  }
  v.rol(TRAP, 2, 0.024, 0.038, k, 16);
  v.rol(TRAP, 2, 0.017, 0.055, K.STAAL, 14);
  for (const s of [-1, 1]) {
    const as = [ACHTER[0], ACHTER[1], s * 0.062];
    bocht(v, [[-0.02, 0.29, s * 0.03], [-0.12, 0.3, s * 0.052], as], 0.0095, k, 8, 3);
    bocht(v, [[-0.185, 0.75, s * 0.018], [-0.23, 0.68, s * 0.046], as], 0.008, k, 8, 3);
    v.rol([ACHTER[0], ACHTER[1], s * 0.071], 2, 0.013, 0.008, K.STAAL, 8);
    // spatbordstangen
    buis(v, as, [ACHTER[0] - 0.24, WIEL + 0.275, s * 0.026], 0.0024, K.STAAL, 5);
    // voorvork met een buiging naar voren
    const vk = [VOOR[0], VOOR[1], s * 0.052];
    bocht(v, [[0.462, 0.66, s * 0.036], [0.515, 0.52, s * 0.046], [0.575, 0.41, s * 0.051], vk], 0.0105, k, 8, 4);
    v.rol([VOOR[0], VOOR[1], s * 0.062], 2, 0.012, 0.008, K.STAAL, 8);
    buis(v, vk, [VOOR[0] + 0.17, WIEL + 0.325, s * 0.022], 0.0024, K.STAAL, 5);
    // bagagedrager
    bocht(
      v,
      [
        [-0.2, 0.735, s * 0.02],
        [-0.28, 0.752, s * 0.055],
        [-0.45, 0.755, s * 0.06],
        [-0.7, 0.755, s * 0.055],
      ],
      0.005,
      K.ZWART,
      6,
      4,
    );
    buis(v, [-0.6, 0.755, s * 0.058], [ACHTER[0], ACHTER[1] + 0.01, s * 0.075], 0.0045, K.ZWART, 6);
  }
  for (const x of [-0.34, -0.45, -0.56, -0.7]) buis(v, [x, 0.755, -0.057], [x, 0.755, 0.057], 0.0045, K.ZWART, 6);
  buis(v, [0.462, 0.665, -0.04], [0.462, 0.665, 0.04], 0.013, k, 10);
  // spatborden
  for (const [[x, y], a, b] of [
    [ACHTER, 0.55, 3.45],
    [VOOR, 0.5, 2.55],
  ])
    ring(v, [x, y, 0], WIEL + 0.022, 0.004, k, { n: 26, m: 8, a, b, plat: 7 });
  // zadelpen en zadel
  const top = [-0.243, 0.945, 0];
  buis(v, ZIT, top, 0.0125, K.STAAL, 12);
  v.rol([ZIT[0] + 0.002, ZIT[1] - 0.012, 0], 2, 0.011, 0.026, K.STAAL, 8);
  zadel(v, top);
  // stuur, met een bocht naar je toe
  buis(v, HOOFD, [0.352, 0.985, 0], 0.0125, K.STAAL, 12);
  buis(v, [0.352, 0.985, 0], STUUR, 0.016, K.STAAL, 12);
  for (const s of [-1, 1]) {
    const P = [STUUR, [0.36, 1.03, s * 0.09], [0.33, 1.05, s * 0.2], [0.2, 1.05, s * 0.285], [0.08, 1.035, s * 0.305]];
    bocht(v, P, 0.011, K.STAAL, 10, 6);
    bocht(
      v,
      [
        [0.2, 1.05, s * 0.285],
        [0.14, 1.044, s * 0.298],
        [0.07, 1.034, s * 0.306],
      ],
      0.0165,
      K.RUBBER,
      12,
      3,
    );
    // remhendel en kabel
    bocht(
      v,
      [
        [0.24, 1.035, s * 0.27],
        [0.2, 1.005, s * 0.3],
        [0.11, 0.995, s * 0.318],
      ],
      0.0055,
      K.STAAL,
      6,
      3,
    );
    bocht(
      v,
      [
        [0.25, 1.035, s * 0.265],
        [0.43, 1.03, s * 0.15],
        [0.47, 0.92, s * 0.04],
        [0.5, 0.745, s * 0.012],
      ],
      0.0027,
      K.ZWART,
      5,
      5,
    );
  }
  // remmen: twee armen om het voorwiel
  v.rol([0.51, 0.735, 0], 0, 0.009, 0.02, K.STAAL, 8);
  for (const s of [-1, 1])
    bocht(
      v,
      [
        [0.52, 0.735, 0],
        [0.53, 0.72, s * 0.04],
        [0.55, 0.685, s * 0.03],
      ],
      0.006,
      K.STAAL,
      6,
      4,
    );
  // achterlicht, kettingscherm en standaard
  kussen(v, -0.735, -0.705, 0.7, 0.745, -0.04, 0.04, K.ACHTERLICHT, 0.3);
  v.rol([ACHTER[0], ACHTER[1], -0.088], 2, 0.022, 0.008, K.STAAL, 14);
  buis(v, [-0.12, 0.27, -0.05], [-0.4, 0.2, -0.085], 0.008, K.STAAL, 8);
  bocht(
    v,
    [
      [0.1, 0.405, 0.064],
      [-0.05, 0.407, 0.066],
      [-0.3, 0.397, 0.072],
      [-0.46, 0.402, 0.072],
    ],
    0.005,
    k,
    6,
    3,
  );
}
function zadel(v, [x, y]) {
  // neus naar voren, achter breed
  const n = 14,
    m = 12,
    eerste = v.K.length,
    breed = (t) => 0.018 + 0.082 * Math.min(1, Math.max(0, (t - 0.2) / 0.6)) ** 1.6,
    P = (i, j) => {
      const t = i / n,
        h = (j / m) * Math.PI,
        eind = Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 1) ** 5));
      return [
        x + 0.15 - 0.27 * t,
        y + 0.02 + 0.035 * Math.sin(h) ** 0.6 * eind + 0.018 * t * t,
        -Math.cos(h) * breed(t) * eind,
      ];
    };
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const p = P(i, j),
        h = (j / m) * Math.PI;
      v.punt(p, [i < 2 ? 0.7 : i > n - 2 ? -0.7 : 0, Math.sin(h) + 0.2, -Math.cos(h)], K.ZADEL);
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const q = eerste + i * (m + 1) + j;
      v.I.push(q, q + m + 1, q + m + 2, q, q + m + 2, q + 1);
    }
  for (const s of [-1, 1]) {
    ring(v, [x - 0.07, y - 0.002, s * 0.045], 0.016, 0.004, K.STAAL, { n: 12, m: 5 });
    buis(v, [x + 0.12, y + 0.012, 0], [x - 0.09, y + 0.005, s * 0.045], 0.004, K.STAAL, 6);
  }
}
/** velg, spaken en naaf, om het midden; rol = met tandwiel */
function wiel(v, rol) {
  ring(v, [0, 0, 0], WIEL - 0.045, 0.009, K.VELG, { plat: 1.35 });
  v.rol([0, 0, 0], 2, 0.019, 0.034, K.STAAL, 14);
  for (const s of [-1, 1]) v.rol([0, 0, s * 0.03], 2, 0.027, 0.002, K.STAAL, 18);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * 2 * Math.PI,
      b = a + (i % 4 < 2 ? 0.55 : -0.55),
      z = i % 2 ? 0.029 : -0.029;
    buis(
      v,
      [0.024 * Math.cos(b), 0.024 * Math.sin(b), z],
      [0.294 * Math.cos(a), 0.294 * Math.sin(a), 0],
      0.0011,
      K.STAAL,
      3,
    );
  }
  for (const s of [-1, 1]) kussen(v, -0.03, 0.03, s * 0.17 - 0.009, s * 0.17 + 0.009, 0.012, 0.02, K.KOPLAMP, 0.5);
  if (rol) v.rol([0, 0, 0.045], 2, 0.036, 0.002, K.KETTING, 18);
}
const buitenband = (v) => ring(v, [0, 0, 0], WIEL - 0.02, 0.02, K.RUBBER, { n: 56, m: 10 });
function kruk(v) {
  const R_ = 0.086;
  ring(v, [0, 0, 0.046], R_, 0.003, K.KETTING, { n: 30, m: 5 });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    buis(v, [0, 0, 0.047], [R_ * Math.cos(a), R_ * Math.sin(a), 0.046], 0.005, K.STAAL, 6);
  }
  for (const s of [-1, 1]) {
    buis(v, [0, 0, s * 0.062], [s * 0.165, 0, s * 0.078], 0.0095, K.STAAL, 8, 0.0075);
    v.rol([0, 0, s * 0.062], 2, 0.014, 0.009, K.STAAL, 12);
    kussen(v, s * 0.165 - 0.045, s * 0.165 + 0.045, -0.012, 0.012, s * 0.128 - 0.04, s * 0.128 + 0.04, K.RUBBER, 0.3);
  }
}
/** de ketting om het tandwiel en het achterwiel, of er los onder */
function ketting(v, los) {
  const z = 0.0465,
    [ax, ay] = ACHTER,
    schakel = (P) => {
      for (let i = 0; i < P.length - 1; i++) buis(v, P[i], P[i + 1], i % 2 ? 0.0042 : 0.0055, K.KETTING, 5);
    },
    lijn = (a, b, n, zak = 0) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - zak * 4 * t * (1 - t), z];
      }),
    rond = (x, y, r, a, b, n) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const h = a + ((b - a) * i) / n;
        return [x + r * Math.cos(h), y + r * Math.sin(h), z];
      });
  if (los) {
    schakel(lijn([0.07, 0.235], [ax + 0.02, ay - 0.045], 30, 0.13));
    schakel(lijn([0.07, 0.235], [ax + 0.06, ay - 0.075], 30, 0.19));
    return;
  }
  schakel(lijn([-0.01, 0.376], [ax, ay + 0.037], 32));
  schakel(lijn([-0.01, 0.204], [ax, ay - 0.037], 32, 0.006));
  schakel(rond(0, 0.29, 0.087, -1.62, 1.62, 18));
  schakel(rond(ax, ay, 0.037, 1.57, 4.71, 8));
}
/** koplamp aan een steuntje voor het balhoofd */
function koplamp(v, k) {
  const [x, y] = PUNT.lamp;
  buis(v, [0.455, y + 0.005, 0], [x, y, 0], 0.006, K.STAAL, 6);
  const n = 16,
    prof = [
      [-0.035, 0.006],
      [-0.028, 0.02],
      [-0.005, 0.03],
      [0.026, 0.034],
      [0.03, 0.033],
    ],
    eerste = v.K.length;
  for (const [a, r] of prof)
    for (let j = 0; j <= n; j++) {
      const h = (j / n) * 2 * Math.PI;
      v.punt([x + 0.02 + a, y + r * Math.cos(h), r * Math.sin(h)], [-0.4, Math.cos(h), Math.sin(h)], K.STAAL);
    }
  for (let i = 0; i < prof.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const q = eerste + i * (n + 1) + j;
      v.I.push(q, q + n + 1, q + n + 2, q, q + n + 2, q + 1);
    }
  const mid = v.punt([x + 0.056, y, 0], [1, 0, 0], k),
    rand = Array.from({ length: n + 1 }, (_, j) => {
      const h = (j / n) * 2 * Math.PI;
      return v.punt([x + 0.05, y + 0.031 * Math.cos(h), 0.031 * Math.sin(h)], [1, 0, 0], k);
    });
  for (let j = 0; j < n; j++) v.I.push(mid, rand[j], rand[j + 1]);
}
const BELPROF = [
  [0.029, 0],
  [0.029, 0.005],
  [0.025, 0.017],
  [0.012, 0.025],
  [0, 0.027],
];
function belletje(v, [x, y, z] = [0, 0, 0]) {
  v.rol([x, y - 0.012, z], 1, 0.007, 0.012, K.ZWART, 10);
  draai(v, [x, y, z], BELPROF, K.STAAL, 24);
  v.rol([x, y + 0.028, z], 1, 0.005, 0.002, K.ZWART, 10);
  buis(v, [x, y - 0.004, z], [x - 0.036, y - 0.004, z + 0.012], 0.0035, K.STAAL, 6);
}
function remblok(v, [x, y, z], s = 1) {
  kussen(v, x - 0.027, x + 0.027, y - 0.006, y + 0.006, z - 0.006, z + 0.006, K.RUBBER, 0.4);
  buis(v, [x, y, z], [x, y, z + s * 0.022], 0.0035, K.STAAL, 6);
}
/** een hele fiets voor in de winkel; wat = { kleur, heren, krat } */
function helefiets(v, { kleur, heren, krat }) {
  frame(v, K.LAK + kleur, heren);
  for (const p of [ACHTER, VOOR]) {
    neer(v, maak(wiel, p === ACHTER), p);
    neer(v, maak(buitenband), p);
  }
  neer(v, maak(kruk), TRAP);
  ketting(v, false);
  koplamp(v, K.KOPLAMP);
  belletje(v, PUNT.belletje);
  if (krat) {
    // houten krat voorop
    const [x, y] = [0.62, 0.83];
    buis(v, [0.44, 0.8, 0], [x + 0.1, y, 0], 0.008, K.ZWART, 6);
    v.doos(x - 0.12, x + 0.15, y, y + 0.012, -0.19, 0.19, K.HOUT);
    for (let i = 0; i < 3; i++) {
      const h = y + 0.02 + i * 0.075;
      for (const s of [-1, 1]) v.doos(x - 0.12, x + 0.15, h, h + 0.06, s * 0.19 - 0.005, s * 0.19 + 0.005, K.HOUT);
      for (const q of [x - 0.12, x + 0.15]) v.doos(q - 0.005, q + 0.005, h, h + 0.06, -0.19, 0.19, K.HOUT);
    }
  }
}
/** losse delen van de fiets van de klant */
export const DEEL = {
  dames: () => maak(frame, K.LAK + 5, false),
  heren: () => maak(frame, K.LAK + 5, true),
  achter: () =>
    maak((v) => {
      wiel(v, true);
      buitenband(v);
    }),
  voor: () => maak(wiel),
  voorband: () => maak(buitenband),
  kruk: () => maak(kruk),
  ketting: () => maak(ketting, false),
  los: () => maak(ketting, true),
  koplamp: () => maak(koplamp, K.BRANDT),
  bel: () => maak(belletje, PUNT.belletje),
  blokken: () =>
    maak((v) => {
      for (const s of [-1, 1]) remblok(v, [0.548, 0.68, s * 0.022], s);
    }),
};

// ---- wat je vasthoudt; de oorsprong is waar je het vastpakt ----
const BINNEN = 0.255;
/** de binnenband om zijn midden, met het ventiel; het gat zit boven */
function binnenband(v) {
  ring(v, [0, 0, 0], BINNEN, 0.014, K.RUBBER, { n: 56, m: 10 });
  buis(v, [0, -BINNEN + 0.012, 0], [0, -BINNEN + 0.055, 0], 0.0035, K.STAAL, 8);
}
function plakker(v, [x, y, z] = [0, BINNEN, 0]) {
  const n = 12,
    r = 0.0168;
  // een rood lapje dat met de band meebuigt
  for (let i = 0; i < n; i++) {
    const a = (q) => ((q / n) * 2 - 1) * 1.9,
      P = (h, s) => [x + s * 0.022, y + r * Math.cos(h), z + r * Math.sin(h)],
      [p, q] = [a(i), a(i + 1)];
    v.vlak([P(p, -1), P(p, 1), P(q, 1), P(q, -1)], [0, Math.cos((p + q) / 2), Math.sin((p + q) / 2)], K.PLAKKER);
  }
}
function oliefles(v, [x, y, z] = [0, -0.08, 0]) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.028, 0],
      [0.03, 0.006],
      [0.03, 0.09],
      [0.022, 0.108],
      [0.011, 0.112],
    ],
    K.PLAKKER,
    20,
  );
  buis(v, [x, y + 0.11, z], [x, y + 0.165, z], 0.009, K.ZWART, 10, 0.0025);
  v.rol([x, y + 0.05, z], 1, 0.0304, 0.022, K.WIT, 20);
}
function lampje(v, [x, y, z] = [0, 0, 0]) {
  bol(v, [x, y + 0.02, z], [0.014, 0.017, 0.014], K.LAMP, 10);
  v.rol([x, y - 0.006, z], 1, 0.008, 0.012, K.STAAL, 12);
  v.rol([x, y - 0.02, z], 1, 0.004, 0.003, K.ZWART, 8);
}
function paar(v, [x, y, z] = [0, 0, 0]) {
  remblok(v, [x, y, z - 0.022], -1);
  remblok(v, [x, y, z + 0.022], 1);
}
const POMPHOOG = 0.62;
/** staande pomp zonder hendel: voet, buis en een meter */
function pompvoet(v, [x, y, z] = [0, 0, 0]) {
  for (const s of [-1, 1])
    kussen(v, x - 0.035, x + 0.035, y, y + 0.022, z + s * 0.065 - 0.06, z + s * 0.065 + 0.06, K.ZWART, 0.4);
  buis(v, [x, y + 0.01, z], [x, y + POMPHOOG, z], 0.018, K.PLAKKER, 14);
  v.rol([x, y + POMPHOOG, z], 1, 0.022, 0.014, K.ZWART, 14);
  v.rol([x - 0.03, y + 0.1, z], 0, 0.045, 0.014, K.ZWART, 24);
  v.vlak(
    [
      [x - 0.0455, y + 0.06, z - 0.04],
      [x - 0.0455, y + 0.06, z + 0.04],
      [x - 0.0455, y + 0.14, z + 0.04],
      [x - 0.0455, y + 0.14, z - 0.04],
    ],
    [-1, 0, 0],
    K.METER,
  );
}
/** de hendel, 0 = ingedrukt */
function hendel(v) {
  buis(v, [0, POMPHOOG - 0.35, 0], [0, POMPHOOG + 0.05, 0], 0.006, K.STAAL, 8);
  buis(v, [0, POMPHOOG + 0.055, -0.11], [0, POMPHOOG + 0.055, 0.11], 0.014, K.ZWART, 12);
}
export const DING = {
  band: () => maak(binnenband),
  plakker: () => maak(plakker),
  olie: () => maak(oliefles),
  lamp: () => maak(lampje),
  blokjes: () => maak(paar),
  belletje: () => maak(belletje),
  pomp: () => maak(pompvoet),
  hendel: () => maak(hendel),
  /** slang van de pomp naar het ventiel, in maten van de winkel */
  slang: () =>
    maak((v) => {
      const [a, , c] = POMPPLEK,
        r = STAND[2] - VOOR[0],
        y = STAND[1] + PUNT.ventiel[1];
      bocht(
        v,
        [
          [a, 0.09, c],
          [a - 0.05, 0.05, c + 0.1],
          [a - 0.2, 0.12, c + 0.16],
          [STAND[0] + 0.1, y - 0.1, r + 0.05],
          [STAND[0] + 0.01, y, r],
        ],
        0.006,
        K.ZWART,
        7,
        8,
      );
      buis(v, [STAND[0] + 0.01, y - 0.02, r], [STAND[0] + 0.005, y + 0.035, r], 0.01, K.ZWART, 8);
    }),
  bubbel: () => maak((v) => bol(v, [0, 0, 0], [0.011, 0.009, 0.011], K.BEL, 8)),
};
export const POMPPLEK = [5.98, 0, 1.22];

// ---- de winkel ----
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

export function zaal() {
  const v = new Vorm();
  doos(v, ZAAL, PUI);
  for (const [x, , z] of LAMPEN) {
    v.doos(x - 0.09, x + 0.09, Y - 0.1, Y - 0.06, z - 0.75, z + 0.75, K.ZWART);
    v.doos(x - 0.07, x + 0.07, Y - 0.105, Y - 0.099, z - 0.72, z + 0.72, K.LAMP);
    for (const s of [-0.5, 0.5]) buis(v, [x, Y, z + s], [x, Y - 0.07, z + s], 0.005, K.STAAL, 6);
  }
  // plinten
  v.doos(0, D, 0, 0.09, L, L + 0.015, K.ZWART);
  v.doos(0, D, 0, 0.09, R - 0.015, R, K.ZWART);
  v.doos(D - 0.015, D, 0, 0.09, L, R, K.ZWART);
  fietsen(v);
  toonbank(v);
  schap(v);
  standaard(v);
  werkbank(v);
  gereedschap(v);
  banden(v);
  posters(v);
  return v;
}
function fietsen(v) {
  // twee in de etalage op een laag podium, een rij langs de muur en een kinderfiets ertussen
  const [a, b, c, d] = MEUBELS.etalage;
  v.doos(a, b, 0, 0.1, c, d, K.HOUT);
  neer(v, maak(helefiets, { kleur: 0, heren: false, krat: true }), [0.62, 0.1, 2.0], Math.PI / 2, 1, 0.1);
  neer(v, maak(helefiets, { kleur: 3, heren: true }), [0.62, 0.1, 4.1], Math.PI / 2, 1, 0.1);
  const [e, f] = MEUBELS.rek;
  for (const z of [4.85, 5.95]) buis(v, [e, 0.03, z], [f, 0.03, z], 0.018, K.STAAL, 8);
  [
    [1, 1, 1],
    [4, 0, 1],
    [2, 0, 0.72],
    [0, 1, 1],
    [3, 0, 1],
  ].forEach(([kleur, heren, m], i) => {
    const x = e + 0.32 + i * 0.59;
    neer(
      v,
      maak(helefiets, { kleur, heren: !!heren, krat: i === 4 }),
      [x, 0.02, 6.14 - 0.98 * m],
      Math.PI / 2,
      m,
      0.05,
    );
    for (const s of [-1, 1]) buis(v, [x + s * 0.035, 0.03, 5.95], [x + s * 0.035, 0.42, 5.95], 0.006, K.STAAL, 6);
    // prijskaartje aan het stuur
    v.doos(x + 0.1, x + 0.16, 0.8 * m, 0.88 * m, 6.14 - 0.66 * m, 6.142 - 0.66 * m, K.WIT);
  });
}
function toonbank(v) {
  const [a, b, c, d] = MEUBELS.toonbank;
  v.doos(a + 0.05, b - 0.05, 0, 0.1, c, d - 0.05, K.ZWART);
  v.doos(a, b, 0.1, TOON - 0.04, c, d - 0.02, K.DONKER);
  for (let x = a + 0.05; x < b; x += 0.1) v.doos(x - 0.04, x + 0.04, 0.12, TOON - 0.06, d - 0.02, d - 0.006, K.HOUT);
  v.doos(a - 0.03, b + 0.03, TOON - 0.04, TOON, c, d + 0.02, K.HOUT);
  // kassa met scherm, naar de winkel gekeerd
  const [x, y0, y1, r0, , w] = SCHERM;
  v.doos(x - 0.12, x + 0.12, TOON, TOON + 0.012, r0 - 0.08, r0 + 0.1, K.ZWART);
  buis(v, [x, TOON, r0], [x, y0 + 0.1, r0], 0.016, K.ZWART, 10);
  kussen(v, x - w / 2 - 0.015, x + w / 2 + 0.015, y0 - 0.015, y1 + 0.015, r0 + 0.005, r0 + 0.035, K.ZWART, 0.1);
  vlakz(v, r0 + 0.037, y0, y1, x - w / 2, x + w / 2, 1, K.SCHERM);
  kussen(v, 4.32, 4.4, TOON, TOON + 0.03, -0.98, -0.84, K.ZWART, 0.3);
  // bakje met reflectoren en een rijtje bellen
  v.doos(3.38, 3.62, TOON, TOON + 0.05, -1.0, -0.8, K.BLAUW);
  for (let i = 0; i < 8; i++)
    kussen(
      v,
      3.4 + 0.05 * (i % 4),
      3.44 + 0.05 * (i % 4),
      TOON + 0.045,
      TOON + 0.075,
      -0.97 + 0.08 * (i >> 2),
      -0.91 + 0.08 * (i >> 2),
      i % 3 ? K.ACHTERLICHT : K.KOPLAMP,
      0.5,
    );
  for (let i = 0; i < 4; i++) belletje(v, [4.52 + i * 0.09, TOON + 0.026, -0.9]);
}
function schap(v) {
  const [a, b, c, d] = MEUBELS.schap;
  for (const y of [0.1, 0.62, 1.12, 1.6]) v.doos(a, b, y, y + 0.03, c, d, K.HOUT);
  for (const x of [a, (a + b) / 2, b]) v.doos(x - 0.015, x + 0.015, 0, 2.0, c, d, K.ZWART);
  const plek = (i, n) => a + 0.12 + (i * (b - a - 0.24)) / (n - 1);
  // helmen, doosjes, fietstassen en flesjes
  for (let i = 0; i < 7; i++) helm(v, [plek(i, 7), 1.63, (c + d) / 2 + 0.01], K.LAK + ((i * 3) % 5));
  for (let i = 0; i < 12; i++) {
    const h = 0.16 + 0.12 * toeval(i, 1),
      x = plek(i, 12);
    v.doos(x - 0.055, x + 0.055, 1.15, 1.15 + h, c + 0.05, d - 0.04, K.DOOSJE + ((i * 7) % 4));
  }
  for (let i = 0; i < 5; i++) {
    const x = plek(i, 5),
      k = [K.ZWART, K.LAK + 1, K.ZADEL, K.LAK + 2, K.ZWART][i];
    kussen(v, x - 0.15, x + 0.15, 0.65, 0.95, c + 0.06, d - 0.03, k, 0.3);
    kussen(v, x - 0.155, x + 0.155, 0.84, 0.965, c + 0.05, d - 0.015, k, 0.25);
    for (const s of [-1, 1])
      v.doos(x + s * 0.08 - 0.012, x + s * 0.08 + 0.012, 0.76, 0.94, d - 0.018, d - 0.012, K.STAAL);
  }
  for (let i = 0; i < 6; i++)
    neer(v, maak(ring, [0, 0, 0], 0.11, 0.02, K.RUBBER, { n: 26 }), [plek(i, 6), 0.265, c + 0.17], 0.5);
}
function helm(v, [x, y, z], k) {
  const n = 18,
    m = 7,
    eerste = v.K.length;
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const t = (i / m) * 1.5,
        h = (j / n) * 2 * Math.PI,
        d = [Math.sin(t) * Math.cos(h), Math.cos(t), Math.sin(t) * Math.sin(h)];
      v.punt([x + d[0] * 0.095, y + 0.03 + d[1] * 0.12, z + d[2] * 0.13], d, k);
    }
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++) {
      const q = eerste + i * (n + 1) + j;
      v.I.push(q, q + n + 1, q + n + 2, q, q + n + 2, q + 1);
    }
  for (const s of [-1, 0, 1]) {
    // donkere luchtgaten van voor naar achter
    const P = Array.from({ length: 6 }, (_, i) => {
      const t = -0.95 + i * 0.38;
      return [x + s * 0.045 * Math.cos(t), y + 0.033 + 0.12 * Math.cos(t) * (s ? 0.9 : 1), z + 0.13 * Math.sin(t)];
    });
    for (let i = 0; i < 5; i++) buis(v, P[i], P[i + 1], 0.009, K.ZWART, 6);
  }
}
function standaard(v) {
  const [x, y, z] = STAND,
    px = x - 0.16,
    pz = z + 0.34;
  for (const h of [0.9, 2.4, 3.7, 5.3])
    buis(v, [px, 0.05, pz], [px + 0.33 * Math.cos(h), 0.02, pz + 0.33 * Math.sin(h)], 0.016, K.BLAUW, 10);
  v.rol([px, 0.06, pz], 1, 0.04, 0.05, K.BLAUW, 16);
  buis(v, [px, 0.05, pz], [px, 1.5, pz], 0.022, K.BLAUW, 14);
  v.rol([px, 1.5, pz], 1, 0.026, 0.012, K.ZWART, 14);
  // de klem houdt de zadelpen vast
  const hoog = y + 0.87;
  v.rol([px, hoog, pz], 1, 0.032, 0.05, K.ZWART, 14);
  buis(v, [px, hoog, pz], [x, hoog, z + 0.28], 0.016, K.STAAL, 12);
  kussen(v, x - 0.035, x + 0.035, hoog - 0.045, hoog + 0.045, z + 0.19, z + 0.29, K.ZWART, 0.3);
  // rubber mat eronder
  v.doos(5.0, 6.7, 0, 0.008, 0.75, 3.2, K.MAT);
}
function werkbank(v) {
  const [a, b, c, d] = MEUBELS.bank;
  v.doos(a + 0.08, b, 0, 0.1, c, d, K.ZWART);
  v.doos(a + 0.02, b, 0.1, BANK - 0.06, c, d, K.STAAL);
  v.doos(a - 0.02, b, BANK - 0.06, BANK, c, d, K.HOUT);
  const n = 6,
    w = (d - c) / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const z0 = c + i * w + 0.012,
        y0 = 0.12 + j * 0.185;
      v.doos(a + 0.004, a + 0.02, y0, y0 + 0.172, z0, z0 + w - 0.024, i % 3 === 1 ? K.BLAUW : K.ROOD);
      buis(v, [a - 0.014, y0 + 0.13, z0 + 0.12], [a - 0.014, y0 + 0.13, z0 + w - 0.15], 0.006, K.STAAL, 6);
    }
  // de bak water
  const [x, y, z] = BAK,
    [hx, hz, h] = MAATBAK,
    k = K.BLAUW;
  v.doos(x - hx, x + hx, y, y + 0.01, z - hz, z + hz, k);
  for (const s of [-1, 1]) {
    v.doos(x + s * hx - 0.008, x + s * hx + 0.008, y, y + h, z - hz, z + hz, k);
    v.doos(x - hx, x + hx, y, y + h, z + s * hz - 0.008, z + s * hz + 0.008, k);
    v.doos(x + s * hx - 0.018, x + s * hx + 0.018, y + h - 0.012, y + h, z - hz - 0.018, z + hz + 0.018, k);
    v.doos(x - hx, x + hx, y + h - 0.012, y + h, z + s * hz - 0.018, z + s * hz + 0.018, k);
  }
  v.vlak(
    [
      [x - hx, WATER, z - hz],
      [x + hx, WATER, z - hz],
      [x + hx, WATER, z + hz],
      [x - hx, WATER, z + hz],
    ],
    [0, 1, 0],
    K.WATER,
  );
  // plakspullen: een blikje, lijm, schuurpapier en plakkers
  const p = PLEK.plak[1];
  v.doos(7.72, 7.9, BANK, BANK + 0.035, p - 0.5, p - 0.36, K.DOOSJE + 3);
  buis(v, [7.72, BANK + 0.012, p + 0.32], [7.72, BANK + 0.012, p + 0.42], 0.011, K.WIT, 10, 0.006);
  v.doos(7.8, 7.88, BANK, BANK + 0.004, p + 0.31, p + 0.43, K.ROET);
  for (let i = 0; i < 4; i++)
    v.rol([7.86 - 0.05 * (i % 2), BANK + 0.003 + i * 0.001, p - 0.08 + i * 0.045], 1, 0.019, 0.002, K.PLAKKER, 14);
  // een bakje per onderdeel
  for (const s of ['olie', 'lamp', 'blokjes', 'belletje']) {
    const q = PLEK[s][1];
    if (s !== 'olie') {
      v.doos(7.5, 7.8, BANK, BANK + 0.012, q - 0.17, q + 0.17, K.BLAUW);
      for (const t of [-1, 1]) {
        v.doos(7.5, 7.8, BANK, BANK + 0.05, q + t * 0.17 - 0.005, q + t * 0.17 + 0.005, K.BLAUW);
        v.doos(7.65 + t * 0.15 - 0.005, 7.65 + t * 0.15 + 0.005, BANK, BANK + 0.05, q - 0.17, q + 0.17, K.BLAUW);
      }
    }
    for (let i = 0; i < 6; i++) {
      const o = [7.57 + 0.08 * (i >> 1), BANK, q + (i % 2 ? 0.08 : -0.08)];
      if (s === 'olie' && i < 4) oliefles(v, [o[0], BANK, q - 0.13 + 0.09 * i]);
      if (s === 'lamp') lampje(v, [o[0], BANK + 0.036, o[2]]);
      if (s === 'blokjes') paar(v, [o[0], BANK + 0.02, o[2]]);
      if (s === 'belletje') belletje(v, [o[0], BANK + 0.036, o[2]]);
    }
  }
  // bankschroef
  const r = 3.75;
  v.doos(7.5, 7.68, BANK, BANK + 0.03, r - 0.07, r + 0.07, K.ROET);
  v.doos(7.54, 7.64, BANK + 0.03, BANK + 0.14, r - 0.05, r + 0.05, K.ROET);
  v.doos(7.44, 7.49, BANK + 0.05, BANK + 0.14, r - 0.05, r + 0.05, K.ROET);
  buis(v, [7.36, BANK + 0.08, r], [7.54, BANK + 0.08, r], 0.011, K.STAAL, 10);
  buis(v, [7.37, BANK + 0.08, r - 0.08], [7.37, BANK + 0.08, r + 0.08], 0.006, K.STAAL, 8);
}
/** sleutels, schroevendraaiers, tangen en een hamer aan een bord met gaatjes */
function gereedschap(v) {
  const x = D - 0.03,
    k = x - 0.022;
  v.doos(x, D, 1.18, 2.0, L + 0.1, 3.95, K.GAATJES);
  for (let i = 0; i < 9; i++) {
    const z = -1.1 + i * 0.13,
      l = 0.34 - i * 0.024,
      r = 0.03 - i * 0.0018,
      y = 1.9 - l;
    buis(v, [k, y, z], [k, 1.88, z], r * 0.3, K.STAAL, 6);
    for (const q of [y, 1.9]) ringx(v, [k, q, z], r * 0.72, r * 0.34, q === y ? 0 : 0.7);
  }
  for (let i = 0; i < 7; i++) {
    const z = 0.25 + i * 0.12,
      l = 0.12 + 0.016 * i;
    buis(v, [k, 1.88, z], [k, 1.79, z], 0.013 + 0.0006 * i, i % 2 ? K.ROOD : K.BLAUW, 10);
    buis(v, [k, 1.79, z], [k, 1.79 - l, z], 0.0035, K.STAAL, 6);
  }
  for (let i = 0; i < 4; i++) {
    const z = 1.3 + i * 0.2;
    for (const s of [-1, 1]) {
      buis(v, [k, 1.79, z], [k, 1.62, z + s * 0.035], 0.009, i % 2 ? K.BLAUW : K.ROOD, 8);
      buis(v, [k, 1.79, z + s * 0.006], [k, 1.88, z + s * (i === 2 ? 0.02 : 0.005)], 0.008, K.STAAL, 8, 0.003);
    }
    v.rol([k, 1.79, z], 0, 0.015, 0.01, K.STAAL, 12);
  }
  // hamers
  for (const z of [2.15, 2.36]) {
    buis(v, [k, 1.56, z], [k, 1.86, z], 0.012, K.HOUT, 8);
    buis(v, [k, 1.86, z - 0.06], [k, 1.86, z + 0.05], 0.017, z > 2.2 ? K.RUBBER : K.STAAL, 10);
  }
  // tandwielen en een paar kettingen
  for (let i = 0; i < 4; i++) {
    const z = 2.66 + i * 0.24,
      r = 0.09 - 0.012 * i;
    ringx(v, [k, 1.78, z], r, 0.005, 0);
    for (let j = 0; j < 5; j++)
      buis(v, [k, 1.78, z], [k, 1.78 + r * Math.cos(j * 1.257), z + r * Math.sin(j * 1.257)], 0.005, K.STAAL, 5);
  }
  for (let i = 0; i < 5; i++) {
    const z = 1.2 + i * 0.3;
    for (let j = 0; j < 14; j++)
      for (const s of [-1, 1])
        buis(
          v,
          [k, 1.48 - j * 0.017, z + s * 0.012],
          [k, 1.466 - j * 0.017, z + s * 0.012],
          j % 2 ? 0.004 : 0.0055,
          K.KETTING,
          5,
        );
  }
}
/** open of dichte ring plat tegen de achterwand */
function ringx(v, [x, y, z], r, d, open) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const h = (q) => open + (q / n) * (2 * Math.PI - 2 * open),
      p = (q) => [x, y + r * Math.cos(h(q)), z + r * Math.sin(h(q))];
    buis(v, p(i), p(i + 1), d, K.STAAL, 5);
  }
}
function banden(v) {
  // buitenbanden aan haken, en wielen eronder in een rek
  const [a, b, c, d] = MEUBELS.banden;
  for (let i = 0; i < 3; i++) {
    const z = 4.46 + i * 0.72;
    for (let j = 0; j < 3; j++) neer(v, maak(buitenband), [D - 0.05 - j * 0.045, 1.86 - 0.012 * j, z], Math.PI / 2);
    buis(v, [D, 2.15, z], [D - 0.22, 2.17, z], 0.007, K.STAAL, 6);
  }
  for (const y of [0.1, 0.16]) v.doos(a + (y > 0.12 ? 0.36 : 0), a + (y > 0.12 ? 0.4 : 0.04), 0.05, y, c, d, K.STAAL);
  v.doos(a, b, 0.0, 0.05, c, d, K.ZWART);
  for (let i = 0; i < 7; i++) {
    const w = maak((u) => {
      wiel(u, i % 2);
      buitenband(u);
    });
    neer(v, w, [(a + b) / 2, WIEL + 0.05, c + 0.15 + i * 0.2], 0.06, 1);
  }
}
function posters(v) {
  const [[a, b, y0, y1], [c, d, z0, z1]] = POSTERS,
    q = 0.03;
  v.doos(a - q, b + q, y0 - q, y1 + q, L, L + 0.03, K.HOUT);
  vlakz(v, L + 0.032, y0, y1, a, b, 1, K.POSTER);
  v.doos(c - q, d + q, z0 - q, z1 + q, R - 0.03, R, K.HOUT);
  vlakz(v, R - 0.032, z0, z1, c, d, -1, K.POSTER + 1);
  const [r0, r1, h0, h1] = BORD;
  v.doos(D - 0.05, D, h0 - 0.03, h1 + 0.03, r0 - 0.03, r1 + 0.03, K.ZWART);
  vlakx(v, D - 0.052, h0, h1, r0, r1, -1, K.BORD);
}
