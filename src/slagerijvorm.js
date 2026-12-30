// De productieslagerij als vormen: de sluis, koelcel, gehaktmolen, cutter, vuller, rookkast, snijtafel en wat eromheen staat.
// Alles is bedacht. Maten van de hal: x = naar binnen vanaf de voordeur, y = omhoog, z = naar rechts.
import { Vorm } from './vorm.js';
import { bol, draai } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { AANTAL, CEL, GROEN, KRUIDEN, LAADDEUR, MAAT, POT, potL, SLUIS, SPUL } from './slagerij.js';

export const K = {
  VLOER: 0,
  PLAFOND: 1,
  PANEEL: 2,
  PLINT: 3,
  RVS: 4,
  LAMP: 5,
  WIT: 6,
  ZWART: 7,
  BUITEN: 8,
  KRAT: 9,
  KRATBLAUW: 10,
  RUND: 11,
  VARKEN: 12,
  GEHAKT: 13,
  WORST: 14,
  HOUT: 15,
  KARTON: 16,
  SCHERM: 17,
  ZUIL: 18,
  ETIKET: 19,
  KRUID: 20,
  SCHUIFDEUR: 21,
  LAADDEUR: 22,
  GEEL: 23,
  GROEN: 24,
  ROOD: 25,
  DOEK: 26,
  PLANK: 27,
  SEIN: 28,
  KOELER: 29,
  GLOED: 30,
  ROET: 31,
  TERRINE: 32,
  PATE: 33,
  WATER: 34,
  UV: 35,
  BLAUW: 36,
  BORD: 37,
  METER: 38,
  TOUW: 39,
  FOLIE: 40,
  MIK: 41,
};
const { diep: D, links: LI, rechts: RE, hoog: H } = MAAT;
/** rijen lampen aan het plafond: [van l, tot l, r]; in de sluis en de koelcel hangt er een dwars en een langs */
export const LAMPEN = [
  [4.9, 15, 1.75],
  [1.5, 15, 5.75],
  [1.5, 15, 9.1],
];
export const SLUISLAMP = [1.6, -2, 2.2],
  CELLAMP = [5.3, 8.5, -1.35],
  LAMPHOOG = 3.36;
/** openingen in de voorgevel: [van r, tot r, van y, tot y] */
export const GATEN = [
  [-0.95, 0.95, 0, 2.62],
  [-2.83, -1.53, 1.32, 2.67],
  [3.15, 4.15, 1.32, 2.67],
  [LAADDEUR.van, LAADDEUR.tot, 0, LAADDEUR.hoog],
];
/** waar de dingen staan die bewegen */
export const CUTTER = [13.45, 0.98, -1.78],
  BLAD = [10.35, 1.16, 10.5], // het ronde mes
  DEKSEL = [8.6, 1.1, 10.86], // scharnier van de vacuümmachine
  KASTDEUR = [15.32, 1.35, 9.5], // scharnier van de rookkast
  KASTRAAM = [13.86, 15.24, 0.5, 2.3],
  TUIT = [14.75, 1.03, 3.93],
  WORSTLANG = 0.78, // zo lang is een worst bij een volle meter
  WORSTDIK = 0.034;
export const PLAATJE = {
  scherm: [12.55, 14.65, 2.2, 3.02, -2.93], // van l, tot l, van y, tot y, r
  zuil: [1.86, 2.54, 1.12, 1.56, 5.03], // van r, tot r, van y, tot y, l
  bord: [-0.25, 0.27, 1.62, 2.24, 3.19], // gebod in de sluis: van r, tot r, van y, tot y, l
};

/** plat vlak op hoogte y; op = 1 kijkt omhoog */
const plat = (v, a, b, c, d, y, k, op = 1) =>
  v.vlak(
    [
      [a, y, c],
      [b, y, c],
      [b, y, d],
      [a, y, d],
    ],
    [0, op, 0],
    k,
  );
