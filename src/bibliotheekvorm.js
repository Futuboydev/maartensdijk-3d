// De bibliotheek als vormen: kasten vol boeken, de balie, een leestafel, een kinderhoek en het boek dat je vasthoudt.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken of echte titels.
import { KASTBREED, KASTEN, LETTERS, MEUBELS, MIDDEN, VAK, ZAAL } from './bibliotheek.js';
import { doos, K as E, plant, stoel } from './eetvorm.js';
import { buis, neer } from './fietsmaakvorm.js';
import { bol, draai, kussen } from './koffiekamer.js';
import { Vorm } from './vorm.js';
import { toeval } from './winkelbeeld.js';

export const K = {
  ...E,
  BERK: 40, // licht hout van de kasten
  PAGINA: 41,
  SCHERM: 42,
  ZOEK: 43,
  POSTER: 44,
  ICOON: 45, // en de vier erna: het bord boven elke kast
  TAB: 50, // letters op de plank, en de vier erna
  KAFT: 55, // voorkant van het boek in je hand
  LAK: 56, // kleur van dat boek
  LASER: 57,
  TAPIJT: 58,
  BLAUW: 59,
  GEEL: 60,
  PAARS: 61,
  LUCHT: 62, // daklicht
  BOL: 63, // wereldbol
  KAP: 64, // lampenkap
  BOEK: 70, // en de negentien erna: ruggen in vijf reeksen van vier
};
const { diep: D, links: L, rechts: R, hoog: Y } = ZAAL;
export const PUI = [0.25, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [2.5, 2.35, 3.2],
  [3.0, 2.95, -2.2],
  [6.75, 2.2, 2.95],
  [9.2, 2.9, -2.6],
  [9.2, 2.9, 2.4],
];
export const BALIE = 1.02,
  TAFEL = 0.74,
  PLANK = 1.28, // de plank met de letters
  VOOR = D - 0.38, // voorkant van de kasten achterin
  SCHERM = [2.42, 1.2, 1.5, 3.25, 3.75],
  BORDJE = [0.34, 2.37, 2.79], // half breed, van en tot omhoog
  POSTER = [1.3, 3.2, 1.35, 2.25], // op de linkermuur
  DAKLICHT = [5.4, 8.0, -0.3, 1.5],
  SCANNER = [2.55, BALIE + 0.16, 2.75];
/** midden van letter i op de plank van kast j, naar rechts */
export const bijLetter = (j, i) => MIDDEN[j] + (i - (LETTERS.length - 1) / 2) * VAK;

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
/**
 * Een boek op een plank, alleen de kanten die je ziet. De kast staat langs z en kijkt naar s (-1 = naar de deur) als as 0 is, en langs x
 * als as 2 is. p = plek langs de kast, voor = voorkant van de plank
 */
function rug(v, as, voor, s, p, b, y, h, diep, k) {
  const op = (d, q, w) => (as ? [q, w, voor - s * d] : [voor - s * d, w, q]),
    n = (d, q, w) => (as ? [q, w, d * s] : [d * s, w, q]),
    f = (P, m, kk) =>
      v.vlak(
        P.map((q) => op(...q)),
        n(...m),
        kk,
      );
  f(
    [
      [0, p, y],
      [0, p + b, y],
      [0, p + b, y + h],
      [0, p, y + h],
    ],
    [1, 0, 0],
    k,
  );
  f(
    [
      [0, p, y + h],
      [0, p + b, y + h],
      [diep, p + b, y + h],
      [diep, p, y + h],
    ],
    [0, 0, 1],
    K.PAGINA,
  );
  f(
    [
      [0, p, y],
      [diep, p, y],
      [diep, p, y + h],
      [0, p, y + h],
    ],
    [0, -1, 0],
    k,
  );
  f(
    [
      [0, p + b, y],
      [diep, p + b, y],
      [diep, p + b, y + h],
      [0, p + b, y + h],
    ],
    [0, 1, 0],
    k,
  );
}
/** een plank vol boeken van a tot b; kleur geeft het materiaal, hoog = ruimte tot de volgende plank */
function rij(v, as, voor, s, a, b, y, hoog, diep, kleur, zaad) {
  let p = a + 0.006,
    i = 0;
  while (p < b - 0.03) {
    const q = toeval(i, zaad),
      w = 0.017 + 0.03 * toeval(i, zaad + 1),
      h = hoog * (0.62 + 0.28 * toeval(Math.floor(i / 3), zaad + 2) + 0.05 * q);
    if (q < 0.035)
      p += 0.08; // een gat waar een boek is uitgeleend
    else if (p + w < b) rug(v, as, voor + s * -0.012 * toeval(i, zaad + 3), s, p, w, y, h, diep, kleur(i, q));
    p += w + 0.0015;
    i++;
  }
}
/** een open kast van a tot b langs de muur, met planken op de hoogten in Y_ */
function kast(v, as, voor, s, a, b, top, Y_, diep, kleur, zaad) {
  const d = (q, w, y0, y1, k, v0 = 0, v1 = diep) => {
    const [e, f] = [voor - s * v0, voor - s * v1].sort((g, h) => g - h);
    if (as) v.doos(q, w, y0, y1, e, f, k);
    else v.doos(e, f, y0, y1, q, w, k);
  };
  d(a, a + 0.025, 0, top, K.BERK);
  d(b - 0.025, b, 0, top, K.BERK);
  d(a, b, top - 0.025, top, K.BERK);
  d(a, b, 0, 0.07, K.DONKER, 0.03);
  d(a, b, 0.07, top, K.BERK, diep - 0.012, diep);
  Y_.forEach((y, i) => {
    d(a, b, y - 0.022, y, K.BERK);
    rij(
      v,
      as,
      voor - s * 0.03,
      s,
      a + 0.027,
      b - 0.027,
      y,
      (Y_[i + 1] ?? top) - y - 0.03,
      diep - 0.07,
      kleur,
      zaad + i * 5,
    );
  });
}
const bont = (i, q) => K.BOEK + (Math.floor(q * 977) % 20);

