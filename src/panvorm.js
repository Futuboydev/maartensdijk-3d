// Het pannenkoekenhuis als vormen: tafels, de schouw met blauwe tegels, het fornuis met de pan, en de pannenkoek met alles erop.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { doos, K as E, plant, stoel } from './eetvorm.js';
import { STOEL } from './eetzaal.js';
import { draai, kussen } from './koffiekamer.js';
import { BAK, KOM, MEUBELS, PAN, TAFELS, ZAAL } from './pannenkoek.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';
import { toeval } from './winkelbeeld.js';

export const K = {
  ...E,
  KOEK: 40,
  APPEL: 41,
  SCHIL: 42,
  SPEK: 43,
  RASP: 44, // kaas in de bak
  ROZIJN: 45,
  BESLAG: 46,
  DELFT: 47,
  KOPER: 48,
  VLAM: 49, // gas onder de pan
  STROOP: 50,
  BLAUW: 51,
  TEGEL: 52,
};
const { diep: D, half: H, hoog: Y } = ZAAL;
export const PUI = [0.5, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [1.75, 1.75, 1.9],
  [1.75, 1.75, -1.9],
  [3.5, 1.75, -1.9],
  [5.05, 2.05, -0.9],
  [7.2, 1.72, PAN],
  [6.2, 2.6, 1.6],
];
export const BANK = 0.92,
  BLAD = 0.98, // toonbank
  TAFEL = 0.75,
  VUURPLEK = [7.4, 1.0, PAN], // waar de pannenkoek in de pan ligt
  STRAAL = 0.15,
  DIK = 0.0055, // halve dikte
  BORD = [0.55, 2.65, 1.55, 2.35], // schoolbord op de achterwand
  SCHOUW = [2.5, 0.62, 3.7]; // voorkant, hoogte van de haard en het midden in de diepte

