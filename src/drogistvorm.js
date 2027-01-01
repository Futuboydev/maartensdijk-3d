// De drogist als vormen: schappen vol flesjes en doosjes, de mengbank met een kraan en geurflesjes, de toonbank, en wat je zelf maakt.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { muur, vloer } from './bakkervorm.js';
import { tas as draagtas } from './boekvorm.js';
import { GEUREN, MEUBELS, PLEK, SOORTEN, ZAAL } from './drogist.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';
import { toeval } from './winkelbeeld.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  STAAL: 3,
  WIT: 4,
  ZWART: 5,
  HOUT: 6,
  RAAM: 7,
  LAMP: 8,
  SCHERM: 9,
  BORD: 10,
  STEEN: 11,
  BRUIN: 12, // bruin glas
  PAPIER: 13,
  RUBBER: 14,
  INHOUD: 15, // wat je mengt
  ETIKET: 16,
  CADEAU: 17,
  LINT: 18,
  BLAD: 19,
  TEGEL: 20,
  DRUPPEL: 21,
  STROOM: 22,
  GEUR: 24, // vier kleuren
  PAK: 30, // acht kleuren voor wat er in de schappen staat
};
const { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL;
export const PUI = [0.5, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [1.9, 2.7, -2.9],
  [1.9, 2.7, 2.9],
  [4.1, 2.7, -1.2],
  [4.6, 2.7, 2.2],
  [6.2, 2.65, -1.6],
];
export const BANK = 0.94, // mengbank
  BLAD = 0.98, // toonbank
  KRAAN = [7.04, BANK + 0.42, PLEK.kraan[1]],
  BORD = [-3.1, 0.9, 2.0, 2.5]; // achterwand
/** per soort: straal en hoogte van de inhoud, en het profiel van het glas */
export const MAAT = {
  zeep: { r: 0.04, h: 0.13, top: 0.185 },
  badzout: { r: 0.055, h: 0.11, top: 0.14 },
  shampoo: { r: 0.034, h: 0.175, top: 0.22 },
};

export function zaal() {
  const v = new Vorm(),
    [g0, g1, g, gr] = PUI,
    half = (g + H - 0.08) / 2;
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
      ),
    ruiten = [-1, 1].map((s) => [s * g, s * (H - 0.1)].sort((a, b) => a - b));
  wand(0, 0, 1, -H, H, [[-DB, DB, 0, g1], ...ruiten.map(([a, b]) => [a, b, g0, g1])]);
  wand(1, -H, 1, 0, D);
  wand(1, H, -1, 0, D);
  wand(0, D, -1, -H, H);
  for (const [a, b] of ruiten) {
    ruit(g0, g1, a, b);
    for (const z of [a, a < 0 ? -half : half, b]) v.doos(-0.13, 0.03, g0, g1, z - 0.03, z + 0.03, K.WIT);
    for (const y of [g0, gr, g1]) v.doos(-0.13, 0.03, y - 0.025, y + 0.025, a, b, K.WIT);
    // een brede vensterbank met spulletjes
    v.doos(0, 0.42, g0 - 0.04, g0, a - 0.05, b + 0.05, K.WIT);
    for (let i = 0; i < 9; i++) ding(v, 0.2 + 0.07 * (i % 2), g0, a + 0.3 + i * 0.37, i + (a > 0 ? 40 : 20), 1.5);
  }
  for (const s of [-1, 1]) {
    v.doos(-0.1, 0.02, 0, g1, s * DB - 0.03, s * DB + 0.03, K.WIT);
    v.doos(-0.09, -0.04, 0.08, DH - 0.03, s * (DB - 0.07) - 0.045, s * (DB - 0.07) + 0.045, K.WIT);
  }
  for (const y of [DH, g1]) v.doos(-0.1, 0.02, y - 0.03, y + 0.03, -DB, DB, K.WIT);
  v.doos(-0.09, -0.04, 0.02, 0.36, -DB, DB, K.WIT);
  v.doos(-0.09, -0.04, DH - 0.14, DH - 0.03, -DB, DB, K.WIT);
  ruit(0.36, DH - 0.14, -DB, DB);
  ruit(DH + 0.03, g1, -DB, DB);
  staaf(v, [0, 0.9, DB - 0.16], [0, 1.4, DB - 0.16], 0.014, K.STAAL);
  wandschap(v, MEUBELS.links, -1);
  wandschap(v, MEUBELS.rechts, 1);
  eiland(v, MEUBELS.schapL, 3);
  eiland(v, MEUBELS.schapR, 7);
  flessenkast(v);
  mengbank(v);
  toonbank(v);
  plant(v, 0.75, -3.85);
  plant(v, 4.85, 4.0);
  for (const l of [1.3, 3.2, 5.1])
    for (const r of [-2.95, 0, 2.95]) {
      v.doos(l - 0.3, l + 0.3, Y - 0.025, Y, r - 0.3, r + 0.3, K.WIT);
      v.doos(l - 0.27, l + 0.27, Y - 0.029, Y - 0.025, r - 0.27, r + 0.27, K.LAMP);
    }
  return v;
}
/** iets in het schap: een flesje, potje, tube of doosje */
function ding(v, x, y, z, i, m = 1) {
  const s = Math.floor(toeval(i, 1) * 5),
    k = K.PAK + Math.floor(toeval(i, 2) * 8),
    dop = toeval(i, 3) > 0.5 ? K.WIT : K.PAK + Math.floor(toeval(i, 4) * 8);
  if (s === 0) {
    v.rol([x, y + 0.065 * m, z], 1, 0.027 * m, 0.065 * m, k, 9);
    v.rol([x, y + 0.148 * m, z], 1, 0.013 * m, 0.018 * m, dop, 7);
  } else if (s === 1) {
    v.rol([x, y + 0.03 * m, z], 1, 0.036 * m, 0.03 * m, k, 10);
    v.rol([x, y + 0.069 * m, z], 1, 0.038 * m, 0.009 * m, dop, 10);
  } else if (s === 2) {
    v.doos(x - 0.022 * m, x + 0.022 * m, y, y + 0.13 * m, z - 0.033 * m, z + 0.033 * m, k);
    v.doos(x - 0.015 * m, x + 0.015 * m, y + 0.13 * m, y + 0.16 * m, z - 0.018 * m, z + 0.018 * m, dop);
  } else if (s === 3) v.doos(x - 0.03 * m, x + 0.03 * m, y, y + 0.1 * m, z - 0.042 * m, z + 0.042 * m, k);
  else {
    v.rol([x, y + 0.016 * m, z], 1, 0.021 * m, 0.016 * m, dop, 8);
    v.doos(x - 0.012 * m, x + 0.012 * m, y + 0.03 * m, y + 0.15 * m, z - 0.026 * m, z + 0.026 * m, k);
  }
}
/** een schap vol: telkens een paar van hetzelfde naast elkaar. */
function vullen(v, van, tot, y, z, zaad) {
  const n = Math.floor((tot - van) / 0.098);
  for (let i = 0; i < n; i++) {
    if (toeval(i, zaad + 5) < 0.06) continue;
    const q = van + (i + 0.5) * ((tot - van) / n),
      soort = Math.floor(i / 3) * 31 + zaad * 17;
    ding(v, q, y, z, soort);
  }
}
function wandschap(v, [a, b, c, d], s) {
  const muurz = s * H,
    voor = s < 0 ? d : c;
  v.doos(a, b, 0, 0.12, c, d, K.WIT);
  v.doos(a, b, 0.12, 2.0, Math.min(muurz, muurz - s * 0.03), Math.max(muurz, muurz - s * 0.03), K.WIT);
  for (let i = 0; i < 5; i++) {
    const x = a + (i * (b - a)) / 4;
    v.doos(x - 0.015, x + 0.015, 0.12, 2.0, c, d, K.WIT);
  }
  for (let i = 0; i < 5; i++) {
    const y = 0.14 + i * 0.37;
    v.doos(a, b, y - 0.02, y, c, d, K.WIT);
    v.doos(a, b, y - 0.03, y + 0.015, voor - 0.004, voor + 0.004, K.PAPIER);
    for (let q = 0; q < 4; q++)
      vullen(
        v,
        a + 0.03 + (q * (b - a)) / 4,
        a - 0.03 + ((q + 1) * (b - a)) / 4,
        y,
        s * (H - 0.34),
        i * 5 + q + (s > 0 ? 60 : 20),
      );
  }
  v.doos(a, b, 2.0, 2.03, c, d, K.WIT);
}
function eiland(v, [a, b, c, d], zaad) {
  const m = (c + d) / 2;
  v.doos(a, b, 0, 0.12, c, d, K.WIT);
  v.doos(a, b, 0.12, 1.32, m - 0.015, m + 0.015, K.WIT);
  for (const x of [a, b]) v.doos(x - 0.012, x + 0.012, 0.12, 1.32, c, d, K.WIT);
  for (let i = 0; i < 3; i++) {
    const y = 0.14 + i * 0.38;
    v.doos(a, b, y - 0.02, y, c, d, K.WIT);
    for (const s of [-1, 1]) {
      const z = s < 0 ? c : d;
      v.doos(a, b, y - 0.03, y + 0.015, z - 0.004, z + 0.004, K.PAPIER);
      vullen(v, a + 0.03, b - 0.03, y, z - s * 0.08, zaad * 9 + i * 2 + (s > 0));
    }
  }
  v.doos(a - 0.01, b + 0.01, 1.3, 1.33, c, d, K.HOUT);
  for (let i = 0; i < 6; i++) ding(v, a + 0.2 + i * 0.32, 1.33, m + 0.1 * (i % 2 ? 1 : -1), zaad * 50 + i, 1.25);
}
/** lege flessen en potten, per soort een vak */
function flessenkast(v) {
  const [a, b, c, d] = MEUBELS.flessen;
  v.doos(a, b, 0, 0.7, c, d, K.HOUT);
  v.doos(a, b, 0.7, 2.0, -H, -H + 0.03, K.HOUT);
  for (let i = 0; i < 4; i++) {
    const x = a + (i * (b - a)) / 3;
    v.doos(x - 0.015, x + 0.015, 0.7, 2.0, c, d, K.HOUT);
  }
  for (let i = 0; i < 3; i++) {
    const x = a + ((i + 0.5) * (b - a)) / 3;
    v.doos(x - 0.23, x + 0.23, 0.06, 0.66, d, d + 0.012, K.WIT);
    staaf(v, [x - 0.07, 0.55, d + 0.025], [x + 0.07, 0.55, d + 0.025], 0.007, K.STAAL);
    for (let q = 0; q < 3; q++) {
      const y = 0.72 + q * 0.42;
      v.doos(a, b, y - 0.02, y, c, d, K.HOUT);
      for (let e = 0; e < 6; e++)
        leeg(v, SOORTEN[i], [x - 0.15 + 0.15 * (e % 3), y, d - 0.11 - 0.14 * Math.floor(e / 3)]);
    }
  }
  v.doos(a, b, 1.98, 2.01, c, d, K.HOUT);
}
/** voor in de kast: dicht glas, weinig driehoeken */
function leeg(v, soort, [x, y, z]) {
  const r = MAAT[soort].r * 1.3,
    top = MAAT[soort].top * 1.3;
  v.rol([x, y + top * 0.42, z], 1, r, top * 0.42, K.TEGEL, 12);
  v.rol([x, y + top * 0.9, z], 1, soort === 'badzout' ? r * 0.95 : r * 0.45, top * 0.07, K.HOUT, 10);
}
function mengbank(v) {
  const [a, b, c, d] = MEUBELS.mengbank,
    y = BANK;
  v.doos(a + 0.06, b, 0, 0.1, c, d, K.ZWART);
  v.doos(a + 0.02, b, 0.1, y - 0.04, c, d, K.HOUT);
  v.doos(a - 0.01, b, y - 0.04, y, c, d, K.STEEN);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const w = (d - c) / n,
      z = c + (i + 0.5) * w;
    v.doos(a + 0.008, a + 0.02, 0.14, y - 0.07, z - w / 2 + 0.01, z + w / 2 - 0.01, K.WIT);
    kussen(v, a - 0.018, a + 0.01, 0.72, 0.755, z - 0.018, z + 0.018, K.STAAL, 0.9);
  }
  // tegels achter de bank
  v.vlak(
    [
      [D - 0.004, y, c],
      [D - 0.004, y, d],
      [D - 0.004, 1.5, d],
      [D - 0.004, 1.5, c],
    ],
    [-1, 0, 0],
    K.TEGEL,
  );
  // het vat met de kraan
  const [kx, ky, kz] = KRAAN;
  draai(
    v,
    [kx + 0.17, y + 0.3, kz],
    [
      [0, 0],
      [0.13, 0],
      [0.15, 0.03],
      [0.15, 0.38],
      [0.13, 0.43],
      [0.04, 0.46],
      [0.03, 0.5],
      [0, 0.5],
    ],
    K.STAAL,
    28,
  );
  for (const s of [-1, 1])
    for (const q of [0.08, 0.26]) staaf(v, [kx + q, y, kz + s * 0.1], [kx + q, y + 0.31, kz + s * 0.1], 0.01, K.ZWART);
  staaf(v, [kx + 0.06, ky, kz], [kx, ky, kz], 0.012, K.STAAL);
  staaf(v, [kx, ky + 0.01, kz], [kx, ky - 0.04, kz], 0.011, K.STAAL);
  staaf(v, [kx + 0.02, ky + 0.01, kz], [kx + 0.02, ky + 0.06, kz], 0.005, K.STAAL);
  kussen(v, kx + 0.005, kx + 0.035, ky + 0.055, ky + 0.075, kz - 0.035, kz + 0.035, K.RUBBER, 0.8);
  // vier geurflesjes op een trapje, met takjes of schijfjes erachter
  GEUREN.forEach((g, i) => {
    const z = PLEK[g][1];
    v.doos(7.06, 7.3, y, y + 0.05, z - 0.19, z + 0.19, K.HOUT);
    for (const q of [-0.11, 0, 0.11]) flesje(v, [7.14, y + 0.05, z + q], K.GEUR + i);
    pluk(v, g, [7.25, y + 0.05, z], i);
  });
  // maatbekers en een roerstaaf, vijzel
  draai(
    v,
    [7.18, y, 0.02],
    [
      [0, 0],
      [0.05, 0],
      [0.085, 0.06],
      [0.09, 0.1],
      [0.078, 0.1],
      [0.06, 0.05],
      [0, 0.03],
    ],
    K.WIT,
    24,
  );
  staaf(v, [7.17, y + 0.05, 0.03], [7.1, y + 0.17, 0.1], 0.012, K.WIT);
  for (let i = 0; i < 3; i++)
    v.rol([7.22, y + 0.05 + i * 0.012, 0.4 + i * 0.13], 1, 0.035 + 0.008 * i, 0.05 + i * 0.012, K.TEGEL, 18);
  // spoelbak
  const z = PLEK.spoel[1];
  v.doos(6.86, 7.24, y, y + 0.006, z - 0.25, z + 0.25, K.STAAL);
  v.doos(6.89, 7.21, y + 0.0065, y + 0.007, z - 0.22, z + 0.22, K.ZWART);
  staaf(v, [7.3, y, z], [7.3, y + 0.3, z], 0.012, K.STAAL);
  staaf(v, [7.3, y + 0.3, z], [7.1, y + 0.26, z], 0.011, K.STAAL);
  // planken met potten boven de bank, en het bord
  for (const h of [1.6]) {
    v.doos(D - 0.2, D, h, h + 0.03, c + 1.15, d, K.HOUT);
    for (let i = 6; i < 26; i++) {
      const q = c + 0.1 + i * ((d - c - 0.2) / 25);
      if (i % 4 === 3) flesje(v, [D - 0.1, h + 0.03, q], K.PAK + (i % 8), 1.6);
      else {
        v.rol([D - 0.1, h + 0.1, q], 1, 0.055, 0.07, i % 3 ? K.WIT : K.BRUIN, 16);
        v.rol([D - 0.1, h + 0.185, q], 1, 0.05, 0.015, K.HOUT, 16);
        if (i % 3)
          v.vlak(
            [
              [D - 0.158, h + 0.07, q - 0.02],
              [D - 0.158, h + 0.07, q + 0.02],
              [D - 0.158, h + 0.13, q + 0.02],
              [D - 0.158, h + 0.13, q - 0.02],
            ],
            [-1, 0, 0],
            K.PAPIER,
          );
      }
    }
  }
  const [r0, r1, y0, y1] = BORD;
  v.doos(D - 0.03, D, y0 - 0.03, y1 + 0.03, r0 - 0.03, r1 + 0.03, K.HOUT);
  v.vlak(
    [
      [D - 0.032, y0, r0],
      [D - 0.032, y0, r1],
      [D - 0.032, y1, r1],
      [D - 0.032, y1, r0],
    ],
    [-1, 0, 0],
    K.BORD,
  );
}
/** een bruin flesje met een pipet en een gekleurd etiket */
function flesje(v, [x, y, z], k, m = 1) {
  v.rol([x, y + 0.035 * m, z], 1, 0.022 * m, 0.035 * m, K.BRUIN, 14);
  v.rol([x, y + 0.034 * m, z], 1, 0.0225 * m, 0.018 * m, k, 14);
  v.rol([x, y + 0.077 * m, z], 1, 0.011 * m, 0.008 * m, K.ZWART, 10);
  kussen(v, x - 0.008 * m, x + 0.008 * m, y + 0.083 * m, y + 0.112 * m, z - 0.008 * m, z + 0.008 * m, K.RUBBER, 0.9);
}
/** waar de geur van komt */
function pluk(v, g, [x, y, z], i) {
  if (g === 'citroen') {
    for (const q of [-0.1, 0.08])
      kussen(v, x - 0.03, x + 0.03, y, y + 0.06, z + q - 0.04, z + q + 0.04, K.GEUR + i, 0.95);
    return;
  }
  for (let q = 0; q < 11; q++) {
    const a = (toeval(q, i) - 0.5) * 0.26,
      h = 0.13 + 0.09 * toeval(q, i + 4),
      b = (toeval(q, i + 8) - 0.5) * 0.05;
    staaf(v, [x + b * 0.4, y, z + a * 0.5], [x + b, y + h, z + a], 0.0025, K.BLAD);
    if (g === 'lavendel')
      for (let e = 0; e < 4; e++)
        v.rol(
          [x + b * (0.7 + e * 0.1), y + h * (0.72 + e * 0.1), z + a * (0.86 + e * 0.05)],
          1,
          0.009 - e * 0.0012,
          0.009,
          K.GEUR + i,
          6,
        );
    else if (g === 'roos' && q < 6) v.rol([x + b, y + h, z + a], 1, 0.025, 0.016, K.GEUR + i, 9);
    if (g !== 'lavendel')
      for (const s of [-1, 1])
        v.vlak(
          [
            [x + b, y + h * 0.6, z + a * 0.8],
            [x + b - 0.012, y + h * 0.72, z + a * 0.8 + s * 0.022],
            [x + b, y + h * 0.84, z + a * 0.8 + s * 0.044],
            [x + b + 0.012, y + h * 0.7, z + a * 0.8 + s * 0.024],
          ],
          [-0.8, 0.5, 0],
          g === 'munt' ? K.GEUR + i : K.BLAD,
        );
  }
}
function toonbank(v) {
  const [a, b, c, d] = MEUBELS.toonbank,
    y = BLAD;
  v.doos(a + 0.05, b - 0.05, 0, 0.1, c + 0.03, d - 0.03, K.ZWART);
  v.doos(a + 0.02, b - 0.02, 0.1, y - 0.04, c, d, K.WIT);
  v.doos(a + 0.006, a + 0.02, 0.5, 0.72, c, d, K.PAK + 2);
  v.doos(a - 0.03, b + 0.02, y - 0.04, y, c - 0.03, d + 0.03, K.HOUT);
  const z = 2.65,
    x = 5.2;
  v.rol([x, y + 0.008, z], 1, 0.09, 0.008, K.ZWART, 20);
  staaf(v, [x, y, z], [x - 0.02, y + 0.14, z], 0.014, K.ZWART);
  v.blok([x - 0.02, y + 0.21, z], [-0.02, 0.11, 0], [0.01, 0.002, 0], [0, 0, 0.16], K.ZWART);
  v.vlak(
    [
      [x + 0.014, y + 0.11, z - 0.145],
      [x + 0.014, y + 0.11, z + 0.145],
      [x - 0.022, y + 0.31, z + 0.145],
      [x - 0.022, y + 0.31, z - 0.145],
    ],
    [0.98, 0.17, 0],
    K.SCHERM,
  );
  v.blok([5.02, y + 0.02, 2.28], [0.075, 0.01, 0], [-0.002, 0.016, 0], [0, 0, 0.04], K.ZWART);
  // cadeaupapier op een rol en klosjes lint
  v.rol([5.44, y + 0.07, 0.62], 2, 0.05, 0.22, K.CADEAU, 22);
  for (const q of [0.38, 0.86]) v.doos(5.42, 5.46, y, y + 0.1, q - 0.006, q + 0.006, K.STAAL);
  for (let i = 0; i < 4; i++) {
    v.rol([5.06, y + 0.03, 1.75 + i * 0.1], 2, 0.03, 0.018, K.GEUR + i, 18);
    for (const s of [-1, 1]) v.rol([5.06, y + 0.035, 1.75 + i * 0.1 + s * 0.021], 2, 0.036, 0.002, K.WIT, 18);
  }
  // een mandje met zeepjes
  v.doos(5.0, 5.22, y, y + 0.07, 3.05, 3.35, K.HOUT);
  for (let i = 0; i < 6; i++)
    kussen(
      v,
      5.02 + (i % 2) * 0.1,
      5.1 + (i % 2) * 0.1,
      y + 0.05,
      y + 0.1,
      3.07 + (i >> 1) * 0.095,
      3.15 + (i >> 1) * 0.095,
      K.GEUR + (i % 4),
      0.5,
    );
}
function plant(v, x, z) {
  draai(
    v,
    [x, 0, z],
    [
      [0, 0],
      [0.13, 0],
      [0.17, 0.3],
      [0.15, 0.3],
      [0.14, 0.26],
      [0, 0.26],
    ],
    K.WIT,
    22,
  );
  for (let i = 0; i < 22; i++) {
    const h = i * 2.4,
      u = 0.1 + 0.16 * toeval(i, 9),
      t = 0.55 + 0.6 * toeval(i, 10),
      [c, s] = [Math.cos(h), Math.sin(h)],
      p = (a, b, y) => [x + c * a - s * b, y, z + s * a + c * b];
    staaf(v, p(0.02, 0, 0.26), p(u * 0.7, 0, t - 0.05), 0.004, K.BLAD);
    v.vlak(
      [p(u * 0.6, 0, t - 0.08), p(u + 0.05, -0.05, t), p(u + 0.17, 0, t - 0.03), p(u + 0.05, 0.05, t)],
      [c * 0.3, 0.9, s * 0.3],
      K.BLAD,
    );
  }
}

