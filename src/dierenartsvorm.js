// De dierenartspraktijk als vormen: de behandeltafel met een hartscherm, het werkblad met alle middelen, de hokken, en de dieren zelf.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { MEUBELS, PLEK, ZAAL } from './dierenarts.js';
import { doos, K as E, plant } from './eetvorm.js';
import { bol, draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';
import { toeval } from './winkelbeeld.js';

export const K = {
  ...E,
  MINT: 40,
  TEGEL: 41,
  RUBBER: 42, // zwart, zacht
  KUSSEN: 43,
  GAAS: 44, // wit verband
  PLASTIC: 45,
  VOCHT: 46, // in de spuit
  BOT: 47,
  VIS: 48,
  WORTEL: 49,
  LOOF: 50,
  GLAS: 51,
  HART: 52, // het scherm met de hartslag
  SCHERM: 53,
  POSTER: 54, // en de volgende
  NEUS: 56,
  OOG: 57,
  TONG: 58,
  VLO: 59,
  VACHT: 60, // hond, poes, konijn
  OOR: 64, // binnenkant van een oor
  DEKEN: 65,
  ZAKJE: 66, // en de drie erna
};
const { diep: D, half: H, hoog: Y } = ZAAL;
export const PUI = [0.5, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [1.7, 2.68, -1.7],
  [1.7, 2.68, 1.7],
  [4.7, 2.68, 0],
  [6.3, 2.68, -1.9],
  [6.3, 2.68, 1.9],
];
export const BANK = 0.92,
  TAFEL = 0.9, // bovenkant van de mat
  BORD = [-1.9, 1.9, 1.74, 2.44],
  HARTSCHERM = [4.36, 1.2, 1.52, 0.5, 0.98]; // x, van en tot omhoog, van en tot naar rechts
export const POSTERS = [
  [3.0, 3.75, 1.05, 2.05], // op de rechtermuur: van en tot in de diepte, van en tot omhoog
  [1.0, 2.5, 1.45, 2.15], // op de linkermuur, boven de stoelen
];
const RX = 7.3; // midden van wat er op het werkblad ligt

export function zaal() {
  const v = new Vorm();
  doos(v, ZAAL, PUI);
  // zachtgroene onderkant langs de muren, met een lijst
  for (const s of [-1, 1]) {
    const wand = (d, y0, y1, k) =>
      v.doos(0, MEUBELS.bank[0], y0, y1, Math.min(s * (H - d), s * H), Math.max(s * (H - d), s * H), k);
    wand(0.01, 0, 1.0, K.MINT);
    wand(0.025, 1.0, 1.03, K.WIT);
    wand(0.02, 0, 0.1, K.WIT);
  }
  for (const [x, , z] of LAMPEN) {
    v.doos(x - 0.32, x + 0.32, Y - 0.025, Y, z - 0.32, z + 0.32, K.WIT);
    v.doos(x - 0.29, x + 0.29, Y - 0.03, Y - 0.024, z - 0.29, z + 0.29, K.LAMP);
  }
  tafel(v);
  bank(v);
  wachten(v);
  balie(v);
  hokken(v);
  voer(v);
  const [a, b, c, d] = MEUBELS.plant;
  plant(v, (a + b) / 2, (c + d) / 2, 1.15);
  posters(v);
  return v;
}
function tafel(v) {
  const [a, b, c, d] = MEUBELS.tafel,
    m = (a + b) / 2;
  v.doos(m - 0.22, m + 0.22, 0, 0.05, -0.42, 0.42, K.STAAL);
  v.doos(m - 0.09, m + 0.09, 0.05, 0.8, -0.16, 0.16, K.WIT);
  v.doos(m - 0.11, m + 0.11, 0.3, 0.34, -0.18, 0.18, K.STAAL);
  kussen(v, a, b, TAFEL - 0.06, TAFEL - 0.014, c, d, K.STAAL, 0.12);
  kussen(v, a + 0.04, b - 0.04, TAFEL - 0.02, TAFEL, c + 0.04, d - 0.04, K.RUBBER, 0.14);
  v.doos(a + 0.06, b - 0.05, TAFEL - 0.016, TAFEL - 0.0006, c + 0.06, d - 0.06, K.RUBBER); // dicht onder de naad
  // het hartscherm op een standaard
  const [x, y0, y1, r0, r1] = HARTSCHERM;
  staaf(v, [x - 0.07, 0.03, 0.78], [x - 0.07, 1.36, 0.78], 0.016, K.STAAL);
  v.rol([x - 0.07, 0.02, 0.78], 1, 0.2, 0.02, K.STAAL, 28);
  v.doos(x - 0.07, x - 0.04, 1.32, 1.4, 0.74, 0.82, K.STAAL);
  kussen(v, x - 0.045, x - 0.002, y0 - 0.025, y1 + 0.025, r0 - 0.025, r1 + 0.025, K.ZWART, 0.1);
  vlakx(v, x, y0, y1, r0, r1, 1, K.HART);
}
const vlakx = (v, x, y0, y1, r0, r1, s, k) =>
    v.vlak(
      [
        [x, y0, r0],
        [x, y0, r1],
        [x, y1, r1],
        [x, y1, r0],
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

function bank(v) {
  const [a, b, c, d] = MEUBELS.bank,
    n = 10,
    w = (d - c) / n;
  v.doos(a + 0.06, b, 0, 0.1, c, d, K.ZWART);
  v.doos(a + 0.02, b, 0.1, BANK - 0.04, c, d, K.WIT);
  v.doos(a - 0.01, b, BANK - 0.04, BANK, c, d, K.STEEN);
  for (let i = 0; i < n; i++) {
    const z = c + (i + 0.5) * w;
    v.doos(a + 0.006, a + 0.02, 0.14, BANK - 0.07, z - w / 2 + 0.01, z + w / 2 - 0.01, K.MINT);
    staaf(v, [a - 0.01, 0.76, z - 0.08], [a - 0.01, 0.76, z + 0.08], 0.007, K.STAAL);
  }
  vlakx(v, D - 0.004, BANK, 1.5, c, d, -1, K.TEGEL);
  // een stalen blad onder elk middel, met wat erin ligt
  for (const s of ['verband', 'spuit', 'kam', 'tang']) {
    const z = PLEK[s][1];
    schaal(v, z, 0.2);
  }
  // de stethoscoop hangt aan een haak
  {
    const z = PLEK.luisteraar[1];
    v.doos(D - 0.03, D, 1.34, 1.42, z - 0.16, z + 0.16, K.HOUT);
    staaf(v, [D - 0.03, 1.38, z], [D - 0.1, 1.4, z], 0.009, K.STAAL);
    stethoscoop(v, [D - 0.1, 1.38, z]);
  }
  const op = BANK + 0.03;
  for (let i = 0; i < 3; i++) rolletje(v, [RX - 0.05 + 0.1 * (i % 2), op + 0.04, PLEK.verband[1] - 0.1 + i * 0.1]);
  for (let i = 0; i < 3; i++) spuit(v, [RX - 0.1 + i * 0.09, op + 0.014, PLEK.spuit[1]]);
  kam(v, [RX, op + 0.01, PLEK.kam[1]]);
  tang(v, [RX - 0.04, op + 0.01, PLEK.tang[1]]);
  tang(v, [RX + 0.06, op + 0.01, PLEK.tang[1]]);
  // drie glazen potten met iets lekkers
  for (let i = 0; i < 11; i++) {
    const h = i * 2.4,
      r = 0.045 * Math.sqrt(toeval(i, 1)),
      y = BANK + 0.03 + i * 0.013,
      q = (s) => [RX + r * Math.cos(h), y, PLEK[s][1] + r * Math.sin(h)];
    botje(v, q('bot'), 0.8, h);
    visje(v, q('vis'), 0.7, h);
  }
  for (let i = 0; i < 9; i++) {
    const h = i * 2.4,
      r = 0.012 + 0.04 * Math.sqrt(i / 9);
    wortel(v, [RX + r * Math.cos(h), BANK + 0.14, PLEK.wortel[1] + r * Math.sin(h)], 0.85, true);
  }
  // spoelbak met kraan, een doos handschoenen en een pompje zeep
  v.doos(7.12, 7.48, BANK, BANK + 0.006, 2.55, 3.1, K.STAAL);
  v.doos(7.15, 7.45, BANK + 0.0065, BANK + 0.007, 2.58, 3.07, K.ROET);
  staaf(v, [7.55, BANK, 2.82], [7.55, BANK + 0.3, 2.82], 0.012, K.STAAL);
  staaf(v, [7.55, BANK + 0.3, 2.82], [7.34, BANK + 0.27, 2.82], 0.011, K.STAAL);
  draai(
    v,
    [7.52, BANK, 3.2],
    [
      [0, 0],
      [0.034, 0],
      [0.034, 0.12],
      [0.012, 0.14],
      [0.012, 0.18],
      [0, 0.18],
    ],
    K.PLASTIC,
    18,
  );
  staaf(v, [7.52, BANK + 0.18, 3.2], [7.46, BANK + 0.18, 3.2], 0.007, K.PLASTIC);
  // het bord en kastjes
  const [r0, r1, y0, y1] = BORD;
  v.doos(D - 0.05, D, y0 - 0.04, y1 + 0.04, r0 - 0.04, r1 + 0.04, K.WIT);
  vlakx(v, D - 0.052, y0, y1, r0, r1, -1, K.BORD);
  for (const [p, q] of [
    [-3.38, -2.1],
    [2.1, 3.38],
  ]) {
    v.doos(D - 0.32, D, 1.72, 2.46, p, q, K.WIT);
    for (let i = 0; i < 2; i++) {
      const z0 = p + (i * (q - p)) / 2 + 0.012,
        z1 = p + ((i + 1) * (q - p)) / 2 - 0.012;
      v.doos(D - 0.334, D - 0.32, 1.735, 2.445, z0, z1, K.MINT);
      staaf(
        v,
        [D - 0.35, 1.82, i ? z0 + 0.05 : z1 - 0.05],
        [D - 0.35, 1.98, i ? z0 + 0.05 : z1 - 0.05],
        0.006,
        K.STAAL,
      );
    }
  }
}
/** een ondiepe stalen schaal op het werkblad */
function schaal(v, z, w) {
  const [a, b, y] = [RX - 0.17, RX + 0.17, BANK];
  v.doos(a, b, y + 0.006, y + 0.012, z - w, z + w, K.STAAL);
  for (const [p, q, r, s] of [
    [a - 0.008, a, z - w, z + w],
    [b, b + 0.008, z - w, z + w],
    [a - 0.008, b + 0.008, z - w - 0.008, z - w],
    [a - 0.008, b + 0.008, z + w, z + w + 0.008],
  ])
    v.doos(p, q, y, y + 0.035, r, s, K.STAAL);
}
function wachten(v) {
  const [a, b, c] = MEUBELS.stoelen;
  for (let i = 0; i < 3; i++) {
    const x = a + 0.3 + i * 0.64,
      z = c + 0.32;
    kussen(v, x - 0.24, x + 0.24, 0.42, 0.48, z - 0.24, z + 0.24, K.KUSSEN, 0.25);
    kussen(v, x - 0.23, x + 0.23, 0.56, 0.92, c + 0.03, c + 0.075, K.KUSSEN, 0.25);
    for (const s of [-1, 1]) {
      staaf(v, [x + s * 0.2, 0.43, z + 0.2], [x + s * 0.22, 0, z + 0.22], 0.011, K.STAAL);
      staaf(v, [x + s * 0.2, 0.43, z - 0.2], [x + s * 0.22, 0, z - 0.22], 0.011, K.STAAL);
      staaf(v, [x + s * 0.2, 0.43, z - 0.2], [x + s * 0.2, 0.9, c + 0.05], 0.011, K.STAAL);
    }
  }
  v.doos(b - 0.02, b, 0, 0.02, c, c + 0.3, K.WIT);
}
function balie(v) {
  const [a, b, c, d] = MEUBELS.balie;
  v.doos(a + 0.05, b - 0.05, 0, 0.1, c + 0.05, d, K.ZWART);
  v.doos(a + 0.02, b, 0.1, 1.02, c + 0.02, d, K.WIT);
  for (let z = c + 0.07; z < d; z += 0.1) v.doos(a + 0.006, a + 0.02, 0.12, 1.0, z - 0.04, z + 0.04, K.HOUT);
  v.doos(a - 0.03, b + 0.03, 1.02, 1.06, c, d, K.HOUT);
  // computer, met het scherm naar achteren
  v.doos(a + 0.24, a + 0.4, 1.06, 1.07, 2.4, 2.64, K.ZWART);
  staaf(v, [a + 0.3, 1.07, 2.52], [a + 0.3, 1.2, 2.52], 0.014, K.ZWART);
  kussen(v, a + 0.28, a + 0.305, 1.14, 1.46, 2.26, 2.78, K.ZWART, 0.1);
  vlakx(v, a + 0.307, 1.155, 1.445, 2.275, 2.765, 1, K.SCHERM);
  // een bakje pennen en een knuffelbeer
  v.rol([a + 0.15, 1.11, 2.0], 1, 0.035, 0.05, K.MINT, 16);
  for (let i = 0; i < 4; i++)
    staaf(v, [a + 0.15, 1.1, 2.0], [a + 0.13 + 0.02 * i, 1.24, 1.975 + 0.016 * i], 0.004, i % 2 ? K.ROOD : K.GROEN);
  const z = 3.08,
    x = a + 0.3;
  bol(v, [x, 1.15, z], [0.07, 0.09, 0.075], K.BOT, 14);
  bol(v, [x, 1.28, z], [0.062, 0.06, 0.065], K.BOT, 14);
  bol(v, [x - 0.055, 1.265, z], [0.022, 0.018, 0.022], K.WIT, 10);
  for (const s of [-1, 1]) {
    bol(v, [x, 1.335, z + s * 0.05], [0.014, 0.024, 0.024], K.BOT, 10);
    bol(v, [x - 0.057, 1.295, z + s * 0.024], [0.008, 0.008, 0.008], K.OOG, 8);
    bol(v, [x - 0.06, 1.09, z + s * 0.055], [0.05, 0.03, 0.03], K.BOT, 10);
  }
}
/** zes hokken met tralies; in twee ervan ligt een dekentje */
function hokken(v) {
  const [a, b, c, d] = MEUBELS.hokken,
    n = 3,
    w = (b - a) / n;
  v.doos(a, b, 0, 0.12, c + 0.04, d, K.ZWART);
  v.doos(a, b, 1.56, 1.6, c, d, K.STAAL);
  for (let h = 0; h < 2; h++) {
    const y0 = 0.12 + h * 0.72,
      y1 = y0 + 0.72;
    v.doos(a, b, y0, y0 + 0.03, c, d, K.STAAL);
    vlakz(v, d - 0.012, y0, y1, a, b, -1, K.PLASTIC);
    for (let i = 0; i < n; i++) {
      const x = a + i * w;
      if (h) kussen(v, x + 0.07, x + w - 0.07, y0 + 0.03, y0 + 0.1, c + 0.08, d - 0.08, K.DEKEN, 0.3);
      for (let q = 1; q < 9; q++)
        staaf(v, [x + (q * w) / 9, y0 + 0.05, c + 0.012], [x + (q * w) / 9, y1 - 0.03, c + 0.012], 0.0045, K.STAAL);
      for (const y of [y0 + 0.05, y1 - 0.03, (y0 + y1) / 2])
        staaf(v, [x + 0.03, y, c + 0.012], [x + w - 0.03, y, c + 0.012], 0.007, K.STAAL);
      v.doos(x + w - 0.1, x + w - 0.06, y0 + 0.33, y0 + 0.42, c - 0.012, c + 0.012, K.ZWART);
    }
    for (let i = 0; i <= n; i++) v.doos(a + i * w - 0.014, a + i * w + 0.014, y0, y1, c, d, K.STAAL);
  }
  // een stapel schone handdoeken bovenop
  for (let i = 0; i < 4; i++)
    kussen(v, a + 0.15, a + 0.55, 1.6 + i * 0.05, 1.65 + i * 0.05, c + 0.12, d - 0.1, i % 2 ? K.GAAS : K.MINT, 0.3);
}
/** planken met zakken voer, zonder merk */
function voer(v) {
  const [a, b, c, d] = MEUBELS.voer;
  for (const y of [0.08, 0.68, 1.22, 1.72]) v.doos(a, b, y, y + 0.03, c, d, K.HOUT);
  for (const x of [a, (a + b) / 2, b]) v.doos(x - 0.015, x + 0.015, 0, 1.95, c, d, K.WIT);
  for (let h = 0; h < 3; h++)
    for (let i = 0; i < 8; i++) {
      const y = [0.11, 0.71, 1.25][h],
        g = [0.46, 0.38, 0.3][h],
        x = a + 0.14 + i * 0.26,
        k = K.ZAKJE + ((i + h * 2) % 4);
      if (toeval(i, h) < 0.1) continue;
      kussen(v, x - 0.11, x + 0.11, y, y + g, c + 0.06, d - 0.03, k, 0.35);
      v.doos(x - 0.1, x + 0.1, y + g - 0.02, y + g + 0.025, c + 0.17, c + 0.185, k);
    }
  for (let i = 0; i < 5; i++) draai(v, [a + 0.2 + i * 0.16, 1.75, c + 0.2], BAKJE, i % 2 ? K.MINT : K.STAAL, 20);
}
const BAKJE = [
  [0, 0],
  [0.065, 0],
  [0.055, 0.05],
  [0.048, 0.05],
  [0.045, 0.015],
  [0, 0.015],
];
function posters(v) {
  const [[a, b, y0, y1], [c, d, z0, z1]] = POSTERS,
    rand = 0.03;
  v.doos(a - rand, b + rand, y0 - rand, y1 + rand, H - 0.03, H, K.HOUT);
  vlakz(v, H - 0.032, y0, y1, a, b, -1, K.POSTER);
  v.doos(c - rand, d + rand, z0 - rand, z1 + rand, -H, -H + 0.03, K.HOUT);
  vlakz(v, -H + 0.032, z0, z1, c, d, 1, K.POSTER + 1);
}
/** het glas van de drie potten */
export function potten() {
  const v = new Vorm();
  for (const s of ['bot', 'vis', 'wortel'])
    draai(
      v,
      [RX, BANK, PLEK[s][1]],
      [
        [0.085, 0],
        [0.09, 0.01],
        [0.09, 0.17],
        [0.075, 0.2],
        [0.078, 0.215],
      ],
      K.GLAS,
      32,
    );
  return v;
}

// ---- wat je vasthoudt; de oorsprong is waar je het vastpakt ----
/** hangt aan y = 0: twee slangen die samenkomen, met een schijfje onderaan */
function stethoscoop(v, [x, y, z]) {
  for (const s of [-1, 1]) {
    const P = [
      [0, -0.1, s * 0.055],
      [0, -0.04, s * 0.075],
      [0, 0.0, s * 0.05],
      [0, 0.005, s * 0.012],
    ].map((p) => [x + p[0], y + p[1], z + p[2]]);
    for (let i = 0; i < 3; i++) staaf(v, P[i], P[i + 1], 0.006, K.STAAL);
    bol(v, P[3], [0.009, 0.009, 0.009], K.RUBBER, 8);
    staaf(v, P[0], [x, y - 0.18, z], 0.007, K.RUBBER);
  }
  staaf(v, [x, y - 0.175, z], [x, y - 0.3, z], 0.008, K.RUBBER);
  v.rol([x, y - 0.315, z], 0, 0.026, 0.008, K.STAAL, 20);
}
function rolletje(v, [x, y, z]) {
  v.rol([x, y, z], 2, 0.04, 0.035, K.GAAS, 24);
  v.rol([x, y, z + 0.0355], 2, 0.012, 0.0008, K.HOUT, 14);
  v.rol([x, y, z - 0.0355], 2, 0.012, 0.0008, K.HOUT, 14);
}
/** ligt langs z, de naald naar -z */
function spuit(v, [x, y, z]) {
  v.rol([x, y, z], 2, 0.011, 0.045, K.VOCHT, 16);
  v.rol([x, y, z + 0.062], 2, 0.011, 0.018, K.PLASTIC, 16);
  v.rol([x, y, z + 0.1], 2, 0.005, 0.025, K.WIT, 10);
  v.rol([x, y, z + 0.126], 2, 0.014, 0.002, K.WIT, 14);
  v.doos(x - 0.022, x + 0.022, y - 0.006, y + 0.006, z + 0.078, z + 0.082, K.PLASTIC);
  v.rol([x, y, z - 0.052], 2, 0.005, 0.008, K.MINT, 10);
  staaf(v, [x, y, z - 0.058], [x, y, z - 0.1], 0.0012, K.STAAL);
}
function kam(v, [x, y, z]) {
  kussen(v, x - 0.012, x + 0.012, y - 0.008, y + 0.008, z - 0.02, z + 0.11, K.ROOD, 0.4);
  v.doos(x - 0.03, x + 0.012, y - 0.005, y + 0.005, z - 0.09, z - 0.02, K.ROOD);
  for (let i = 0; i < 16; i++)
    staaf(v, [x - 0.03, y, z - 0.087 + i * 0.0043], [x - 0.062, y, z - 0.087 + i * 0.0043], 0.0011, K.STAAL);
}
function tang(v, [x, y, z]) {
  for (const s of [-1, 1]) {
    staaf(v, [x + s * 0.004, y, z + 0.1], [x + s * 0.013, y, z + 0.02], 0.0035, K.STAAL);
    staaf(v, [x + s * 0.013, y, z + 0.02], [x + s * 0.0015, y, z - 0.07], 0.0028, K.STAAL);
  }
}
function botje(v, [x, y, z], m = 1, h = 0) {
  const [c, s] = [Math.cos(h) * m, Math.sin(h) * m],
    op = (a, b) => [x + a * c - b * s, y, z + a * s + b * c];
  staaf(v, op(-0.028, 0), op(0.028, 0), 0.009 * m, K.BOT);
  for (const p of [-1, 1])
    for (const q of [-1, 1]) bol(v, op(p * 0.03, q * 0.01), [0.013 * m, 0.01 * m, 0.013 * m], K.BOT, 8);
}
function visje(v, [x, y, z], m = 1, h = 0) {
  const [c, s] = [Math.cos(h) * m, Math.sin(h) * m],
    op = (a, b) => [x + a * c - b * s, y, z + a * s + b * c],
    n = 12;
  // een plat vissenkoekje: rond lijf met een staart
  const rand = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    return [0.03 * Math.cos(a), 0.016 * Math.sin(a)];
  });
  for (const k of [-1, 1]) {
    const mid = v.punt([x, y + k * 0.006, z], [0, k, 0], K.VIS),
      P = rand.map((p) => v.punt([op(...p)[0], y + k * 0.004, op(...p)[2]], [0, k, 0], K.VIS));
    for (let i = 0; i < n; i++) v.I.push(mid, P[i], P[(i + 1) % n]);
    const S = [
      [-0.024, 0],
      [-0.05, 0.016],
      [-0.05, -0.016],
    ].map((p) => v.punt([op(...p)[0], y + k * 0.004, op(...p)[2]], [0, k, 0], K.VIS));
    v.I.push(...S);
  }
  rand.forEach((p, i) => {
    const q = rand[(i + 1) % n],
      [a, b] = [op(...p), op(...q)];
    v.vlak(
      [
        [a[0], y - 0.004, a[2]],
        [b[0], y - 0.004, b[2]],
        [b[0], y + 0.004, b[2]],
        [a[0], y + 0.004, a[2]],
      ],
      [(a[0] - x) * 30, 0, (a[2] - z) * 30],
      K.VIS,
    );
  });
}
/** punt naar beneden, loof omhoog */
function wortel(v, [x, y, z], m = 1, kort = false) {
  draai(
    v,
    [x, y, z],
    [
      [0, -0.11],
      [0.006, -0.1],
      [0.013, -0.03],
      [0.015, -0.005],
      [0.009, 0.002],
      [0, 0.003],
    ].map((p) => p.map((q) => q * m)),
    K.WORTEL,
    16,
  );
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05,
      l = (kort ? 0.035 : 0.06) * m;
    staaf(v, [x, y, z], [x + Math.cos(a) * l * 0.4, y + l, z + Math.sin(a) * l * 0.4], 0.0022 * m, K.LOOF);
    bol(
      v,
      [x + Math.cos(a) * l * 0.42, y + l, z + Math.sin(a) * l * 0.42],
      [0.006 * m, 0.012 * m, 0.006 * m],
      K.LOOF,
      6,
    );
  }
}
const los =
  (maak, ...q) =>
  () => {
    const v = new Vorm();
    maak(v, [0, 0, 0], ...q);
    return v;
  };