export function zaal() {
  const v = new Vorm();
  doos(v, ZAAL, PUI);
  for (const x of [0.9, 2.6, 4.3, 6.0, 7.5]) v.doos(x - 0.09, x + 0.09, Y - 0.2, Y, -H, H, K.DONKER);
  // blauwe tegels langs de zijmuren, met een richel erop
  for (const s of [-1, 1]) {
    v.vlak(
      [
        [0, 0.12, s * (H - 0.012)],
        [4.75, 0.12, s * (H - 0.012)],
        [4.75, 1.02, s * (H - 0.012)],
        [0, 1.02, s * (H - 0.012)],
      ],
      [0, 0, -s],
      K.DELFT,
    );
    for (const [a, b, d] of [
      [0, 0.12, 0.02],
      [1.02, 1.06, 0.05],
    ])
      v.doos(0, 4.75, a, b, s > 0 ? H - d : -H, s > 0 ? H : d - H, K.DONKER);
  }
  TAFELS.forEach((q, i) => tafel(v, q, i));
  schouw(v);
  toonbank(v);
  keuken(v);
  plant(v, 0.42, 2.52, 0.9);
  // een plank met blauwe borden en potten boven de tegels links
  v.doos(0.7, 4.3, 1.72, 1.75, -H, 0.16 - H, K.DONKER);
  for (let i = 0; i < 9; i++) {
    const x = 0.95 + i * 0.39;
    if (i % 3 === 1)
      draai(
        v,
        [x, 1.75, 0.09 - H],
        [
          [0, 0],
          [0.035, 0],
          [0.062, 0.07],
          [0.05, 0.15],
          [0.03, 0.18],
          [0.038, 0.2],
          [0, 0.2],
        ],
        K.BLAUW,
        20,
      );
    else {
      // rechtop tegen de muur
      v.rol([x, 1.88, 0.045 - H], 2, 0.13, 0.008, K.WIT, 30);
      v.rol([x, 1.88, 0.054 - H], 2, 0.085, 0.002, K.BLAUW, 26);
      v.rol([x, 1.88, 0.057 - H], 2, 0.07, 0.002, K.WIT, 26);
    }
  }
  // hanglampen
  for (const [x, y, z] of LAMPEN.slice(0, 4)) {
    staaf(v, [x, y + 0.2, z], [x, Y, z], 0.005, K.ZWART);
    draai(
      v,
      [x, y, z],
      [
        [0.17, 0],
        [0.168, 0.03],
        [0.13, 0.11],
        [0.05, 0.17],
        [0.03, 0.22],
        [0, 0.22],
      ],
      K.KOPER,
      28,
    );
    kussen(v, x - 0.04, x + 0.04, y, y + 0.08, z - 0.04, z + 0.04, K.LAMP, 0.9);
  }
  const [x, , z] = LAMPEN[5];
  v.rol([x, Y - 0.02, z], 1, 0.1, 0.02, K.WIT, 20);
  v.rol([x, Y - 0.042, z], 1, 0.08, 0.002, K.LAMP, 20);
  return v;
}
function tafel(v, [x, z], nr) {
  const h = 0.36,
    y = TAFEL;
  v.doos(x - h, x + h, y - 0.035, y, z - h, z + h, K.HOUT);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      v.doos(
        x + a * 0.31 - 0.025,
        x + a * 0.31 + 0.025,
        0,
        y - 0.03,
        z + b * 0.31 - 0.025,
        z + b * 0.31 + 0.025,
        K.DONKER,
      );
  for (const s of [-1, 1])
    v.doos(x - 0.3, x + 0.3, y - 0.11, y - 0.035, z + s * 0.31 - 0.012, z + s * 0.31 + 0.012, K.DONKER);
  // een blauwe loper, een pot stroop en een vaasje
  v.doos(x + 0.1, x + 0.32, y, y + 0.002, z - h - 0.003, z + h + 0.003, K.BLAUW);
  for (const s of [-1, 1])
    v.doos(x + 0.1, x + 0.32, y - 0.12, y + 0.002, z + s * (h + 0.003) - 0.001, z + s * (h + 0.003) + 0.001, K.BLAUW);
  pot(v, [x + 0.21, y + 0.002, z + 0.2], 0.8);
  v.rol([x + 0.21, y + 0.045, z - 0.02], 1, 0.022, 0.043, K.WIT, 14);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + nr,
      q = [x + 0.21 + 0.035 * Math.cos(a), y + 0.17 + 0.02 * (i % 2), z - 0.02 + 0.035 * Math.sin(a)];
    staaf(v, [x + 0.21, y + 0.08, z - 0.02], q, 0.002, K.GROEN);
    v.rol(q, 1, 0.019, 0.006, i % 2 ? K.ROOD : K.WIT, 9);
    v.rol([q[0], q[1] + 0.007, q[2]], 1, 0.007, 0.003, K.RASP, 7);
  }
  for (const s of [-1, 1]) stoel(v, x + s * STOEL, z, s);
}
/** een bruine pot met stroop en een houten lepel */
function pot(v, [x, y, z], m = 1) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.04 * m, 0],
      [0.058 * m, 0.04 * m],
      [0.055 * m, 0.09 * m],
      [0.042 * m, 0.105 * m],
      [0.047 * m, 0.115 * m],
      [0.038 * m, 0.113 * m],
      [0.037 * m, 0.095 * m],
      [0, 0.095 * m],
    ],
    K.POT,
    24,
  );
  v.rol([x, y + 0.097 * m, z], 1, 0.037 * m, 0.002, K.STROOP, 20);
  staaf(v, [x - 0.01, y + 0.06 * m, z], [x + 0.05 * m, y + 0.2 * m, z - 0.04 * m], 0.006 * m, K.HOUT);
}
/** een schouw met een haardvuur aan de rechtermuur */
function schouw(v) {
  const [l0, l1, r0, r1] = MEUBELS.schouw,
    [, hoog, m] = SCHOUW,
    w = 0.36;
  for (const [a, b] of [
    [l0, m - w],
    [m + w, l1],
  ]) {
    v.doos(a, b, 0, 1.2, r0, r1, K.MUUR);
    v.vlak(
      [
        [a, 0.02, r0 - 0.002],
        [b, 0.02, r0 - 0.002],
        [b, 1.2, r0 - 0.002],
        [a, 1.2, r0 - 0.002],
      ],
      [0, 0, -1],
      K.DELFT,
    );
  }
  v.doos(m - w, m + w, hoog + 0.13, 1.2, r0, r1, K.MUUR);
  v.vlak(
    [
      [m - w, hoog + 0.13, r0 - 0.002],
      [m + w, hoog + 0.13, r0 - 0.002],
      [m + w, 1.2, r0 - 0.002],
      [m - w, 1.2, r0 - 0.002],
    ],
    [0, 0, -1],
    K.DELFT,
  );
  v.doos(l0 - 0.08, l1 + 0.08, 1.2, 1.27, r0 - 0.1, r1, K.DONKER);
  // de kap erboven loopt schuin naar de muur
  const top = Y - 0.2;
  v.vlak(
    [
      [l0, 1.27, r0],
      [l1, 1.27, r0],
      [l1 - 0.2, top, r1 - 0.12],
      [l0 + 0.2, top, r1 - 0.12],
    ],
    [0, 0.2, -0.98],
    K.MUUR,
  );
  for (const [a, b, n] of [
    [l0, l0 + 0.2, -1],
    [l1, l1 - 0.2, 1],
  ])
    v.vlak(
      [
        [a, 1.27, r0],
        [a, 1.27, r1],
        [b, top, r1],
        [b, top, r1 - 0.12],
      ],
      [n, 0.1, 0],
      K.MUUR,
    );
  // de haard
  v.doos(m - w, m + w, 0, 0.1, r0 - 0.16, r1, K.STEEN);
  v.doos(m - w, m + w, 0.1, hoog + 0.13, r1 - 0.03, r1, K.ROET);
  for (const s of [-1, 1]) v.doos(m + s * w - 0.005, m + s * w + 0.005, 0.1, hoog + 0.13, r0 + 0.01, r1, K.ROET);
  v.doos(m - w, m + w, hoog + 0.1, hoog + 0.125, r0 + 0.01, r1, K.ROET);
  for (let i = 0; i < 4; i++)
    staaf(
      v,
      [m - 0.24 + 0.05 * i, 0.15 + 0.045 * (i >> 1), 2.63 + 0.05 * (i % 2)],
      [m + 0.2 + 0.03 * i, 0.16 + 0.045 * (i >> 1), 2.7 - 0.05 * (i % 2)],
      0.036,
      K.GLOED,
    );
  // kandelaars, een klok en een bord op de schoorsteenmantel
  for (const s of [-1, 1]) {
    const x = m + s * 0.45;
    draai(
      v,
      [x, 1.27, 2.58],
      [
        [0, 0],
        [0.05, 0],
        [0.045, 0.015],
        [0.012, 0.03],
        [0.012, 0.12],
        [0.03, 0.14],
        [0, 0.14],
      ],
      K.KOPER,
      20,
    );
    v.rol([x, 1.47, 2.58], 1, 0.012, 0.06, K.WIT, 12);
    kussen(v, x - 0.007, x + 0.007, 1.532, 1.572, 2.573, 2.587, K.KAARS, 0.9);
  }
  v.doos(m - 0.1, m + 0.1, 1.27, 1.5, 2.56, 2.66, K.DONKER);
  v.rol([m, 1.4, 2.555], 2, 0.07, 0.004, K.WIT, 26);
  staaf(v, [m, 1.4, 2.548], [m + 0.03, 1.43, 2.548], 0.003, K.ZWART);
  staaf(v, [m, 1.4, 2.547], [m - 0.01, 1.455, 2.547], 0.0025, K.ZWART);
}
/** de vlammen in de haard en het gas onder de pan: vlakken die het beeld laat bewegen */
export function vlammen() {
  const v = new Vorm(),
    [, , m] = SCHOUW;
  for (let i = 0; i < 4; i++) {
    const z = 2.58 + 0.045 * i,
      w = 0.3 - 0.03 * i;
    v.vlak(
      [
        [m - w, 0.13, z],
        [m + w, 0.13, z],
        [m + w, 0.62, z],
        [m - w, 0.62, z],
      ],
      [0, 0, -1],
      K.VUUR,
    );
  }
  const [x, y, z] = VUURPLEK;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832,
      [c, s] = [Math.cos(a), Math.sin(a)],
      [r, w] = [0.088, 0.009];
    v.vlak(
      [
        [x + c * r - s * w, y - 0.055, z + s * r + c * w],
        [x + c * r + s * w, y - 0.055, z + s * r - c * w],
        [x + c * (r + 0.02) + s * 0.001, y - 0.02, z + s * (r + 0.02) - c * 0.001],
        [x + c * (r + 0.02) - s * 0.001, y - 0.02, z + s * (r + 0.02) + c * 0.001],
      ],
      [c, 0, s],
      K.VLAM,
    );
  }
  return v;
}
function toonbank(v) {
  const [a, b, c, d] = MEUBELS.toonbank,
    y = BLAD;
  v.doos(a + 0.05, b - 0.05, 0, 0.1, c, d - 0.04, K.ZWART);
  v.doos(a + 0.03, b - 0.02, 0.1, y - 0.05, c, d - 0.02, K.DONKER);
  v.doos(a - 0.03, b + 0.02, y - 0.05, y, c, d + 0.03, K.HOUT);
  // vakken met blauwe tegels aan de kant van de gasten
  const n = 5,
    w = (d - c) / n;
  for (let i = 0; i < n; i++) {
    const z = c + (i + 0.5) * w;
    v.vlak(
      [
        [a + 0.026, 0.2, z - w / 2 + 0.07],
        [a + 0.026, 0.2, z + w / 2 - 0.07],
        [a + 0.026, 0.8, z + w / 2 - 0.07],
        [a + 0.026, 0.8, z - w / 2 + 0.07],
      ],
      [-1, 0, 0],
      K.DELFT,
    );
  }
  // stroop en suiker waar je de pannenkoek afmaakt
  pot(v, [4.98, y, -1.56], 1.3);
  draai(
    v,
    [4.98, y, -0.76],
    [
      [0, 0],
      [0.045, 0],
      [0.045, 0.1],
      [0.05, 0.1],
      [0.05, 0.125],
      [0.03, 0.15],
      [0, 0.152],
    ],
    K.STAAL,
    24,
  );
  v.rol([4.98, y + 0.055, -0.76], 1, 0.0465, 0.025, K.WIT, 24);
  // stapels borden, servetten en bestek in een pot
  for (let i = 0; i < 10; i++) v.rol([5.06, y + 0.006 + i * 0.012, 0.35], 1, 0.155 + 0.004 * (i % 2), 0.005, K.WIT, 28);
  v.doos(4.95, 5.1, y, y + 0.05, 0.72, 0.87, K.BLAUW);
  v.rol([5.05, y + 0.06, 1.05], 1, 0.045, 0.06, K.BLAUW, 18);
  for (let i = 0; i < 7; i++)
    staaf(
      v,
      [5.05, y + 0.05, 1.05],
      [5.05 + 0.05 * Math.cos(i * 0.9), y + 0.22, 1.05 + 0.05 * Math.sin(i * 0.9)],
      0.004,
      K.STAAL,
    );
}
function keuken(v) {
  const [a, b, c, d] = MEUBELS.fornuis,
    y = BANK,
    links = PAN - 0.5,
    rechts = PAN + 0.5;
  for (const [p, q] of [
    [c, links],
    [rechts, d],
  ]) {
    v.doos(a + 0.05, b, 0, 0.1, p, q, K.ZWART);
    v.doos(a + 0.02, b, 0.1, y - 0.04, p, q, K.DONKER);
    v.doos(a - 0.01, b, y - 0.04, y, p, q, K.HOUT);
    const n = Math.round((q - p) / 0.5),
      w = (q - p) / n;
    for (let i = 0; i < n; i++) {
      const z = p + (i + 0.5) * w;
      v.doos(a + 0.006, a + 0.02, 0.14, y - 0.07, z - w / 2 + 0.012, z + w / 2 - 0.012, K.BLAUW);
      kussen(v, a - 0.018, a + 0.008, 0.7, 0.735, z - 0.018, z + 0.018, K.KOPER, 0.9);
    }
  }
  // het fornuis: staal, een ovendeur, knoppen en twee pitten
  v.doos(a, b, 0.06, y, links + 0.01, rechts - 0.01, K.ZWART);
  v.doos(a - 0.012, b, y, y + 0.006, links, rechts, K.STAAL);
  v.doos(a - 0.006, a, 0.14, 0.66, links + 0.05, rechts - 0.05, K.STAAL);
  v.doos(a - 0.009, a - 0.004, 0.26, 0.56, links + 0.17, rechts - 0.17, K.ROET);
  staaf(v, [a - 0.05, 0.71, links + 0.1], [a - 0.05, 0.71, rechts - 0.1], 0.011, K.KOPER);
  for (const z of [links + 0.1, rechts - 0.1]) staaf(v, [a, 0.71, z], [a - 0.05, 0.71, z], 0.008, K.KOPER);
  for (let i = 0; i < 5; i++) v.rol([a - 0.015, 0.83, links + 0.2 + i * 0.15], 0, 0.021, 0.015, K.KOPER, 16);
  const [x, py, z] = VUURPLEK;
  v.rol([x, y + 0.008, z], 1, 0.085, 0.008, K.STAAL, 28);
  for (let i = 0; i < 4; i++) {
    const h = i * (Math.PI / 2) + 0.785,
      [e, s] = [Math.cos(h), Math.sin(h)];
    staaf(v, [x + e * 0.21, py - 0.017, z + s * 0.21], [x + e * 0.06, py - 0.017, z + s * 0.06], 0.006, K.ZWART);
    staaf(v, [x + e * 0.21, y, z + s * 0.21], [x + e * 0.21, py - 0.014, z + s * 0.21], 0.006, K.ZWART);
  }
  // wand: tegels, en een koperen kap boven het fornuis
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
  const kap = [
    [7.0, links - 0.05, rechts + 0.05, 1.82],
    [7.45, PAN - 0.2, PAN + 0.2, 2.35],
  ];
  const [[x0, p0, q0, y0], [x1, p1, q1, y1]] = kap;
  v.vlak(
    [
      [x0, y0, p0],
      [x0, y0, q0],
      [x1, y1, q1],
      [x1, y1, p1],
    ],
    [-0.76, 0.65, 0],
    K.KOPER,
  );
  v.vlak(
    [
      [x0, y0, p0],
      [D, y0, p0],
      [D, y1, p1],
      [x1, y1, p1],
    ],
    [0, 0.5, -0.86],
    K.KOPER,
  );
  v.vlak(
    [
      [x0, y0, q0],
      [D, y0, q0],
      [D, y1, q1],
      [x1, y1, q1],
    ],
    [0, 0.5, 0.86],
    K.KOPER,
  );
  v.doos(x0 - 0.01, D, y0 - 0.06, y0, p0 - 0.01, q0 + 0.01, K.KOPER);
  v.doos(x1, D, y1, Y, p1, q1, K.KOPER);
  kussen(v, 7.16, 7.24, 1.74, 1.77, PAN - 0.15, PAN + 0.15, K.LAMP, 0.8);
  // de kom met beslag, eieren, meel en melk
  draai(
    v,
    [7.4, y, KOM],
    [
      [0, 0],
      [0.09, 0],
      [0.17, 0.09],
      [0.185, 0.15],
      [0.195, 0.155],
      [0.185, 0.16],
      [0.165, 0.1],
      [0, 0.1],
    ],
    K.BLAUW,
    32,
  );
  v.rol([7.4, y + 0.112, KOM], 1, 0.166, 0.004, K.BESLAG, 30);
  v.doos(7.3, 7.48, y, y + 0.03, -1.85, -1.6, K.ZAK);
  for (let i = 0; i < 6; i++) {
    const [ex, ez] = [7.35 + 0.08 * (i % 2), -1.8 + 0.075 * (i >> 1)];
    kussen(v, ex - 0.022, ex + 0.022, y + 0.02, y + 0.078, ez - 0.022, ez + 0.022, i % 3 ? K.ZAK : K.WIT, 0.95);
  }
  kussen(v, 7.35, 7.6, y, y + 0.34, -2.3, -2.02, K.ZAK, 0.4);
  draai(
    v,
    [7.5, y, -2.55],
    [
      [0, 0],
      [0.06, 0],
      [0.06, 0.16],
      [0.03, 0.23],
      [0.035, 0.25],
      [0, 0.25],
    ],
    K.WIT,
    20,
  );
  // bakken met wat erin kan
  BAK.forEach((q, i) => {
    v.doos(7.25, 7.55, y, y + 0.05, q - 0.17, q + 0.17, K.WIT);
    for (const s of [-1, 1]) {
      v.doos(7.25, 7.55, y + 0.05, y + 0.085, q + s * 0.165 - 0.006, q + s * 0.165 + 0.006, K.WIT);
      v.doos(7.4 + s * 0.145 - 0.006, 7.4 + s * 0.145 + 0.006, y + 0.05, y + 0.085, q - 0.17, q + 0.17, K.WIT);
    }
    if (i === 2) kussen(v, 7.26, 7.54, y + 0.02, y + 0.13, q - 0.155, q + 0.155, K.RASP, 0.7);
    else
      for (let e = 0; e < [16, 18, 0, 60][i]; e++)
        stuk(
          v,
          i,
          7.3 + 0.2 * toeval(e, i + 2),
          y + 0.055 + 0.045 * toeval(e, i + 30),
          q - 0.115 + 0.23 * toeval(e, i + 11),
          toeval(e, 5) * 6,
        );
  });
  // het schoolbord met de kaart
  const [r0, r1, g0, g1] = BORD;
  v.doos(D - 0.03, D, g0 - 0.04, g1 + 0.04, r0 - 0.04, r1 + 0.04, K.HOUT);
  v.vlak(
    [
      [D - 0.032, g0, r0],
      [D - 0.032, g0, r1],
      [D - 0.032, g1, r1],
      [D - 0.032, g1, r0],
    ],
    [-1, 0, 0],
    K.BORD,
  );
  // koperen pannen aan een rek
  staaf(v, [7.62, 2.2, -2.75], [7.62, 2.2, -1.05], 0.01, K.ZWART);
  for (let i = 0; i < 5; i++) {
    const q = -2.6 + i * 0.35,
      r = 0.15 - 0.014 * i;
    staaf(v, [7.64, 2.2, q], [7.68, 2.2 - 0.3, q], 0.008, K.ZWART);
    v.rol([7.69, 1.9 - r, q], 0, r, 0.022, K.KOPER, 28);
    v.rol([7.667, 1.9 - r, q], 0, r * 0.9, 0.002, K.STAAL, 28);
  }
}
/** een stukje van soort i (appel, spek, kaas, rozijn), plat op [x, y, z], gedraaid naar h */
function stuk(v, i, x, y, z, h) {
  const [c, s] = [Math.cos(h), Math.sin(h)];
  if (i === 0) {
    // een plakje appel met de schil eromheen en een klokhuis
    draai(
      v,
      [x, y, z],
      [
        [0.009, 0],
        [0.032, 0],
        [0.032, 0.003],
        [0.009, 0.003],
      ],
      K.APPEL,
      18,
    );
    draai(
      v,
      [x, y, z],
      [
        [0.032, -0.0002],
        [0.0338, 0.0015],
        [0.032, 0.0034],
      ],
      K.SCHIL,
      18,
    );
  } else if (i === 1) {
    // een golvend reepje spek
    for (let q = 0; q < 6; q++) {
      const a = (q - 2.5) * 0.014,
        b = 0.004 * Math.sin(q * 2.1);
      v.blok(
        [x + c * a - s * b, y + 0.003 + 0.002 * (q % 2), z + s * a + c * b],
        [c * 0.0078, 0.0012 * (q % 2 ? 1 : -1), s * 0.0078],
        [0, 0.0014, 0],
        [-s * 0.013, 0, c * 0.013],
        K.SPEK,
      );
    }
  } else if (i === 3) kussen(v, x - 0.0075, x + 0.0075, y - 0.002, y + 0.007, z - 0.006, z + 0.006, K.ROZIJN, 0.9);
}
/** wat er op de pannenkoek ligt, met het midden op nul; kaas tekent de pannenkoek zelf */
export function beleg(i) {
  const v = new Vorm(),
    n = [6, 6, 0, 17][i];
  for (let q = 0; q < n; q++) {
    const r = (i === 3 ? 0.125 : 0.1) * Math.sqrt((q + 0.35) / n),
      h = q * 2.4 + i * 1.1;
    stuk(v, i, r * Math.cos(h), DIK - 0.0005 + 0.002 * (i === 1), r * Math.sin(h), h * 1.7);
  }
  return v;
}
/** de pannenkoek: plat, met een wat onregelmatige rand */
export function koek() {
  const v = new Vorm(),
    n = 56,
    rand = (i) => {
      const h = (i / n) * 6.2832;
      return STRAAL * (0.975 + 0.016 * Math.sin(h * 3 + 1) + 0.011 * Math.sin(h * 7));
    },
    p = (i, m, y) => [Math.cos((i / n) * 6.2832) * rand(i % n) * m, y, Math.sin((i / n) * 6.2832) * rand(i % n) * m];
  for (let i = 0; i < n; i++) {
    const h = ((i + 0.5) / n) * 6.2832,
      uit = [Math.cos(h), 0, Math.sin(h)];
    for (const s of [-1, 1]) {
      v.vlak([p(i, 0, s * DIK), p(i, 0.94, s * DIK), p(i + 1, 0.94, s * DIK), p(i + 1, 0, s * DIK)], [0, s, 0], K.KOEK);
      v.vlak(
        [p(i, 0.94, s * DIK), p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 0.94, s * DIK)],
        [uit[0] * 0.5, s * 0.85, uit[2] * 0.5],
        K.KOEK,
      );
    }
  }
  return v;
}
/** de pan; de steel wijst naar -x, naar de kok toe */
export function pan() {
  const v = new Vorm();
  draai(
    v,
    [0, -0.014, 0],
    [
      [0, 0],
      [0.155, 0],
      [0.185, 0.032],
      [0.189, 0.034],
      [0.183, 0.034],
      [0.155, 0.006],
      [0, 0.006],
    ],
    K.ZWART,
    44,
  );
  staaf(v, [-0.18, 0.012, 0], [-0.25, 0.03, 0], 0.009, K.STAAL);
  staaf(v, [-0.24, 0.028, 0], [-0.42, 0.055, 0], 0.014, K.HOUT);
  return v;
}
export function garde() {
  const v = new Vorm();
  staaf(v, [0, 0.13, 0], [0, 0.27, 0], 0.009, K.HOUT);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI,
      p = (u) => {
        const r = 0.032 * Math.sin(u * Math.PI);
        return [Math.cos(a) * r * (u < 1 ? 1 : 0), 0.13 - 0.13 * Math.sin((u * Math.PI) / 2), Math.sin(a) * r];
      };
    for (const s of [-1, 1])
      for (let q = 0; q < 6; q++) {
        const [e, f] = [p(q / 6), p((q + 1) / 6)];
        staaf(v, [e[0] * s, e[1], e[2] * s], [f[0] * s, f[1], f[2] * s], 0.0014, K.STAAL);
      }
  }
  return v;
}
/** een pollepel met beslag die boven de pan leeg loopt */
export function lepel() {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0, 0],
      [0.03, 0.006],
      [0.046, 0.04],
      [0.043, 0.04],
      [0.028, 0.01],
      [0, 0.005],
    ],
    K.STAAL,
    20,
  );
  v.rol([0, 0.033, 0], 1, 0.041, 0.002, K.BESLAG, 18);
  staaf(v, [-0.044, 0.038, 0], [-0.3, 0.17, 0], 0.006, K.STAAL);
  v.rol([0.03, -0.06, 0], 1, 0.007, 0.062, K.BESLAG, 10);
  return v;
}
