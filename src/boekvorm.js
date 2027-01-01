// De boekwinkel als vormen: de kasten vol boeken, de etalage, de tafel, de balie en het cadeaupapier.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { muur, vloer } from './bakkervorm.js';
import { AFDELINGEN, KAST0, MEUBELS, VAK, ZAAL } from './boekwinkel.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  HOUT: 3,
  KAST: 4,
  WIT: 5,
  RAAM: 6,
  ZWART: 7,
  MARINE: 8,
  LAMP: 9,
  BORD: 10,
  SCHERM: 11,
  POSTER: 12,
  KLEED: 13,
  MESSING: 14,
  KARTON: 15,
  PAPIER: 16, // cadeaupapier van dit pakje
  LINT: 17,
  STAAL: 18,
  GROEN: 19,
  POT: 20,
  ROL: 21, // en de drie erna: rollen cadeaupapier
  RUG: 30, // en de elf erna: ruggen van boeken
};
const { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL,
  toeval = (i, q = 0) => {
    const s = Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
/** het glas in de voorgevel: van en tot in hoogte, waar het begint naast de deur, en de regel onder het bovenlicht */
export const PUI = [0.5, 2.55, 0.62, 2.1];
export const LAMPEN = [
  [1.3, 2.6, 0],
  [2.75, 1.95, -0.05],
  [4.3, 2.6, 0],
  [5.9, 2.45, 0],
];
export const BALIE = 1.0,
  KASSA = 0.82, // naar rechts
  TAFEL = 0.78,
  BOEK = [0.024, 0.235, 0.17], // dik, hoog en breed
  VOOR = 1.22, // de plank waarop de boeken met de kaft naar voren staan
  BORDEN = [2.22, 2.42], // borden met het onderwerp boven de kasten
  POSTER = [-1.35, 0.95, 2.02, 2.52];
const PLANKEN = [0.1, 0.42, 0.74, 1.02, VOOR, 1.56, 1.86, 2.16];

export function zaal() {
  const v = new Vorm(),
    [g0, g1, g2, gr] = PUI;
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
    [-DB, DB, 0, g1],
    [-H + 0.08, -g2, g0, g1],
    [g2, H - 0.08, g0, g1],
  ]);
  wand(1, -H, 1, 0, D);
  wand(1, H, -1, 0, D);
  wand(0, D, -1, -H, H);
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * g2, s * (H - 0.08)), Math.max(s * g2, s * (H - 0.08))];
    ruit(g0, g1, a, b);
    for (const z of [a, b]) v.doos(-0.13, 0.03, g0, g1, z - 0.03, z + 0.03, K.WIT);
    for (const y of [g0, gr, g1]) v.doos(-0.13, 0.03, y - 0.025, y + 0.025, a, b, K.WIT);
    for (let i = 1; i < 5; i++) {
      const z = a + ((b - a) * i) / 5;
      v.doos(-0.11, -0.03, gr, g1, z - 0.015, z + 0.015, K.WIT);
    }
    v.doos(-0.1, 0.02, 0, g1, s * DB - 0.03, s * DB + 0.03, K.WIT);
    v.doos(-0.09, -0.04, 0.08, DH - 0.03, s * (DB - 0.07) - 0.045, s * (DB - 0.07) + 0.045, K.WIT);
  }
  v.doos(-0.1, 0.02, DH - 0.03, DH + 0.03, -DB, DB, K.WIT);
  v.doos(-0.1, 0.02, g1 - 0.03, g1 + 0.03, -DB, DB, K.WIT);
  v.doos(-0.09, -0.04, 0.02, 0.36, -DB, DB, K.WIT);
  v.doos(-0.09, -0.04, DH - 0.14, DH - 0.03, -DB, DB, K.WIT);
  ruit(0.36, DH - 0.14, -DB, DB);
  ruit(DH + 0.03, g1, -DB, DB);
  staaf(v, [0, 0.9, DB - 0.16], [0, 1.4, DB - 0.16], 0.014, K.MESSING);
  for (let a = 0; a < AFDELINGEN; a++) kast(v, a);
  etalage(v);
  tafel(v);
  balie(v);
  achterwand(v);
  dozen(v);
  // een kleed op de vloer, en plinten
  v.doos(1.05, 3.95, 0.001, 0.012, -1.0, 0.95, K.KLEED);
  for (const [x, y, z] of [LAMPEN[1]]) {
    for (const q of [-0.42, 0.42]) {
      staaf(v, [x, y + 0.2, z + q], [x, Y, z + q], 0.005, K.ZWART);
      draai(
        v,
        [x, y, z + q],
        [
          [0.17, 0],
          [0.165, 0.05],
          [0.1, 0.15],
          [0.03, 0.19],
          [0, 0.2],
        ],
        K.MARINE,
        26,
      );
      kussen(v, x - 0.045, x + 0.045, y, y + 0.09, z + q - 0.045, z + q + 0.045, K.LAMP, 0.9);
    }
  }
  for (const l of [1.3, 4.3])
    for (const r of [-1.45, 0, 1.45]) {
      v.doos(l - 0.3, l + 0.3, Y - 0.03, Y, r - 0.16, r + 0.16, K.WIT);
      v.doos(l - 0.27, l + 0.27, Y - 0.034, Y - 0.03, r - 0.13, r + 0.13, K.LAMP);
    }
  for (const r of [-0.6, 0.6]) {
    staaf(v, [5.35, 2.05, r], [5.35, Y, r], 0.005, K.ZWART);
    kussen(v, 5.26, 5.44, 1.9, 2.08, r - 0.09, r + 0.09, K.LAMP, 0.95);
  }
  return v;
}
/** een rij boeken met de rug naar voren: van l0 tot l1 op hoogte y, tegen muurkant s; hoog = ruimte tot de volgende plank */
function ruggen(v, l0, l1, y, s, hoog, zaad) {
  let l = l0 + 0.01,
    i = zaad * 97;
  while (l < l1 - 0.03) {
    i++;
    const e = toeval(i, 1),
      b = 0.016 + 0.026 * toeval(i, 2),
      h = Math.min(hoog - 0.035, 0.17 + 0.1 * toeval(i, 3)),
      d = 0.13 + 0.05 * toeval(i, 4);
    if (l + b > l1) break;
    // soms een gat, met een boek dat schuin staat
    if (e < 0.03) {
      l += 0.07;
      continue;
    }
    const voor = s * (H - 0.06 - d),
      achter = s * (H - 0.04);
    v.doos(
      l,
      l + b - 0.0015,
      y,
      y + h,
      Math.min(voor, achter),
      Math.max(voor, achter),
      K.RUG + Math.floor(toeval(Math.floor(i / 3), 5) * 7 + toeval(i, 6) * 5),
    );
    l += b;
  }
}
function kast(v, a) {
  const s = a < 3 ? -1 : 1,
    l0 = KAST0 + (a % 3) * VAK,
    l1 = l0 + VAK,
    z = (q) => [Math.min(s * (H - q), s * H), Math.max(s * (H - q), s * H)],
    d = 0.3;
  v.doos(l0, l1, 0, 0.1, ...z(d - 0.03), K.MARINE);
  for (const l of [l0, l1 - 0.03]) v.doos(l, l + 0.03, 0.1, 2.5, ...z(d), K.KAST);
  v.vlak(
    [
      [l0, 0.1, s * (H - 0.012)],
      [l1, 0.1, s * (H - 0.012)],
      [l1, 2.5, s * (H - 0.012)],
      [l0, 2.5, s * (H - 0.012)],
    ],
    [0, 0, -s],
    K.KAST,
  );
  PLANKEN.forEach((y, i) => {
    const voor = y === VOOR,
      boven = PLANKEN[i + 1] ?? 2.5;
    v.doos(l0 + 0.03, l1 - 0.03, y - 0.022, y, ...z(d - 0.005), K.KAST);
    if (voor) {
      // randje waar de boeken tegenaan leunen
      const q = s * (H - d + 0.012);
      v.doos(l0 + 0.03, l1 - 0.03, y, y + 0.02, q - 0.005, q + 0.005, K.MESSING);
    } else if (i < PLANKEN.length - 1) ruggen(v, l0 + 0.035, l1 - 0.035, y, s, boven - y - 0.022, a * 11 + i + 1);
  });
  // het bord met het onderwerp
  const [b0, b1] = BORDEN,
    q = s * (H - d - 0.012);
  v.doos(l0 + 0.03, l1 - 0.03, b0 - 0.03, 2.5, ...z(d - 0.002), K.MARINE);
  const vl = [
    [l0 + 0.2, b0, q],
    [l1 - 0.2, b0, q],
    [l1 - 0.2, b1, q],
    [l0 + 0.2, b1, q],
  ];
  v.vlak(vl, [0, 0, -s], K.BORD);
  v.doos(l0, l1, 2.5, 2.54, ...z(d + 0.03), K.KAST);
}
function etalage(v) {
  for (const [a, b, c, d] of [MEUBELS.etalage1, MEUBELS.etalage2]) {
    v.doos(a, b, 0, 0.45, c, d, K.MARINE);
    v.doos(a - 0.08, b + 0.02, 0.45, 0.48, c, d, K.HOUT);
    // trapje voor de achterste rij
    v.doos(a + 0.24, b - 0.04, 0.48, 0.62, c + 0.1, d - 0.1, K.HOUT);
  }
  plant(v, 0.36, 0.62, -0.95, 0.42);
  plant(v, 0.36, 0.62, 2.3, 0.5);
}
function plant(v, x, y, z, m) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.06, 0],
      [0.08, 0.13],
      [0.07, 0.13],
      [0.065, 0.11],
      [0, 0.11],
    ],
    K.POT,
    18,
  );
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      h = m * (0.4 + 0.5 * toeval(i, 3)),
      uit = 0.06 + 0.12 * toeval(i, 4),
      [c, s] = [Math.cos(a), Math.sin(a)],
      p = (u, w, hh) => [x + c * u - s * w, y + 0.1 + hh, z + s * u + c * w],
      nn = [c * 0.5, 0.8, s * 0.5];
    v.vlak(
      [p(0.01, -0.006, 0), p(0.01, 0.006, 0), p(uit * 0.7, 0.024, h * 0.8), p(uit * 0.7, -0.024, h * 0.8)],
      nn,
      K.GROEN,
    );
    v.vlak(
      [p(uit * 0.7, -0.024, h * 0.8), p(uit * 0.7, 0.024, h * 0.8), p(uit * 1.5, 0.002, h), p(uit * 1.5, -0.002, h)],
      nn,
      K.GROEN,
    );
  }
}
function tafel(v) {
  const [a, b, c, d] = MEUBELS.tafel;
  kussen(v, a, b, TAFEL - 0.045, TAFEL, c, d, K.HOUT, 0.12);
  for (const x of [a + 0.1, b - 0.1])
    for (const z of [c + 0.1, d - 0.1]) staaf(v, [x, 0, z], [x, TAFEL - 0.03, z], 0.028, K.HOUT);
  v.doos(a + 0.12, b - 0.12, 0.24, 0.265, c + 0.12, d - 0.12, K.HOUT);
  // stapels eronder
  for (let i = 0; i < 6; i++)
    for (let q = 0; q < 4 + Math.floor(5 * toeval(i, 1)); q++) {
      const x = a + 0.27 + (i % 3) * 0.35 + 0.02 * toeval(q + i * 9, 2),
        z = c + 0.27 + Math.floor(i / 3) * 0.34 + 0.02 * toeval(q + i * 9, 3);
      v.doos(
        x - 0.085,
        x + 0.085,
        0.265 + q * 0.027,
        0.265 + q * 0.027 + 0.026,
        z - 0.12,
        z + 0.12,
        K.RUG + ((i * 5 + q * 3) % 12),
      );
    }
}
function balie(v) {
  const [a, b, c, d] = MEUBELS.balie;
  v.doos(a - 0.03, b + 0.02, BALIE - 0.045, BALIE, c - 0.03, d + 0.03, K.HOUT);
  v.doos(a + 0.02, b - 0.08, 0.07, BALIE - 0.045, c, d, K.MARINE);
  v.doos(a + 0.05, b - 0.1, 0, 0.07, c + 0.03, d - 0.03, K.ZWART);
  // lijsten op de voorkant
  const n = 4,
    w = (d - c) / n;
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [c + i * w + 0.05, c + (i + 1) * w - 0.05];
    for (const [y0, y1, q0, q1] of [
      [0.17, 0.19, z0, z1],
      [0.84, 0.86, z0, z1],
      [0.17, 0.86, z0, z0 + 0.02],
      [0.17, 0.86, z1 - 0.02, z1],
    ])
      v.doos(a + 0.005, a + 0.02, y0, y1, q0, q1, K.MESSING);
  }
  // kassa, pinapparaat, bel en boekenleggers
  const y = BALIE,
    z = KASSA;
  v.rol([5.3, y + 0.008, z], 1, 0.09, 0.008, K.ZWART, 20);
  staaf(v, [5.3, y, z], [5.28, y + 0.16, z], 0.014, K.ZWART);
  v.blok([5.28, y + 0.23, z], [-0.02, 0.11, 0], [0.01, 0.002, 0], [0, 0, 0.16], K.ZWART);
  v.vlak(
    [
      [5.314, y + 0.13, z - 0.145],
      [5.314, y + 0.13, z + 0.145],
      [5.278, y + 0.33, z + 0.145],
      [5.278, y + 0.33, z - 0.145],
    ],
    [0.98, 0.17, 0],
    K.SCHERM,
  );
  v.blok([5.12, y + 0.02, 0.5], [0.075, 0.01, 0], [-0.002, 0.016, 0], [0, 0, 0.04], K.ZWART);
  v.rol([5.1, y + 0.05, 0.12], 1, 0.035, 0.05, K.MARINE, 18);
  for (let i = 0; i < 9; i++)
    v.blok(
      [5.085 + 0.012 * (i % 3), y + 0.13, 0.1 + 0.02 * Math.floor(i / 3)],
      [0.001, 0, 0],
      [0.004, 0.06, 0.003 * (i % 3)],
      [0, 0, 0.009],
      K.RUG + i,
    );
  // plakband en lint naast de inpakplek
  draai(
    v,
    [5.14, y, -0.92],
    [
      [0.022, 0],
      [0.045, 0],
      [0.045, 0.03],
      [0.022, 0.03],
      [0.022, 0],
    ],
    K.LINT,
    20,
  );
  v.rol([5.28, y + 0.03, -0.93], 0, 0.03, 0.012, K.MESSING, 18);
  v.doos(5.22, 5.36, y, y + 0.02, -0.965, -0.895, K.ZWART);
}
function achterwand(v) {
  const [a, b, c, d] = MEUBELS.rek;
  // rek met rollen cadeaupapier, met daaronder kastjes
  v.doos(a, b, 0.08, 0.9, c, d, K.MARINE);
  v.doos(a - 0.03, b, 0.9, 0.93, c - 0.02, d + 0.02, K.HOUT);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const w = (d - c) / n;
    v.doos(a - 0.006, a, 0.11, 0.88, c + i * w + 0.012, c + (i + 1) * w - 0.012, K.KAST);
    v.rol([a - 0.015, 0.8, c + (i + 0.5) * w], 0, 0.014, 0.012, K.MESSING, 12);
  }
  for (const z of [c, d - 0.03]) v.doos(b - 0.14, b, 0.93, 1.9, z, z + 0.03, K.HOUT);
  for (let i = 0; i < 4; i++) {
    const y = 1.08 + i * 0.21;
    v.rol([b - 0.12, y, (c + d) / 2], 2, 0.055, (d - c) / 2 - 0.12, K.ROL + i, 24);
    staaf(v, [b - 0.12, y, c + 0.03], [b - 0.12, y, d - 0.03], 0.012, K.MESSING);
  }
  v.doos(b - 0.2, b, 1.88, 1.91, c, d, K.HOUT);
  const [z0, z1, y0, y1] = POSTER;
  v.doos(b - 0.03, b, y0 - 0.02, y1 + 0.02, z0 - 0.02, z1 + 0.02, K.MESSING);
  v.vlak(
    [
      [b - 0.032, y0, z0],
      [b - 0.032, y0, z1],
      [b - 0.032, y1, z1],
      [b - 0.032, y1, z0],
    ],
    [-1, 0, 0],
    K.POSTER,
  );
}
function dozen(v) {
  const [a, b, c, d] = MEUBELS.dozen,
    kist = (x0, x1, y0, y1, z0, z1, open) => {
      v.doos(x0, x1, y0, y0 + 0.01, z0, z1, K.KARTON);
      for (const x of [x0, x1 - 0.008]) v.doos(x, x + 0.008, y0, y1, z0, z1, K.KARTON);
      for (const z of [z0, z1 - 0.008]) v.doos(x0, x1, y0, y1, z, z + 0.008, K.KARTON);
      if (!open) {
        v.doos(x0, x1, y1 - 0.008, y1, z0, z1, K.KARTON);
        v.doos(x0, x1, y1, y1 + 0.001, (z0 + z1) / 2 - 0.025, (z0 + z1) / 2 + 0.025, K.HOUT);
        return;
      }
      v.blok(
        [x0 - 0.05, y1 - 0.02, (z0 + z1) / 2],
        [0.055, 0.03, 0],
        [-0.002, 0.003, 0],
        [0, 0, (z1 - z0) / 2],
        K.KARTON,
      );
      v.blok(
        [x1 + 0.03, y1 + 0.05, (z0 + z1) / 2],
        [0.03, 0.055, 0],
        [0.003, -0.002, 0],
        [0, 0, (z1 - z0) / 2],
        K.KARTON,
      );
    };
  kist(a, b, 0, 0.42, c + 0.02, d, false);
  kist(a + 0.05, b - 0.08, 0.42, 0.78, c + 0.12, d - 0.12, true);
}
/** een boek: de kaft kijkt naar +x, het midden op nul */
export function boek() {
  const v = new Vorm(),
    [d, h, b] = BOEK.map((q) => q / 2);
  // de kaft steekt iets uit om de bladzijden
  for (const s of [-1, 1]) v.doos(s * d - 0.0012, s * d + 0.0012, -h, h, -b, b, 0);
  v.doos(-d, d, -h, h, b - 0.002, b, 0);
  v.doos(-d + 0.001, d - 0.001, -h + 0.004, h - 0.004, -b + 0.004, b - 0.002, 1);
  return v;
}
const [PD, PH, PB] = [0.034, 0.25, 0.185];
/** het vel cadeaupapier op de balie, met het midden op nul */
export function vel() {
  const v = new Vorm(),
    n = 14;
  for (let i = 0; i < n; i++) {
    const p = (q, z) => {
        const t = q / n - 0.5;
        // de randen krullen nog een beetje op
        return [t * 0.42, 0.002 + 0.9 * Math.max(0, Math.abs(t) - 0.38) ** 1.5, z];
      },
      [a, b] = [p(i, -0.27), p(i + 1, -0.27)],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy);
    v.vlak([a, b, p(i + 1, 0.27), p(i, 0.27)], [-dy / l, dx / l, 0], K.PAPIER);
  }
  return v;
}
/** het boek in papier, plat op nul */
export function pak() {
  const v = new Vorm();
  kussen(v, -PB / 2, PB / 2, 0, PD, -PH / 2, PH / 2, K.PAPIER, 0.1);
  return v;
}
/** het lint met een strik */
export function strik() {
  const v = new Vorm(),
    [b, h, d] = [PB / 2 + 0.001, PH / 2 + 0.001, PD + 0.001];
  v.doos(-b, b, -0.0005, d, -0.007, 0.007, K.LINT);
  v.doos(-0.007, 0.007, -0.0005, d, -h, h, K.LINT);
  const n = 12,
    lus = (r, m, open) => {
      const [c, s] = [Math.cos(r), Math.sin(r)];
      for (let i = 0; i < n; i++) {
        const p = (q, w) => {
            const t = q / n,
              u = open ? m * t : m * Math.sin(Math.PI * t) * (1 - 0.15 * t),
              y =
                d +
                (open
                  ? 0.012 * Math.sin(t * 5) + 0.004
                  : 0.004 + 0.034 * Math.sin(Math.PI * t) * (0.6 - 0.9 * Math.cos(Math.PI * t)) + 0.012 * t);
            return [c * u - s * w, Math.max(d, y), s * u + c * w];
          },
          [a, e] = [p(i, 0), p(i + 1, 0)],
          t = e.map((q, j) => q - a[j]),
          l = Math.hypot(...t) || 1,
          hor = Math.hypot(t[0], t[2]) || 1,
          nn = [(-t[1] * t[0]) / hor / l, hor / l, (-t[1] * t[2]) / hor / l];
        v.vlak([p(i, -0.008), p(i + 1, -0.008), p(i + 1, 0.008), p(i, 0.008)], nn, K.LINT);
      }
    };
  for (const r of [0.4, Math.PI - 0.4, Math.PI + 0.55, -0.55]) lus(r, 0.062, false);
  lus(1.2, 0.09, true);
  lus(1.9, 0.08, true);
  kussen(v, -0.011, 0.011, d, d + 0.02, -0.011, 0.011, K.LINT, 0.6);
  return v;
}
/** papieren tasje, de onderkant op nul */
export function tas(papier = K.KARTON, hengsel = K.MARINE) {
  const v = new Vorm();
  for (const s of [-1, 1]) {
    v.doos(s * 0.045 - 0.001, s * 0.045 + 0.001, 0, 0.3, -0.115, 0.115, papier);
    v.doos(-0.045, 0.045, 0, 0.3, s * 0.115 - 0.001, s * 0.115 + 0.001, papier);
    staaf(v, [s * 0.045, 0.29, -0.04], [s * 0.02, 0.38, -0.02], 0.003, hengsel);
    staaf(v, [s * 0.045, 0.29, 0.04], [s * 0.02, 0.38, 0.02], 0.003, hengsel);
    staaf(v, [s * 0.02, 0.38, -0.02], [s * 0.02, 0.38, 0.02], 0.003, hengsel);
  }
  v.doos(-0.045, 0.045, 0, 0.002, -0.115, 0.115, papier);
  return v;
}
