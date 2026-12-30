// De raadzaal als vormen: muren met ramen, balken, stoelen, de tafel, de haard, kroonluchters en bloemen. Alles is bedacht.
// Maten van de zaal: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts.
import { Vorm } from './vorm.js';
import { bol, draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { KETEN, KOORD, MEUBELS, PLEK, RIJEN, STOELEN, ZAAL } from './raadhuis.js';

export const K = {
  VLOER: 0,
  LOPER: 1,
  MUUR: 2,
  EIKEN: 3,
  PLAFOND: 4,
  WIT: 5,
  RAAM: 6,
  LAKEN: 7,
  PLUCHE: 8,
  MESSING: 9,
  STEEN: 10,
  ZWART: 11,
  VUUR: 12,
  SCHILDERIJ: 13,
  PAPIER: 14,
  KAARS: 15,
  VLAM: 16,
  SCHILD: 17,
  BLAD: 18,
  BLOEM: 19,
  DEUR: 20,
  JURK: 21,
  KOORD: 22,
  GOUD: 23,
  GORDIJN: 24,
};
const { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL;
export const TAFELHOOG = 0.79;
/** het blok met de hamer, en het boek met de akte, op tafel */
export const BLOK = [10.42, 0.5],
  BOEK = [10.12, 0];
export const LUCHTERS = [
  [4.8, 3.35],
  [10.3, 3.35],
];
/** de buste waar de ambtsketen om hangt: straal en hoogte */
const BUSTE = [
    [0.03, 0],
    [0.03, 0.05],
    [0.11, 0.08],
    [0.14, 0.12],
    [0.158, 0.18],
    [0.165, 0.25],
    [0.16, 0.31],
    [0.14, 0.35],
    [0.1, 0.38],
    [0.068, 0.4],
    [0.056, 0.43],
    [0.052, 0.47],
    [0.03, 0.485],
    [0, 0.488],
  ],
  straal = (h) => {
    const i = Math.max(
        1,
        BUSTE.findIndex(([, y]) => y >= h),
      ),
      [[a, c], [b, d]] = [BUSTE[i - 1], BUSTE[i]];
    return a + ((b - a) * (h - c)) / (d - c);
  };
/** plekken van de ramen langs elke muur: [midden, halve breedte], onder en boven */
export const VOOR = [-3.03, 0, 3.03],
  ZUID = [2.1, 4.9, 7.7, 10.5],
  NOORD = [2.1, 4.9, 9.9],
  LAAG = [0.95, 2.72, 0.575],
  HOOG = [3.7, 5.0, 0.525];

/** gaten in een muur: [van, tot, onder, boven] */
const gaten = (C, zonder) =>
  C.flatMap((c) => [LAAG, HOOG].filter((q) => !(q === LAAG && c === zonder)).map(([a, b, w]) => [c - w, c + w, a, b]));
/** punt op een muur: s langs de muur, y omhoog, d de muur in (naar buiten) */
const op = (as, plek, kant) => ({
  p: (s, y, d) => (as ? [s, y, plek - kant * d] : [plek - kant * d, y, s]),
  n: as ? [0, 0, kant] : [kant, 0, 0],
});
function muur(v, as, plek, kant, van, tot, G) {
  const { p, n } = op(as, plek, kant),
    vlak = (a, b, c, d, k = K.MUUR, z = 0) => v.vlak([p(a, c, z), p(b, c, z), p(b, d, z), p(a, d, z)], n, k),
    ss = [...new Set([van, tot, ...G.flatMap((g) => g.slice(0, 2))])].sort((a, b) => a - b),
    ys = [...new Set([0, Y, ...G.flatMap((g) => g.slice(2))])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < ss.length; i++)
    for (let j = 0; j + 1 < ys.length; j++) {
      const s = (ss[i] + ss[i + 1]) / 2,
        y = (ys[j] + ys[j + 1]) / 2;
      if (!G.some(([a, b, c, d]) => s > a && s < b && y > c && y < d)) vlak(ss[i], ss[i + 1], ys[j], ys[j + 1]);
    }
  for (const [a, b, c, d] of G) {
    if (!c) continue; // de deur
    // schuine witte dagkanten, een kozijn met roeden, en buiten
    const z = 0.24,
      m = (s, y, e) => p(s, y, e),
      rand = (q, no) => v.vlak(q, no, K.WIT),
      l = as ? [1, 0, 0] : [0, 0, 1];
    rand([m(a, c, 0), m(a, d, 0), m(a, d, z), m(a, c, z)], l);
    rand(
      [m(b, c, 0), m(b, d, 0), m(b, d, z), m(b, c, z)],
      l.map((q) => -q),
    );
    rand([m(a, d, 0), m(b, d, 0), m(b, d, z), m(a, d, z)], [0, -1, 0]);
    rand([m(a, c, 0), m(b, c, 0), m(b, c, z), m(a, c, z)], [0, 1, 0]);
    vlak(a, b, c, d, K.RAAM, z);
    const lat = (s0, s1, y0, y1, e = 0.03) => {
      const q = [m(s0, y0, z - e), m(s1, y1, z)];
      v.doos(...[0, 1, 2].flatMap((i) => [Math.min(q[0][i], q[1][i]), Math.max(q[0][i], q[1][i])]), K.WIT);
    };
    lat(a, a + 0.06, c, d, 0.05);
    lat(b - 0.06, b, c, d, 0.05);
    lat(a, b, c, c + 0.06, 0.05);
    lat(a, b, d - 0.06, d, 0.05);
    for (const i of [1, 2]) lat(a + ((b - a) * i) / 3 - 0.012, a + ((b - a) * i) / 3 + 0.012, c, d);
    const rij = d - c > 1.5 ? 5 : 4;
    for (let i = 1; i < rij; i++) lat(a, b, c + ((d - c) * i) / rij - 0.012, c + ((d - c) * i) / rij + 0.012);
    // een eiken lijst om het raam, en onder een vensterbank
    const buiten = (s0, s1, y0, y1, e) => {
      const q = [p(s0, y0, 0), p(s1, y1, -e)];
      v.doos(...[0, 1, 2].flatMap((i) => [Math.min(q[0][i], q[1][i]), Math.max(q[0][i], q[1][i])]), K.EIKEN);
    };
    buiten(a - 0.09, a, c, d + 0.09, 0.035);
    buiten(b, b + 0.09, c, d + 0.09, 0.035);
    buiten(a - 0.09, b + 0.09, d, d + 0.09, 0.04);
    buiten(a - 0.12, b + 0.12, c - 0.06, c, 0.09);
    if (c > 2) continue;
    // rode gordijnen, opengeschoven
    for (const [s, w] of [
      [a - 0.13, -1],
      [b + 0.13, 1],
    ]) {
      const n0 = 9;
      for (let i = 0; i < n0; i++) {
        const e = (j) => 0.075 + 0.028 * Math.cos(j * 2.6),
          s0 = s + w * (i * 0.028 - 0.1),
          s1 = s0 + w * 0.028,
          no = p(-0.028 * Math.sin((i + 0.5) * 2.6) * w * 2.2, 0, -0.06),
          nul = p(0, 0, 0),
          nn = no.map((q, j) => q - nul[j]),
          lang = Math.hypot(...nn);
        v.vlak(
          [p(s0, 0.12, -e(i)), p(s1, 0.12, -e(i + 1)), p(s1, d + 0.2, -e(i + 1)), p(s0, d + 0.2, -e(i))],
          nn.map((q) => q / lang),
          K.GORDIJN,
        );
      }
    }
    staaf(v, p(a - 0.42, d + 0.22, -0.08), p(b + 0.42, d + 0.22, -0.08), 0.014, K.MESSING);
  }
  // lambrisering: paneel, plint en richel, tussen de ramen en de deur
  const stukken = [];
  let s = van;
  for (const [a, b] of G.filter((g) => !g[2])) {
    stukken.push([s, a - 0.12]);
    s = b + 0.12;
  }
  stukken.push([s, tot]);
  for (const [a, b] of stukken) {
    const lijst = (y0, y1, e) => {
      const q = [p(a, y0, 0), p(b, y1, -e)];
      v.doos(...[0, 1, 2].flatMap((i) => [Math.min(q[0][i], q[1][i]), Math.max(q[0][i], q[1][i])]), K.EIKEN);
    };
    lijst(0, 0.14, 0.045);
    lijst(0.14, 0.78, 0.016);
    lijst(0.78, 0.86, 0.045);
    const n0 = Math.max(1, Math.round((b - a) / 0.62));
    for (let i = 0; i <= n0; i++) {
      const c = a + ((b - a) * i) / n0,
        q = [p(Math.max(a, c - 0.045), 0.14, 0), p(Math.min(b, c + 0.045), 0.78, -0.034)];
      v.doos(...[0, 1, 2].flatMap((i) => [Math.min(q[0][i], q[1][i]), Math.max(q[0][i], q[1][i])]), K.EIKEN);
    }
  }
}
const plat = (v, a, b, c, d, y, n, k) =>
  v.vlak(
    [
      [a, y, c],
      [b, y, c],
      [b, y, d],
      [a, y, d],
    ],
    [0, n, 0],
    k,
  );

/** een bosje bloemen: blad met bolletjes */
export function bosje(v, [x, y, z], r, n = 11, zaad = 1) {
  const h = (i) => ((Math.sin(i * 91.7 + zaad * 7.3) * 43758.5) % 1) + 0.5;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = Math.sqrt((i + 0.5) / n) * r,
      c = [x + Math.cos(a) * q, y + r * 0.75 * (1 - (q / r) ** 2) + 0.02 * h(i), z + Math.sin(a) * q];
    bol(v, c, [r * 0.27, r * 0.24, r * 0.27], K.BLOEM, 5);
    bol(v, [c[0] * 0.9 + x * 0.1, c[1] - r * 0.3, c[2] * 0.9 + z * 0.1], [r * 0.34, r * 0.2, r * 0.34], K.BLAD, 4);
  }
}
function stoel(v, l, r) {
  const b = 0.215;
  for (const s of [-1, 1]) {
    staaf(v, [l + 0.19, 0, r + s * 0.19], [l + 0.19, 0.43, r + s * 0.19], 0.019, K.EIKEN);
    staaf(v, [l - 0.24, 0, r + s * 0.19], [l - 0.21, 0.45, r + s * 0.19], 0.02, K.EIKEN);
    staaf(v, [l - 0.21, 0.45, r + s * 0.19], [l - 0.29, 1.02, r + s * 0.19], 0.02, K.EIKEN);
  }
  v.doos(l - 0.23, l + 0.215, 0.38, 0.43, r - b, r + b, K.EIKEN);
  kussen(v, l - 0.22, l + 0.21, 0.42, 0.49, r - 0.205, r + 0.205, K.PLUCHE);
  staaf(v, [l - 0.286, 0.99, r - 0.2], [l - 0.286, 0.99, r + 0.2], 0.028, K.EIKEN);
  staaf(v, [l - 0.225, 0.58, r - 0.18], [l - 0.225, 0.58, r + 0.18], 0.018, K.EIKEN);
  v.blok([l - 0.254, 0.78, r], [0.017, 0, 0], [-0.024, 0.165, 0], [0, 0, 0.165], K.PLUCHE);
}
function luchter(v, l, y) {
  staaf(v, [l, y + 0.35, 0], [l, Y - 0.2, 0], 0.012, K.MESSING);
  draai(
    v,
    [l, y - 0.22, 0],
    [
      [0, -0.06],
      [0.025, -0.04],
      [0.03, 0],
      [0.1, 0.06],
      [0.13, 0.14],
      [0.09, 0.22],
      [0.035, 0.27],
      [0.05, 0.36],
      [0.03, 0.45],
      [0.015, 0.6],
    ],
    K.MESSING,
    20,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * Math.PI,
      [c, s] = [Math.cos(a), Math.sin(a)],
      // een arm in een sierlijke bocht
      B = [
        [0.05, 0.04],
        [0.2, -0.1],
        [0.36, -0.11],
        [0.48, -0.02],
        [0.5, 0.08],
      ].map(([q, h]) => [l + c * q, y + h, s * q]);
    for (let j = 0; j < 4; j++) staaf(v, B[j], B[j + 1], 0.011, K.MESSING);
    v.rol([l + c * 0.5, y + 0.09, s * 0.5], 1, 0.045, 0.006, K.MESSING, 10);
    v.rol([l + c * 0.5, y + 0.16, s * 0.5], 1, 0.013, 0.065, K.KAARS, 8);
    bol(v, [l + c * 0.5, y + 0.255, s * 0.5], [0.012, 0.03, 0.012], K.VLAM, 5);
  }
}
function haard(v) {
  const [a, b, c, d] = MEUBELS.haard,
    m = (a + b) / 2;
  for (const s of [-1, 1]) v.doos(m + s * 0.8 - 0.18, m + s * 0.8 + 0.18, 0, 1.25, c, d, K.STEEN);
  v.doos(m - 0.98, m + 0.98, 1.25, 1.5, c, d + 0.02, K.STEEN);
  v.doos(m - 1.08, m + 1.08, 1.5, 1.58, c, d + 0.1, K.STEEN);
  v.doos(m - 0.62, m + 0.62, 0, 1.25, c, c + 0.03, K.ZWART);
  plat(v, m - 0.62, m + 0.62, c, d + 0.02, 0.03, 1, K.ZWART);
  // schouw tot aan het plafond, met een schild erop
  v.doos(m - 0.85, m + 0.85, 1.58, Y, c, c + 0.3, K.MUUR);
  v.doos(m - 0.36, m + 0.36, 2.15, 3.0, c + 0.3, c + 0.33, K.SCHILD);
  for (const [x, z, h] of [
    [-0.22, 0.2, 0],
    [0.12, 0.24, 0.1],
    [0, 0.14, 0.17],
  ])
    staaf(v, [m + x - 0.24, 0.1 + h, c + z], [m + x + 0.27, 0.12 + h, c + z + 0.03], 0.045, K.EIKEN);
  for (let i = 0; i < 5; i++) {
    const x = m - 0.28 + i * 0.14,
      h = [0.32, 0.5, 0.58, 0.44, 0.28][i];
    v.vlak(
      [
        [x - 0.13, 0.14, c + 0.22],
        [x + 0.13, 0.14, c + 0.22],
        [x + 0.13, 0.14 + h, c + 0.2],
        [x - 0.13, 0.14 + h, c + 0.2],
      ],
      [0, 0, 1],
      K.VUUR,
    );
  }
  for (const s of [-1, 1]) {
    v.rol([m + s * 0.8, 1.62, d - 0.12], 1, 0.05, 0.035, K.MESSING, 14);
    v.rol([m + s * 0.8, 1.76, d - 0.12], 1, 0.016, 0.11, K.KAARS, 8);
    bol(v, [m + s * 0.8, 1.9, d - 0.12], [0.013, 0.032, 0.013], K.VLAM, 5);
  }
  bosje(v, [m, 1.68, d - 0.14], 0.16, 13, 4);
}

export function zaal() {
  const v = new Vorm();
  plat(v, -0.3, D, -H, H, 0, 1, K.VLOER);
  plat(v, 0, D, -H, H, Y, -1, K.PLAFOND);
  muur(v, 0, 0, 1, -H, H, [...gaten(VOOR, 0), [-DB, DB, 0, DH]]);
  muur(v, 2, H, -1, 0, D, gaten(ZUID));
  muur(v, 2, -H, 1, 0, D, gaten(NOORD));
  muur(v, 0, D, -1, -H, H, []);
  // de voordeur met een eiken lijst
  v.vlak(
    [
      [-0.1, 0, -DB],
      [-0.1, 0, DB],
      [-0.1, DH, DB],
      [-0.1, DH, -DB],
    ],
    [1, 0, 0],
    K.DEUR,
  );
  for (const s of [-1, 1]) {
    v.doos(-0.1, 0.05, 0, DH + 0.12, s > 0 ? DB : -DB - 0.12, s > 0 ? DB + 0.12 : -DB, K.EIKEN);
  }
  v.doos(-0.1, 0.07, DH, DH + 0.16, -DB - 0.16, DB + 0.16, K.EIKEN);
  bol(v, [-0.06, 1.05, 0.48], [0.03, 0.03, 0.03], K.MESSING, 8);
  // zware balken op sleutelstukken, met kinderbinten ertussen
  for (let l = 0.7; l < D; l += 2.9) {
    v.doos(l - 0.15, l + 0.15, Y - 0.34, Y, -H, H, K.EIKEN);
    for (const s of [-1, 1]) {
      v.doos(l - 0.13, l + 0.13, Y - 0.5, Y - 0.34, s > 0 ? H - 0.75 : -H, s > 0 ? H : -H + 0.75, K.EIKEN);
    }
  }
  for (let r = -H + 0.35; r < H; r += 0.7) v.doos(0, D, Y - 0.12, Y, r - 0.05, r + 0.05, K.EIKEN);
  // rode loper van de deur tot de tafel
  plat(v, 0.35, 9.75, -0.82, 0.82, 0.012, 1, K.LOPER);
  for (const { l, r } of STOELEN) stoel(v, l, r);
  // bloemen met een lint aan de stoelen langs het pad
  RIJEN.forEach((l, i) => {
    for (const s of [-1, 1]) bosje(v, [l - 0.27, 0.86, s * (PLEK[0] - 0.235)], 0.085, 8, i + s);
  });
  {
    // de tafel, met een groen laken tot op de grond
    const [a, b, c, d] = MEUBELS.tafel;
    v.doos(a, b, TAFELHOOG - 0.02, TAFELHOOG, c, d, K.LAKEN);
    const om = [
        [a, c, a, d],
        [a, d, b, d],
        [b, d, b, c],
        [b, c, a, c],
      ],
      golf = (s) => 0.022 * Math.sin(s * 21) + 0.012 * Math.sin(s * 47);
    for (const [x0, z0, x1, z1] of om) {
      const lang = Math.hypot(x1 - x0, z1 - z0),
        [ux, uz] = [(x1 - x0) / lang, (z1 - z0) / lang],
        n = Math.round(lang / 0.045),
        [nx, nz] = [-uz, ux];
      for (let i = 0; i < n; i++) {
        const q = (j, y) => {
            const s = (j / n) * lang,
              e = -golf(s) * (1 - y / TAFELHOOG) - 0.02 * (1 - y);
            return [x0 + ux * s + nx * e, y, z0 + uz * s + nz * e];
          },
          m = ((i + 0.5) / n) * lang,
          w = (golf(m + 0.01) - golf(m - 0.01)) / 0.02;
        const no = [-nx - ux * w * 0.6, 0.05, -nz - uz * w * 0.6],
          t = Math.hypot(...no);
        v.vlak(
          [q(i, 0.01), q(i + 1, 0.01), q(i + 1, TAFELHOOG), q(i, TAFELHOOG)],
          no.map((e) => e / t),
          K.LAKEN,
        );
      }
    }
    for (const s of [-1, 1]) {
      draai(
        v,
        [10.35, TAFELHOOG, s * 1.2],
        [
          [0, 0],
          [0.07, 0.005],
          [0.05, 0.03],
          [0.085, 0.12],
          [0.07, 0.2],
          [0.09, 0.24],
        ],
        K.WIT,
        18,
      );
      bosje(v, [10.35, TAFELHOOG + 0.27, s * 1.2], 0.2, 19, 8 + s);
    }
    // blok voor de hamer
    v.rol([BLOK[0], TAFELHOOG + 0.018, BLOK[1]], 1, 0.075, 0.018, K.EIKEN, 24);
    // het grote boek met de akte: twee bolle bladzijden
    const [bl, br] = BOEK;
    v.doos(bl - 0.17, bl + 0.17, TAFELHOOG, TAFELHOOG + 0.012, br - 0.27, br + 0.27, K.PLUCHE);
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const q = (j) => [s * (j / 6) * 0.25, 0.014 + 0.026 * Math.sin(Math.min(1, j / 6 + 0.12) * Math.PI)],
          [z0, y0] = q(i),
          [z1, y1] = q(i + 1),
          t = Math.hypot(z1 - z0, y1 - y0);
        v.vlak(
          [
            [bl - 0.155, TAFELHOOG + y0, br + z0],
            [bl + 0.155, TAFELHOOG + y0, br + z0],
            [bl + 0.155, TAFELHOOG + y1, br + z1],
            [bl - 0.155, TAFELHOOG + y1, br + z1],
          ],
          [0, Math.abs(z1 - z0) / t, (-(y1 - y0) * s) / t],
          K.PAPIER,
        );
      }
  }
  {
    // de zetel van de burgemeester, met daarboven een groot schilderij
    const [a, b, c, d] = MEUBELS.zetel;
    kussen(v, a + 0.02, b - 0.1, 0.42, 0.52, c + 0.05, d - 0.05, K.PLUCHE);
    v.doos(a, b - 0.05, 0.34, 0.43, c, d, K.EIKEN);
    v.doos(b - 0.12, b - 0.04, 0.3, 1.62, c, d, K.EIKEN);
    v.doos(b - 0.15, b - 0.115, 0.58, 1.48, c + 0.08, d - 0.08, K.PLUCHE);
    for (const s of [c, d - 0.07]) {
      v.doos(a, a + 0.07, 0, 0.72, s, s + 0.07, K.EIKEN);
      v.doos(b - 0.12, b - 0.04, 0, 0.3, s, s + 0.07, K.EIKEN);
      v.doos(a - 0.03, b - 0.1, 0.7, 0.75, s - 0.01, s + 0.08, K.EIKEN);
      bol(v, [b - 0.08, 1.67, s + 0.035], [0.045, 0.06, 0.045], K.EIKEN, 8);
    }
    v.doos(D - 0.07, D - 0.04, 2.0, 4.0, -1.55, 1.55, K.SCHILDERIJ);
    for (const [y0, y1, z0, z1] of [
      [1.9, 2.0, -1.65, 1.65],
      [4.0, 4.1, -1.65, 1.65],
      [2.0, 4.0, -1.65, -1.55],
      [2.0, 4.0, 1.55, 1.65],
    ])
      v.doos(D - 0.11, D, y0, y1, z0, z1, K.GOUD);
  }
  {
    // de kast met de buste voor de ambtsketen
    const [a, b, c, d] = MEUBELS.kast;
    v.doos(a, b, 0.08, 0.92, c, d, K.EIKEN);
    v.doos(a - 0.04, b, 0.92, 0.97, c - 0.04, d + 0.04, K.EIKEN);
    for (let i = 0; i < 3; i++) {
      const z = c + ((d - c) * (i + 0.5)) / 3;
      v.doos(a - 0.018, a, 0.16, 0.84, z - 0.22, z + 0.22, K.EIKEN);
      bol(v, [a - 0.03, 0.52, z + 0.17], [0.016, 0.016, 0.016], K.MESSING, 6);
    }
    v.rol([a + 0.27, 1.0, KETEN[1]], 1, 0.11, 0.025, K.EIKEN, 20);
    draai(v, [a + 0.27, 1.02, KETEN[1]], BUSTE, K.ZWART, 24);
    bosje(v, [a + 0.27, 1.12, c + 0.2], 0.13, 11, 2);
    draai(
      v,
      [a + 0.27, 0.97, c + 0.2],
      [
        [0.05, 0],
        [0.07, 0.06],
        [0.05, 0.13],
      ],
      K.WIT,
      16,
    );
  }
  // het koord van de bel
  staaf(v, [KOORD[0], 1.05, KOORD[1]], [KOORD[0], Y - 0.1, KOORD[1]], 0.014, K.KOORD);
  draai(
    v,
    [KOORD[0], 0.86, KOORD[1]],
    [
      [0.045, 0],
      [0.035, 0.12],
      [0.045, 0.16],
      [0.03, 0.21],
      [0, 0.22],
    ],
    K.GOUD,
    14,
  );
  haard(v);
  for (const [l, y] of LUCHTERS) luchter(v, l, y);
  return v;
}