export function zaal() {
  const v = new Vorm();
  doos(v, ZAAL, PUI);
  v.doos(0, D, 0, 0.08, L, L + 0.015, K.WIT);
  v.doos(0, D, 0, 0.08, R - 0.015, R, K.WIT);
  // een daklicht met een diepe rand
  {
    const [a, b, c, d] = DAKLICHT,
      y = Y - 0.16;
    v.vlak(
      [
        [a, Y - 0.01, c],
        [b, Y - 0.01, c],
        [b, Y - 0.01, d],
        [a, Y - 0.01, d],
      ],
      [0, -1, 0],
      K.LUCHT,
    );
    for (const [e, f, g, h] of [
      [a - 0.06, a, c - 0.06, d + 0.06],
      [b, b + 0.06, c - 0.06, d + 0.06],
      [a, b, c - 0.06, c],
      [a, b, d, d + 0.06],
      [(a + b) / 2 - 0.025, (a + b) / 2 + 0.025, c, d],
    ])
      v.doos(e, f, y, Y, g, h, K.WIT);
  }
  kasten(v);
  // hoge kasten links en rechts, lage in het midden
  const hoog = [0.1, 0.48, 0.84, 1.2, 1.56];
  for (let i = 0; i < 3; i++)
    kast(v, 2, MEUBELS.links[3], 1, 3.9 + i * 2, 5.9 + i * 2, 1.94, hoog, 0.36, bont, 100 + i * 31);
  for (let i = 0; i < 2; i++)
    kast(v, 2, MEUBELS.rechts[2], -1, 1.2 + i * 2.1, 3.3 + i * 2.1, 1.94, hoog, 0.36, bont, 200 + i * 31);
  for (const s of ['laag1', 'laag2']) {
    const [a, b, c, d] = MEUBELS[s];
    for (const q of [-1, 1])
      kast(
        v,
        0,
        q < 0 ? a : b,
        q,
        c,
        d,
        1.16,
        [0.1, 0.47, 0.82],
        0.25,
        bont,
        s === 'laag1' ? 300 + q * 20 : 360 + q * 20,
      );
    // een paar boeken rechtop bovenop
    for (let i = 0; i < 4; i++) open(v, [(a + b) / 2, 1.16, c + 0.35 + i * 0.5], K.BOEK + ((i * 5 + 3) % 20));
  }
  balie(v);
  kar(v);
  leestafel(v);
  kinderhoek(v);
  zoekplek(v);
  const [a, b, c, d] = MEUBELS.plant;
  plant(v, (a + b) / 2, (c + d) / 2, 1.5);
  {
    const [e, f, y0, y1] = POSTER;
    v.doos(e - 0.03, f + 0.03, y0 - 0.03, y1 + 0.03, L, L + 0.03, K.BERK);
    vlakz(v, L + 0.032, y0, y1, e, f, 1, K.POSTER);
  }
  // ronde vilten panelen tegen de galm, en een klok bij de kinderhoek
  for (const [x, y, r, k] of [
    [6.3, 2.05, 0.36, K.BLAUW],
    [7.05, 1.8, 0.24, K.GEEL],
    [7.75, 2.15, 0.42, K.GROEN],
    [8.6, 1.9, 0.28, K.ROOD],
  ])
    v.rol([x, y, R - 0.02], 2, r, 0.02, k, 48);
  for (const [z, y, r, k] of [
    [2.5, 2.1, 0.3, K.GEEL],
    [3.2, 1.8, 0.22, K.BLAUW],
    [3.85, 2.15, 0.36, K.ROOD],
  ])
    v.rol([0.02, y, z], 0, r, 0.02, k, 48);
  v.rol([0.02, 2.2, -2.6], 0, 0.2, 0.02, K.DONKER, 40);
  v.rol([0.03, 2.2, -2.6], 0, 0.18, 0.012, K.WIT, 40);
  for (const [a, b, d] of [
    [0.06, 0.07, 0.008],
    [-0.13, 0.05, 0.006],
  ])
    buis(v, [0.046, 2.2, -2.6], [0.046, 2.2 + b, -2.6 + a], d, K.DONKER, 6);
  // hanglampen boven de balie en de tafel, en ronde lampen tegen het plafond
  for (const z of [2.5, 3.3, 4.1]) hanglamp(v, [2.55, 2.3, z], 0.11);
  hanglamp(v, [6.75, 2.0, 2.95], 0.28);
  for (const [x, z] of [
    [3.0, -2.2],
    [9.2, -2.6],
    [9.2, 2.4],
    [1.4, 4.6],
    [4.6, 5.0],
    [6.3, -2.0],
  ]) {
    v.rol([x, Y - 0.035, z], 1, 0.24, 0.035, K.WIT, 32);
    v.rol([x, Y - 0.07, z], 1, 0.215, 0.003, K.LAMP, 32);
  }
  return v;
}
function hanglamp(v, [x, y, z], r) {
  buis(v, [x, y + r * 0.8, z], [x, Y, z], 0.004, K.ZWART, 5);
  draai(
    v,
    [x, y, z],
    [
      [r, 0],
      [r * 0.97, r * 0.25],
      [r * 0.7, r * 0.65],
      [r * 0.2, r * 0.88],
      [0, r * 0.9],
    ],
    K.KAP,
    28,
  );
  bol(v, [x, y + r * 0.25, z], [r * 0.32, r * 0.32, r * 0.32], K.LAMP, 10);
}
/** de vijf kasten achterin, elk met een eigen kleur, een bord en letters op de plank */
function kasten(v) {
  KASTEN.forEach((_, j) => {
    const a = MIDDEN[j] - KASTBREED / 2,
      b = a + KASTBREED;
    kast(
      v,
      0,
      VOOR,
      -1,
      a,
      b,
      2.22,
      [0.1, 0.49, 0.88, PLANK, 1.68, 1.96],
      0.38,
      (i, q) => K.BOEK + j * 4 + (Math.floor(q * 977) % 4),
      400 + j * 37,
    );
    // de letters steken iets naar voren
    vlakx(v, VOOR - 0.012, PLANK - 0.062, PLANK - 0.004, MIDDEN[j] - 4 * VAK, MIDDEN[j] + 4 * VAK, -1, K.TAB + j);
    v.doos(VOOR - 0.011, VOOR, PLANK - 0.064, PLANK - 0.002, MIDDEN[j] - 4 * VAK, MIDDEN[j] + 4 * VAK, K.WIT);
    const [h, y0, y1] = BORDJE;
    v.doos(VOOR - 0.03, VOOR, y0 - 0.02, y1 + 0.02, MIDDEN[j] - h - 0.02, MIDDEN[j] + h + 0.02, K.BERK);
    for (const s of [-1, 1])
      v.doos(VOOR - 0.02, VOOR, 2.2, y0, MIDDEN[j] + s * 0.25 - 0.012, MIDDEN[j] + s * 0.25 + 0.012, K.BERK);
    vlakx(v, VOOR - 0.032, y0, y1, MIDDEN[j] - h, MIDDEN[j] + h, -1, K.ICOON + j);
  });
}
/** een boek dat half open rechtop staat, met de kaft naar de deur */
function open(v, [x, y, z], k) {
  const h = 0.24;
  for (const s of [-1, 1]) {
    const P = [
      [x, y, z],
      [x + 0.06, y, z + s * 0.15],
      [x + 0.06, y + h, z + s * 0.15],
      [x, y + h, z],
    ];
    v.vlak(P, [-0.93, 0, s * 0.37], k);
    v.vlak(
      P.map(([a, b, c]) => [a + 0.006, b, c]),
      [0.93, 0, -s * 0.37],
      K.PAGINA,
    );
  }
}
/** liggend boek, r = gedraaid */
function plat(v, [x, y, z], [b, h, d], k, r = 0) {
  const w = new Vorm();
  w.doos(-b / 2, b / 2, 0, 0.003, -d / 2, d / 2, k);
  w.doos(-b / 2, b / 2, h - 0.003, h, -d / 2, d / 2, k);
  w.doos(-b / 2, -b / 2 + 0.003, 0, h, -d / 2, d / 2, k);
  w.doos(-b / 2 + 0.003, b / 2 - 0.005, 0.003, h - 0.003, -d / 2 + 0.005, d / 2 - 0.005, K.PAGINA);
  neer(v, w, [x, y, z], r);
}
function balie(v) {
  const [a, b, c, d] = MEUBELS.balie;
  v.doos(a + 0.06, b - 0.05, 0, 0.1, c + 0.05, d - 0.05, K.ZWART);
  v.doos(a + 0.03, b, 0.1, BALIE - 0.04, c + 0.02, d - 0.02, K.WIT);
  // de voorkant is een rij ronde houten latten
  for (let z = c + 0.05; z < d - 0.03; z += 0.062)
    buis(v, [a + 0.03, 0.1, z], [a + 0.03, BALIE - 0.04, z], 0.024, K.BERK, 8);
  v.doos(a - 0.04, b + 0.03, BALIE - 0.04, BALIE, c - 0.02, d + 0.02, K.BERK);
  const [x, y0, y1, r0, r1] = SCHERM;
  v.doos(x - 0.08, x + 0.1, BALIE, BALIE + 0.01, 3.38, 3.62, K.ZWART);
  buis(v, [x - 0.02, BALIE, 3.5], [x - 0.02, y0 + 0.1, 3.5], 0.014, K.ZWART, 8);
  kussen(v, x - 0.035, x - 0.004, y0 - 0.015, y1 + 0.015, r0 - 0.015, r1 + 0.015, K.ZWART, 0.1);
  vlakx(v, x - 0.001, y0, y1, r0, r1, 1, K.SCHERM);
  v.doos(2.62, 2.76, BALIE, BALIE + 0.014, 3.3, 3.7, K.ZWART);
  // de scanner op een voetje
  const [sx, sy, sz] = SCANNER;
  v.rol([sx - 0.1, BALIE + 0.008, sz], 1, 0.06, 0.008, K.ZWART, 20);
  buis(v, [sx - 0.1, BALIE, sz], [sx - 0.1, sy + 0.05, sz], 0.009, K.STAAL, 8);
  kussen(v, sx - 0.13, sx - 0.02, sy + 0.03, sy + 0.085, sz - 0.04, sz + 0.04, K.ZWART, 0.4);
  // een stapel boeken, pennen en een bakje boekenleggers
  let y = BALIE;
  for (let i = 0; i < 4; i++) {
    const h = 0.022 + 0.014 * toeval(i, 9);
    plat(v, [2.5, y, 4.15], [0.15, h, 0.21], K.BOEK + ((i * 7 + 2) % 20), 0.25 * (toeval(i, 8) - 0.5));
    y += h;
  }
  v.rol([2.35, BALIE + 0.05, 2.32], 1, 0.035, 0.05, K.BLAUW, 16);
  for (let i = 0; i < 4; i++)
    buis(
      v,
      [2.35, BALIE + 0.04, 2.32],
      [2.33 + 0.02 * i, BALIE + 0.17, 2.3 + 0.014 * i],
      0.004,
      i % 2 ? K.ROOD : K.GEEL,
      5,
    );
}
/** een boekenkar op wieltjes */
function kar(v) {
  const [a, b, c, d] = MEUBELS.kar;
  for (const y of [0.2, 0.6]) {
    v.doos(a + 0.02, b - 0.02, y, y + 0.02, c + 0.02, d - 0.02, K.ROOD);
    for (const s of [-1, 1])
      rij(v, 2, s < 0 ? c + 0.03 : d - 0.03, s, a + 0.05, b - 0.05, y + 0.02, 0.31, 0.18, bont, 500 + y * 50 + s * 9);
  }
  for (const x of [a + 0.02, b - 0.02])
    for (const z of [c + 0.03, d - 0.03]) {
      buis(v, [x, 0.06, z], [x, 1.0, z], 0.012, K.STAAL, 8);
      v.rol([x, 0.045, z], 2, 0.045, 0.014, K.ZWART, 14);
    }
  for (const x of [a + 0.02, b - 0.02]) buis(v, [x, 1.0, c + 0.03], [x, 1.0, d - 0.03], 0.012, K.STAAL, 8);
}
function leestafel(v) {
  const [x, z] = [6.75, 2.95];
  v.rol([x, TAFEL - 0.018, z], 1, 0.6, 0.018, K.BERK, 48);
  buis(v, [x, 0.02, z], [x, TAFEL - 0.03, z], 0.045, K.ZWART, 16);
  v.rol([x, 0.015, z], 1, 0.3, 0.015, K.ZWART, 32);
  for (let i = 0; i < 4; i++) {
    const w = new Vorm(),
      h = Math.PI / 4 + (i * Math.PI) / 2;
    stoel(w, 0, 0, 1);
    neer(v, w, [x + 0.78 * Math.cos(h), 0, z + 0.78 * Math.sin(h)], h);
  }
  plat(v, [6.55, TAFEL, 2.75], [0.17, 0.03, 0.23], K.BOEK + 1, 0.5);
  plat(v, [6.56, TAFEL + 0.03, 2.76], [0.15, 0.022, 0.21], K.BOEK + 14, 0.2);
  // een opengeslagen boek
  for (const s of [-1, 1]) {
    v.vlak(
      [
        [6.85, TAFEL + 0.02, 3.15],
        [6.85, TAFEL + 0.008, 3.15 + s * 0.16],
        [7.07, TAFEL + 0.008, 3.15 + s * 0.16],
        [7.07, TAFEL + 0.02, 3.15],
      ],
      [0, 1, s * 0.07],
      K.PAGINA,
    );
    v.doos(
      6.845,
      7.075,
      TAFEL,
      TAFEL + 0.006,
      3.15 + Math.min(0, s * 0.165),
      3.15 + Math.max(0, s * 0.165),
      K.BOEK + 9,
    );
  }
  // een wereldbol
  const [bx, bz] = [6.95, 2.72];
  v.rol([bx, TAFEL + 0.01, bz], 1, 0.07, 0.01, K.DONKER, 20);
  buis(v, [bx, TAFEL, bz], [bx, TAFEL + 0.08, bz], 0.008, K.STAAL, 8);
  bol(v, [bx, TAFEL + 0.2, bz], [0.11, 0.11, 0.11], K.BOL, 20);
}
function kinderhoek(v) {
  // een rond kleed, twee zitzakken, een bak prentenboeken en een stapel blokken
  v.rol([2.2, 0.006, -2.9], 1, 1.35, 0.006, K.TAPIJT, 64);
  for (const [s, k] of [
    ['zak1', K.GEEL],
    ['zak2', K.PAARS],
  ]) {
    const [a, b, c, d] = MEUBELS[s],
      [x, z] = [(a + b) / 2, (c + d) / 2];
    bol(v, [x, 0.17, z], [0.4, 0.2, 0.4], k, 20);
    bol(v, [x - 0.1, 0.36, z], [0.27, 0.3, 0.31], k, 20);
  }
  const [a, b, c, d] = MEUBELS.bakken;
  for (const y of [0, 1]) v.doos(a + y * 0.0, b, 0.12 + y * 0.0, 0.14, c, d, K.BERK);
  for (const x of [a, b - 0.02]) v.doos(x, x + 0.02, 0.12, 0.5, c, d, K.BERK);
  for (let i = 0; i < 4; i++)
    v.doos(a, b, 0.12, 0.5, c + (i * (d - c - 0.02)) / 3, c + (i * (d - c - 0.02)) / 3 + 0.02, K.BERK);
  for (const x of [a + 0.03, b - 0.03])
    for (const z of [c + 0.03, d - 0.03]) buis(v, [x, 0, z], [x, 0.13, z], 0.02, K.BERK, 10);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 6; j++) {
      // prentenboeken staan schuin achter elkaar met de kaft naar voren
      const x = b - 0.06 - j * 0.065,
        z = c + 0.27 + i * 0.527,
        h = 0.3 + 0.06 * toeval(i, j),
        w = 0.17 + 0.04 * toeval(j, i);
      v.vlak(
        [
          [x, 0.15, z - w],
          [x, 0.15, z + w],
          [x - 0.07, 0.16 + h, z + w],
          [x - 0.07, 0.16 + h, z - w],
        ],
        [0.97, 0.22, 0],
        K.BOEK + ((i * 7 + j * 3) % 20),
      );
      v.vlak(
        [
          [x - 0.01, 0.15, z - w],
          [x - 0.01, 0.15, z + w],
          [x - 0.08, 0.16 + h, z + w],
          [x - 0.08, 0.16 + h, z - w],
        ],
        [-0.97, -0.22, 0],
        K.PAGINA,
      );
    }
  [K.ROOD, K.BLAUW, K.GEEL, K.GROEN].forEach((k, i) => {
    const w = new Vorm();
    w.doos(-0.06, 0.06, 0, 0.12, -0.06, 0.06, k);
    neer(
      v,
      w,
      i < 3
        ? [1.6 + (i % 2) * 0.07, 0.012 + (i === 2 ? 0.12 : 0), -2.2 + i * 0.09 - (i === 2 ? 0.1 : 0)]
        : [1.95, 0.012, -2.05],
      i * 0.5,
    );
  });
}
/** twee schermen om een boek op te zoeken */
function zoekplek(v) {
  const [a, b, c, d] = MEUBELS.zoek;
  v.doos(a, b, TAFEL - 0.035, TAFEL, c, d, K.BERK);
  for (const x of [a + 0.03, b - 0.05]) v.doos(x, x + 0.025, 0, TAFEL - 0.03, c + 0.05, d, K.WIT);
  for (const x of [6.8, 8.2]) {
    v.doos(x - 0.13, x + 0.13, TAFEL, TAFEL + 0.01, 6.2, 6.38, K.ZWART);
    buis(v, [x, TAFEL, 6.3], [x, TAFEL + 0.2, 6.3], 0.015, K.ZWART, 8);
    kussen(v, x - 0.27, x + 0.27, TAFEL + 0.12, TAFEL + 0.46, 6.24, 6.27, K.ZWART, 0.1);
    vlakz(v, 6.238, TAFEL + 0.135, TAFEL + 0.445, x - 0.255, x + 0.255, -1, K.ZOEK);
    v.doos(x - 0.2, x + 0.2, TAFEL, TAFEL + 0.014, 5.98, 6.1, K.ZWART);
    kussen(v, x + 0.27, x + 0.33, TAFEL, TAFEL + 0.03, 5.99, 6.09, K.ZWART, 0.4);
    // een krukje ervoor, half onder de tafel
    v.rol([x, 0.46, 6.0], 1, 0.17, 0.02, K.BLAUW, 24);
    for (let i = 0; i < 4; i++) {
      const h = 0.785 + i * 1.571;
      buis(
        v,
        [x + 0.1 * Math.cos(h), 0.45, 6.0 + 0.1 * Math.sin(h)],
        [x + 0.17 * Math.cos(h), 0, 6.0 + 0.17 * Math.sin(h)],
        0.012,
        K.BERK,
        8,
      );
    }
  }
}
/** het boek dat je vasthoudt: rug naar -z, voorkant naar -x, rechtop en het midden op 0 */
export const MAATBOEK = [0.034, 0.235, 0.165];
export function boek() {
  const v = new Vorm(),
    [d, h, b] = MAATBOEK.map((q) => q / 2);
  v.doos(-d, -d + 0.003, -h, h, -b, b, K.LAK);
  v.doos(d - 0.003, d, -h, h, -b, b, K.LAK);
  v.doos(-d, d, -h, h, -b, -b + 0.003, K.LAK);
  v.doos(-d + 0.003, d - 0.003, -h + 0.005, h - 0.005, -b + 0.003, b - 0.006, K.PAGINA);
  vlakx(v, -d - 0.0006, -h, h, -b, b, -1, K.KAFT);
  return v;
}
/** de rode streep van de scanner */
export function streep() {
  const v = new Vorm();
  v.doos(-0.001, 0.001, -0.001, 0.001, -0.075, 0.075, K.LASER);
  return v;
}
/** een hand met een wijzende vinger, punt op 0, wijst naar +x */
export function vinger() {
  const v = new Vorm();
  v.I.push(
    v.punt([0, 0.0, 0], [-1, 0, 0], K.LASER),
    v.punt([0, -0.05, -0.035], [-1, 0, 0], K.LASER),
    v.punt([0, -0.05, 0.035], [-1, 0, 0], K.LASER),
  );
  return v;
}
