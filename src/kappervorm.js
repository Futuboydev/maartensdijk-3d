// De kapper als vormen: de stoelen, de spiegels, de wasbak, de kast met verf, de balie en het gereedschap.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { muur, vloer } from './bakkervorm.js';
import { MEUBELS, REK, STOEL, STOEL2, WAS, ZAAL } from './kapper.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  STAAL: 3,
  LEER: 4,
  WIT: 5,
  RAAM: 6,
  ZWART: 7,
  HOUT: 8,
  LAMP: 9,
  KERAMIEK: 10,
  WATER: 11,
  PRIJS: 12,
  SCHERM: 13,
  WENS: 14,
  FLES: 15,
  VERF: 16, // en de drie erna: een kleur per vak
  GROEN: 20,
  POT: 21,
  KOPER: 22,
  LICHTLIJN: 23,
  STRO: 24,
  DOEK: 25,
};
const { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL;
/** het glas in de voorgevel: van en tot in hoogte, waar het begint naast de deur, en geen regel ertussen */
export const PUI = [0.5, 2.5, 0.62, 9];
export const LAMPEN = [
  [1.0, 2.15, 1.9],
  [2.9, 2.62, -0.2],
  [4.6, 2.62, -0.3],
  [5.9, 2.62, 0.4],
];
/** de spiegels aan de linkermuur: van en tot in de diepte, en van en tot in de hoogte */
export const SPIEGELS = [STOEL2, STOEL].map(([l]) => [l - 0.52, l + 0.52, 0.98, 2.12]);
/** de spiegelruimte begint net achter de muur, zodat de muur en zijn spiegelbeeld elkaar niet raken */
export const SPIEGELVLAK = -H - 0.02;
export const BALIE = 1.08,
  KASSA = 2.05, // naar rechts
  PLANK = 0.82,
  WENS = [4.72, 5.12, 1.22, 1.72], // het voorbeeld aan de muur
  PRIJS = [2.75, 3.95, 1.35, 2.25], // de lijst aan de rechtermuur
  BAK = [WAS[0], 1.0, 1.82]; // midden van de wasbak

export function zaal() {
  const v = new Vorm(),
    [g0, g1, g2] = PUI;
  vloer(v, 0, D, -H, H, 0, 1, K.VLOER);
  vloer(v, -0.6, 0, -DB, DB, 0, 1, K.VLOER);
  vloer(v, 0, D, -H, H, Y, -1, K.PLAFOND);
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
  wand(0, 0, 1, -H, H, [
    [-DB, DB, 0, DH],
    [-H + 0.08, -g2, g0, g1],
    [g2, H - 0.08, g0, g1],
  ]);
  wand(1, -H, 1, 0, D, SPIEGELS);
  wand(1, H, -1, 0, D);
  wand(0, D, -1, -H, H);
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * g2, s * (H - 0.08)), Math.max(s * g2, s * (H - 0.08))];
    ruit(g0, g1, a, b);
    for (const z of [a, (a + b) / 2, b]) v.doos(-0.13, 0.03, g0, g1, z - 0.03, z + 0.03, K.ZWART);
    for (const y of [g0, g1]) v.doos(-0.13, 0.03, y - 0.03, y + 0.03, a, b, K.ZWART);
    v.doos(-0.1, 0.02, 0, DH, s * DB - 0.03, s * DB + 0.03, K.ZWART);
    v.doos(-0.09, -0.04, 0.08, DH - 0.03, s * (DB - 0.07) - 0.045, s * (DB - 0.07) + 0.045, K.ZWART);
  }
  v.doos(-0.1, 0.02, DH - 0.03, DH + 0.03, -DB, DB, K.ZWART);
  v.doos(-0.09, -0.04, 0.02, 0.36, -DB, DB, K.ZWART);
  v.doos(-0.09, -0.04, DH - 0.14, DH - 0.03, -DB, DB, K.ZWART);
  ruit(0.36, DH - 0.14, -DB, DB);
  staaf(v, [0, 0.9, DB - 0.16], [0, 1.4, DB - 0.16], 0.014, K.KOPER);
  spiegels(v);
  balie(v);
  wasbak(v);
  kast(v);
  bank(v);
  // hanglamp boven de balie, en spots in het plafond
  const [x, y, z] = LAMPEN[0];
  for (const q of [z - 0.4, z + 0.35]) {
    staaf(v, [x + 0.9, y + 0.14, q], [x + 0.9, Y, q], 0.005, K.ZWART);
    kussen(v, x + 0.8, x + 1.0, y - 0.05, y + 0.15, q - 0.1, q + 0.1, K.LAMP, 0.95);
    v.doos(x + 0.86, x + 0.94, y + 0.13, y + 0.18, q - 0.04, q + 0.04, K.KOPER);
  }
  for (const r of [-1.5, -0.1, 1.4])
    for (const l of [1.2, 2.9, 4.6, 6.1]) {
      v.rol([l, Y - 0.02, r], 1, 0.075, 0.02, K.ZWART, 16);
      v.rol([l, Y - 0.041, r], 1, 0.055, 0.002, K.LAMP, 16);
    }
  // lijst met prijzen
  const [p0, p1, p2, p3] = PRIJS;
  v.doos(p0 - 0.03, p1 + 0.03, p2 - 0.03, p3 + 0.03, H - 0.03, H, K.ZWART);
  v.vlak(
    [
      [p1, p2, H - 0.032],
      [p0, p2, H - 0.032],
      [p0, p3, H - 0.032],
      [p1, p3, H - 0.032],
    ],
    [0, 0, -1],
    K.PRIJS,
  );
  plant(v, 0.42, 0, 1.35, 1.0);
  plant(v, 6.3, 0, 2.2, 1.5);
  return v;
}
function plant(v, x, y, z, m) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.13, 0],
      [0.17, 0.3],
      [0.18, 0.31],
      [0.15, 0.31],
      [0.14, 0.27],
      [0, 0.27],
    ].map((q) => q.map((e) => e * (0.8 + 0.2 * m))),
    K.POT,
    20,
  );
  // lange bladeren met een knik in het midden
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      h = m * (0.45 + 0.5 * ((i * 7) % 11) * 0.09),
      uit = 0.12 + 0.22 * ((i * 5) % 7) * 0.14,
      [c, s] = [Math.cos(a), Math.sin(a)],
      p = (u, w, hh) => [x + c * u - s * w, y + 0.26 + hh, z + s * u + c * w],
      nn = [c * 0.5, 0.8, s * 0.5];
    v.vlak(
      [p(0.02, -0.012, 0), p(0.02, 0.012, 0), p(uit * 0.6, 0.035, h * 0.7), p(uit * 0.6, -0.035, h * 0.7)],
      nn,
      K.GROEN,
    );
    v.vlak(
      [p(uit * 0.6, -0.035, h * 0.7), p(uit * 0.6, 0.035, h * 0.7), p(uit * 1.25, 0.003, h), p(uit * 1.25, -0.003, h)],
      nn,
      K.GROEN,
    );
  }
}
/** een fles, met een pompje of een dop */
function fles(v, x, y, z, m, k, pomp) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.03 * m, 0],
      [0.032 * m, 0.01 * m],
      [0.032 * m, 0.14 * m],
      [0.014 * m, 0.16 * m],
      [0.014 * m, 0.175 * m],
      [0, 0.175 * m],
    ],
    k,
    14,
  );
  v.rol([x, y + 0.185 * m, z], 1, 0.016 * m, 0.012 * m, K.ZWART, 10);
  if (pomp) {
    staaf(v, [x, y + 0.19 * m, z], [x, y + 0.23 * m, z], 0.005 * m, K.ZWART);
    staaf(v, [x, y + 0.23 * m, z], [x, y + 0.225 * m, z + 0.045 * m], 0.007 * m, K.ZWART);
  }
}
function spiegels(v) {
  const [a, b, c, d] = MEUBELS.plank;
  for (const [l0, l1, y0, y1] of SPIEGELS) {
    // lijst met een lichtlijn eromheen
    const lijst = (x0, x1, h0, h1) => {
      v.doos(x0, x1, h0, h1, -H, -H + 0.035, K.KOPER);
    };
    lijst(l0 - 0.035, l0, y0 - 0.035, y1 + 0.035);
    lijst(l1, l1 + 0.035, y0 - 0.035, y1 + 0.035);
    lijst(l0, l1, y0 - 0.035, y0);
    lijst(l0, l1, y1, y1 + 0.035);
    for (const x of [l0 - 0.095, l1 + 0.055]) {
      v.doos(x - 0.01, x + 0.05, y0 + 0.02, y1 - 0.02, -H, -H + 0.03, K.ZWART);
      v.doos(x, x + 0.04, y0 + 0.03, y1 - 0.03, -H + 0.03, -H + 0.034, K.LICHTLIJN);
    }
  }
  // het blad onder de spiegels met een kastje ertussen
  v.doos(a, b, PLANK - 0.05, PLANK, c, d, K.HOUT);
  v.doos(2.92, 3.28, 0.12, PLANK - 0.05, c, d - 0.02, K.WIT);
  for (const y of [0.32, 0.54]) v.doos(2.92, 3.28, y, y + 0.006, d - 0.022, d - 0.016, K.ZWART);
  for (const y of [0.23, 0.44, 0.67]) staaf(v, [3.04, y, d - 0.005], [3.16, y, d - 0.005], 0.007, K.KOPER);
  for (const x of [a + 0.2, b - 0.2])
    v.blok([x, PLANK - 0.13, c + 0.12], [0.015, 0, 0], [0, 0.08, 0], [0, 0, 0.12], K.ZWART);
  // wat er op staat
  for (const [l] of [STOEL2, STOEL]) {
    fles(v, l - 0.42, PLANK, c + 0.14, 1.1, K.FLES, true);
    fles(v, l - 0.3, PLANK, c + 0.11, 0.85, K.POT, false);
    // pot met kammen
    v.rol([l + 0.36, PLANK + 0.06, c + 0.13], 1, 0.036, 0.06, K.ZWART, 16);
    for (let i = 0; i < 4; i++)
      v.blok(
        [l + 0.345 + 0.012 * i, PLANK + 0.13, c + 0.12 + 0.008 * i],
        [0.002, 0, 0],
        [0.004 * (i - 1.5), 0.07, 0.004],
        [0, 0, 0.014],
        i % 2 ? K.KOPER : K.WIT,
      );
    // föhn aan een haak
    foehnvorm(v, [l + 0.2, PLANK + 0.05, c + 0.17], 1);
  }
  const [w0, w1, w2, w3] = WENS;
  v.doos(w0 - 0.02, w1 + 0.02, w2 - 0.02, w3 + 0.02, -H, -H + 0.018, K.KOPER);
  v.vlak(
    [
      [w0, w2, -H + 0.02],
      [w1, w2, -H + 0.02],
      [w1, w3, -H + 0.02],
      [w0, w3, -H + 0.02],
    ],
    [0, 0, 1],
    K.WENS,
  );
}
function foehnvorm(v, [x, y, z], m) {
  v.rol([x, y, z], 0, 0.036 * m, 0.075 * m, K.ZWART, 18);
  v.rol([x + 0.1 * m, y, z], 0, 0.025 * m, 0.03 * m, K.KOPER, 16);
  v.blok(
    [x - 0.04 * m, y - 0.02 * m, z + 0.075 * m],
    [0.016 * m, 0, 0],
    [0, 0.017 * m, 0],
    [0, -0.012 * m, 0.055 * m],
    K.ZWART,
  );
}
function balie(v) {
  const [a, b, c, d] = MEUBELS.balie;
  v.doos(a - 0.03, b, BALIE - 0.045, BALIE, c - 0.03, d, K.HOUT);
  v.doos(a, b - 0.1, 0.06, BALIE - 0.045, c, d, K.WIT);
  v.doos(a + 0.04, b - 0.12, 0, 0.06, c + 0.04, d, K.ZWART);
  // latjes aan de voorkant en opzij
  for (let z = c + 0.03; z < d; z += 0.075) v.doos(a - 0.02, a, 0.07, BALIE - 0.05, z, z + 0.04, K.HOUT);
  for (let x = a + 0.03; x < b - 0.12; x += 0.075) v.doos(x, x + 0.04, 0.07, BALIE - 0.05, c - 0.02, c, K.HOUT);
  const y = BALIE,
    z = KASSA;
  v.rol([1.92, y + 0.008, z], 1, 0.09, 0.008, K.ZWART, 20);
  staaf(v, [1.92, y, z], [1.9, y + 0.16, z], 0.014, K.ZWART);
  v.blok([1.9, y + 0.23, z], [-0.02, 0.11, 0], [0.01, 0.002, 0], [0, 0, 0.16], K.ZWART);
  v.vlak(
    [
      [1.934, y + 0.13, z - 0.145],
      [1.934, y + 0.13, z + 0.145],
      [1.898, y + 0.33, z + 0.145],
      [1.898, y + 0.33, z - 0.145],
    ],
    [0.98, 0.17, 0],
    K.SCHERM,
  );
  // pinapparaat, visitekaartjes en flessen te koop
  v.blok([1.74, y + 0.02, 1.62], [0.075, 0.01, 0], [-0.002, 0.016, 0], [0, 0, 0.04], K.ZWART);
  v.doos(1.68, 1.78, y, y + 0.025, 1.18, 1.24, K.WIT);
  for (let i = 0; i < 5; i++)
    fles(v, 1.72 + 0.09 * (i % 2), y, 2.3 + 0.055 * i, 0.9, i % 2 ? K.POT : K.FLES, i % 2 === 0);
}
function wasbak(v) {
  const [x, y, z] = BAK,
    [a, b, , d] = MEUBELS.wasbak;
  // onderkast, de kom en de kraan
  v.doos(a + 0.06, b - 0.06, 0.05, y - 0.16, z - 0.02, d, K.WIT);
  v.doos(a, b, y - 0.02, y + 0.06, z + 0.29, d, K.HOUT);
  const kom = [];
  for (const [r, h] of [
    [0.05, -0.17],
    [0.16, -0.165],
    [0.235, -0.1],
    [0.255, 0.03],
    [0.27, 0.045],
    [0.285, 0.03],
    [0.27, -0.1],
    [0.18, -0.19],
    [0, -0.2],
  ])
    kom.push([r, h]);
  draai(v, [x, y, z], kom, K.KERAMIEK, 36);
  v.rol([x, y - 0.165, z], 1, 0.05, 0.003, K.STAAL, 18);
  // holte voor de nek
  kussen(v, x - 0.09, x + 0.09, y + 0.0, y + 0.075, z - 0.31, z - 0.22, K.ZWART, 0.7);
  staaf(v, [x, y + 0.04, z + 0.3], [x, y + 0.2, z + 0.29], 0.016, K.KOPER);
  staaf(v, [x, y + 0.2, z + 0.29], [x, y + 0.24, z + 0.14], 0.014, K.KOPER);
  staaf(v, [x + 0.1, y + 0.06, z + 0.32], [x + 0.1, y + 0.12, z + 0.32], 0.018, K.KOPER);
  for (let i = 0; i < 4; i++)
    fles(v, a + 0.08 + 0.06 * i, y + 0.06, d - 0.08, 1.15 - 0.1 * (i % 2), i % 2 ? K.POT : K.FLES, true);
  // handdoeken op een plank erboven
  v.doos(a - 0.1, b + 0.1, 1.58, 1.61, d - 0.24, d, K.HOUT);
  for (let i = 0; i < 6; i++)
    kussen(
      v,
      a - 0.05 + 0.24 * (i % 3),
      a + 0.17 + 0.24 * (i % 3),
      1.61 + 0.075 * Math.floor(i / 3),
      1.69 + 0.075 * Math.floor(i / 3),
      d - 0.22,
      d - 0.03,
      K.DOEK,
      0.5,
    );
}
function kast(v) {
  const [a, b, c, d] = MEUBELS.kast;
  v.doos(b - 0.03, b, 0, 2.3, c, d, K.HOUT);
  for (const z of [c, d - 0.03]) v.doos(a + 0.08, b, 0, 2.3, z, z + 0.03, K.HOUT);
  v.doos(a, b, 0.08, 0.86, c, d, K.WIT);
  v.doos(a - 0.02, b, 0.86, 0.9, c - 0.01, d + 0.01, K.HOUT);
  const vak = (d - c) / 4;
  for (let i = 1; i < 4; i++) v.doos(a - 0.004, a, 0.1, 0.85, c + i * vak - 0.003, c + i * vak + 0.003, K.ZWART);
  for (let i = 0; i < 4; i++)
    staaf(
      v,
      [a - 0.02, 0.62, c + (i + 0.5) * vak - 0.08],
      [a - 0.02, 0.62, c + (i + 0.5) * vak + 0.08],
      0.008,
      K.KOPER,
    );
  for (const y of [1.32, 1.72, 2.27]) v.doos(a + 0.1, b, y, y + 0.03, c, d, K.HOUT);
  v.doos(b - 0.05, b - 0.03, 2.2, 2.22, c + 0.05, d - 0.05, K.LICHTLIJN);
  REK.forEach((r, i) => {
    // doosjes verf op kleur, tubes en een mengbakje
    for (let q = 0; q < 6; q++) {
      const x = a + 0.17,
        z = r - 0.25 + 0.1 * q;
      v.doos(x, x + 0.12, 1.35, 1.35 + 0.17, z - 0.042, z + 0.042, K.WIT);
      v.doos(x - 0.002, x, 1.36, 1.45, z - 0.04, z + 0.04, K.VERF + i);
    }
    mengbak(v, [a + 0.17, 0.9, r], K.VERF + i);
    for (let q = 0; q < 5; q++)
      fles(
        v,
        a + 0.24,
        1.75,
        r - 0.22 + 0.11 * q,
        1.2 + 0.25 * ((q * 3 + i) % 3),
        (q + i) % 3 ? K.FLES : K.POT,
        (q + i) % 2 === 0,
      );
  });
}
function mengbak(v, [x, y, z], k) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.045, 0],
      [0.068, 0.055],
      [0.063, 0.055],
      [0.058, 0.04],
      [0, 0.04],
    ],
    K.ZWART,
    20,
  );
  draai(
    v,
    [x, y + 0.041, z],
    [
      [0.057, 0],
      [0.035, 0.006],
      [0, 0.009],
    ],
    k,
    18,
  );
}
function bank(v) {
  const [a, b, c, d] = MEUBELS.bank;
  v.doos(a, b, 0.3, 0.34, c + 0.03, d, K.HOUT);
  for (const x of [a + 0.05, b - 0.05])
    for (const z of [c + 0.12, d - 0.1]) staaf(v, [x, 0, z], [x, 0.3, z], 0.014, K.ZWART);
  const n = 3,
    w = (d - c - 0.03) / n;
  for (let i = 0; i < n; i++) kussen(v, a, b, 0.34, 0.47, c + 0.03 + i * w, c + 0.03 + (i + 1) * w, K.LEER, 0.3);
  // tijdschriften
  for (let i = 0; i < 3; i++)
    v.doos(
      a + 0.12,
      a + 0.33,
      0.47 + i * 0.007,
      0.476 + i * 0.007,
      d - 0.4 + 0.02 * i,
      d - 0.12 + 0.02 * i,
      i % 2 ? K.FLES : K.WIT,
    );
}
/** kappersstoel: de zitting boven nul, hij kijkt naar +x */
export function stoel() {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0.29, 0],
      [0.29, 0.015],
      [0.24, 0.035],
      [0.05, 0.055],
      [0.04, 0.33],
      [0.06, 0.35],
      [0, 0.35],
    ],
    K.STAAL,
    30,
  );
  v.doos(-0.2, 0.2, 0.34, 0.37, -0.2, 0.2, K.ZWART);
  kussen(v, -0.25, 0.27, 0.365, 0.475, -0.24, 0.24, K.LEER, 0.32);
  // rugleuning, iets achterover
  for (const y of [0.47, 0.6, 0.73])
    kussen(v, -0.33 - (y - 0.47) * 0.18, -0.21 - (y - 0.47) * 0.18, y, y + 0.135, -0.23, 0.23, K.LEER, 0.32);
  for (const s of [-1, 1]) {
    kussen(v, -0.2, 0.2, 0.63, 0.69, s * 0.29 - 0.035, s * 0.29 + 0.035, K.LEER, 0.5);
    staaf(v, [0.14, 0.38, s * 0.24], [0.14, 0.64, s * 0.29], 0.014, K.STAAL);
    staaf(v, [-0.2, 0.4, s * 0.24], [-0.17, 0.64, s * 0.29], 0.014, K.STAAL);
    // voetensteun
    staaf(v, [0.24, 0.38, s * 0.13], [0.47, 0.13, s * 0.13], 0.012, K.STAAL);
  }
  staaf(v, [0.47, 0.13, -0.19], [0.47, 0.13, 0.19], 0.018, K.STAAL);
  staaf(v, [0.05, 0.2, 0], [0.02, 0.24, 0.25], 0.01, K.STAAL);
  return v;
}
/** de stoel bij de wasbak: vast, met een lage rug */
export function wasstoel() {
  const v = new Vorm();
  v.doos(-0.2, 0.2, 0, 0.36, -0.2, 0.2, K.ZWART);
  kussen(v, -0.24, 0.27, 0.35, 0.475, -0.25, 0.25, K.LEER, 0.32);
  for (const y of [0.47, 0.62])
    kussen(v, -0.3 - (y - 0.47) * 0.5, -0.18 - (y - 0.47) * 0.5, y, y + 0.155, -0.23, 0.23, K.LEER, 0.32);
  for (const s of [-1, 1]) kussen(v, -0.22, 0.2, 0.6, 0.67, s * 0.3 - 0.04, s * 0.3 + 0.04, K.LEER, 0.5);
  return v;
}
/** de kapmantel van wie in de stoel zit, vanaf de heup; het gezicht kijkt naar -z */
export function mantel() {
  const v = new Vorm(),
    // halve breedte, naar voren, naar achteren, hoogte
    ring = [
      [0.058, 0.055, 0.065, 0.59],
      [0.072, 0.075, 0.08, 0.565],
      [0.19, 0.12, 0.125, 0.552],
      [0.292, 0.165, 0.168, 0.51],
      [0.345, 0.24, 0.19, 0.37],
      [0.36, 0.38, 0.185, 0.24],
      [0.37, 0.55, 0.19, 0.16],
      [0.355, 0.64, 0.185, 0.05],
      [0.36, 0.67, 0.19, -0.1],
      [0.365, 0.68, 0.195, -0.24],
    ],
    n = 60,
    P = (i, j) => {
      const h = (i / n) * 2 * Math.PI,
        [b, vo, ac, y] = ring[Math.max(0, Math.min(ring.length - 1, j))],
        [s, c] = [Math.sin(h), Math.cos(h)],
        t = Math.max(0, j - 2) / 7,
        // plooien, en naar voren toe wat hoekiger over de knieën
        r = 1 + 0.035 * t * Math.sin(h * 11 + 1.3 * Math.sin(h * 2)),
        mm = (q, e) => Math.sign(q) * Math.abs(q) ** e,
        e = 1 - 0.28 * t;
      return [mm(s, e) * b * r, y, c > 0 ? -mm(c, e) * vo * r : -c * ac * r];
    };
  for (let j = 0; j < ring.length; j++)
    for (let i = 0; i <= n; i++) {
      const [a, b, c, d] = [P(i - 1, j), P(i + 1, j), P(i, j - 1), P(i, j + 1)],
        u = b.map((q, m) => q - a[m]),
        w = d.map((q, m) => q - c[m]),
        k = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
        l = Math.hypot(...k) || 1,
        p = P(i, j),
        kant = k[0] * p[0] + k[1] * 0.1 + k[2] * p[2] < 0 ? -1 : 1;
      v.punt(
        p,
        k.map((q) => (q / l) * kant),
        K.DOEK,
      );
    }
  for (let j = 0; j + 1 < ring.length; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i,
        b = a + n + 1;
      v.I.push(a, a + 1, b + 1, a, b + 1, b);
    }
  return v;
}
/** een half schaartje: het scharnier op nul, de punt naar +x; twee samen maken een schaar */
export function schaar() {
  const v = new Vorm();
  v.blok([0.045, 0, 0.002], [0.048, 0, 0], [0, 0.0012, 0], [0, 0, 0.0045], K.STAAL);
  staaf(v, [0, 0, 0], [-0.045, 0, -0.012], 0.0032, K.STAAL);
  for (let i = 0; i < 12; i++) {
    const p = (q) => [-0.06 + 0.017 * Math.cos((q / 12) * 6.2832), 0, -0.018 + 0.013 * Math.sin((q / 12) * 6.2832)];
    staaf(v, p(i), p(i + 1), 0.0032, K.ZWART);
  }
  return v;
}
/** kam: de rug op nul, de tanden naar -y */
export function kam() {
  const v = new Vorm();
  v.doos(-0.09, 0.09, 0, 0.012, -0.0015, 0.0015, K.ZWART);
  for (let i = 0; i < 34; i++) v.doos(-0.088 + i * 0.0053, -0.086 + i * 0.0053, -0.022, 0, -0.001, 0.001, K.ZWART);
  return v;
}
export function foehn() {
  const v = new Vorm();
  foehnvorm(v, [0, 0, 0], 1);
  return v;
}
/** mengbakje met een kwast; i = welke verf */
export function verfbak(i) {
  const v = new Vorm();
  mengbak(v, [0, 0, 0], K.VERF + i);
  staaf(v, [0.02, 0.05, 0.01], [0.1, 0.12, 0.09], 0.005, K.ZWART);
  v.blok([0.015, 0.045, 0.005], [0.016, 0.014, 0.014], [0.002, 0.004, -0.004], [-0.01, 0, 0.012], K.VERF + i);
  return v;
}
/** bezem: de borstel op nul, de steel schuin naar je toe (-x) */
export function bezem() {
  const v = new Vorm();
  staaf(v, [0, 0.08, 0], [-0.62, 1.15, 0], 0.013, K.HOUT);
  v.doos(-0.03, 0.03, 0.06, 0.09, -0.2, 0.2, K.HOUT);
  for (let i = 0; i < 26; i++) {
    const z = -0.19 + i * 0.0152;
    for (const s of [-1, 0, 1])
      v.blok([s * 0.02, 0.03, z], [0.004, 0, 0], [s * 0.007, 0.032, 0], [0, 0, 0.005], K.STRO);
  }
  return v;
}
/** een plukje haar: een paar gebogen sprieten, plat op nul */
export function pluk() {
  const v = new Vorm();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      [c, s] = [Math.cos(a) * 0.35 + 0.2 * (i % 3), 1],
      x = (i - 4) * 0.004;
    for (let j = 0; j < 3; j++) {
      const p = (t) => [
          x + c * 0.03 * t * t,
          0.003 + 0.007 * Math.sin(t * 3.1) + 0.001 * (i % 4),
          (t - 0.5) * 0.05 * s,
        ],
        [q, r] = [p(j / 3), p((j + 1) / 3)],
        w = 0.0016;
      v.vlak(
        [
          [q[0] - w, q[1], q[2]],
          [q[0] + w, q[1], q[2]],
          [r[0] + w, r[1], r[2]],
          [r[0] - w, r[1], r[2]],
        ],
        [0, 1, 0],
        0,
      );
    }
  }
  return v;
}
/** straal water uit de kraan */
export function straal() {
  const v = new Vorm(),
    [x, y, z] = BAK;
  staaf(v, [x, y + 0.24, z + 0.135], [x, y + 0.12, z + 0.08], 0.011, K.WATER);
  staaf(v, [x, y + 0.12, z + 0.08], [x, y - 0.16, z + 0.05], 0.008, K.WATER);
  return v;
}
/** het glas in de lijsten van de spiegels: een zweem licht over het spiegelbeeld */
export function glas() {
  const v = new Vorm();
  for (const [a, b, c, d] of SPIEGELS)
    v.vlak(
      [
        [a, c, -H + 0.004],
        [b, c, -H + 0.004],
        [b, d, -H + 0.004],
        [a, d, -H + 0.004],
      ],
      [0, 0, 1],
      0,
    );
  return v;
}
