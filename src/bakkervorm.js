// De bakkerij als vormen: winkel met planken, toonbank en vitrine, en daarachter de oven, de kneder en de werkbank. Alles is bedacht.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts.
import { Vorm } from './vorm.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { MEUBELS, VAK, WAND, ZAAL } from './bakker.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  EIKEN: 3,
  GROEN: 4,
  WIT: 5,
  RAAM: 6,
  STAAL: 7,
  ZWART: 8,
  LAMP: 9,
  MEEL: 10,
  ZAK: 11,
  RIET: 12,
  GLOED: 13,
  BORD: 14,
  KAART: 15,
  DEEG: 16,
  ROOM: 17,
  GLAZUUR: 18,
  TAART: 19,
  FRUIT: 20,
  TASPAPIER: 21,
  SCHERM: 22,
  MESSING: 23,
  STEENOVEN: 24,
  PLAAT: 25,
  CHOCO: 26,
  KNOPLICHT: 27,
};
const { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL;
/** het glas in de voorgevel: van en tot in hoogte, en waar het begint naast de deur */
export const PUI = [0.5, 2.12, 0.6];
/** het raam van de bakkerij in de rechtermuur: van en tot in de diepte, onder en boven */
export const ZIJRAAM = [5.95, 7.65, 1.25, 2.3];
export const LAMPEN = [
  [2.6, 2.02, -1.75],
  [2.6, 2.02, -0.45],
  [2.6, 2.02, 0.85],
];
export const BUIZEN = [
  [6.3, 2.72, 0],
  [8.1, 2.72, 0.6],
];
/** hoogte van de planken waar het brood ligt dat je verkoopt */
export const PLANKEN = [0.8, 1.1, 1.4];
const BLAD = 0.98; // toonbank
export const BANKHOOG = 0.9;
/** de vloer van de drie ovens; jouw plaat gaat in de bovenste, op ooghoogte */
export const OVENS = [0.42, 0.92, 1.42],
  JOUW = OVENS[2];
export const KOM = [5.12, 0.62, -2.0]; // de kneedkom

export const vloer = (v, a, b, c, d, y, n, k) => {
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
};
/** muur dwars op x of z, met gaten [van, tot, onder, boven] */
export function muur(v, as, plek, kant, van, tot, gaten, k = K.MUUR, hoog = Y) {
  const p = (s, y) => (as ? [s, y, plek] : [plek, y, s]),
    n = as ? [0, 0, kant] : [kant, 0, 0],
    ss = [...new Set([van, tot, ...gaten.flatMap((g) => g.slice(0, 2))])].sort((a, b) => a - b),
    ys = [...new Set([0, hoog, ...gaten.flatMap((g) => g.slice(2))])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < ss.length; i++)
    for (let j = 0; j + 1 < ys.length; j++) {
      const s = (ss[i] + ss[i + 1]) / 2,
        y = (ys[j] + ys[j + 1]) / 2;
      if (gaten.some(([a, b, c, d]) => s > a && s < b && y > c && y < d)) continue;
      v.vlak([p(ss[i], ys[j]), p(ss[i + 1], ys[j]), p(ss[i + 1], ys[j + 1]), p(ss[i], ys[j + 1])], n, k);
    }
}
/** een rieten mand, open van boven */
function mand(v, x, y, z, hx, hz, h) {
  const d = 0.018;
  v.doos(x - hx, x + hx, y, y + 0.02, z - hz, z + hz, K.RIET);
  for (const s of [-1, 1]) {
    v.blok([x + s * hx * 1.06, y + h / 2, z], [d, 0, 0], [s * 0.02, h / 2, 0], [0, 0, hz * 1.08], K.RIET);
    v.blok([x, y + h / 2, z + s * hz * 1.06], [hx * 1.08, 0, 0], [0, h / 2, s * 0.02], [0, 0, d], K.RIET);
    staaf(v, [x + s * hx * 1.12, y + h, z - hz * 1.1], [x + s * hx * 1.12, y + h, z + hz * 1.1], 0.017, K.RIET);
    staaf(v, [x - hx * 1.1, y + h, z + s * hz * 1.12], [x + hx * 1.1, y + h, z + s * hz * 1.12], 0.017, K.RIET);
  }
}

export function zaal() {
  const v = new Vorm(),
    { l: W, dik, gat, hoog: GH } = WAND;
  vloer(v, 0, D, -H, H, 0, 1, K.VLOER);
  vloer(v, -0.6, 0, -DB, DB, 0, 1, K.VLOER);
  vloer(v, 0, D, -H, H, Y, -1, K.PLAFOND);
  const [g0, g1, g2] = PUI;
  muur(v, 0, 0, 1, -H, H, [
    [-DB, DB, 0, DH],
    [-H + 0.08, -g2, g0, g1],
    [g2, H - 0.08, g0, g1],
  ]);
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * g2, s * (H - 0.08)), Math.max(s * g2, s * (H - 0.08))];
    v.vlak(
      [
        [-0.14, g0, a],
        [-0.14, g0, b],
        [-0.14, g1, b],
        [-0.14, g1, a],
      ],
      [1, 0, 0],
      K.RAAM,
    );
    for (const z of [a, b]) v.doos(-0.14, 0.03, g0, g1, z - 0.035, z + 0.035, K.WIT);
    for (const y of [g0, g1]) v.doos(-0.14, 0.03, y - 0.035, y + 0.035, a, b, K.WIT);
    // de deur, met een ruit
    v.doos(-0.1, 0.02, 0, DH, s * DB - 0.03, s * DB + 0.03, K.WIT);
    v.doos(-0.09, -0.04, 0.08, DH - 0.03, s * (DB - 0.07) - 0.045, s * (DB - 0.07) + 0.045, K.WIT);
  }
  v.doos(-0.1, 0.02, DH - 0.03, DH + 0.03, -DB, DB, K.WIT);
  v.doos(-0.09, -0.04, 0.02, 0.42, -DB, DB, K.WIT);
  v.doos(-0.09, -0.04, DH - 0.14, DH - 0.03, -DB, DB, K.WIT);
  v.vlak(
    [
      [-0.07, 0.42, -DB],
      [-0.07, 0.42, DB],
      [-0.07, DH - 0.14, DB],
      [-0.07, DH - 0.14, -DB],
    ],
    [1, 0, 0],
    K.RAAM,
  );
  staaf(v, [0, 0.95, DB - 0.16], [0, 1.35, DB - 0.16], 0.014, K.MESSING);
  // het belletje boven de deur
  staaf(v, [0.02, 2.4, 0.2], [0.16, 2.4, 0.2], 0.008, K.MESSING);
  draai(
    v,
    [0.16, 2.3, 0.2],
    [
      [0.045, 0],
      [0.036, 0.03],
      [0.028, 0.07],
      [0.012, 0.09],
      [0, 0.092],
    ],
    K.MESSING,
    14,
  );
  muur(v, 1, -H, 1, 0, D, []);
  muur(v, 1, H, -1, 0, D, [ZIJRAAM]);
  muur(v, 0, D, -1, -H, H, []);
  const door = [[gat[0], gat[1], 0, GH]];
  muur(v, 0, W, -1, -H, H, door);
  muur(v, 0, W + dik, 1, -H, H, door);
  for (const s of [0, 1])
    v.doos(
      W - 0.02,
      W + dik + 0.02,
      0,
      GH + 0.05,
      gat[s] - 0.03 * (s ? -1 : 1) - 0.03,
      gat[s] - 0.03 * (s ? -1 : 1) + 0.03,
      K.WIT,
    );
  v.doos(W - 0.02, W + dik + 0.02, GH, GH + 0.07, gat[0] - 0.03, gat[1] + 0.03, K.WIT);
  {
    const [a, b, c, d] = ZIJRAAM,
      z = H + 0.12;
    v.vlak(
      [
        [a, c, z],
        [b, c, z],
        [b, d, z],
        [a, d, z],
      ],
      [0, 0, -1],
      K.RAAM,
    );
    for (const x of [a, (a + b) / 2, b]) v.doos(x - 0.03, x + 0.03, c, d, H - 0.02, z, K.WIT);
    for (const y of [c, d]) v.doos(a, b, y - 0.03, y + 0.03, H - 0.05, z, K.WIT);
  }
  winkel(v);
  bakkerij(v);
  return v;
}