// ---- wat je zelf maakt ----
/** het glas om de inhoud, apart getekend */
export function glas(soort) {
  const v = new Vorm(),
    { r, top } = MAAT[soort],
    q = r + 0.004,
    hals = soort === 'badzout' ? r * 0.92 : 0.016;
  draai(
    v,
    [0, 0, 0],
    [
      [0, 0.001],
      [q - 0.006, 0.001],
      [q, 0.008],
      [q, top * (soort === 'badzout' ? 0.82 : 0.76)],
      [q * 0.93, top * 0.86],
      [hals, top * 0.94],
      [hals, top],
    ],
    K.TEGEL,
    32,
  );
  return v;
}
/** de inhoud, een eenheid hoog */
export function inhoud(soort) {
  const v = new Vorm(),
    { r, h } = MAAT[soort];
  draai(
    v,
    [0, 0, 0],
    [
      [0, 0.004],
      [r - 0.004, 0.004],
      [r, 0.01],
      [r, h],
      [0, h],
    ],
    K.INHOUD,
    32,
  );
  return v;
}
/** de streep waar je tot vult */
export function streep(soort) {
  const v = new Vorm(),
    { r, h } = MAAT[soort];
  // een ring om het glas, open van binnen
  for (let i = 0; i < 40; i++) {
    const p = (e, y) => [Math.cos((e * Math.PI) / 20) * (r + 0.0052), y, Math.sin((e * Math.PI) / 20) * (r + 0.0052)],
      [nx, , nz] = p(i + 0.5, 0).map((c) => c / (r + 0.0052));
    v.vlak([p(i, h - 0.0012), p(i + 1, h - 0.0012), p(i + 1, h + 0.0012), p(i, h + 0.0012)], [nx, 0, nz], K.RUBBER);
  }
  return v;
}
export function dop(soort) {
  const v = new Vorm(),
    { r, top, h } = MAAT[soort];
  if (soort === 'badzout') {
    v.rol([0, top + 0.01, 0], 1, r * 0.97, 0.016, K.HOUT, 28);
    v.rol([0, top - 0.008, 0], 1, r * 0.99, 0.003, K.LINT, 28);
  } else if (soort === 'zeep') {
    v.rol([0, top + 0.008, 0], 1, 0.02, 0.014, K.ZWART, 20);
    staaf(v, [0, top + 0.02, 0], [0, top + 0.05, 0], 0.005, K.ZWART);
    kussen(v, -0.055, 0.016, top + 0.048, top + 0.062, -0.014, 0.014, K.ZWART, 0.5);
  } else v.rol([0, top + 0.012, 0], 1, 0.021, 0.02, K.HOUT, 22);
  // een etiket voorop, rond de fles
  const m = 8,
    q = r + 0.0052,
    w = 0.62;
  for (let i = 0; i < m; i++) {
    const a = Math.PI - w + (i * 2 * w) / m,
      b = a + (2 * w) / m,
      p = (e, y) => [Math.cos(e) * q, y, Math.sin(e) * q];
    v.vlak(
      [p(a, h * 0.2), p(b, h * 0.2), p(b, h * 0.75), p(a, h * 0.75)],
      [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)],
      K.ETIKET,
    );
  }
  return v;
}
export function druppel() {
  const v = new Vorm();
  kussen(v, -0.005, 0.005, -0.006, 0.008, -0.005, 0.005, K.DRUPPEL, 1);
  return v;
}
export function stroom() {
  const v = new Vorm();
  v.rol([0, 0.5, 0], 1, 0.0055, 0.5, K.STROOM, 10);
  return v;
}
export function pipet() {
  const v = new Vorm();
  v.rol([0, 0.05, 0], 1, 0.004, 0.05, K.TEGEL, 10);
  v.rol([0, 0.105, 0], 1, 0.01, 0.008, K.ZWART, 12);
  kussen(v, -0.009, 0.009, 0.11, 0.15, -0.009, 0.009, K.RUBBER, 0.9);
  return v;
}
export function roerstaaf() {
  const v = new Vorm();
  staaf(v, [0, 0.02, 0], [0, 0.3, 0], 0.004, K.HOUT);
  return v;
}
/** het pakje: papier eromheen */
export function cadeau() {
  const v = new Vorm();
  v.doos(-0.065, 0.065, 0, 0.25, -0.065, 0.065, K.CADEAU);
  return v;
}
export function strik() {
  const v = new Vorm(),
    b = 0.012,
    q = 0.0665;
  v.doos(-q, q, -0.001, 0.2515, -b, b, K.LINT);
  v.doos(-b, b, -0.001, 0.2515, -q, q, K.LINT);
  // twee lussen en twee slierten
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const p = (e) => {
        const h = (e / 10) * Math.PI * 2;
        return [0.25 + 0.022 * Math.sin(h) + 0.018, s * (0.032 - 0.032 * Math.cos(h))];
      };
      const [y0, z0] = p(i),
        [y1, z1] = p(i + 1);
      v.vlak(
        [
          [-0.011, y0, z0],
          [0.011, y0, z0],
          [0.011, y1, z1],
          [-0.011, y1, z1],
        ],
        [0, z1 - z0, -(y1 - y0)].map((e, _, l) => e / (Math.hypot(...l) || 1)),
        K.LINT,
      );
    }
    v.vlak(
      [
        [-0.01, 0.262, 0],
        [0.01, 0.262, 0],
        [0.045, 0.254, s * 0.055],
        [0.022, 0.254, s * 0.062],
      ],
      [0, 1, 0],
      K.LINT,
    );
  }
  kussen(v, -0.012, 0.012, 0.252, 0.276, -0.011, 0.011, K.LINT, 0.8);
  return v;
}
export const tas = () => draagtas(K.PAPIER, K.PAK + 2);