export const DING = {
  luisteraar: los(stethoscoop),
  verband: los(rolletje),
  spuit: los(spuit),
  kam: los(kam),
  tang: los(tang),
  bot: los(botje, 1.2),
  vis: los(visje, 1.2),
  wortel: los(wortel, 1.1),
};

// ---- de dieren: zittend, kijken naar +x; 0 = de mat ----
/** kop = plek van de kop, staart = waar de staart vastzit, hart, nek en poot = waar je iets doet */
export const MAAT = {
  hond: {
    kop: [0.085, 0.455, 0],
    staart: [-0.19, 0.06, 0],
    hart: [0.125, 0.25, 0.03],
    nek: [0.0, 0.38, 0.075],
    poot: [0.1, 0.1, 0.055],
  },
  poes: {
    kop: [0.075, 0.355, 0],
    staart: [-0.15, 0.03, 0],
    hart: [0.1, 0.19, 0.02],
    nek: [0.0, 0.29, 0.055],
    poot: [0.085, 0.075, 0.04],
  },
  konijn: {
    kop: [0.13, 0.215, 0],
    staart: [-0.19, 0.09, 0],
    hart: [0.15, 0.11, 0.03],
    nek: [0.05, 0.2, 0.075],
    poot: [0.14, 0.035, 0.05],
  },
};
const twee = (f) => [-1, 1].forEach(f),
  mengel = (a, b, r) => {
    const h = Math.max(r - Math.abs(a - b), 0) / r;
    return Math.min(a, b) - h * h * r * 0.25;
  };
