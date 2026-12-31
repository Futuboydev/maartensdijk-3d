// De snackbar als vormen: banken en tafels, de toonbank, de frituur met twee mandjes, de schepbak, de warme vitrine en het eten.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { muur, vloer } from './bakkervorm.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { MEUBELS, PLEK, REK, ZAAL } from './snackbar.js';
import { Vorm } from './vorm.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  STAAL: 3,
  ROOD: 4,
  WIT: 5,
  RAAM: 6,
  ZWART: 7,
  HOUT: 8,
  LAMP: 9,
  KOELWIT: 10,
  OLIE: 11,
  BORD: 12,
  SCHERM: 13,
  KAART: 14,
  MAYO: 15,
  KETCHUP: 16,
  DRAAD: 17,
  PAPIER: 18,
  BLIK: 19,
  WARM: 20,
  SCHAAL: 21,
  GRIJS: 22,
};
const { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL,
  [A0, A1, A2, A3] = MEUBELS.achter;
/** het glas in de voorgevel: van en tot in hoogte, waar het begint naast de deur, en geen regel ertussen */
export const PUI = [0.5, 2.5, 0.62, 9];
export const LAMPEN = [
  [1.1, 1.75, -2.7],
  [1.1, 1.75, 2.7],
  [3.3, 2.1, -2.7],
  [3.3, 2.1, 2.1],
  [4.7, 2.6, -0.4],
];
export const BLAD = 0.95, // de toonbank
  WERK = 1.04, // het blad langs de achterwand
  VET = 0.96,
  PANX = 6.12, // het midden van de frituur
  BAKPLEK = [6.14, 0.92, PLEK.bak[1]],
  KASSA = 1.42, // naar rechts
  NEERZET = [3.3, BLAD, -0.35];
/** de drie lichtbakken met de prijzen: van en tot naar rechts */
export const BORDEN = [
  [-2.6, -0.95],
  [-0.85, 0.8],
  [0.9, 2.55],
];
const KAP = [1.86, 1.98];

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
  wand(1, -H, 1, 0, D);
  wand(1, H, -1, 0, D);
  wand(0, D, -1, -H, H);
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * g2, s * (H - 0.08)), Math.max(s * g2, s * (H - 0.08))];
    ruit(g0, g1, a, b);
    for (const z of [a, (a + b) / 2, b]) v.doos(-0.13, 0.03, g0, g1, z - 0.03, z + 0.03, K.GRIJS);
    for (const y of [g0, g1]) v.doos(-0.13, 0.03, y - 0.03, y + 0.03, a, b, K.GRIJS);
    v.doos(-0.1, 0.02, 0, DH, s * DB - 0.03, s * DB + 0.03, K.GRIJS);
    v.doos(-0.09, -0.04, 0.08, DH - 0.03, s * (DB - 0.07) - 0.045, s * (DB - 0.07) + 0.045, K.GRIJS);
  }
  v.doos(-0.1, 0.02, DH - 0.03, DH + 0.03, -DB, DB, K.GRIJS);
  v.doos(-0.09, -0.04, 0.02, 0.36, -DB, DB, K.GRIJS);
  v.doos(-0.09, -0.04, DH - 0.14, DH - 0.03, -DB, DB, K.GRIJS);
  ruit(0.36, DH - 0.14, -DB, DB);
  staaf(v, [0, 0.9, DB - 0.16], [0, 1.4, DB - 0.16], 0.014, K.STAAL);
  zitjes(v);
  toonbank(v);
  achter(v);
  drank(v);
  LAMPEN.slice(0, 4).forEach(([x, y, z]) => {
    staaf(v, [x, y + 0.2, z], [x, Y, z], 0.006, K.ZWART);
    draai(
      v,
      [x, y, z],
      [
        [0.17, 0],
        [0.165, 0.05],
        [0.12, 0.14],
        [0.04, 0.18],
        [0.03, 0.22],
        [0, 0.225],
      ],
      K.ROOD,
      22,
    );
    kussen(v, x - 0.045, x + 0.045, y - 0.01, y + 0.08, z - 0.045, z + 0.045, K.LAMP, 0.9);
  });
  // lichtbak in het plafond boven de werkplek
  v.doos(4.35, 5.05, Y - 0.05, Y, -1.6, 0.8, K.WIT);
  v.doos(4.4, 5.0, Y - 0.056, Y - 0.05, -1.55, 0.75, K.LAMP);
  return v;
}
/** een knijpfles met een punt */
function fles(v, x, y, z, k, m = 1) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.03 * m, 0],
      [0.032 * m, 0.02 * m],
      [0.032 * m, 0.13 * m],
      [0.02 * m, 0.15 * m],
      [0.012 * m, 0.155 * m],
      [0.004 * m, 0.2 * m],
      [0, 0.2 * m],
    ],
    k,
    16,
  );
}
function zitjes(v) {
  for (const [a, b, c, d] of [MEUBELS.tafel1, MEUBELS.tafel2]) {
    const m = (a + b) / 2;
    v.doos(m - 0.27, m + 0.27, 0.72, 0.755, c + 0.02, d - 0.05, K.HOUT);
    v.doos(m - 0.275, m + 0.275, 0.715, 0.75, c + 0.015, d - 0.045, K.GRIJS);
    for (const z of [c + 0.4, d - 0.4]) {
      staaf(v, [m, 0.02, z], [m, 0.72, z], 0.03, K.STAAL);
      v.doos(m - 0.2, m + 0.2, 0, 0.025, z - 0.2, z + 0.2, K.ZWART);
    }
    for (const s of [-1, 1]) {
      const r = s < 0 ? a : b;
      v.doos(Math.min(r, r - s * 0.34), Math.max(r, r - s * 0.34), 0, 0.36, c + 0.02, d - 0.02, K.WIT);
      // zitting en rug van glad rood leer, in drie vakken
      for (let i = 0; i < 3; i++) {
        const z0 = c + 0.02 + ((d - c - 0.04) * i) / 3,
          z1 = c + 0.02 + ((d - c - 0.04) * (i + 1)) / 3;
        kussen(v, Math.min(r, r - s * 0.36), Math.max(r, r - s * 0.36), 0.35, 0.47, z0, z1, K.ROOD, 0.22);
        kussen(v, Math.min(r, r - s * 0.1), Math.max(r, r - s * 0.1), 0.46, 0.98, z0, z1, K.ROOD, 0.22);
      }
    }
    // servetten, zout en saus op tafel
    const z = c < 0 ? c + 0.25 : d - 0.25;
    v.doos(m - 0.05, m + 0.05, 0.755, 0.84, z - 0.03, z + 0.03, K.STAAL);
    v.doos(m - 0.045, m + 0.045, 0.76, 0.87, z - 0.02, z + 0.02, K.PAPIER);
    fles(v, m - 0.11, 0.755, z + 0.03, K.KETCHUP);
    fles(v, m + 0.11, 0.755, z + 0.03, K.MAYO);
  }
}
function toonbank(v) {
  const [a, b, c, d] = MEUBELS.toonbank;
  v.doos(a - 0.04, b + 0.02, BLAD - 0.04, BLAD, c, d + 0.03, K.STAAL);
  v.doos(a + 0.03, b - 0.02, 0.1, BLAD - 0.04, c, d, K.WIT);
  v.doos(a + 0.08, b - 0.06, 0, 0.1, c, d - 0.04, K.ZWART);
  // rode vakken aan de voorkant
  for (let i = 0; i < 7; i++) {
    const w = (d - c) / 7;
    v.doos(a + 0.012, a + 0.03, 0.14, BLAD - 0.08, c + i * w + 0.012, c + (i + 1) * w - 0.012, K.ROOD);
  }
  v.doos(b - 0.02, b - 0.015, 0.5, 0.52, c + 0.1, d - 0.1, K.ZWART);
  // grote sauspompen
  for (const [z, k] of [
    [-1.25, K.MAYO],
    [-1.0, K.KETCHUP],
  ]) {
    draai(
      v,
      [3.2, BLAD, z],
      [
        [0, 0],
        [0.085, 0],
        [0.085, 0.2],
        [0.07, 0.22],
        [0, 0.225],
      ],
      k,
      20,
    );
    staaf(v, [3.2, BLAD + 0.22, z], [3.2, BLAD + 0.33, z], 0.012, K.STAAL);
    staaf(v, [3.2, BLAD + 0.33, z], [3.34, BLAD + 0.31, z], 0.012, K.STAAL);
    kussen(v, 3.16, 3.24, BLAD + 0.33, BLAD + 0.36, z - 0.04, z + 0.04, K.ZWART, 0.8);
  }
  // stapels bakjes, servetten en een pot met prikkers
  for (let i = 0; i < 9; i++) v.doos(3.12, 3.3, BLAD + 0.012 * i, BLAD + 0.012 * i + 0.009, -1.85, -1.62, K.PAPIER);
  for (let i = 0; i < 6; i++) v.doos(3.1, 3.42, BLAD + 0.013 * i, BLAD + 0.013 * i + 0.01, -2.55, -2.1, K.GRIJS);
  v.doos(3.1, 3.22, BLAD, BLAD + 0.12, 0.28, 0.42, K.STAAL);
  v.doos(3.11, 3.21, BLAD + 0.01, BLAD + 0.15, 0.29, 0.41, K.PAPIER);
  // glas voor het eten langs, met een buis erop
  for (const z of [c + 0.05, -1.45]) staaf(v, [a + 0.05, BLAD, z], [a + 0.05, BLAD + 0.36, z], 0.01, K.STAAL);
  staaf(v, [a + 0.05, BLAD + 0.36, c + 0.05], [a + 0.05, BLAD + 0.36, -1.45], 0.01, K.STAAL);
  // kassa zonder merk
  const y = BLAD,
    z = KASSA;
  v.doos(3.12, 3.44, y, y + 0.1, z - 0.19, z + 0.19, K.ZWART);
  v.blok([3.28, y + 0.25, z], [-0.03, 0.12, 0], [0.012, 0.003, 0], [0, 0, 0.19], K.ZWART);
  v.vlak(
    [
      [3.324, y + 0.14, z - 0.17],
      [3.324, y + 0.14, z + 0.17],
      [3.269, y + 0.36, z + 0.17],
      [3.269, y + 0.36, z - 0.17],
    ],
    [0.97, 0.24, 0],
    K.SCHERM,
  );
}
/** een blad met een gat erin: het vak [x0, x1, z0, z1] blijft open, met wanden naar beneden */
function rand(v, x0, x1, z0, z1, [a, b, c, d], y, diep, k) {
  v.doos(x0, a, y - 0.03, y, z0, z1, k);
  v.doos(b, x1, y - 0.03, y, z0, z1, k);
  v.doos(a, b, y - 0.03, y, z0, c, k);
  v.doos(a, b, y - 0.03, y, d, z1, k);
  for (const x of [a, b]) v.doos(x - 0.006, x + 0.006, y - diep, y + 0.012, c, d, k);
  for (const z of [c, d]) v.doos(a, b, y - diep, y + 0.012, z - 0.006, z + 0.006, k);
  v.doos(a, b, y - diep - 0.01, y - diep, c, d, k);
}
function achter(v) {
  const x0 = A0,
    x1 = A1;
  // vrieskist met glazen schuifdeksels
  v.doos(x0, x1, 0.06, 0.88, A2, -2.05, K.WIT);
  v.doos(x0 + 0.04, x1, 0, 0.06, A2, -2.1, K.ZWART);
  v.doos(x0 - 0.01, x1, 0.86, 0.9, A2, -2.04, K.GRIJS);
  for (const [a, b, y] of [
    [A2 + 0.05, -2.8, 0.903],
    [-2.85, -2.1, 0.912],
  ]) {
    v.doos(x0 + 0.05, x1 - 0.08, y, y + 0.006, a, b, K.KOELWIT);
    v.doos(x0 + 0.12, x0 + 0.15, y + 0.006, y + 0.025, (a + b) / 2 - 0.12, (a + b) / 2 + 0.12, K.ZWART);
  }
  // onderkast van de rest
  v.doos(x0 + 0.02, x1, 0.1, 0.8, -2.03, A3, K.STAAL);
  v.doos(x0 + 0.02, x0 + 0.05, 0.8, WERK - 0.03, -2.03, A3, K.STAAL);
  for (const z of [-2.03, A3 - 0.02]) v.doos(x0 + 0.02, x1, 0.8, WERK - 0.03, z, z + 0.02, K.STAAL);
  v.doos(x0 + 0.06, x1, 0, 0.1, -2.03, A3, K.ZWART);
  for (const z of [-0.98, 0.02, 1.15, 2.1])
    v.doos(x0 + 0.014, x0 + 0.02, 0.12, WERK - 0.05, z - 0.004, z + 0.004, K.ZWART);
  for (const z of [-1.5, -0.48, 0.58, 1.62, 2.6])
    staaf(v, [x0 - 0.01, 0.74, z - 0.16], [x0 - 0.01, 0.74, z + 0.16], 0.01, K.STAAL);
  // de frituur: twee bakken met heet vet
  let z0 = -2.03;
  PLEK.pan.forEach(([, z], i) => {
    const z1 = i ? 0.02 : -0.975;
    rand(v, x0, x1, z0, z1, [PANX - 0.25, PANX + 0.25, z - 0.3, z + 0.3], WERK, 0.2, K.STAAL);
    v.vlak(
      [
        [PANX - 0.244, VET, z - 0.294],
        [PANX + 0.244, VET, z - 0.294],
        [PANX + 0.244, VET, z + 0.294],
        [PANX - 0.244, VET, z + 0.294],
      ],
      [0, 1, 0],
      K.OLIE,
    );
    // draaiknop en lampje
    staaf(v, [x0 - 0.02, 0.9, z + 0.3], [x0 + 0.02, 0.9, z + 0.3], 0.024, K.ZWART);
    // beugel waar het mandje aan hangt
    staaf(v, [x1 - 0.12, WERK, z - 0.2], [x1 - 0.12, WERK + 0.24, z - 0.2], 0.009, K.STAAL);
    staaf(v, [x1 - 0.12, WERK, z + 0.2], [x1 - 0.12, WERK + 0.24, z + 0.2], 0.009, K.STAAL);
    staaf(v, [x1 - 0.12, WERK + 0.24, z - 0.2], [x1 - 0.12, WERK + 0.24, z + 0.2], 0.009, K.STAAL);
    z0 = z1;
  });
  // de schepbak met een warme lamp erboven
  rand(v, x0, x1, 0.02, 1.2, [5.9, 6.38, 0.18, 1.04], WERK, 0.14, K.STAAL);
  staaf(v, [6.5, WERK, 0.6], [6.5, 1.64, 0.6], 0.014, K.STAAL);
  staaf(v, [6.5, 1.64, 0.6], [6.14, 1.64, 0.6], 0.014, K.STAAL);
  draai(
    v,
    [6.14, 1.5, 0.6],
    [
      [0.11, 0],
      [0.1, 0.05],
      [0.04, 0.12],
      [0, 0.13],
    ],
    K.STAAL,
    20,
  );
  kussen(v, 6.1, 6.18, 1.495, 1.56, 0.56, 0.64, K.WARM, 0.9);
  // de warme vitrine met drie vakken
  v.doos(x0, x1, WERK - 0.03, WERK, 1.2, A3, K.STAAL);
  const [v0, v1] = [REK[0] - 0.3, REK[2] + 0.3];
  v.doos(5.92, 6.5, WERK, WERK + 0.03, v0, v1, K.STAAL);
  v.doos(5.95, 6.5, 1.46, 1.5, v0, v1, K.STAAL);
  v.doos(6.48, 6.5, WERK, 1.48, v0, v1, K.STAAL);
  v.doos(6.0, 6.04, 1.445, 1.46, v0 + 0.05, v1 - 0.05, K.WARM);
  for (const z of [v0, (REK[0] + REK[1]) / 2, (REK[1] + REK[2]) / 2, v1])
    v.doos(5.95, 6.5, WERK, 1.48, z - 0.006, z + 0.006, K.STAAL);
  for (const z of REK) {
    v.doos(6.02, 6.44, WERK + 0.035, WERK + 0.045, z - 0.24, z + 0.24, K.GRIJS);
    v.vlak(
      [
        [5.915, 1.51, z - 0.23],
        [5.915, 1.51, z + 0.23],
        [5.955, 1.62, z + 0.23],
        [5.955, 1.62, z - 0.23],
      ],
      [-0.94, 0.34, 0],
      K.KAART,
    );
  }
  // afzuigkap met daarboven de prijzen
  v.doos(x0 + 0.1, x1, KAP[0], KAP[1], -2.03, 0.1, K.STAAL);
  for (let i = 0; i < 10; i++)
    v.doos(x0 + 0.2, x1 - 0.1, KAP[0] - 0.012, KAP[0], -1.95 + i * 0.2, -1.8 + i * 0.2, K.GRIJS);
  v.doos(6.1, x1, KAP[1], Y, -H, H, K.ROOD);
  for (const [a, b] of BORDEN) {
    v.doos(6.06, 6.1, 2.06, 2.72, a - 0.03, b + 0.03, K.ZWART);
    v.vlak(
      [
        [6.055, 2.09, a],
        [6.055, 2.09, b],
        [6.055, 2.69, b],
        [6.055, 2.69, a],
      ],
      [-1, 0, 0],
      K.BORD,
    );
  }
}
function drank(v) {
  const [a, b, c, d] = MEUBELS.drank,
    h = 1.95;
  v.doos(a, b, 0, 0.14, c, d, K.ROOD);
  v.doos(a, b, h - 0.16, h, c, d, K.ROOD);
  for (const x of [a, b - 0.04]) v.doos(x, x + 0.04, 0.14, h - 0.16, c, d, K.ZWART);
  v.doos(a, b, 0.14, h - 0.16, c, c + 0.03, K.KOELWIT);
  v.vlak(
    [
      [a, h - 0.161, c],
      [b, h - 0.161, c],
      [b, h - 0.161, d],
      [a, h - 0.161, d],
    ],
    [0, -1, 0],
    K.KOELWIT,
  );
  for (let i = 0; i < 5; i++) {
    const y = 0.15 + i * 0.32;
    if (i) v.doos(a + 0.04, b - 0.04, y - 0.012, y, c + 0.03, d - 0.06, K.STAAL);
    for (let q = 0; q < 7; q++)
      for (const z of [d - 0.13, d - 0.24])
        i > 2
          ? draai(
              v,
              [a + 0.08 + q * 0.081, y, z],
              [
                [0.03, 0],
                [0.03, 0.15],
                [0.012, 0.21],
                [0.012, 0.24],
                [0, 0.24],
              ],
              K.BLIK,
              10,
            )
          : v.rol([a + 0.08 + q * 0.081, y + 0.062, z], 1, 0.031, 0.06, K.BLIK, 10);
  }
  staaf(v, [b - 0.02, 0.85, d + 0.03], [b - 0.02, 1.25, d + 0.03], 0.012, K.STAAL);
}