/** de ambtsketen om de buste: schakels met een penning */
export function keten() {
  const v = new Vorm(),
    [l, r] = [MEUBELS.kast[0] + 0.27, KETEN[1]],
    n = 34;
  for (let i = 0; i < n; i++) {
    // over de schouders, en aan de voorkant lager
    const a = (i / n) * 2 * Math.PI,
      h = 0.4 - 0.2 * ((1 - Math.cos(a)) / 2) ** 1.3,
      q = straal(h) + 0.007,
      dik = i % 2 ? 0.009 : 0.017;
    bol(v, [l + q * Math.cos(a), 1.02 + h, r + q * Math.sin(a)], [dik, dik, dik], K.GOUD, 7);
  }
  const x = l - straal(0.15) - 0.016;
  v.rol([x, 1.16, r], 0, 0.045, 0.006, K.GOUD, 28);
  v.rol([x - 0.007, 1.16, r], 0, 0.028, 0.003, K.PLUCHE, 24);
  return v;
}
/** de hamer: de steel langs x, de kop om de oorsprong */
export function hamer() {
  const v = new Vorm();
  v.rol([0, 0, 0], 1, 0.032, 0.055, K.EIKEN, 18);
  for (const s of [-1, 1]) v.rol([0, s * 0.036, 0], 1, 0.0345, 0.006, K.MESSING, 18);
  v.rol([0.14, 0, 0], 0, 0.011, 0.13, K.EIKEN, 10);
  bol(v, [0.27, 0, 0], [0.017, 0.015, 0.015], K.EIKEN, 6);
  return v;
}
export function ring() {
  const v = new Vorm(),
    n = 28;
  for (let i = 0; i < n; i++) {
    const p = (j) => [Math.cos((j / n) * 2 * Math.PI) * 0.024, Math.sin((j / n) * 2 * Math.PI) * 0.024, 0];
    staaf(v, p(i), p(i + 1), 0.0045, K.GOUD);
  }
  return v;
}
export function veer() {
  const v = new Vorm();
  staaf(v, [0, 0, 0], [0.05, 0.24, 0], 0.0022, K.PAPIER);
  v.blok([0.04, 0.16, 0], [0.017, 0.085, 0], [0.016, -0.004, 0], [0, 0, 0.001], K.PLUCHE);
  return v;
}
export function boeket() {
  const v = new Vorm();
  bosje(v, [0, 0.05, 0], 0.11, 15, 3);
  v.rol([0, -0.05, 0], 1, 0.02, 0.08, K.BLAD, 8);
  return v;
}
/** een wijde rok, van het middel tot vlak boven de vloer */
export function rok() {
  const v = new Vorm(),
    n = 48,
    h = [
      [1.06, 0.135, 0],
      [0.98, 0.155, 0],
      [0.88, 0.195, 0.004],
      [0.6, 0.27, 0.012],
      [0.3, 0.34, 0.02],
      [0.03, 0.42, 0.028],
    ],
    p = (i, j) => {
      const a = (j / n) * 2 * Math.PI,
        [y, r, g] = h[i],
        q = r + g * Math.sin(a * 12);
      return [Math.cos(a) * q, y, Math.sin(a) * q * 0.92];
    };
  for (let i = 0; i < h.length; i++)
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * 2 * Math.PI,
        g = h[i][2] * 12 * Math.cos(a * 12) * 2.2;
      const no = [Math.cos(a) + g * Math.sin(a), 0.25, Math.sin(a) - g * Math.cos(a)],
        l = Math.hypot(...no);
      v.punt(
        p(i, j),
        no.map((q) => q / l),
        K.JURK,
      );
    }
  for (let i = 0; i + 1 < h.length; i++)
    for (let j = 0; j < n; j++) {
      const a = i * (n + 1) + j,
        b = a + n + 1;
      v.I.push(a, b, b + 1, a, b + 1, a + 1);
    }
  return v;
}