/**
 * Een lijf uit ronde stukken die in elkaar overvloeien. Eerst worden de stukken verzameld, glad() trekt er daarna een huid omheen.
 * Een stuk is een dikke lijn van a naar b met straal ra en rb, in y en z samen te drukken met plat.
 */
class Klei {
  constructor() {
    this.S = [];
  }
  lijn(a, b, ra, rb = ra, meng = 0.03, plat = [1, 1, 1]) {
    this.S.push({ a, d: b.map((q, i) => q - a[i]), ra, rb, meng, plat, r: Math.max(ra, rb) });
    return this;
  }
  bol(a, r, meng, plat) {
    return this.lijn(a, a, r, r, meng, plat);
  }
  ver(x, y, z) {
    let v = 1;
    for (const { a, d, ra, rb, meng, plat: q } of this.S) {
      const px = (x - a[0]) / q[0],
        py = (y - a[1]) / q[1],
        pz = (z - a[2]) / q[2],
        dx = d[0] / q[0],
        dy = d[1] / q[1],
        dz = d[2] / q[2],
        l = dx * dx + dy * dy + dz * dz,
        t = l ? Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / l)) : 0,
        e = (Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - ra - (rb - ra) * t) * Math.min(...q);
      v = v === 1 ? e : mengel(v, e, meng);
    }
    return v;
  }
  /** de huid: in elk blokje dat deels binnen ligt een punt op de rand, en vlakken tussen de buren */
  glad(v, k, stap) {
    const lo = [9, 9, 9],
      hi = [-9, -9, -9];
    for (const { a, d, r, plat } of this.S)
      for (const t of [0, 1])
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], a[i] + d[i] * t - r * plat[i] - 3 * stap);
          hi[i] = Math.max(hi[i], a[i] + d[i] * t + r * plat[i] + 3 * stap);
        }
    const [nx, ny, nz] = lo.map((q, i) => Math.ceil((hi[i] - q) / stap) + 1),
      W = new Float32Array(nx * ny * nz),
      P = new Int32Array(nx * ny * nz).fill(-1),
      nr = (x, y, z) => x + nx * (y + ny * z);
    for (let z = 0; z < nz; z++)
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++) W[nr(x, y, z)] = this.ver(lo[0] + x * stap, lo[1] + y * stap, lo[2] + z * stap);
    const e = stap * 0.5;
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) {
          let n = 0;
          const s = [0, 0, 0];
          for (const [p, q] of RAND) {
            const a = W[nr(x + p[0], y + p[1], z + p[2])],
              b = W[nr(x + q[0], y + q[1], z + q[2])];
            if (a < 0 === b < 0) continue;
            const t = a / (a - b);
            for (let i = 0; i < 3; i++) s[i] += p[i] + (q[i] - p[i]) * t;
            n++;
          }
          if (!n) continue;
          const c = [x, y, z].map((q, i) => lo[i] + (q + s[i] / n) * stap),
            g = [0, 1, 2].map((i) => {
              const p = [...c],
                q = [...c];
              p[i] += e;
              q[i] -= e;
              return this.ver(...p) - this.ver(...q);
            }),
            l = Math.hypot(...g) || 1;
          P[nr(x, y, z)] = v.punt(
            c,
            g.map((q) => q / l),
            k,
          );
        }
    const vier = (a, b, c, d) => a >= 0 && b >= 0 && c >= 0 && d >= 0 && v.I.push(a, b, c, a, c, d);
    for (let z = 1; z < nz - 1; z++)
      for (let y = 1; y < ny - 1; y++)
        for (let x = 1; x < nx - 1; x++) {
          const a = W[nr(x, y, z)] < 0;
          if (a !== W[nr(x + 1, y, z)] < 0)
            vier(P[nr(x, y - 1, z - 1)], P[nr(x, y, z - 1)], P[nr(x, y, z)], P[nr(x, y - 1, z)]);
          if (a !== W[nr(x, y + 1, z)] < 0)
            vier(P[nr(x - 1, y, z - 1)], P[nr(x, y, z - 1)], P[nr(x, y, z)], P[nr(x - 1, y, z)]);
          if (a !== W[nr(x, y, z + 1)] < 0)
            vier(P[nr(x - 1, y - 1, z)], P[nr(x, y - 1, z)], P[nr(x, y, z)], P[nr(x - 1, y, z)]);
        }
  }
}
/** de twaalf randen van een blokje */
const RAND = [0, 1, 2].flatMap((as) =>
  [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ].map(([a, b]) => {
    const p = [0, 0, 0];
    p[(as + 1) % 3] = a;
    p[(as + 2) % 3] = b;
    const q = [...p];
    q[as] = 1;
    return [p, q];
  }),
);
const LIJF = {
  hond(v, k) {
    const q = new Klei()
      .lijn([-0.1, 0.125, 0], [0.035, 0.28, 0], 0.118, 0.098)
      .lijn([0.03, 0.3, 0], [0.065, 0.425, 0], 0.08, 0.062, 0.05)
      .bol([0.075, 0.25, 0], 0.07, 0.05);
    twee((s) =>
      q
        .lijn([-0.1, 0.11, s * 0.075], [0.0, 0.1, s * 0.1], 0.085, 0.06, 0.04, [1, 1, 0.75])
        .lijn([-0.05, 0.03, s * 0.115], [0.085, 0.026, s * 0.12], 0.028, 0.03, 0.025)
        .lijn([0.06, 0.25, s * 0.062], [0.09, 0.15, s * 0.056], 0.05, 0.034, 0.035)
        .lijn([0.09, 0.15, s * 0.056], [0.1, 0.035, s * 0.055], 0.032, 0.026, 0.02)
        .lijn([0.1, 0.027, s * 0.055], [0.135, 0.022, s * 0.057], 0.03, 0.026, 0.02),
    );
    q.glad(v, k, 0.0085);
  },
  poes(v, k) {
    const q = new Klei()
      .lijn([-0.08, 0.1, 0], [0.025, 0.215, 0], 0.094, 0.07)
      .lijn([0.03, 0.23, 0], [0.055, 0.325, 0], 0.058, 0.045, 0.045)
      .bol([0.055, 0.19, 0], 0.05, 0.04);
    twee((s) =>
      q
        .lijn([-0.07, 0.085, s * 0.055], [0.01, 0.075, s * 0.072], 0.066, 0.045, 0.03, [1, 1, 0.75])
        .lijn([-0.02, 0.022, s * 0.082], [0.065, 0.019, s * 0.084], 0.02, 0.021, 0.018)
        .lijn([0.045, 0.19, s * 0.04], [0.078, 0.1, s * 0.036], 0.036, 0.023, 0.028)
        .lijn([0.078, 0.1, s * 0.036], [0.085, 0.024, s * 0.034], 0.022, 0.018, 0.014)
        .lijn([0.085, 0.02, s * 0.034], [0.108, 0.017, s * 0.035], 0.021, 0.019, 0.014),
    );
    q.glad(v, k, 0.0065);
  },
  konijn(v, k) {
    const q = new Klei()
      .lijn([-0.085, 0.118, 0], [0.05, 0.115, 0], 0.113, 0.085)
      .lijn([0.06, 0.13, 0], [0.115, 0.195, 0], 0.07, 0.045, 0.05);
    twee((s) =>
      q
        .lijn([-0.08, 0.085, s * 0.07], [0.0, 0.07, s * 0.085], 0.075, 0.05, 0.03, [1, 1, 0.7])
        .lijn([-0.07, 0.02, s * 0.095], [0.035, 0.018, s * 0.098], 0.019, 0.021, 0.02)
        .lijn([0.085, 0.1, s * 0.045], [0.125, 0.03, s * 0.045], 0.034, 0.02, 0.025)
        .lijn([0.125, 0.022, s * 0.045], [0.16, 0.018, s * 0.046], 0.02, 0.018, 0.014),
    );
    q.glad(v, k, 0.0075);
    bol(v, [-0.205, 0.1, 0], [0.035, 0.037, 0.037], K.GAAS, 14);
  },
};
/** oogje; de glans komt van het licht */
const oog = (v, x, y, z, r) => bol(v, [x, y, z], [r, r, r * 0.9], K.OOG, 12);
/** de lichte binnenkant van een spits oor: een driehoek net voor de vacht */
function binnenoor(v, [x, y, z], h, b, s) {
  const n = [0.95, 0.25, s * 0.15];
  v.I.push(
    v.punt([x, y, z - b], n, K.OOR),
    v.punt([x - 0.003, y, z + b], n, K.OOR),
    v.punt([x - 0.012, y + h, z + s * 0.008], n, K.OOR),
  );
}
const KOP = {
  hond(v, k) {
    const q = new Klei()
      .bol([0, 0.004, 0], 0.076, 0.03, [1.05, 1, 1])
      .lijn([0.05, -0.022, 0], [0.122, -0.027, 0], 0.041, 0.028, 0.035)
      .lijn([0.05, -0.045, 0], [0.108, -0.052, 0], 0.025, 0.017, 0.018);
    twee((s) => {
      q.bol([0.05, 0.036, s * 0.032], 0.022, 0.02) // wenkbrauw
        .lijn([-0.012, 0.045, s * 0.07], [-0.004, -0.02, s * 0.088], 0.03, 0.036, 0.012, [0.9, 1, 0.34])
        .lijn([-0.004, -0.02, s * 0.088], [0.008, -0.06, s * 0.088], 0.036, 0.028, 0.015, [0.9, 1, 0.34]);
      oog(v, 0.0705, 0.016, s * 0.0345, 0.012);
    });
    q.glad(v, k, 0.0058);
    bol(v, [0.147, -0.014, 0], [0.014, 0.0125, 0.0175], K.NEUS, 14);
    bol(v, [0.122, -0.061, 0], [0.02, 0.006, 0.0125], K.TONG, 10);
  },
  poes(v, k) {
    const q = new Klei().bol([0, 0, 0], 0.056, 0.02, [1, 0.95, 1.1]).bol([0.035, -0.012, 0], 0.026, 0.03);
    twee((s) => {
      q.bol([0.05, -0.019, s * 0.0115], 0.0145, 0.008).lijn(
        [-0.006, 0.03, s * 0.036],
        [-0.012, 0.082, s * 0.05],
        0.026,
        0.003,
        0.014,
        [0.45, 1, 1],
      );
      oog(v, 0.0468, 0.01, s * 0.0255, 0.0112);
      binnenoor(v, [0.0095, 0.046, s * 0.041], 0.03, 0.012, s);
      for (let i = 0; i < 3; i++)
        staaf(v, [0.056, -0.016, s * 0.02], [0.058, -0.022 + i * 0.011, s * 0.085], 0.0005, K.GAAS);
    });
    bol(v, [0.045, -0.034, 0], [0.014, 0.008, 0.012], k, 10);
    q.glad(v, k, 0.0048);
    bol(v, [0.0635, -0.008, 0], [0.005, 0.0045, 0.0068], K.TONG, 10);
  },
  konijn(v, k) {
    const q = new Klei()
      .lijn([-0.012, 0.002, 0], [0.045, -0.012, 0], 0.052, 0.034, 0.02, [1, 1, 0.95])
      .bol([0.03, -0.024, 0], 0.028, 0.02);
    twee((s) => {
      q.lijn([-0.02, 0.045, s * 0.022], [-0.04, 0.115, s * 0.034], 0.014, 0.023, 0.012, [0.5, 1, 1]).lijn(
        [-0.04, 0.115, s * 0.034],
        [-0.058, 0.18, s * 0.042],
        0.023,
        0.009,
        0.012,
        [0.5, 1, 1],
      );
      oog(v, 0.026, 0.012, s * 0.041, 0.0115);
      bol(v, [-0.0305, 0.115, s * 0.0335], [0.0035, 0.043, 0.0125], K.OOR, 12);
      for (let i = 0; i < 3; i++)
        staaf(v, [0.068, -0.014, s * 0.02], [0.065, -0.02 + i * 0.011, s * 0.075], 0.0005, K.GAAS);
    });
    q.glad(v, k, 0.005);
    bol(v, [0.0785, -0.006, 0], [0.005, 0.0045, 0.007], K.TONG, 10);
  },
};
const STAART = {
  hond: (v, k) =>
    new Klei()
      .lijn([0.02, 0, 0], [-0.1, 0.045, 0], 0.024, 0.019)
      .lijn([-0.1, 0.045, 0], [-0.19, 0.14, 0], 0.019, 0.01)
      .glad(v, k, 0.007),
  poes(v, k) {
    const q = new Klei(),
      op = (i) => {
        const a = (i / 7) * 2.1;
        return [-0.01 + 0.17 * Math.sin(a), 0, 0.13 * (1 - Math.cos(a))];
      };
    for (let i = 0; i < 7; i++) q.lijn(op(i), op(i + 1), 0.02, 0.02, 0.006);
    q.glad(v, k, 0.0062);
  },
  konijn() {},
};
const deel = (wie, dier, i) => {
  const v = new Vorm();
  wie[dier](v, K.VACHT + i);
  return v;
};
export const lijf = (dier, i) => deel(LIJF, dier, i),
  kop = (dier, i) => deel(KOP, dier, i),
  staart = (dier, i) => deel(STAART, dier, i);
/** het verband om een voorpoot */
export function omwonden(dier) {
  const v = new Vorm(),
    r = { hond: 0.041, poes: 0.031, konijn: 0.033 }[dier],
    h = { hond: 0.035, poes: 0.028, konijn: 0.018 }[dier];
  draai(
    v,
    [0, 0, 0],
    Array.from({ length: 13 }, (_, i) => [r * (1 + 0.05 * (i % 2)) * (i && i < 12 ? 1 : 0.9), (i / 6 - 1) * h]),
    K.GAAS,
    24,
  );
  return v;
}
export function teek() {
  const v = new Vorm();
  bol(v, [0, 0, 0], [0.008, 0.007, 0.007], K.VLO, 10);
  return v;
}
export function vlo() {
  const v = new Vorm();
  bol(v, [0, 0, 0], [0.005, 0.0035, 0.0035], K.VLO, 6);
  return v;
}