/** een frietje, een kroket, een frikandel of een kaassoufflé: het midden op nul, de lange kant langs y */
export function hap(soort) {
  const v = new Vorm();
  if (soort === 0) v.blok([0, 0, 0], [0.0052, 0, 0], [0.0008, 0.036, 0.0008], [0, 0, 0.0052], 0);
  else if (soort === 3) {
    kussen(v, -0.012, 0.012, -0.055, 0.055, -0.036, 0.036, 0, 0.45);
  } else {
    const [r, h] = soort === 1 ? [0.019, 0.052] : [0.0135, 0.095],
      p = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10 - 0.5) * Math.PI;
      p.push([Math.max(0, r * Math.cos(a) ** 0.5), i > 0 && i < 10 ? Math.sin(a) * (h - 0.004) : Math.sin(a) * h]);
    }
    draai(v, [0, 0, 0], p, 0, 12);
  }
  return v;
}
/** het mandje van draad, de bodem op nul en de steel naar je toe */
export function mand() {
  const v = new Vorm(),
    [x, z, h] = [0.2, 0.17, 0.13];
  v.doos(-x, x, 0, 0.002, -z, z, K.DRAAD);
  for (const s of [-1, 1]) {
    v.doos(s * x - 0.001, s * x + 0.001, 0, h, -z, z, K.DRAAD);
    v.doos(-x, x, 0, h, s * z - 0.001, s * z + 0.001, K.DRAAD);
    staaf(v, [-x, h, s * z], [x, h, s * z], 0.004, K.STAAL);
    staaf(v, [s * x, h, -z], [s * x, h, z], 0.004, K.STAAL);
    staaf(v, [-x, h, s * 0.05], [-x - 0.2, h + 0.07, s * 0.018], 0.004, K.STAAL);
  }
  staaf(v, [-x - 0.16, h + 0.06, 0], [-x - 0.34, h + 0.11, 0], 0.014, K.ZWART);
  return v;
}
/** open schaal waar het eten in ligt dat uit de vriezer komt */
export function schaal() {
  const v = new Vorm();
  v.doos(-0.13, 0.13, 0, 0.006, -0.19, 0.19, K.SCHAAL);
  for (const s of [-1, 1]) {
    v.blok([s * 0.137, 0.04, 0], [0.003, 0, 0], [s * 0.008, 0.04, 0], [0, 0, 0.2], K.SCHAAL);
    v.blok([0, 0.04, s * 0.197], [0.14, 0, 0], [0, 0.04, s * 0.008], [0, 0, 0.003], K.SCHAAL);
  }
  return v;
}
/** dienblad, de onderkant op nul */
export function dienblad() {
  const v = new Vorm();
  v.doos(-0.15, 0.15, 0, 0.006, -0.21, 0.21, K.GRIJS);
  for (const s of [-1, 1]) {
    v.blok([s * 0.155, 0.012, 0], [0.004, 0, 0], [s * 0.006, 0.012, 0], [0, 0, 0.214], K.GRIJS);
    v.blok([0, 0.012, s * 0.215], [0.158, 0, 0], [0, 0.012, s * 0.006], [0, 0, 0.004], K.GRIJS);
  }
  v.doos(-0.13, 0.13, 0.006, 0.008, -0.19, 0.19, K.PAPIER);
  return v;
}
/** kartonnen bakje voor een portie friet */
export function bakje() {
  const v = new Vorm();
  v.doos(-0.045, 0.045, 0, 0.003, -0.06, 0.06, K.PAPIER);
  for (const s of [-1, 1]) {
    v.blok([s * 0.055, 0.024, 0], [0.0015, 0, 0], [s * 0.01, 0.024, 0], [0, 0, 0.07], K.PAPIER);
    v.blok([0, 0.024, s * 0.07], [0.062, 0, 0], [0, 0.024, s * 0.01], [0, 0, 0.0015], K.PAPIER);
  }
  return v;
}
/** een klodder saus; 0 = mayonaise, 1 = ketchup */
export function klodder(soort) {
  const v = new Vorm(),
    k = soort ? K.KETCHUP : K.MAYO;
  kussen(v, -0.032, 0.03, -0.012, 0.02, -0.035, 0.03, k, 0.85);
  kussen(v, -0.018, 0.02, 0.008, 0.032, -0.016, 0.02, k, 0.85);
  return v;
}
/** het glas van de vitrine, de koelkast en voor het eten langs */
export function glas() {
  const v = new Vorm(),
    vl = (q, n) => v.vlak(q, n, 0),
    [v0, v1] = [REK[0] - 0.3, REK[2] + 0.3],
    [a, b, , d] = MEUBELS.drank,
    [t, , c] = MEUBELS.toonbank;
  vl(
    [
      [5.93, WERK + 0.2, v0],
      [5.93, WERK + 0.2, v1],
      [5.95, 1.46, v1],
      [5.95, 1.46, v0],
    ],
    [-1, 0, 0],
  );
  vl(
    [
      [a + 0.04, 0.14, d - 0.01],
      [b - 0.04, 0.14, d - 0.01],
      [b - 0.04, 1.79, d - 0.01],
      [a + 0.04, 1.79, d - 0.01],
    ],
    [0, 0, 1],
  );
  vl(
    [
      [t + 0.05, BLAD, c + 0.05],
      [t + 0.05, BLAD, -1.45],
      [t + 0.05, BLAD + 0.36, -1.45],
      [t + 0.05, BLAD + 0.36, c + 0.05],
    ],
    [-1, 0, 0],
  );
  return v;
}