function winkel(v) {
  // etalage: een houten blad met manden
  for (const m of [MEUBELS.etalage1, MEUBELS.etalage2]) {
    const [, b, c, d] = m;
    v.doos(0, b, 0.46, 0.5, c, d, K.EIKEN);
    v.doos(b - 0.03, b, 0, 0.46, c, d, K.GROEN);
    v.doos(0, b, 0, 0.46, Math.abs(c) < 1 ? c : d - 0.03, Math.abs(c) < 1 ? c + 0.03 : d, K.GROEN);
    for (const i of [0, 1, 2]) mand(v, 0.25, 0.5, c + ((d - c) * (i + 0.5)) / 3, 0.17, 0.24, 0.12);
  }
  // toonbank met panelen, en een vitrine op het linkerdeel
  const [a, b, c, d] = MEUBELS.toonbank;
  v.doos(a + 0.04, b - 0.04, 0.08, BLAD - 0.04, c, d - 0.02, K.GROEN);
  v.doos(a + 0.08, b - 0.08, 0, 0.08, c, d - 0.06, K.ZWART);
  v.doos(a - 0.02, b + 0.02, BLAD - 0.04, BLAD, c, d, K.EIKEN);
  for (let i = 0; i < 5; i++) {
    const z0 = c + ((d - c) * i) / 5 + 0.05,
      z1 = c + ((d - c) * (i + 1)) / 5 - 0.05;
    for (const [y0, y1, e0, e1] of [
      [0.16, 0.2, z0, z1],
      [0.84, 0.88, z0, z1],
      [0.16, 0.88, z0, z0 + 0.04],
      [0.16, 0.88, z1 - 0.04, z1],
    ])
      v.doos(a + 0.022, a + 0.045, y0, y1, e0, e1, K.GROEN);
  }
  const [vz0, vz1] = VITRINE;
  for (const z of [vz0, vz1])
    for (const x of [a + 0.03, b - 0.12]) staaf(v, [x, BLAD, z], [x, BLAD + 0.42, z], 0.009, K.MESSING);
  for (const x of [a + 0.03, b - 0.12]) staaf(v, [x, BLAD + 0.42, vz0], [x, BLAD + 0.42, vz1], 0.009, K.MESSING);
  v.doos(a + 0.05, b - 0.14, BLAD + 0.205, BLAD + 0.215, vz0 + 0.02, vz1 - 0.02, K.WIT);
  gebak(v, a, vz0, vz1);
  // kassa zonder merk, een weegschaal en een stapel zakken
  const kz = 0.95;
  v.doos(2.5, 2.84, BLAD, BLAD + 0.1, kz - 0.19, kz + 0.19, K.ZWART);
  v.blok([2.66, BLAD + 0.25, kz], [-0.03, 0.12, 0], [0.012, 0.003, 0], [0, 0, 0.17], K.ZWART);
  v.vlak(
    [
      [2.704, BLAD + 0.14, kz - 0.15],
      [2.704, BLAD + 0.14, kz + 0.15],
      [2.649, BLAD + 0.36, kz + 0.15],
      [2.649, BLAD + 0.36, kz - 0.15],
    ],
    [0.97, 0.24, 0],
    K.SCHERM,
  );
  for (let i = 0; i < 6; i++)
    v.doos(2.62, 2.84, BLAD + i * 0.006, BLAD + i * 0.006 + 0.004, 0.42 + i * 0.002, 0.6 + i * 0.002, K.TASPAPIER);
  // broodplanken achter de toonbank
  const [p0, p1, q0, q1] = MEUBELS.planken;
  for (const z of [q0 + 0.02, (VAK[0] + VAK[1]) / 2, (VAK[1] + VAK[2]) / 2, q1 - 0.02])
    v.doos(p0, p1, 0, 1.72, z - 0.02, z + 0.02, K.EIKEN);
  v.doos(p1 - 0.02, p1, 0, 1.72, q0, q1, K.EIKEN);
  v.doos(p0 - 0.03, p1, 1.72, 1.77, q0, q1 + 0.02, K.EIKEN);
  for (const y of PLANKEN) {
    v.blok(
      [(p0 + p1) / 2, y - 0.012, (q0 + q1) / 2],
      [(p1 - p0) / 2, 0.012, 0],
      [0, 0.011, 0],
      [0, 0, (q1 - q0) / 2],
      K.EIKEN,
    );
    v.doos(p0 - 0.012, p0, y - 0.03, y + 0.022, q0, q1, K.EIKEN);
  }
  v.doos(p0 + 0.02, p1, 0, 0.42, q0, q1, K.GROEN);
  v.doos(p0 - 0.01, p1, 0.42, 0.45, q0, q1, K.EIKEN);
  for (const z of VAK) {
    // prijskaartje, en een la met een knop
    v.vlak(
      [
        [p0 - 0.016, 1.78, z - 0.2],
        [p0 - 0.016, 1.78, z + 0.2],
        [p0 + 0.03, 2, z + 0.2],
        [p0 + 0.03, 2, z - 0.2],
      ],
      [-0.98, 0.2, 0],
      K.KAART,
    );
    v.doos(p0, p0 + 0.022, 0.08, 0.36, z - 0.48, z + 0.48, K.GROEN);
    kussen(v, p0 - 0.025, p0 + 0.005, 0.2, 0.24, z - 0.02, z + 0.02, K.MESSING);
  }
  // krijtbord aan de linkermuur
  v.doos(1.0, 2.1, 1.3, 2.2, -H, -H + 0.03, K.EIKEN);
  v.vlak(
    [
      [1.05, 1.35, -H + 0.034],
      [2.05, 1.35, -H + 0.034],
      [2.05, 2.15, -H + 0.034],
      [1.05, 2.15, -H + 0.034],
    ],
    [0, 0, 1],
    K.BORD,
  );
  for (const [x, y, z] of LAMPEN) {
    staaf(v, [x, y + 0.2, z], [x, Y, z], 0.006, K.ZWART);
    draai(
      v,
      [x, y, z],
      [
        [0.19, 0],
        [0.185, 0.02],
        [0.13, 0.09],
        [0.05, 0.15],
        [0.035, 0.22],
        [0, 0.225],
      ],
      K.GROEN,
      22,
    );
    kussen(v, x - 0.045, x + 0.045, y - 0.01, y + 0.08, z - 0.045, z + 0.045, K.LAMP, 0.9);
  }
}
/** het glazen deel op de toonbank, van en tot naar rechts */
export const VITRINE = [-2.44, -0.1];
function gebak(v, a, z0, z1) {
  const x = a + 0.24;
  for (let laag = 0; laag < 2; laag++) {
    const y = BLAD + (laag ? 0.216 : 0.002);
    for (let i = 0; i < 6; i++) {
      const z = z0 + ((z1 - z0) * (i + 0.5)) / 6,
        soort = (i * 2 + laag * 3) % 5;
      if (soort === 0) {
        // slagroomtaart met aardbeien
        draai(
          v,
          [x, y, z],
          [
            [0.13, 0],
            [0.13, 0.075],
            [0.12, 0.085],
            [0, 0.085],
          ],
          K.ROOM,
          22,
        );
        for (let q = 0; q < 9; q++) {
          const h = (q / 9) * 2 * Math.PI;
          kussen(
            v,
            x + 0.095 * Math.cos(h) - 0.017,
            x + 0.095 * Math.cos(h) + 0.017,
            y + 0.08,
            y + 0.118,
            z + 0.095 * Math.sin(h) - 0.017,
            z + 0.095 * Math.sin(h) + 0.017,
            K.FRUIT,
            0.9,
          );
        }
      } else if (soort === 1) {
        // tompoucen
        for (let q = 0; q < 6; q++) {
          const [tx, tz] = [x - 0.09 + (q % 2) * 0.18, z + ((q >> 1) - 1) * 0.095];
          v.doos(tx - 0.065, tx + 0.065, y, y + 0.012, tz - 0.034, tz + 0.034, K.TAART);
          v.doos(tx - 0.062, tx + 0.062, y + 0.012, y + 0.047, tz - 0.032, tz + 0.032, K.ROOM);
          v.doos(tx - 0.065, tx + 0.065, y + 0.047, y + 0.062, tz - 0.034, tz + 0.034, K.GLAZUUR);
        }
      } else if (soort === 2) {
        // appeltaart, met een rand
        draai(
          v,
          [x, y, z],
          [
            [0.12, 0],
            [0.135, 0.06],
            [0.125, 0.068],
            [0.115, 0.055],
            [0, 0.06],
          ],
          K.TAART,
          22,
        );
        for (let q = -2; q <= 2; q++) {
          const b = Math.sqrt(0.118 ** 2 - (q * 0.042) ** 2);
          v.doos(x - b, x + b, y + 0.058, y + 0.068, z + q * 0.042 - 0.008, z + q * 0.042 + 0.008, K.TAART);
          v.doos(x + q * 0.042 - 0.008, x + q * 0.042 + 0.008, y + 0.06, y + 0.072, z - b, z + b, K.TAART);
        }
      } else if (soort === 3) {
        // chocoladebollen
        for (let q = 0; q < 6; q++) {
          const [tx, tz] = [x - 0.08 + (q % 2) * 0.16, z + ((q >> 1) - 1) * 0.105];
          kussen(v, tx - 0.05, tx + 0.05, y - 0.01, y + 0.08, tz - 0.05, tz + 0.05, K.CHOCO, 0.9);
          kussen(v, tx - 0.016, tx + 0.016, y + 0.068, y + 0.094, tz - 0.016, tz + 0.016, K.ROOM, 0.9);
        }
      } else {
        // gevulde koeken met een amandel
        for (let q = 0; q < 6; q++) {
          const [tx, tz] = [x - 0.085 + (q % 2) * 0.17, z + ((q >> 1) - 1) * 0.115];
          draai(
            v,
            [tx, y, tz],
            [
              [0.05, 0],
              [0.056, 0.012],
              [0.045, 0.026],
              [0, 0.03],
            ],
            K.TAART,
            16,
          );
          kussen(v, tx - 0.014, tx + 0.014, y + 0.024, y + 0.036, tz - 0.008, tz + 0.008, K.ROOM, 0.9);
        }
      }
    }
  }
}