/** een wand met gaten: as 0 = dwars op x (gaten in z), 2 = dwars op z (gaten in x) */
function wand(v, as, op, van, tot, y0, y1, n, k, gaten = []) {
  const rond = (L) => [...new Set(L)].sort((a, b) => a - b).filter((q) => q >= -99),
    U = rond([van, tot, ...gaten.flatMap((g) => [g[0], g[1]])]).filter((q) => q >= van && q <= tot),
    Y = rond([y0, y1, ...gaten.flatMap((g) => [g[2], g[3]])]).filter((q) => q >= y0 && q <= y1);
  for (let i = 0; i < U.length - 1; i++)
    for (let j = 0; j < Y.length - 1; j++) {
      const mu = (U[i] + U[i + 1]) / 2,
        my = (Y[j] + Y[j + 1]) / 2;
      if (gaten.some(([a, b, c, d]) => mu > a && mu < b && my > c && my < d)) continue;
      const p = (u, y) => (as ? [u, y, op] : [op, y, u]);
      v.vlak(
        [p(U[i], Y[j]), p(U[i + 1], Y[j]), p(U[i + 1], Y[j + 1]), p(U[i], Y[j + 1])],
        as ? [0, 0, n] : [n, 0, 0],
        k,
      );
    }
}
/** ronde buis door een rij punten */
export function pijp(v, P, d, k, n = 10) {
  const sub = (a, b) => a.map((q, i) => q - b[i]),
    een = (a) => a.map((q) => q / (Math.hypot(...a) || 1)),
    kruis = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let e = null;
  const ringen = P.map((p, i) => {
    const r = een(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    e = een(kruis(kruis(r, e || (Math.abs(r[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), r));
    const f = kruis(r, e),
      dik = Array.isArray(d) ? d[i] : d;
    return Array.from({ length: n + 1 }, (_, j) => {
      const a = (j / n) * 2 * Math.PI,
        no = e.map((q, t) => q * Math.cos(a) + f[t] * Math.sin(a));
      return v.punt(
        p.map((q, t) => q + no[t] * dik),
        no,
        k,
      );
    });
  });
  for (let i = 0; i < ringen.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const [a, b, c, q] = [ringen[i][j], ringen[i][j + 1], ringen[i + 1][j + 1], ringen[i + 1][j]];
      v.I.push(a, b, c, a, c, q);
    }
}
/** een worst van a naar b, met ronde uiteinden en een knoopje touw */
export function worst(v, a, b, d, k = K.WORST, n = 12, touw = true) {
  const l = Math.hypot(...a.map((q, i) => b[i] - q)),
    op = (s) => a.map((q, i) => q + ((b[i] - q) * s) / l),
    P = [],
    R = [];
  for (const [s, r] of [
    [0, 0.12],
    [0.12, 0.5],
    [0.4, 0.83],
    [0.9, 1],
  ]) {
    P.push(op(s * d));
    R.push(r * d);
  }
  P.push(op(l / 2));
  R.push(d * 1.02);
  for (const [s, r] of [
    [0.9, 1],
    [0.4, 0.83],
    [0.12, 0.5],
    [0, 0.12],
  ]) {
    P.push(op(l - s * d));
    R.push(r * d);
  }
  pijp(v, P, R, k, n);
  if (touw) for (const s of [-0.004, l + 0.004]) bol(v, op(s), [d * 0.3, d * 0.3, d * 0.3], K.TOUW, 6);
}
/** brok vlees: een ei met bulten */
function brok(v, [x, y, z], [a, b, c], k, zaad) {
  const van = v.K.length;
  bol(v, [0, 0, 0], [a, b, c], k, 9);
  for (let i = van; i < v.K.length; i++) {
    const [p, q, r] = [v.P[i * 3], v.P[i * 3 + 1], v.P[i * 3 + 2]],
      f = 1 + 0.16 * Math.sin(p * 31 + zaad * 1.7) * Math.cos(r * 27 + zaad) + 0.1 * Math.sin(q * 45 + zaad * 3);
    v.P[i * 3] = x + p * f;
    v.P[i * 3 + 1] = y + q * f;
    v.P[i * 3 + 2] = z + r * f;
  }
}
/** krat van 60 bij 40, met vlees erin; langs = lange kant langs x (0) of z (2) */
export function krat(v, [x, y, z], k, vlees, langs = 0, zaad = 1) {
  const [a, b] = langs ? [0.2, 0.3] : [0.3, 0.2],
    h = 0.2,
    w = 0.018;
  plat(v, x - a, x + a, z - b, z + b, y + 0.012, k);
  for (const s of [-1, 1]) {
    v.doos(x + s * a - (s > 0 ? w : 0), x + s * a + (s > 0 ? 0 : w), y, y + h, z - b, z + b, k);
    v.doos(x - a, x + a, y, y + h, z + s * b - (s > 0 ? w : 0), z + s * b + (s > 0 ? 0 : w), k);
  }
  for (const q of [h - 0.03, h * 0.45]) {
    for (const s of [-1, 1]) {
      v.doos(
        x + s * (a + 0.007) - 0.007,
        x + s * (a + 0.007) + 0.007,
        y + q,
        y + q + 0.03,
        z - b - 0.014,
        z + b + 0.014,
        k,
      );
      v.doos(
        x - a - 0.014,
        x + a + 0.014,
        y + q,
        y + q + 0.03,
        z + s * (b + 0.007) - 0.007,
        z + s * (b + 0.007) + 0.007,
        k,
      );
    }
  }
  if (vlees === undefined) return;
  for (let i = 0; i < 6; i++) {
    const p = [(i % 3) - 1, i < 3 ? -0.5 : 0.5],
      [dx, dz] = langs ? [p[1] * 0.2, p[0] * 0.18] : [p[0] * 0.18, p[1] * 0.2];
    brok(v, [x + dx, y + 0.13 + 0.02 * Math.sin(i * 5 + zaad), z + dz], [0.088, 0.07, 0.078], vlees, zaad + i * 2.3);
  }
}

function schil(v) {
  plat(v, 0, D, LI, RE, 0, K.VLOER);
  plat(v, 0, D, LI, RE, H, K.PLAFOND, -1);
  wand(v, 0, 0, LI, RE, 0, H, 1, K.PANEEL, GATEN);
  wand(v, 0, D, LI, RE, 0, H, -1, K.PANEEL);
  wand(v, 2, LI, 0, D, 0, H, 1, K.PANEEL);
  wand(v, 2, RE, 0, D, 0, H, -1, K.PANEEL);
  // wat je door de openingen ziet; de shader maakt er de straat van
  wand(v, 0, -0.5, LI - 6, RE + 6, -0.5, 6, 1, K.BUITEN);
  plat(v, -0.5, 0, LI, RE, 0, K.VLOER);
  // kozijnen
  GATEN.forEach(([a, b, c, d], i) => {
    const k = i === 3 ? K.RVS : K.ZWART,
      w = 0.06;
    for (const [p, q] of [
      [a - w, a],
      [b, b + w],
    ])
      v.doos(-0.2, 0.03, c, d + w, p, q, k);
    v.doos(-0.2, 0.03, d, d + w, a, b, k);
    if (c) v.doos(-0.2, 0.1, c - 0.04, c, a - w, b + w, K.WIT);
  });
  // de voordeur staat open, plat tegen de gevel
  v.doos(0.05, 0.09, 0.03, 2.2, -2.0, -0.98, K.ZWART);
  for (const [a, b] of [
    [-1.92, -1.52],
    [-1.44, -1.06],
  ])
    v.doos(0.045, 0.096, 0.15, 2.08, a, b, K.FOLIE);
  // betonnen stootrand en een roestvrije stootbuis langs de wanden van de hal
  const rand = (a, b, c, d) => v.doos(a, b, 0, 0.17, c, d, K.PLINT);
  rand(3.3, D, RE - 0.09, RE);
  rand(D - 0.09, D, LI, RE);
  rand(9.1, D, LI, LI + 0.09);
  rand(0, 0.09, 3.1, LAADDEUR.van - 0.06);
  rand(0, 0.09, LAADDEUR.tot + 0.06, RE);
  for (const y of [0.62, 1.05]) {
    v.rol([(0.3 + SPUL.pak[0]) / 2, y, RE - 0.09], 0, 0.028, (SPUL.pak[0] - 0.3) / 2, K.RVS, 12);
    v.rol([D - 0.09, y, 8.05], 2, 0.028, 1.35, K.RVS, 12);
    for (let l = 0.6; l < SPUL.pak[0]; l += 1.6) v.doos(l - 0.02, l + 0.02, y - 0.02, y + 0.02, RE - 0.1, RE, K.RVS);
  }
  // hoekprofiel langs het plafond en in de hoeken
  for (const [a, b, c, d] of [
    [0, D, LI, LI + 0.05],
    [0, D, RE - 0.05, RE],
    [0, 0.05, LI, RE],
    [D - 0.05, D, LI, RE],
  ])
    v.doos(a, b, H - 0.05, H, c, d, K.WIT);
  for (const l of [0, D - 0.05]) for (const r of [LI, RE - 0.05]) v.doos(l, l + 0.05, 0, H, r, r + 0.05, K.WIT);
  // panelen: naden in de shader; pijpen en de luchtslang aan het plafond
  [K.RVS, K.BLAUW, K.GROEN].forEach((k, i) => {
    v.rol([12.55, 3.08 + i * 0.09, LI + 0.1], 0, 0.026, 3.42, k, 12);
    for (let l = 9.5; l < D; l += 1.6) v.doos(l, l + 0.03, 3.03, 3.32, LI, LI + 0.07, K.RVS);
  });
  v.rol([10.1, 2.98, 3.75], 0, 0.21, 5.4, K.DOEK, 28);
  for (let l = 5; l < 15.6; l += 1.3) staaf(v, [l, 3.18, 3.75], [l, H, 3.75], 0.004, K.ZWART);
  // lampen
  for (const [a, b, r] of LAMPEN)
    for (let l = a; l < b - 0.6; l += 2.1) {
      v.doos(l, l + 1.45, LAMPHOOG, H, r - 0.14, r + 0.14, K.WIT);
      plat(v, l + 0.02, l + 1.43, r - 0.12, r + 0.12, LAMPHOOG - 0.004, K.LAMP, -1);
    }
  const [sl, sa, sb] = SLUISLAMP;
  v.doos(sl - 0.14, sl + 0.14, LAMPHOOG, H, sa, sb, K.WIT);
  plat(v, sl - 0.12, sl + 0.12, sa + 0.02, sb - 0.02, LAMPHOOG - 0.004, K.LAMP, -1);
  const [ca, cb, cr] = CELLAMP;
  v.doos(ca, cb, LAMPHOOG, H, cr - 0.08, cr + 0.08, K.WIT);
  plat(v, ca + 0.02, cb - 0.02, cr - 0.06, cr + 0.06, LAMPHOOG - 0.004, K.LAMP, -1);
}

/** jas aan een haak: een kegel met plooien en twee mouwen */
export function jas(v, l, r = -2.86) {
  const n = 20,
    ringen = [
      [1.74, 0.05, 0.03],
      [1.69, 0.12, 0.05],
      [1.62, 0.21, 0.07],
      [1.35, 0.2, 0.085],
      [1.05, 0.215, 0.1],
      [0.72, 0.235, 0.115],
    ].map(([y, a, b], i) =>
      Array.from({ length: n + 1 }, (_, j) => {
        const h = (j / n) * 2 * Math.PI,
          plooi = 1 + (0.03 + 0.035 * i * 0.2) * Math.sin(h * 7 + l * 9 + i * 0.3) * (i > 1 ? 1 : 0),
          no = [Math.cos(h) / a, 0.15, Math.sin(h) / b],
          m = Math.hypot(...no);
        return v.punt(
          [l + Math.cos(h) * a * plooi, y, r + 0.05 + Math.sin(h) * b * plooi],
          no.map((q) => q / m),
          K.DOEK,
        );
      }),
    );
  for (let i = 0; i < ringen.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const [a, b, c, d] = [ringen[i][j], ringen[i][j + 1], ringen[i + 1][j + 1], ringen[i + 1][j]];
      v.I.push(a, b, c, a, c, d);
    }
  for (const s of [-1, 1])
    pijp(
      v,
      [
        [l + s * 0.17, 1.63, r + 0.06],
        [l + s * 0.225, 1.42, r + 0.08],
        [l + s * 0.235, 1.18, r + 0.1],
        [l + s * 0.225, 1.0, r + 0.11],
      ],
      [0.045, 0.055, 0.05, 0.047],
      K.DOEK,
      10,
    );
  for (let i = 0; i < 4; i++)
    bol(v, [l + 0.012, 1.5 - i * 0.18, r + 0.145 + i * 0.012], [0.01, 0.01, 0.005], K.PLINT, 6);
}

function sluis(v) {
  const { diep: S, rechts: R, dik: d, deur, deurhoog: dh } = SLUIS,
    raam = [-2.6, -0.45, 1.1, 2.3];
  wand(v, 0, S, LI, R, 0, H, -1, K.PANEEL, [[deur[0], deur[1], 0, dh], raam]);
  wand(v, 0, S + d, LI, R + d, 0, H, 1, K.PANEEL, [[deur[0], deur[1], 0, dh], raam]);
  wand(v, 2, R, 0, S, 0, H, -1, K.PANEEL);
  wand(v, 2, R + d, 0, S + d, 0, H, 1, K.PANEEL);
  // kozijnen van de schuifdeur en het raam
  const kader = ([a, b, c, e], dorpel) => {
    v.doos(S - 0.02, S + d + 0.02, c, e + 0.05, a - 0.05, a, K.RVS);
    v.doos(S - 0.02, S + d + 0.02, c, e + 0.05, b, b + 0.05, K.RVS);
    v.doos(S - 0.02, S + d + 0.02, e, e + 0.05, a, b, K.RVS);
    if (dorpel) v.doos(S - 0.03, S + d + 0.03, c - 0.05, c, a - 0.05, b + 0.05, K.RVS);
  };
  for (const [p, q, a, b] of [
    [S - 0.05, S, LI, R],
    [S + d, S + d + 0.05, LI, R + d],
    [0, S, R - 0.05, R],
    [0, S + d, R + d, R + d + 0.05],
  ])
    v.doos(p, q, H - 0.05, H, a, b, K.WIT);
  kader([deur[0], deur[1], 0, dh]);
  kader(raam, true);
  v.doos(S + d, S + d + 0.12, dh + 0.06, dh + 0.2, deur[0] - 0.1, 2 * deur[1] - deur[0] + 0.1, K.RVS); // rail
  // bank met laarzen eronder, en de haken voor de jassen
  const [a, b, c, e] = SPUL.bankje;
  for (let i = 0; i < 4; i++) v.doos(a, b, 0.43, 0.46, c + 0.04 + i * 0.12, c + 0.14 + i * 0.12, K.HOUT);
  for (const l of [a + 0.1, b - 0.1]) {
    v.doos(l - 0.02, l + 0.02, 0, 0.43, c + 0.05, c + 0.09, K.RVS);
    v.doos(l - 0.02, l + 0.02, 0, 0.43, e - 0.06, e - 0.02, K.RVS);
    v.doos(l - 0.02, l + 0.02, 0.39, 0.43, c + 0.05, e - 0.02, K.RVS);
  }
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const l = 0.85 + i * 0.46 + s * 0.075;
      draai(
        v,
        [l, 0, LI + 0.2],
        [
          [0.055, 0.02],
          [0.052, 0.1],
          [0.055, 0.26],
          [0.066, 0.36],
          [0.06, 0.365],
          [0.05, 0.28],
        ],
        K.WIT,
        12,
      );
      bol(v, [l, 0.055, LI + 0.29], [0.05, 0.05, 0.12], K.WIT, 10);
      v.doos(l - 0.052, l + 0.052, 0, 0.025, LI + 0.15, LI + 0.41, K.GROEN);
    }
  v.rol([1.6, 1.83, LI + 0.06], 0, 0.016, 1.05, K.RVS, 10);
  for (let i = 0; i < 5; i++) {
    const l = 0.75 + i * 0.44;
    pijp(
      v,
      [
        [l, 1.82, LI + 0.07],
        [l, 1.76, LI + 0.12],
        [l, 1.75, LI + 0.17],
        [l, 1.79, LI + 0.19],
      ],
      0.007,
      K.RVS,
      6,
    );
    if (i !== 2) jas(v, l);
  }
  // haarnetjes en overschoenen in een doos aan de wand
  v.doos(2.72, 3.02, 1.35, 1.58, LI, LI + 0.16, K.WIT);
  v.doos(2.76, 2.98, 1.36, 1.41, LI + 0.16, LI + 0.165, K.BLAUW);
  bol(v, [2.87, 1.345, LI + 0.1], [0.07, 0.035, 0.05], K.DOEK, 10);
  // wasbak met twee kranen
  const [wa, wb, wc, wd] = SPUL.wasbak;
  v.doos(wa, wb, 0.72, 0.76, wc, wd, K.RVS);
  v.doos(wa, wb, 0.76, 0.93, wc, wc + 0.02, K.RVS);
  for (const l of [wa, wb - 0.02]) v.doos(l, l + 0.02, 0.76, 0.93, wc, wd, K.RVS);
  v.doos(wa, wb, 0.76, 1.32, wd - 0.03, wd, K.RVS);
  for (const l of [wa + 0.06, wb - 0.06]) v.doos(l - 0.02, l + 0.02, 0, 0.72, wd - 0.12, wd - 0.08, K.RVS);
  plat(v, wa + 0.02, wb - 0.02, wc + 0.02, wd - 0.03, 0.775, K.WATER);
  for (const l of [1.38, 2.02]) {
    pijp(
      v,
      [
        [l, 1.12, wd - 0.03],
        [l, 1.2, wd - 0.08],
        [l, 1.23, wd - 0.16],
        [l, 1.2, wd - 0.24],
        [l, 1.13, wd - 0.26],
      ],
      0.014,
      K.RVS,
      10,
    );
    v.doos(l + 0.18, l + 0.27, 1.38, 1.6, wd - 0.11, wd, K.WIT);
    v.doos(l + 0.2, l + 0.25, 1.35, 1.38, wd - 0.09, wd - 0.04, K.BLAUW);
  }
  v.doos(1.5, 1.8, 1.66, 2, wd - 0.13, wd, K.RVS);
  v.doos(1.56, 1.74, 1.63, 1.66, wd - 0.1, wd - 0.05, K.WIT);
  // stoplicht naast de schuifdeur
  v.doos(S - 0.07, S, 1.52, 1.82, 2.08, 2.22, K.ZWART);
  v.rol([S - 0.078, 1.74, 2.15], 0, 0.042, 0.008, K.SEIN, 20);
  v.rol([S - 0.078, 1.6, 2.15], 0, 0.042, 0.008, K.SEIN, 20);
  // het bord met wat je moet doen
  const [ba, bb, by, bz, bl] = PLAATJE.bord;
  v.doos(bl - 0.005, S, by, bz, ba, bb, K.BORD);
}

function koelcel(v) {
  const { van: a, tot: b, voor: f, dik: d, deur, deurhoog: dh } = CEL,
    gat = [[deur[0], deur[1], 0, dh]];
  wand(v, 2, f, a, b, 0, H, 1, K.PANEEL, gat);
  wand(v, 2, f - d, a, b, 0, H, -1, K.PANEEL, gat);
  for (const [l, n] of [
    [a, -1],
    [a + d, 1],
    [b - d, -1],
    [b, 1],
  ])
    wand(v, 0, l, LI, f, 0, H, n, K.PANEEL);
  for (const [p, q, m, w] of [
    [a, b, f, f + 0.05],
    [a, b, f - d - 0.05, f - d],
    [a - 0.05, a, LI, f],
    [a + d, a + d + 0.05, LI, f - d],
    [b - d - 0.05, b - d, LI, f - d],
    [b, b + 0.05, LI, f],
  ])
    v.doos(p, q, H - 0.05, H, m, w, K.WIT);
  for (const l of [deur[0] - 0.05, deur[1]]) v.doos(l, l + 0.05, 0, dh + 0.05, f - d - 0.02, f + 0.02, K.RVS);
  v.doos(deur[0], deur[1], dh, dh + 0.05, f - d - 0.02, f + 0.02, K.RVS);
  // de schuifdeur staat open, op zijn rail
  v.doos(deur[1] + 0.06, b + 0.28, 0.04, dh + 0.12, f + 0.05, f + 0.14, K.WIT);
  v.doos(deur[0] - 0.1, b + 0.35, dh + 0.2, dh + 0.28, f, f + 0.08, K.RVS);
  for (const l of [deur[1] + 0.3, b]) {
    v.doos(l - 0.05, l + 0.05, dh + 0.05, dh + 0.3, f + 0.08, f + 0.11, K.RVS);
    v.rol([l, dh + 0.24, f + 0.1], 2, 0.05, 0.02, K.ZWART, 16);
  }
  v.doos(deur[1] + 0.16, deur[1] + 0.2, 0.85, 1.25, f + 0.14, f + 0.19, K.RVS);
  v.doos(deur[1] + 0.5, deur[1] + 0.86, 1.5, 1.86, f + 0.141, f + 0.144, K.BLAUW); // koud
  // stroken aan de zijkanten
  for (let i = 0; i < 3; i++)
    for (const [l, s] of [
      [deur[0], 1],
      [deur[1], -1],
    ])
      wand(
        v,
        2,
        f - 0.04 - 0.015 * i,
        Math.min(l + s * i * 0.07, l + s * (i * 0.07 + 0.09)),
        Math.max(l + s * i * 0.07, l + s * (i * 0.07 + 0.09)),
        0.05,
        dh,
        1,
        K.FOLIE,
      );
  // de koeler met twee ventilatoren
  v.doos(5.6, 8.2, 2.72, 3.26, LI, LI + 0.55, K.WIT);
  for (const l of [6.25, 7.55]) {
    v.rol([l, 2.99, LI + 0.56], 2, 0.215, 0.012, K.KOELER, 28);
    v.rol([l, 2.99, LI + 0.58], 2, 0.05, 0.012, K.ZWART, 14);
  }
  v.doos(5.62, 8.18, 2.68, 2.72, LI + 0.05, LI + 0.5, K.RVS);
  // stellingen met kratten
  for (const [naam, k, vlees] of [
    ['rund', K.KRAT, K.RUND],
    ['varken', K.KRATBLAUW, K.VARKEN],
  ]) {
    const [p, q, r0, r1] = SPUL[naam],
      m = (p + q) / 2;
    for (const l of [p, q - 0.03]) for (const r of [r0, r1 - 0.03]) v.doos(l, l + 0.03, 0, 2.05, r, r + 0.03, K.RVS);
    for (const y of [0.22, 0.86, 1.5]) {
      v.doos(p, q, y - 0.03, y, r0, r1, K.RVS);
      for (let i = 0; i < 3; i++) krat(v, [m, y, r0 + 0.42 + i * 0.86], k, vlees, 2, y * 7 + i);
    }
  }
  // hammen aan de rail achterin
  v.rol([6.9, 2.3, LI + 0.75], 0, 0.02, 1.3, K.RVS, 12);
  for (let i = 0; i < 4; i++) {
    const l = 6 + i * 0.6,
      z = LI + 0.75;
    staaf(v, [l, 2.3, z], [l, 2.08, z], 0.005, K.RVS);
    draai(
      v,
      [l, 1.38, z],
      [
        [0, 0],
        [0.07, 0.01],
        [0.125, 0.08],
        [0.145, 0.2],
        [0.12, 0.36],
        [0.07, 0.5],
        [0.036, 0.6],
        [0.034, 0.7],
        [0, 0.71],
      ],
      K.VARKEN,
      18,
    );
  }
}

function molen(v) {
  const [a, b, c, d] = SPUL.molen,
    m = (a + b) / 2;
  v.doos(a + 0.12, b - 0.12, 0.16, 1.26, c, d - 0.25, K.RVS);
  for (const l of [a + 0.2, b - 0.2])
    for (const r of [c + 0.1, d - 0.36]) v.rol([l, 0.08, r], 1, 0.04, 0.08, K.ZWART, 12);
  // trechter
  const onder = [a + 0.3, b - 0.3, c + 0.2, d - 0.42],
    boven = [a, b, c, d - 0.12],
    [y0, y1] = [1.26, 1.78],
    hoek = ([p, q, r, s], y) => [
      [p, y, r],
      [q, y, r],
      [q, y, s],
      [p, y, s],
    ],
    [O, B] = [hoek(onder, y0), hoek(boven, y1)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      no = [
        [0, -0.5, -0.86],
        [0.86, -0.5, 0],
        [0, -0.5, 0.86],
        [-0.86, -0.5, 0],
      ][i];
    v.vlak([O[i], O[j], B[j], B[i]], no, K.RVS);
    v.vlak(
      [O[i], O[j], B[j], B[i]].map(([x, y, z]) => [x - no[0] * 0.015, y, z - no[2] * 0.015]),
      no.map((q) => -q),
      K.RVS,
    );
  }
  const rand = 0.03;
  v.doos(a - rand, b + rand, y1, y1 + 0.03, c, c + rand, K.RVS);
  v.doos(a - rand, b + rand, y1, y1 + 0.03, d - 0.12, d - 0.12 + rand, K.RVS);
  for (const l of [a - rand, b]) v.doos(l, l + rand, y1, y1 + 0.03, c, d - 0.12, K.RVS);
  // het huis van de worm, met een ringmoer en de plaat met gaatjes
  v.rol([m, 0.98, d - 0.17], 2, 0.165, 0.12, K.RVS, 32);
  v.rol([m, 0.98, d - 0.03], 2, 0.195, 0.045, K.RVS, 36);
  for (let i = 0; i < 8; i++) {
    const h = (i / 8) * 2 * Math.PI;
    v.rol([m + Math.cos(h) * 0.195, 0.98 + Math.sin(h) * 0.195, d - 0.03], 2, 0.022, 0.045, K.RVS, 10);
  }
  v.rol([m, 0.98, d + 0.018], 2, 0.145, 0.006, K.MIK, 32);
  // knoppenkast
  v.doos(b - 0.42, b - 0.14, 0.72, 1.12, d - 0.25, d - 0.17, K.ZWART);
  [K.GROEN, K.ROOD].forEach((k, i) => v.rol([b - 0.34 + i * 0.13, 0.84, d - 0.16], 2, 0.03, 0.014, k, 18));
  v.rol([b - 0.28, 1, d - 0.155], 2, 0.042, 0.02, K.GEEL, 20);
  v.rol([b - 0.28, 1, d - 0.125], 2, 0.034, 0.02, K.ROOD, 20);
}

function cutter(v) {
  const [a, b, c, d] = SPUL.cutter,
    [m, y, z] = CUTTER;
  // onderstel met schuine voorkant
  v.doos(a + 0.1, b - 0.35, 0.14, 0.72, c + 0.1, d - 0.12, K.RVS);
  v.doos(a, b - 0.28, 0.72, 0.8, c, d, K.RVS);
  for (const l of [a + 0.25, b - 0.55])
    for (const r of [c + 0.25, d - 0.3]) v.rol([l, 0.07, r], 1, 0.05, 0.07, K.ZWART, 12);
  draai(
    v,
    [m, 0, z],
    [
      [0.3, 0.8],
      [0.5, 0.82],
      [0.74, 0.88],
      [0.8, 0.96],
    ],
    K.RVS,
    56,
  );
  // de kap over de messen, achterop
  const n = 26;
  for (let i = 0; i < n; i++) {
    const p = (j) => {
        const h = Math.PI + (j / n) * Math.PI;
        return [Math.cos(h), Math.sin(h)];
      },
      [q, w] = [p(i), p(i + 1)],
      R = [
        [0.82, 1.02],
        [0.84, 1.16],
        [0.74, 1.29],
        [0.5, 1.35],
        [0, 1.36],
      ];
    for (let j = 0; j < R.length - 1; j++) {
      const [r0, y0] = R[j],
        [r1, y1] = R[j + 1],
        l = Math.hypot(r0 - r1, y1 - y0),
        [nr, ny] = [(y1 - y0) / l, (r0 - r1) / l],
        o = [
          v.punt([m + q[0] * r0, y0, z + q[1] * r0], [q[0] * nr, ny, q[1] * nr], K.RVS),
          v.punt([m + w[0] * r0, y0, z + w[1] * r0], [w[0] * nr, ny, w[1] * nr], K.RVS),
          v.punt([m + w[0] * r1, y1, z + w[1] * r1], [w[0] * nr, ny, w[1] * nr], K.RVS),
          v.punt([m + q[0] * r1, y1, z + q[1] * r1], [q[0] * nr, ny, q[1] * nr], K.RVS),
        ];
      v.I.push(o[0], o[1], o[2], o[0], o[2], o[3]);
    }
  }
  v.vlak(
    [
      [m - 0.82, 1.02, z],
      [m + 0.82, 1.02, z],
      [m + 0.62, 1.32, z],
      [m - 0.62, 1.32, z],
    ],
    [0, 0, 1],
    K.RVS,
  );
  v.doos(m - 0.12, m + 0.12, 1.33, 1.39, z - 0.5, z - 0.1, K.ZWART); // handgreep
  // bedieningspaneel op een poot, met de temperatuur
  v.doos(b - 0.24, b - 0.16, 0, 1.14, d - 0.24, d - 0.16, K.RVS);
  v.doos(b - 0.42, b, 1.12, 1.5, d - 0.26, d - 0.12, K.RVS);
  v.doos(b - 0.37, b - 0.05, 1.3, 1.45, d - 0.12, d - 0.115, K.METER);
  [K.GROEN, K.ROOD, K.BLAUW].forEach((k, i) => v.rol([b - 0.32 + i * 0.11, 1.2, d - 0.11], 2, 0.026, 0.012, k, 18));
  // de plank met kruiden
  const l0 = potL(0) - 0.24,
    l1 = potL(KRUIDEN.length - 1) + 0.24;
  v.doos(l0, l1, POT.y - 0.15, POT.y - 0.12, LI, LI + 0.36, K.RVS);
  for (let l = l0 + 0.3; l < l1; l += 0.85)
    staaf(v, [l, POT.y - 0.32, LI + 0.01], [l, POT.y - 0.15, LI + 0.3], 0.01, K.RVS);
  KRUIDEN.forEach((_, i) => pot(v, [potL(i), POT.y, POT.r]));
  // het scherm met het recept
  const [sa, sb, sy, sz, sr] = PLAATJE.scherm;
  v.doos(sa - 0.04, sb + 0.04, sy - 0.04, sz + 0.04, LI, sr - 0.004, K.ZWART);
  wand(v, 2, sr, sa, sb, sy, sz, 1, K.SCHERM);
}
/** het etiket op een pot: hoe ver hij om de pot loopt, en van en tot welke hoogte boven de bodem */
export const ETIKET = { boog: 1.9, y: [0.04, 0.178] };
/** glazen pot met kruiden, een deksel en een etiket; het midden zit op POT.y */
export function pot(v, [x, y, z]) {
  draai(
    v,
    [x, y - 0.12, z],
    [
      [0, 0.002],
      [0.108, 0.004],
      [0.12, 0.022],
      [0.12, 0.2],
      [0.094, 0.232],
      [0.094, 0.244],
    ],
    K.KRUID,
    26,
  );
  v.rol([x, y + 0.14, z], 1, 0.102, 0.02, K.RVS, 26);
  // het etiket volgt de ronding
  const n = 8,
    h = (i) => (i / n - 0.5) * ETIKET.boog;
  for (let i = 0; i < n; i++) {
    const p = (a, q) => [x + Math.sin(a) * 0.1215, y - 0.12 + q, z + Math.cos(a) * 0.1215],
      no = (a) => [Math.sin(a), 0, Math.cos(a)],
      [a, b] = [h(i), h(i + 1)],
      [q0, q1] = ETIKET.y,
      o = [
        v.punt(p(a, q0), no(a), K.ETIKET),
        v.punt(p(b, q0), no(b), K.ETIKET),
        v.punt(p(b, q1), no(b), K.ETIKET),
        v.punt(p(a, q1), no(a), K.ETIKET),
      ];
    v.I.push(o[0], o[1], o[2], o[0], o[2], o[3]);
  }
}

/** een tafel van roestvrij staal met een plank eronder */
function tafel(v, [a, b, c, d], y, blad = K.RVS, plank = true) {
  v.doos(a, b, y - 0.045, y, c, d, blad);
  for (const l of [a + 0.06, b - 0.1])
    for (const r of [c + 0.06, d - 0.1]) {
      v.doos(l, l + 0.04, 0.05, y - 0.04, r, r + 0.04, K.RVS);
      v.rol([l + 0.02, 0.025, r + 0.02], 1, 0.03, 0.025, K.ZWART, 10);
    }
  if (plank) v.doos(a + 0.06, b - 0.06, 0.24, 0.265, c + 0.06, d - 0.06, K.RVS);
}

function vuller(v) {
  const [a, b, c, d] = SPUL.vuller,
    [tl, ty, tr] = TUIT,
    m = (c + d) / 2 - 0.08;
  v.doos(a, b, 0.12, 1.18, c, d - 0.16, K.RVS);
  v.doos(a + 0.05, b - 0.05, 0.02, 0.12, c + 0.05, d - 0.2, K.ZWART);
  draai(
    v,
    [tl, 1.18, m],
    [
      [0.16, 0],
      [0.17, 0.05],
      [0.47, 0.56],
      [0.5, 0.7],
      [0.515, 0.7],
      [0.515, 0.73],
      [0.49, 0.73],
      [0.46, 0.57],
      [0.15, 0.06],
    ],
    K.RVS,
    40,
  );
  // de tuit
  v.rol([tl, ty, d - 0.09], 2, 0.085, 0.08, K.RVS, 24);
  v.rol([tl, ty, d + 0.02], 2, 0.055, 0.05, K.RVS, 20);
  v.rol([tl, ty, (d + tr) / 2], 2, 0.022, (tr - d) / 2, K.RVS, 16);
  // paneel en kniehendel
  v.doos(a - 0.03, a, 0.72, 1.08, c + 0.2, c + 0.62, K.ZWART);
  [K.GROEN, K.ROOD].forEach((k, i) => v.rol([a - 0.036, 0.82, c + 0.32 + i * 0.16], 0, 0.03, 0.012, k, 18));
  v.doos(a - 0.034, a - 0.03, 0.92, 1.03, c + 0.26, c + 0.56, K.METER);
  pijp(
    v,
    [
      [a, 0.6, d - 0.36],
      [a - 0.12, 0.6, d - 0.36],
      [a - 0.16, 0.52, d - 0.36],
      [a - 0.16, 0.34, d - 0.36],
    ],
    0.014,
    K.RVS,
    8,
  );
  const T = SPUL.vultafel;
  tafel(v, [T[0], T[1], T[2], T[3]], 0.94);
  for (const l of [T[0], T[1] - 0.02]) v.doos(l, l + 0.02, 0.94, 0.98, T[2], T[3], K.RVS);
}
/** het groene vak op de vultafel: zo lang moet een worst zijn */
export function worstvak() {
  const v = new Vorm(),
    [a, b] = SPUL.vultafel,
    [ga, gb] = GROEN.worst.map((q) => TUIT[2] + q * WORSTLANG);
  plat(v, a + 0.03, b - 0.03, ga, gb, 0.9415, K.GROEN);
  return v;
}

function kast(v) {
  const [a, b, c, d] = SPUL.kast,
    top = 2.72,
    [ra, rb, ry, rz] = KASTRAAM,
    m = ra - 0.16;
  // de romp, met een donkere ruimte achter de deur
  v.doos(a, m, 0.1, top, c + 0.05, d, K.RVS);
  v.doos(m, b, rz + 0.2, top, c + 0.05, d, K.RVS);
  v.doos(m, b, 0.1, ry - 0.3, c + 0.05, d, K.RVS);
  v.doos(rb + 0.14, b, 0.1, top, c + 0.05, d, K.RVS);
  const [p, q, y0, y1] = [m + 0.012, rb + 0.128, ry - 0.288, rz + 0.188];
  wand(v, 2, d - 0.05, p, q, y0, y1, -1, K.ROET);
  wand(v, 0, p, c + 0.05, d, y0, y1, 1, K.ROET);
  wand(v, 0, q, c + 0.05, d, y0, y1, -1, K.ROET);
  plat(v, p, q, c + 0.05, d, y0, K.ROET);
  plat(v, p, q, c + 0.05, d, y1, K.ROET, -1);
  v.doos(a, b, 0, 0.1, c + 0.12, d, K.ZWART);
  v.doos(a, b, top, top + 0.04, c, d, K.RVS);
  // pijp naar het dak en leidingen
  v.rol([14.55, (top + H) / 2, 10.35], 1, 0.16, (H - top) / 2, K.RVS, 24);
  v.rol([14.55, H - 0.03, 10.35], 1, 0.21, 0.03, K.RVS, 24);
  // de rookmaker links: een luikje met gloeiende houtsnippers, en de meter
  v.doos(a + 0.08, m - 0.1, 1.42, 1.92, c + 0.03, c + 0.05, K.ZWART);
  v.doos(a + 0.12, m - 0.14, 1.66, 1.86, c + 0.02, c + 0.03, K.METER);
  [K.GROEN, K.ROOD, K.GEEL].forEach((k, i) => v.rol([a + 0.2 + i * 0.13, 1.52, c + 0.02], 2, 0.028, 0.014, k, 18));
  v.doos(a + 0.1, m - 0.12, 0.42, 0.98, c + 0.02, c + 0.05, K.RVS);
  v.doos(a + 0.18, m - 0.2, 0.56, 0.82, c + 0.012, c + 0.02, K.GLOED);
  v.doos(a + 0.14, a + 0.17, 0.6, 0.78, c - 0.03, c + 0.02, K.ZWART);
  // stokken met worsten die er al hangen, achterin
  for (let i = 0; i < 2; i++) {
    const y = 1.98 - i * 0.78;
    v.rol([(p + q) / 2, y, d - 0.32], 0, 0.012, (q - p) / 2 - 0.02, K.RVS, 8);
    for (let j = 0; j < 8; j++)
      worst(v, [p + 0.2 + j * 0.17, y - 0.04, d - 0.32], [p + 0.2 + j * 0.17, y - 0.6, d - 0.32], 0.036, K.WORST, 9);
  }
  // rails waar jouw rek op komt
  for (const r of [c + 0.42, c + 0.78]) v.doos(p + 0.01, q - 0.01, 1.84, 1.87, r - 0.015, r + 0.015, K.RVS);
}
/** de deur van de rookkast: een zwaar kader om een ruit; het scharnier zit op 0 */
export function kastdeur() {
  const v = new Vorm(),
    [ra, rb, ry, rz] = KASTRAAM,
    [sl, sy] = KASTDEUR,
    b0 = ra - 0.18 - sl,
    b1 = rb + 0.16 - sl - 0.02,
    y0 = ry - 0.32 - sy,
    y1 = rz + 0.22 - sy,
    g = [[ra - sl, rb - sl, ry - sy, rz - sy]];
  wand(v, 2, -0.03, b0, b1, y0, y1, -1, K.RVS, g);
  wand(v, 2, 0.05, b0, b1, y0, y1, 1, K.RVS, g);
  wand(v, 0, b0, -0.03, 0.05, y0, y1, -1, K.RVS);
  wand(v, 0, b1, -0.03, 0.05, y0, y1, 1, K.RVS);
  const [a, b, c, d] = g[0];
  v.doos(a - 0.02, a + 0.02, c, d, -0.045, 0.05, K.ZWART);
  v.doos(b - 0.02, b + 0.02, c, d, -0.045, 0.05, K.ZWART);
  for (const y of [c, d]) v.doos(a, b, y - 0.02, y + 0.02, -0.045, 0.05, K.ZWART);
  v.doos(b0 + 0.05, b0 + 0.09, -0.25, 0.25, -0.12, -0.08, K.RVS);
  for (const y of [-0.22, 0.2]) v.doos(b0 + 0.055, b0 + 0.085, y, y + 0.03, -0.1, -0.03, K.RVS);
  for (const y of [y0 + 0.25, y1 - 0.25]) v.doos(b1 - 0.02, b1 + 0.06, y - 0.07, y + 0.07, -0.06, -0.02, K.RVS);
  return v;
}
/** de ruit van die deur, los: daar zie je doorheen */
export function kastruit() {
  const v = new Vorm(),
    [ra, rb, ry, rz] = KASTRAAM,
    [sl, sy] = KASTDEUR;
  wand(v, 2, 0, ra - sl, rb - sl, ry - sy, rz - sy, -1, K.FOLIE);
  return v;
}

function paktafel(v) {
  const [a, b, c, d] = SPUL.pak,
    y = 0.9;
  tafel(v, [a, b, c, d], y);
  v.doos(a, b, y, y + 0.12, d - 0.03, d, K.RVS);
  // snijmachine: voet, motor en geleider; het mes en de slede bewegen los
  const [bl, by, br] = BLAD;
  v.doos(bl - 0.34, bl + 0.3, y, y + 0.07, c + 0.1, d - 0.14, K.RVS);
  v.doos(bl + 0.02, bl + 0.14, y + 0.07, by + 0.02, br - 0.1, br + 0.1, K.RVS);
  v.rol([bl + 0.13, by, br], 0, 0.085, 0.09, K.ZWART, 20);
  v.doos(bl - 0.03, bl - 0.015, y + 0.07, y + 0.36, c + 0.16, br - 0.2, K.RVS);
  v.doos(bl - 0.32, bl - 0.05, y + 0.07, y + 0.09, c + 0.12, d - 0.3, K.WIT); // hier vallen de plakken
  // vacuümmachine: bak met een zwarte rand
  const [dl, dy, dr] = DEKSEL;
  v.doos(dl - 0.36, dl + 0.36, y, dy - 0.03, dr - 0.66, dr + 0.03, K.RVS);
  v.doos(dl - 0.33, dl + 0.33, dy - 0.03, dy - 0.005, dr - 0.63, dr - 0.02, K.WIT);
  for (const l of [dl - 0.33, dl + 0.31]) v.doos(l, l + 0.02, dy - 0.03, dy, dr - 0.63, dr - 0.02, K.ZWART);
  v.doos(dl - 0.33, dl + 0.33, dy - 0.03, dy, dr - 0.63, dr - 0.61, K.ZWART);
  v.doos(dl - 0.3, dl - 0.06, y + 0.04, y + 0.12, dr - 0.668, dr - 0.66, K.METER);
  [K.GROEN, K.ROOD].forEach((k, i) => v.rol([dl + 0.1 + i * 0.1, y + 0.08, dr - 0.67], 2, 0.024, 0.01, k, 16));
  // rol folie, een bakje etiketten en een weegschaal
  v.rol([a + 0.2, y + 0.11, d - 0.2], 2, 0.1, 0.16, K.WIT, 22);
  v.rol([a + 0.2, y + 0.11, d - 0.2], 2, 0.035, 0.165, K.KARTON, 14);
  v.doos(b - 0.36, b - 0.08, y, y + 0.05, c + 0.2, c + 0.5, K.RVS);
  v.doos(b - 0.3, b - 0.14, y + 0.05, y + 0.16, c + 0.52, c + 0.56, K.METER);
  // kratten onder de tafel
  krat(v, [a + 0.5, 0.27, c + 0.42], K.KRATBLAUW);
  krat(v, [b - 0.5, 0.27, c + 0.42], K.KRAT);
  krat(v, [b - 1.2, 0.27, c + 0.42], K.KRAT);
}
/** het ronde mes, het midden op 0; draait om x */
export function mes() {
  const v = new Vorm();
  v.rol([0, 0, 0], 0, 0.165, 0.003, K.RVS, 48);
  v.rol([-0.006, 0, 0], 0, 0.05, 0.006, K.WIT, 24);
  return v;
}
/** het doorzichtige deksel van de vacuümmachine, met het scharnier op 0 */
export function deksel() {
  const v = new Vorm(),
    [b, d, h] = [0.33, 0.62, 0.13];
  wand(v, 0, -b, -d, 0, 0, h, -1, K.FOLIE);
  wand(v, 0, b, -d, 0, 0, h, 1, K.FOLIE);
  wand(v, 2, -d, -b, b, 0, h, -1, K.FOLIE);
  plat(v, -b, b, -d, 0, h, K.FOLIE);
  return v;
}
export function dekselrand() {
  const v = new Vorm(),
    [b, d] = [0.335, 0.625];
  v.doos(-b, b, 0, 0.025, -d, -d + 0.03, K.RVS);
  v.doos(-b, b, 0, 0.025, -0.03, 0, K.RVS);
  for (const l of [-b, b - 0.03]) v.doos(l, l + 0.03, 0, 0.025, -d, 0, K.RVS);
  v.doos(-0.12, 0.12, 0.05, 0.075, -d - 0.05, -d - 0.02, K.ZWART);
  for (const l of [-0.1, 0.08]) v.doos(l, l + 0.02, 0.05, 0.075, -d - 0.03, -d + 0.01, K.ZWART);
  return v;
}

/** de grote werktafel in het midden, met alles waar de anderen mee bezig zijn */
function werktafel(v) {
  const [a, b, c, d] = SPUL.tafel,
    y = 0.92;
  tafel(v, [a, b, c, d], y);
  v.doos(a + 0.1, b - 0.1, y, y + 0.025, c + 0.06, c + 0.62, K.PLANK);
  v.doos(a + 0.1, b - 0.1, y, y + 0.025, d - 0.62, d - 0.06, K.PLANK);
  // rek boven het midden met messen en haken
  for (const l of [a + 0.3, b - 0.3]) v.doos(l - 0.02, l + 0.02, y, 2, (c + d) / 2 - 0.02, (c + d) / 2 + 0.02, K.RVS);
  v.doos(a + 0.2, b - 0.2, 1.98, 2.02, (c + d) / 2 - 0.09, (c + d) / 2 + 0.09, K.RVS);
  v.doos(a + 0.2, b - 0.2, 1.42, 1.45, (c + d) / 2 - 0.13, (c + d) / 2 + 0.13, K.RVS);
  for (let i = 0; i < 9; i++) {
    const l = a + 0.5 + i * 0.4,
      m = (c + d) / 2 - 0.1;
    if (i % 3 === 2) {
      draai(
        v,
        [l, 1.62, m],
        [
          [0, 0],
          [0.05, 0.02],
          [0.07, 0.06],
          [0.072, 0.08],
        ],
        K.RVS,
        16,
      );
      staaf(v, [l, 1.68, m - 0.06], [l, 1.97, m], 0.007, K.RVS);
    } else {
      v.doos(l - 0.017, l + 0.017, 1.72, 1.9, m - 0.003, m + 0.003, K.RVS);
      v.doos(l - 0.014, l + 0.014, 1.9, 1.98, m - 0.01, m + 0.01, i % 2 ? K.ROOD : K.BLAUW);
    }
    // potjes op de onderste plank
    if (i % 2)
      draai(
        v,
        [l + 0.1, 1.45, (c + d) / 2],
        [
          [0.045, 0],
          [0.047, 0.09],
          [0.04, 0.1],
          [0, 0.105],
        ],
        i % 4 === 1 ? K.WIT : K.KARTON,
        14,
      );
  }
  // vlees op de planken, worsten in de maak en schaaltjes
  for (let i = 0; i < 5; i++)
    brok(v, [a + 0.75 + i * 0.13, y + 0.085, c + 0.3 + 0.06 * (i % 2)], [0.09, 0.06, 0.08], K.RUND, i * 3.1);
  for (let i = 0; i < 7; i++)
    worst(v, [a + 2.2 + i * 0.085, y + 0.06, c + 0.14], [a + 2.2 + i * 0.085, y + 0.06, c + 0.56], 0.034, K.WORST, 10);
  for (let i = 0; i < 6; i++)
    worst(v, [b - 1.5 + i * 0.09, y + 0.06, d - 0.55], [b - 1.5 + i * 0.09, y + 0.06, d - 0.13], 0.034, K.WORST, 10);
  for (let i = 0; i < 3; i++) terrine(v, [a + 0.6 + i * 0.36, y + 0.025, d - 0.34], 1);
  for (const [l, r] of [
    [a + 1.75, c + 0.36],
    [b - 2.1, d - 0.36],
  ])
    draai(
      v,
      [l, y + 0.025, r],
      [
        [0.08, 0],
        [0.15, 0.07],
        [0.155, 0.1],
        [0.145, 0.1],
        [0.075, 0.015],
        [0, 0.015],
      ],
      K.RVS,
      26,
    );
  for (let i = 0; i < 4; i++)
    krat(v, [a + 0.55 + i * 0.95, 0.27, (c + d) / 2 + (i % 2 ? 0.3 : -0.3)], i % 2 ? K.KRAT : K.KRATBLAUW);
}

/** bakje voor paté; vol = hoe ver gevuld */
export function terrine(v, [x, y, z], vol = 0) {
  const [a, b, h] = [0.155, 0.065, 0.09];
  plat(v, x - a, x + a, z - b, z + b, y + 0.008, K.TERRINE);
  for (const s of [-1, 1]) {
    v.doos(x + s * a - (s > 0 ? 0.01 : 0), x + s * a + (s > 0 ? 0 : 0.01), y, y + h, z - b, z + b, K.TERRINE);
    v.doos(x - a, x + a, y, y + h, z + s * b - (s > 0 ? 0.01 : 0), z + s * b + (s > 0 ? 0 : 0.01), K.TERRINE);
    v.doos(
      x + s * (a + 0.02) - 0.02,
      x + s * (a + 0.02) + 0.02,
      y + h - 0.02,
      y + h - 0.008,
      z - 0.035,
      z + 0.035,
      K.TERRINE,
    );
  }
  if (vol)
    v.doos(x - a + 0.01, x + a - 0.01, y + 0.01, y + 0.008 + (h - 0.016) * vol, z - b + 0.01, z + b - 0.01, K.PATE);
}

/** een kar vol worsten die hangen te drogen */
function droogrek(v, [a, b, c, d], zaad) {
  const top = 1.95;
  for (const l of [a, b - 0.035])
    for (const r of [c, d - 0.035]) {
      v.doos(l, l + 0.035, 0.12, top, r, r + 0.035, K.RVS);
      v.rol([l + 0.017, 0.055, r + 0.017], 2, 0.055, 0.016, K.ZWART, 14);
    }
  for (const y of [0.14, top]) {
    for (const r of [c, d - 0.035]) v.doos(a, b, y - 0.03, y, r, r + 0.035, K.RVS);
    for (const l of [a, b - 0.035]) v.doos(l, l + 0.035, y - 0.03, y, c, d, K.RVS);
  }
  for (const y of [1.8, 1.18])
    for (let i = 0; i < 4; i++) {
      const l = a + 0.18 + (i * (b - a - 0.36)) / 3;
      v.rol([l, y, (c + d) / 2], 2, 0.011, (d - c) / 2, K.HOUT, 8);
      for (let j = 0; j < 5; j++) {
        const r = c + 0.12 + j * 0.14,
          lang = 0.42 + 0.06 * Math.sin(i * 3 + j * 5 + zaad + y);
        staaf(v, [l, y, r], [l, y - 0.05, r], 0.003, K.TOUW);
        worst(
          v,
          [l + 0.004 * j, y - 0.05, r],
          [l, y - 0.05 - lang, r + 0.004 * i],
          0.033 + 0.003 * Math.sin(i * 7 + j),
          K.WORST,
          9,
          false,
        );
      }
    }
}

function expeditie(v) {
  // de pallet; de dozen erop komen er los bij
  const [a, b, c, d] = SPUL.pallet;
  for (let i = 0; i < 7; i++)
    v.doos(a + (i * (b - a - 0.1)) / 6, a + 0.1 + (i * (b - a - 0.1)) / 6, 0.122, 0.144, c, d, K.HOUT);
  for (const r of [c, (c + d) / 2 - 0.05, d - 0.1]) {
    v.doos(a, b, 0.1, 0.122, r, r + 0.1, K.HOUT);
    v.doos(a, b, 0, 0.022, r, r + 0.1, K.HOUT);
    for (const l of [a, (a + b) / 2 - 0.05, b - 0.1]) v.doos(l, l + 0.1, 0.022, 0.1, r, r + 0.1, K.HOUT);
  }
  // rails van de laaddeur, en een pompwagen tegen de wand
  for (const r of [LAADDEUR.van - 0.12, LAADDEUR.tot + 0.06]) v.doos(0, 0.07, 0, H, r, r + 0.06, K.RVS);
  v.rol([0.12, 3.24, (LAADDEUR.van + LAADDEUR.tot) / 2], 2, 0.05, 1.85, K.RVS, 14);
  for (const r of [9.7, 10.15]) v.doos(0.5, 1.65, 0.07, 0.12, r - 0.08, r + 0.08, K.GEEL);
  v.doos(1.6, 1.78, 0.06, 0.34, 9.62, 10.23, K.GEEL);
  staaf(v, [1.8, 0.3, 9.92], [2.05, 1.2, 9.92], 0.018, K.GEEL);
  v.rol([2.06, 1.24, 9.92], 2, 0.016, 0.14, K.ZWART, 10);
  v.rol([1.86, 0.09, 9.92], 2, 0.09, 0.07, K.ZWART, 20);
  // vliegenlamp en brandblusser
  v.doos(0, 0.12, 2.45, 2.75, 9.4, 10.1, K.WIT);
  v.rol([0.13, 2.53, 9.75], 2, 0.014, 0.3, K.UV, 10);
  v.rol([0.13, 2.66, 9.75], 2, 0.014, 0.3, K.UV, 10);
  v.rol([0.16, 0.75, 4.55], 1, 0.075, 0.23, K.ROOD, 18);
  bol(v, [0.16, 0.98, 4.55], [0.075, 0.05, 0.075], K.ROOD, 12);
  v.doos(0.12, 0.2, 1.02, 1.09, 4.5, 4.6, K.ZWART);
  // een haspel met slang aan de achterwand
  v.rol([D - 0.09, 1.45, 8.6], 0, 0.2, 0.06, K.BLAUW, 26);
  v.rol([D - 0.17, 1.45, 8.6], 0, 0.05, 0.03, K.RVS, 14);
}

function zuil(v) {
  const [a, b, c, d] = SPUL.zuil,
    [ra, rb, y0, y1, l] = PLAATJE.zuil;
  v.doos(a + 0.05, b - 0.05, 0.03, 1.12, c + 0.17, d - 0.17, K.RVS);
  v.doos(a - 0.05, b + 0.05, 0, 0.03, c - 0.02, d + 0.02, K.RVS);
  v.doos(l + 0.004, l + 0.07, y0 - 0.03, y1 + 0.03, ra - 0.03, rb + 0.03, K.ZWART);
  wand(v, 0, l, ra, rb, y0, y1, -1, K.ZUIL);
}

export function hal() {
  const v = new Vorm();
  schil(v);
  sluis(v);
  koelcel(v);
  molen(v);
  cutter(v);
  vuller(v);
  kast(v);
  paktafel(v);
  werktafel(v);
  droogrek(v, SPUL.rek1, 1);
  droogrek(v, SPUL.rek2, 4);
  expeditie(v);
  zuil(v);
  return v;
}

/** de schuifdeur van de sluis, met een ruit erin; 0 is de linkeronderhoek */
export function schuifdeur() {
  const v = new Vorm(),
    b = SLUIS.deur[1] - SLUIS.deur[0] + 0.1,
    h = SLUIS.deurhoog + 0.05;
  v.doos(0, 0.05, 0.02, h, 0, b, K.SCHUIFDEUR);
  v.doos(-0.03, 0, 0.9, 1.3, 0.1, 0.13, K.RVS);
  v.doos(0.05, 0.08, 0.9, 1.3, 0.1, 0.13, K.RVS);
  return v;
}
/** de grote deur naar het perron, in panelen; onderkant op 0 */
export function laaddeur() {
  const v = new Vorm(),
    b = LAADDEUR.tot - LAADDEUR.van;
  v.doos(0, 0.05, 0, LAADDEUR.hoog + 0.02, 0, b, K.LAADDEUR);
  v.doos(-0.005, 0.055, 0, 0.05, 0, b, K.ZWART);
  return v;
}
/** de bak op wielen, midden op de vloer */
export function bak() {
  const v = new Vorm(),
    ring = (y, h) => [
      [-h, y, -h],
      [h, y, -h],
      [h, y, h],
      [-h, y, h],
    ];
  for (const [dik, s] of [
    [0, 1],
    [0.014, -1],
  ]) {
    const O = ring(0.24 + dik, 0.235 - dik),
      B = ring(0.74, 0.325 - dik);
    [
      [0, 0, -1],
      [1, 0, 0],
      [0, 0, 1],
      [-1, 0, 0],
    ].forEach(([nx, , nz], i) => {
      const j = (i + 1) % 4;
      v.vlak([O[i], O[j], B[j], B[i]], [nx * 0.98 * s, -0.18 * s, nz * 0.98 * s], K.RVS);
    });
    plat(v, -0.235 + dik, 0.235 - dik, -0.235 + dik, 0.235 - dik, 0.24 + dik, K.RVS, -s);
  }
  for (const s of [-1, 1]) {
    v.rol([0, 0.745, s * 0.33], 0, 0.013, 0.34, K.RVS, 10);
    v.rol([s * 0.33, 0.745, 0], 2, 0.013, 0.34, K.RVS, 10);
    // assen en wielen
    v.rol([0.12, 0.08, s * 0.24], 2, 0.08, 0.022, K.BLAUW, 20);
    v.doos(0.1, 0.14, 0.08, 0.26, s * 0.21 - 0.012, s * 0.21 + 0.012, K.RVS);
    v.rol([-0.2, 0.045, s * 0.16], 2, 0.045, 0.016, K.BLAUW, 16);
    v.doos(-0.215, -0.185, 0.045, 0.26, s * 0.16 - 0.03, s * 0.16 - 0.02, K.RVS);
  }
  // duwbeugel
  pijp(
    v,
    [
      [-0.33, 0.72, -0.22],
      [-0.42, 0.88, -0.22],
      [-0.44, 0.9, -0.2],
      [-0.44, 0.9, 0.2],
      [-0.42, 0.88, 0.22],
      [-0.33, 0.72, 0.22],
    ],
    0.013,
    K.RVS,
    10,
  );
  return v;
}
/** een berg gehakt van een bij een meter en een hoog; het beeld schaalt hem */
export function berg(rond = 0) {
  const v = new Vorm(),
    n = 14;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const [a, b] = [(2 * i) / n - 1, (2 * j) / n - 1],
        // een ronde berg is hetzelfde rooster, naar een cirkel geduwd
        [x, z] = rond ? [(a / 2) * Math.sqrt(1 - (b * b) / 2), (b / 2) * Math.sqrt(1 - (a * a) / 2)] : [a / 2, b / 2],
        r = rond ? Math.hypot(x, z) * 2 : Math.max(Math.abs(x), Math.abs(z)) * 2,
        y = (1 - r ** 2.4) * 0.16 + 0.05 * Math.sin(x * 21 + z * 9) * Math.cos(z * 17 - x * 5);
      v.punt(
        [x, y, z],
        [0.3 * Math.cos(x * 21) * 0.5 + x * 0.8, 1, 0.3 * Math.sin(z * 17) * 0.5 + z * 0.8].map(
          (q, _, a) => q / Math.hypot(...a),
        ),
        K.GEHAKT,
      );
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const a = i * (n + 1) + j;
      v.I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  return v;
}
/** slierten die uit de plaat van de molen komen en in de bak vallen */
export function slierten() {
  const v = new Vorm(),
    [a, b, , d] = SPUL.molen,
    m = (a + b) / 2;
  for (let i = 0; i < 26; i++) {
    const h = i * 2.399,
      r = 0.125 * Math.sqrt((i + 0.5) / 26),
      [x, y] = [m + Math.cos(h) * r, 0.98 + Math.sin(h) * r],
      uit = 0.05 + 0.05 * ((i * 7) % 5) * 0.2 + (y - 0.86) * 0.3;
    pijp(
      v,
      [
        [x, y, d + 0.02],
        [x, y - 0.004, d + 0.02 + uit * 0.6],
        [x + 0.005, y - 0.05, d + 0.03 + uit],
        [x + 0.01 * Math.sin(i), y - 0.16, d + 0.045 + uit],
        [x + 0.02 * Math.sin(i * 3), 0.62, d + 0.06 + uit],
      ],
      0.0085,
      K.GEHAKT,
      6,
    );
  }
  return v;
}
/** de kom van de cutter, om de as; het vlees erin is een los ding */
export function kom() {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0.8, -0.02],
      [0.815, 0.05],
      [0.8, 0.07],
      [0.775, 0.05],
      [0.7, -0.08],
      [0.52, -0.14],
      [0.36, -0.08],
      [0.3, 0.04],
      [0.22, 0.07],
      [0, 0.08],
    ],
    K.RVS,
    64,
  );
  return v;
}
/** het vlees in de kom: een ring, op volle hoogte */
export function ring() {
  const v = new Vorm(),
    n = 60;
  const P = [
    [0.33, 0],
    [0.42, 0.05],
    [0.54, 0.065],
    [0.66, 0.045],
    [0.75, -0.01],
  ];
  const R = P.map(([r, y], i) =>
    Array.from({ length: n + 1 }, (_, j) => {
      const h = (j / n) * 2 * Math.PI,
        g = 0.012 * Math.sin(h * 9 + i * 1.9) + 0.009 * Math.sin(h * 23 + i);
      return v.punt(
        [Math.cos(h) * r, y + g, Math.sin(h) * r],
        [Math.cos(h) * (i - 2) * 0.16, 0.95, Math.sin(h) * (i - 2) * 0.16],
        K.GEHAKT,
      );
    }),
  );
  for (let i = 0; i < P.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const [a, b, c, d] = [R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]];
      v.I.push(a, b, c, a, c, d);
    }
  return v;
}
/** het straaltje kruiden uit een schuin gehouden pot */
export function straal(k = K.KRUID, hoog = 1) {
  const v = new Vorm();
  pijp(
    v,
    [
      [0, 0, 0],
      [0, -hoog * 0.3, 0],
      [0, -hoog, 0],
    ],
    [0.012, 0.018, 0.026],
    k,
    8,
  );
  return v;
}
/** een worst van een meter langs z; het beeld maakt hem korter */
export function eenWorst() {
  const v = new Vorm();
  worst(v, [0, 0, 0], [0, 0, 1], WORSTDIK, K.WORST, 16, false);
  return v;
}
export function eenTerrine() {
  const v = new Vorm();
  terrine(v, [0, 0, 0]);
  return v;
}
export function vulling() {
  const v = new Vorm();
  v.doos(-0.145, 0.145, 0, 1, -0.055, 0.055, K.PATE);
  return v;
}
/** de stok met drie worsten, of het blad waar drie bakjes op staan */
export function stok(soort) {
  const v = new Vorm();
  if (soort) {
    v.doos(-0.56, 0.56, -0.012, 0, -0.1, 0.1, K.RVS);
    for (const s of [-1, 1]) {
      v.doos(-0.56, 0.56, 0, 0.02, s * 0.1 - 0.006, s * 0.1 + 0.006, K.RVS);
      v.rol([s * 0.58, 0.02, 0], 2, 0.009, 0.09, K.RVS, 8);
    }
    for (let i = 0; i < AANTAL; i++) terrine(v, [-0.36 + i * 0.36, 0, 0], 0.94);
  } else {
    v.rol([0, 0, 0], 0, 0.012, 0.6, K.HOUT, 10);
    for (let i = 0; i < AANTAL; i++) {
      const l = -0.34 + i * 0.34;
      staaf(v, [l, 0, 0], [l, -0.06, 0], 0.003, K.TOUW);
      worst(v, [l, -0.06, 0], [l, -0.62, 0], WORSTDIK, K.WORST, 14);
    }
  }
  return v;
}
/** een plak: van een worst rond, van een paté rechthoekig */
export function plak(soort) {
  const v = new Vorm();
  if (soort) v.doos(-0.042, 0.042, 0, 0.006, -0.055, 0.055, K.PATE);
  else v.rol([0, 0.003, 0], 1, WORSTDIK, 0.003, K.WORST, 22);
  return v;
}
/** een doos van karton; open = de kleppen staan nog omhoog */
export function doos(open) {
  const v = new Vorm(),
    [a, b, h] = [0.2, 0.15, 0.22];
  v.doos(-a, a, 0, h, -b, b, K.KARTON);
  if (!open) return v;
  for (const s of [-1, 1]) {
    staaf(v, [s * a, h, 0], [s * (a + 0.09), h + 0.1, 0], 0.003, K.KARTON);
    v.vlak(
      [
        [s * a, h, -b],
        [s * a, h, b],
        [s * (a + 0.1), h + 0.1, b],
        [s * (a + 0.1), h + 0.1, -b],
      ],
      [-s * 0.7, 0.7, 0],
      K.KARTON,
    );
  }
  return v;
}
export function eenKrat(p) {
  const v = new Vorm();
  krat(v, [0, 0, 0], p ? K.KRATBLAUW : K.KRAT, p ? K.VARKEN : K.RUND, 0, 3);
  return v;
}
/** de onderkant van een jas, van de heup tot de knie; om het midden van iemand die staat */
export function panden() {
  const v = new Vorm(),
    n = 26,
    R = [
      [1.06, 0.165, 0.12],
      [0.98, 0.19, 0.135],
      [0.82, 0.215, 0.155],
      [0.62, 0.235, 0.17],
    ].map(([y, a, b], i) =>
      Array.from({ length: n + 1 }, (_, j) => {
        const h = (j / n) * 2 * Math.PI,
          g = 1 + 0.028 * i * Math.sin(h * 7 + i * 0.4),
          no = [Math.cos(h) / a, 0.12, Math.sin(h) / b],
          m = Math.hypot(...no);
        return v.punt(
          [Math.cos(h) * a * g, y, Math.sin(h) * b * g],
          no.map((q) => q / m),
          K.DOEK,
        );
      }),
    );
  for (let i = 0; i < R.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const [a, b, c, d] = [R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]];
      v.I.push(a, b, c, a, c, d);
    }
  return v;
}
export function eenJas() {
  const v = new Vorm();
  jas(v, 0.75 + 2 * 0.44);
  return v;
}
export function eenPot() {
  const v = new Vorm();
  pot(v, [0, 0, 0]);
  return v;
}