function bakkerij(v) {
  // de oven: drie lagen boven elkaar, met een kap erop
  const [a, b, c, d] = MEUBELS.oven,
    z0 = c + 0.12,
    z1 = d - 0.42;
  v.doos(a + 0.03, b, 0, 0.12, c + 0.03, d - 0.03, K.ZWART);
  v.doos(a, b, 1.86, 2.02, c, d, K.STAAL);
  v.doos(a - 0.16, b, 2.02, 2.1, c - 0.04, d + 0.04, K.STAAL);
  v.blok([(a + b) / 2 + 0.1, 2.32, (c + d) / 2], [0.36, 0, 0], [0, 0.24, 0], [0, 0, 0.5], K.STAAL);
  v.doos(a, b, 0.12, 1.86, c, z0, K.STAAL);
  v.doos(a, b, 0.12, 1.86, z1, d, K.STAAL);
  v.doos(b - 0.05, b, 0.12, 1.86, z0, z1, K.STEENOVEN);
  let y = 0.12;
  for (const o of OVENS) {
    v.doos(a, b, y, o - 0.02, z0, z1, K.STAAL);
    v.doos(a + 0.01, b, o - 0.02, o, z0, z1, K.STEENOVEN);
    y = o + 0.3;
    v.vlak(
      [
        [a + 0.01, y, z0],
        [b, y, z0],
        [b, y, z1],
        [a + 0.01, y, z1],
      ],
      [0, -1, 0],
      K.STEENOVEN,
    );
    // een gloeiend element achterin, en de greep van de klep
    staaf(v, [b - 0.09, y - 0.03, z0 + 0.05], [b - 0.09, y - 0.03, z1 - 0.05], 0.014, K.GLOED);
    staaf(v, [a - 0.06, y + 0.045, z0 + 0.15], [a - 0.06, y + 0.045, z1 - 0.15], 0.016, K.ZWART);
    for (const z of [z0 + 0.18, z1 - 0.18]) staaf(v, [a - 0.06, y + 0.045, z], [a, y + 0.045, z], 0.01, K.ZWART);
    // knoppen aan de zijkant
    for (const i of [0, 1])
      staaf(v, [a - 0.03, o + 0.08 + i * 0.13, z1 + 0.2], [a, o + 0.08 + i * 0.13, z1 + 0.2], 0.026, K.ZWART);
  }
  v.doos(a, b, y, 1.86, z0, z1, K.STAAL);
  v.vlak(
    [
      [a - 0.004, JOUW + 0.24, z1 + 0.1],
      [a - 0.004, JOUW + 0.24, z1 + 0.32],
      [a - 0.004, JOUW + 0.36, z1 + 0.32],
      [a - 0.004, JOUW + 0.36, z1 + 0.1],
    ],
    [-1, 0, 0],
    K.KNOPLICHT,
  );
  // de kneder: een kom met een arm erboven
  const [kx, ky, kz] = KOM;
  v.doos(4.76, 5.5, 0, 0.16, -2.36, -1.64, K.GROEN);
  v.doos(4.78, 4.98, 0.16, 1.32, -2.42, -2.2, K.GROEN);
  kussen(v, 4.76, 5.36, 1.18, 1.46, -2.46, -1.86, K.GROEN, 0.45);
  draai(
    v,
    [kx, 0.16, kz],
    [
      [0.1, 0],
      [0.12, 0.05],
      [0.24, 0.14],
      [0.31, 0.3],
      [0.325, 0.46],
      [0.34, 0.47],
      [0.325, 0.48],
      [0.3, 0.3],
      [0.22, 0.16],
      [0, 0.12],
    ],
    K.STAAL,
    30,
  );
  // meelzakken op een pallet
  for (const x of [5.95, 6.45, 6.93]) v.doos(x, x + 0.06, 0, 0.1, -2.48, -2.02, K.EIKEN);
  for (let i = 0; i < 5; i++) v.doos(5.9, 7.0, 0.1, 0.125, -2.48 + i * 0.1, -2.41 + i * 0.1, K.EIKEN);
  for (const [x, h, s] of [
    [6.18, 0, 0.27],
    [6.72, 0, 0.26],
    [6.42, 1, 0.27],
  ])
    kussen(v, x - s, x + s, 0.125 + h * 0.2, 0.345 + h * 0.2, -2.47, -2.03, K.ZAK, 0.45);
  // de werkbank: dik houten blad op stalen poten, met een plank eronder
  const [e, f, g, h] = MEUBELS.bank;
  v.doos(e, f, BANKHOOG - 0.07, BANKHOOG, g, h - 0.01, K.EIKEN);
  v.doos(e + 0.04, f - 0.04, 0.28, 0.31, g + 0.05, h - 0.04, K.STAAL);
  for (const x of [e + 0.05, f - 0.05])
    for (const z of [g + 0.05, h - 0.06]) staaf(v, [x, 0, z], [x, BANKHOOG - 0.07, z], 0.024, K.STAAL);
  // bestoven met meel
  vloer(v, 6.15, 7.5, g + 0.04, h - 0.08, BANKHOOG + 0.001, 1, K.MEEL);
  // deegroller, schaal met meel, en bakblikken eronder
  staaf(v, [7.62, BANKHOOG + 0.035, g + 0.16], [7.7, BANKHOOG + 0.035, h - 0.2], 0.034, K.EIKEN);
  for (const [x, z] of [
    [7.61, g + 0.1],
    [7.71, h - 0.14],
  ])
    kussen(v, x - 0.02, x + 0.02, BANKHOOG + 0.015, BANKHOOG + 0.055, z - 0.06, z + 0.06, K.EIKEN, 0.8);
  draai(
    v,
    [5.85, BANKHOOG, 2.2],
    [
      [0.07, 0],
      [0.13, 0.06],
      [0.155, 0.12],
      [0.145, 0.12],
      [0.12, 0.09],
    ],
    K.STAAL,
    24,
  );
  draai(
    v,
    [5.85, BANKHOOG + 0.07, 2.2],
    [
      [0.13, 0],
      [0.09, 0.035],
      [0, 0.05],
    ],
    K.ZAK,
    18,
  );
  for (let i = 0; i < 4; i++)
    for (let q = 0; q < 3 - (i > 1); q++)
      v.doos(5.75 + i * 0.55, 6.1 + i * 0.55, 0.31 + q * 0.09, 0.395 + q * 0.09, 1.95, 2.3, K.PLAAT);
  // het rek op wielen, met platen
  const [r0, r1, s0, s1] = MEUBELS.rek;
  for (const x of [r0 + 0.03, r1 - 0.03])
    for (const z of [s0 + 0.02, s1 - 0.02]) {
      staaf(v, [x, 0.12, z], [x, 1.8, z], 0.014, K.STAAL);
      kussen(v, x - 0.045, x + 0.045, 0, 0.09, z - 0.018, z + 0.018, K.ZWART, 0.7);
    }
  for (const y of [0.14, 1.79])
    for (const z of [s0 + 0.02, s1 - 0.02]) staaf(v, [r0 + 0.03, y, z], [r1 - 0.03, y, z], 0.014, K.STAAL);
  for (const y of REKHOOG) v.doos(r0 + 0.02, r1 - 0.02, y - 0.012, y, s0 + 0.03, s1 - 0.03, K.PLAAT);
  // spoelbak met kraan
  const [m, o, p, q] = MEUBELS.spoelbak;
  v.doos(m, o, 0.84, 0.88, p, q, K.STAAL);
  v.doos(m + 0.03, o, 0.1, 0.84, p + 0.03, q, K.WIT);
  v.doos(m + 0.12, o - 0.12, 0.878, 0.883, p + 0.15, q - 0.35, K.ZWART);
  staaf(v, [o - 0.07, 0.88, 1.9], [o - 0.07, 1.2, 1.9], 0.013, K.STAAL);
  staaf(v, [o - 0.07, 1.2, 1.9], [o - 0.3, 1.16, 1.9], 0.013, K.STAAL);
  // een plank met potten boven de meelzakken, en schorten aan haken
  v.doos(5.8, 7.3, 1.5, 1.53, -H, -H + 0.26, K.EIKEN);
  for (let i = 0; i < 7; i++)
    draai(
      v,
      [5.92 + i * 0.2, 1.53, -H + 0.13],
      [
        [0.07, 0],
        [0.075, 0.02],
        [0.075, 0.15],
        [0.055, 0.17],
        [0.06, 0.2],
        [0, 0.205],
      ],
      i % 3 ? K.WIT : K.GROEN,
      16,
    );
  for (const [x, y, z] of BUIZEN) {
    v.doos(x - 0.6, x + 0.6, y, y + 0.06, z - 0.07, z + 0.07, K.WIT);
    v.doos(x - 0.58, x + 0.58, y - 0.012, y, z - 0.045, z + 0.045, K.LAMP);
  }
}
export const REKHOOG = [0.45, 0.8, 1.15, 1.5];

/** een brood, bolletje of croissant om te herhalen; de korst en de insneden tekent de shader */
export function gebakken(soort) {
  const v = new Vorm();
  if (soort === 2) {
    // halve maan van zeven rollen deeg
    const N = 42,
      M = 10,
      pt = (i, q) => {
        const t = i / N,
          h = (t - 0.5) * 3.3,
          rol = Math.abs(Math.sin(t * 7 * Math.PI)) ** 0.7,
          r = (0.008 + 0.034 * Math.sin(Math.PI * t) ** 0.75) * (0.82 + 0.2 * rol),
          a = (q / M) * 2 * Math.PI,
          R = 0.062 + Math.cos(a) * r;
        return [Math.cos(h) * R - 0.03, Math.max(0, 0.026 + Math.sin(a) * r * 0.95), Math.sin(h) * R];
      };
    huid(v, N, M, pt, false);
    return v;
  }
  const [a, h, b] = soort ? [0.047, 0.062, 0.047] : [0.105, 0.115, 0.062],
    e = soort ? 1 : 0.72;
  huid(
    v,
    10,
    18,
    (i, q) => {
      const t = (i / 10) * Math.PI,
        w = (q / 18) * 2 * Math.PI,
        m = (x) => Math.sign(x) * Math.abs(x) ** e,
        y = -Math.cos(t);
      return [
        a * Math.sin(t) ** 0.8 * m(Math.cos(w)),
        y < 0 ? h * 0.3 * (1 + y) : h * (0.3 + 0.7 * y),
        b * Math.sin(t) ** 0.8 * m(Math.sin(w)),
      ];
    },
    true,
  );
  return v;
}
/** vel over een rooster van punten, met de normaal uit de buren */
function huid(v, N, M, pt, dicht) {
  const af = (p, q) => p.map((x, i) => x - q[i]),
    eerste = v.K.length;
  for (let i = 0; i <= N; i++)
    for (let q = 0; q <= M; q++) {
      const p = pt(i, q),
        u = af(pt(Math.min(N, i + 1), q), pt(Math.max(0, i - 1), q)),
        w = af(pt(i, q + 1), pt(i, q - 1)),
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
        l = Math.hypot(...n),
        k = l < 1e-9 ? (dicht ? [0, i ? 1 : -1, 0] : [0, 1, 0]) : n.map((x) => x / l);
      v.punt(p, k, 0);
    }
  for (let i = 0; i < N; i++)
    for (let q = 0; q < M; q++) {
      const c = eerste + i * (M + 1) + q;
      v.I.push(c, c + 1, c + M + 2, c, c + M + 2, c + M + 1);
    }
}
/** een bakplaat, het midden op nul */
export function bakplaat() {
  const v = new Vorm();
  v.doos(-0.2, 0.2, 0, 0.008, -0.29, 0.29, K.PLAAT);
  for (const s of [-1, 1]) {
    v.doos(s * 0.2 - 0.005, s * 0.2 + 0.005, 0, 0.022, -0.29, 0.29, K.PLAAT);
    v.doos(-0.2, 0.2, 0, 0.022, s * 0.29 - 0.005, s * 0.29 + 0.005, K.PLAAT);
  }
  return v;
}
/** een homp deeg van een meter breed, om te schalen */
export function deeg() {
  const v = new Vorm();
  kussen(v, -0.5, 0.5, -0.32, 0.32, -0.5, 0.5, K.DEEG, 0.85);
  return v;
}
/** de haak in de kneder, met de as op nul */
export function haak() {
  const v = new Vorm();
  staaf(v, [0, 0.62, 0], [0, 0.34, 0], 0.028, K.STAAL);
  let p = [0, 0.34, 0];
  for (let i = 1; i <= 9; i++) {
    const h = i * 0.5,
      q = [Math.sin(h) * 0.13 * (i / 9) ** 0.5, 0.34 - i * 0.03, Math.cos(h) * 0.13 * (i / 9) ** 0.5];
    staaf(v, p, q, 0.02, K.STAAL);
    p = q;
  }
  return v;
}
/** papieren tas, de onderkant op nul */
export function tas() {
  const v = new Vorm();
  for (const s of [-1, 1]) {
    v.blok([s * 0.07, 0.13, 0], [0.002, 0, 0], [s * 0.004, 0.13, 0], [0, 0, 0.12], K.TASPAPIER);
    v.blok([0, 0.13, s * 0.12], [0.072, 0, 0], [0, 0.13, s * 0.004], [0, 0, 0.002], K.TASPAPIER);
  }
  v.doos(-0.07, 0.07, 0, 0.004, -0.12, 0.12, K.TASPAPIER);
  return v;
}
/** het glas van de vitrine en van de drie ovens */
export function glas() {
  const v = new Vorm(),
    [a, b] = MEUBELS.toonbank,
    [z0, z1] = VITRINE,
    y0 = BLAD,
    y1 = BLAD + 0.42;
  v.vlak(
    [
      [a + 0.03, y0, z0],
      [a + 0.03, y0, z1],
      [a + 0.03, y1, z1],
      [a + 0.03, y1, z0],
    ],
    [-1, 0, 0],
    0,
  );
  v.vlak(
    [
      [a + 0.03, y1, z0],
      [a + 0.03, y1, z1],
      [b - 0.12, y1, z1],
      [b - 0.12, y1, z0],
    ],
    [0, 1, 0],
    0,
  );
  for (const z of [z0, z1])
    v.vlak(
      [
        [a + 0.03, y0, z],
        [b - 0.12, y0, z],
        [b - 0.12, y1, z],
        [a + 0.03, y1, z],
      ],
      [0, 0, z === z0 ? -1 : 1],
      0,
    );
  const [o, , c, d] = MEUBELS.oven;
  for (const y of OVENS)
    v.vlak(
      [
        [o + 0.004, y, c + 0.12],
        [o + 0.004, y, d - 0.42],
        [o + 0.004, y + 0.3, d - 0.42],
        [o + 0.004, y + 0.3, c + 0.12],
      ],
      [-1, 0, 0],
      1,
    );
  return v;
}
