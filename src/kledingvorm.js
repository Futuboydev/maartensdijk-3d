// De kledingwinkel als vormen: kleren aan hangers, poppen in de etalage, de paskamers met een spiegel en de naaimachine.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { muur, vloer } from './bakkervorm.js';
import { tas as draagtas } from './boekvorm.js';
import { MEUBELS, REKKEN, vakmidden, ZAAL } from './kledingwinkel.js';
import { kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';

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
  POP: 11, // etalagepop
  GORDIJN: 12,
  TAPIJT: 13, // in de paskamers
  PAPIER: 14,
  MACHINE: 15,
  STOF: 20, // twaalf kleuren: trui, broek en shirt, elk vier
  DECOR: 32, // zes kleuren voor jurken, stapels en klosjes garen
  LOS: 40, // wat je verkoopt; de kleur staat in uStuk
  LAP: 41, // de zoom onder de naaimachine
};
const { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL;
export const PUI = [0.5, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [1.9, 2.75, -2.9],
  [1.9, 2.75, 2.9],
  [4.3, 2.75, -2.2],
  [4.3, 2.75, 1.6],
  [6.2, 2.7, 2.6],
];
export const BANK = 0.98, // toonbank
  TAFEL = 0.78, // naaitafel
  NAALD = [7.05, TAFEL + 0.022, 3.5],
  /** zo ver schuift de stof tot de speld */
  LENGTE = 0.25,
  HOK = [5.97, -3.717, -2.683], // gordijn van de middelste paskamer
  SPIEGEL = [4.76, 5.74, 0.12, 2.12],
  SPIEGELVLAK = -H - 0.02,
  BORD = [0.95, 3.35, 1.95, 2.5]; // achterwand
const SCHOTTEN = [-4.75, HOK[1], HOK[2], -1.65];

/** een gladde buis van platte ringen: elke rij is [x, y, z, half zo breed in z, half zo dik in x] */
function buis(v, rijen, k, n = 10) {
  const eerste = v.K.length;
  rijen.forEach(([x, y, z, b, d], i) => {
    const o = rijen[Math.max(0, i - 1)],
      w = rijen[Math.min(rijen.length - 1, i + 1)],
      helling = (w[3] - o[3]) / (Math.abs(o[1] - w[1]) || 1);
    for (let q = 0; q <= n; q++) {
      const h = (q / n) * Math.PI * 2,
        [c, s] = [Math.cos(h), Math.sin(h)],
        m = [s / d, helling / b, c / b],
        l = Math.hypot(...m);
      v.punt(
        [x + s * d, y, z + c * b],
        m.map((e) => e / l),
        k,
      );
    }
  });
  for (let i = 0; i + 1 < rijen.length; i++)
    for (let q = 0; q < n; q++) {
      const a = eerste + i * (n + 1) + q,
        b = a + n + 1;
      v.I.push(a, b, b + 1, a, b + 1, a + 1);
    }
}
/** een kledingstuk, hangend vanaf [x, y, z] (de haak), plat in x */
export function kleding(v, soort, [x, y, z], k, hanger = true, n = 10) {
  const r = (dy, dz, b, d) => [x, y + dy, z + dz, b, d];
  if (soort === 'broek') {
    buis(
      v,
      [r(-0.1, 0, 0.19, 0.026), r(-0.14, 0, 0.192, 0.03), r(-0.25, 0, 0.215, 0.04), r(-0.37, 0, 0.215, 0.04)],
      k,
      n,
    );
    for (const s of [-1, 1])
      buis(
        v,
        [
          r(-0.33, s * 0.1, 0.115, 0.04),
          r(-0.5, s * 0.108, 0.1, 0.038),
          r(-0.8, s * 0.118, 0.082, 0.034),
          r(-1.08, s * 0.126, 0.078, 0.032),
          r(-1.085, s * 0.126, 0.066, 0.022),
        ],
        k,
        n,
      );
  } else {
    const trui = soort === 'trui';
    buis(
      v,
      [
        r(-0.075, 0, 0.07, 0.03),
        r(-0.1, 0, 0.085, 0.042),
        r(-0.115, 0, 0.13, 0.044),
        r(-0.15, 0, 0.205, 0.046),
        r(-0.22, 0, 0.235, 0.05),
        r(-0.42, 0, 0.225, 0.05),
        r(-0.66, 0, 0.232, 0.055),
        ...(trui ? [r(-0.68, 0, 0.215, 0.046), r(-0.74, 0, 0.212, 0.045)] : [r(-0.72, 0, 0.235, 0.055)]),
      ],
      k,
      n,
    );
    for (const s of [-1, 1])
      buis(
        v,
        trui
          ? [
              r(-0.14, s * 0.185, 0.035, 0.03),
              r(-0.19, s * 0.215, 0.055, 0.04),
              r(-0.4, s * 0.255, 0.05, 0.038),
              r(-0.66, s * 0.285, 0.042, 0.034),
              r(-0.675, s * 0.286, 0.034, 0.028),
              r(-0.72, s * 0.29, 0.033, 0.027),
            ]
          : [r(-0.14, s * 0.185, 0.035, 0.03), r(-0.19, s * 0.222, 0.062, 0.042), r(-0.33, s * 0.262, 0.07, 0.042)],
        k,
        n,
      );
  }
  if (!hanger) return;
  staaf(v, [x, y - 0.075, z], [x, y + 0.012, z], 0.003, K.STAAL);
  if (soort === 'broek') {
    staaf(v, [x, y - 0.075, z - 0.18], [x, y - 0.075, z + 0.18], 0.005, K.STAAL);
    for (const s of [-1, 1])
      v.doos(x - 0.014, x + 0.014, y - 0.115, y - 0.07, z + s * 0.16 - 0.014, z + s * 0.16 + 0.014, K.ZWART);
  } else for (const s of [-1, 1]) staaf(v, [x, y - 0.075, z], [x, y - 0.135, z + s * 0.17], 0.007, K.HOUT);
}
/** opgevouwen: een kraag, en lagen stof */
export function gevouwen(v, [x, y, z], k, h = 0.055) {
  kussen(v, x - 0.15, x + 0.15, y, y + h * 0.56, z - 0.125, z + 0.125, k, 0.25);
  kussen(v, x - 0.147, x + 0.148, y + h * 0.46, y + h, z - 0.122, z + 0.122, k, 0.25);
}
/** los, met de haak op nul */
export function los(soort) {
  const v = new Vorm();
  kleding(v, soort, [0, 0, 0], K.LOS, false, 20);
  return v;
}
/** de hanger alleen: die heb je in de hand */
export function hanger() {
  const v = new Vorm();
  staaf(v, [0, -0.075, 0], [0, 0.03, 0], 0.003, K.STAAL);
  staaf(v, [0, 0.03, 0], [0, 0.05, 0.02], 0.003, K.STAAL);
  staaf(v, [0, 0.05, 0.02], [0, 0.035, 0.04], 0.003, K.STAAL);
  for (const s of [-1, 1]) staaf(v, [0, -0.075, 0], [0, -0.135, s * 0.17], 0.007, K.HOUT);
  return v;
}
export function pakje() {
  const v = new Vorm();
  gevouwen(v, [0, 0, 0], K.LOS);
  return v;
}
export const tas = () => draagtas(K.PAPIER, K.ZWART);
/** een te lange pijp of mouw: een rand stof die opstroopt */
export function rand() {
  const v = new Vorm();
  buis(
    v,
    [
      [0, 0.1, 0, 0.055, 0.055],
      [0, 0.07, 0, 0.068, 0.07],
      [0, 0.045, 0, 0.06, 0.06],
      [0, 0.02, 0, 0.074, 0.078],
      [0, -0.02, 0, 0.07, 0.074],
    ],
    K.LOS,
    16,
  );
  return v;
}
/** de stof onder de naald; x = 0 is waar je begint, de speld zit op -LENGTE */
export function lap() {
  const v = new Vorm();
  const m = 16;
  for (let i = 0; i < m; i++) {
    const a = -0.32 + (i * 0.36) / m,
      b = a + 0.36 / m;
    v.vlak(
      [
        [a, 0, -0.16],
        [b, 0, -0.16],
        [b, 0, 0.05],
        [a, 0, 0.05],
      ],
      [0, 1, 0],
      K.LAP,
    );
  }
  // de rest van het kledingstuk ligt ernaast op een hoop
  kussen(v, -0.3, 0.03, 0, 0.07, -0.36, -0.14, K.LOS, 0.6);
  kussen(v, -0.27, -0.06, 0.03, 0.11, -0.34, -0.18, K.LOS, 0.7);
  // de speld
  staaf(v, [-LENGTE, 0.004, -0.05], [-LENGTE, 0.008, 0.07], 0.0015, K.STAAL);
  kussen(v, -LENGTE - 0.006, -LENGTE + 0.006, 0.002, 0.014, 0.065, 0.077, K.DECOR + 1, 1);
  return v;
}
export function naald() {
  const v = new Vorm();
  staaf(v, [0, 0, 0], [0, 0.07, 0], 0.0018, K.STAAL);
  staaf(v, [0, 0.045, 0], [0, 0.12, 0], 0.006, K.STAAL);
  return v;
}
/** een geplooid gordijn van z = 0 tot 1; wordt in de breedte geschaald */
export function gordijn(v = new Vorm(), x = 0, van = 0, tot = 1, plooien = 9) {
  const n = plooien * 8,
    eerste = v.K.length;
  for (let i = 0; i <= n; i++) {
    const h = (i / n) * plooien * Math.PI * 2,
      z = van + ((tot - van) * i) / n,
      nz = (-Math.cos(h) * 0.028 * plooien * 6.28) / Math.max(0.3, tot - van),
      l = Math.hypot(1, nz);
    for (const [y, m] of [
      [0.06, 1],
      [2.05, 0.7],
    ])
      v.punt([x + 0.028 * m * Math.sin(h), y, z], [-1 / l, 0, -nz / l], K.GORDIJN);
  }
  for (let i = 0; i < n; i++) {
    const a = eerste + i * 2;
    v.I.push(a, a + 2, a + 3, a, a + 3, a + 1);
  }
  return v;
}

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
  wand(1, -H, 1, 0, D, [SPIEGEL]);
  wand(1, H, -1, 0, D);
  wand(0, D, -1, -H, H);
  for (const [a, b] of ruiten) {
    ruit(g0, g1, a, b);
    for (const z of [a, a < 0 ? -half : half, b]) v.doos(-0.13, 0.03, g0, g1, z - 0.03, z + 0.03, K.ZWART);
    for (const y of [g0, gr, g1]) v.doos(-0.13, 0.03, y - 0.025, y + 0.025, a, b, K.ZWART);
  }
  for (const s of [-1, 1]) {
    v.doos(-0.1, 0.02, 0, g1, s * DB - 0.03, s * DB + 0.03, K.ZWART);
    v.doos(-0.09, -0.04, 0.08, DH - 0.03, s * (DB - 0.07) - 0.045, s * (DB - 0.07) + 0.045, K.ZWART);
  }
  for (const y of [DH, g1]) v.doos(-0.1, 0.02, y - 0.03, y + 0.03, -DB, DB, K.ZWART);
  v.doos(-0.09, -0.04, 0.02, 0.36, -DB, DB, K.ZWART);
  v.doos(-0.09, -0.04, DH - 0.14, DH - 0.03, -DB, DB, K.ZWART);
  ruit(0.36, DH - 0.14, -DB, DB);
  ruit(DH + 0.03, g1, -DB, DB);
  staaf(v, [0, 0.9, DB - 0.16], [0, 1.4, DB - 0.16], 0.014, K.STAAL);
  // etalage: een podium met poppen in jurken
  for (const [a, b, c, d] of [MEUBELS.etalageL, MEUBELS.etalageR]) {
    v.doos(a, b, 0, 0.16, c, d, K.WIT);
    v.doos(b - 0.02, b + 0.004, 0.02, 0.05, c, d, K.ZWART);
    for (let i = 0; i < 3; i++) {
      const s = Math.sign(c);
      pop(v, 0.5 + 0.08 * (i % 2), 0.16, s * (1.45 + i * 1.3), s > 0 ? i : 5 - i, 0);
    }
  }
  rekken(v);
  tafel(v);
  hokken(v);
  toonbank(v);
  naaihoek(v);
  // de lijst om de spiegel
  {
    const [a, b, y0, y1] = SPIEGEL,
      z = -H;
    for (const [c, d, e, f] of [
      [a - 0.05, a, y0 - 0.05, y1 + 0.05],
      [b, b + 0.05, y0 - 0.05, y1 + 0.05],
      [a, b, y0 - 0.05, y0],
      [a, b, y1, y1 + 0.05],
    ])
      v.doos(c, d, e, f, z - 0.018, z + 0.035, K.HOUT);
  }
  // spotjes in het plafond
  for (const l of [1.2, 2.7, 4.2, 5.4]) for (const r of [-3.6, -1.3, 1.3, 3.6]) spot(v, l, r);
  for (const r of [1.2, 2.6, 4.0]) spot(v, 6.5, r);
  return v;
}
function spot(v, l, r) {
  v.rol([l, Y - 0.006, r], 1, 0.075, 0.006, K.WIT, 16);
  v.rol([l, Y - 0.013, r], 1, 0.055, 0.002, K.LAMP, 16);
}
function pop(v, x, y, z, kleur) {
  const r = (h, b, d, dz = 0) => [x, y + h, z + dz, b, d];
  for (const s of [-1, 1]) {
    buis(
      v,
      [
        r(0.0, 0.035, 0.06, s * 0.08),
        r(0.06, 0.03, 0.035, s * 0.08),
        r(0.3, 0.045, 0.05, s * 0.08),
        r(0.48, 0.045, 0.05, s * 0.085),
        r(0.86, 0.07, 0.075, s * 0.085),
      ],
      K.POP,
      12,
    );
    buis(
      v,
      [
        r(0.7, 0.022, 0.03, s * 0.3),
        r(0.85, 0.027, 0.028, s * 0.29),
        r(1.08, 0.033, 0.035, s * 0.245),
        r(1.33, 0.042, 0.045, s * 0.19),
        r(1.39, 0.03, 0.03, s * 0.165),
      ],
      K.POP,
      12,
    );
  }
  buis(v, [r(1.3, 0.12, 0.08), r(1.39, 0.15, 0.065), r(1.43, 0.06, 0.05), r(1.52, 0.045, 0.045)], K.POP, 16);
  kussen(v, x - 0.09, x + 0.09, y + 1.49, y + 1.73, z - 0.075, z + 0.075, K.POP, 0.95);
  // de jurk
  buis(
    v,
    [
      r(0.58, 0.27, 0.2),
      r(0.72, 0.24, 0.175),
      r(0.9, 0.195, 0.145),
      r(1.02, 0.14, 0.11),
      r(1.12, 0.145, 0.115),
      r(1.25, 0.165, 0.125),
      r(1.34, 0.165, 0.095),
      r(1.4, 0.13, 0.07),
      r(1.415, 0.1, 0.06),
    ],
    K.DECOR + kleur,
    28,
  );
  v.rol([x, y + 0.008, z], 1, 0.17, 0.008, K.STAAL, 24);
}
function rekken(v) {
  for (const [soort, s] of [
    ['trui', -1],
    ['broek', 1],
  ]) {
    const [a, b] = MEUBELS[soort === 'trui' ? 'truien' : 'broeken'],
      z = s * 4.44,
      y = soort === 'trui' ? 1.5 : 1.62;
    staaf(v, [a + 0.02, y, z], [b - 0.02, y, z], 0.014, K.STAAL);
    for (const x of [a + 0.03, (a + b) / 2, b - 0.03]) {
      staaf(v, [x, y, z], [x, y, s * H], 0.011, K.STAAL);
      staaf(v, [x, 0.1, s * (H - 0.02)], [x, 2.0, s * (H - 0.02)], 0.014, K.STAAL);
    }
    // een plank erboven met stapels, en schoenendozen eronder
    v.doos(a, b, 1.8, 1.83, Math.min(s * 4.3, s * H), Math.max(s * 4.3, s * H), K.HOUT);
    REKKEN[soort].forEach((_, i) => {
      const k = K.STOF + (soort === 'trui' ? 0 : 4) + i,
        m = vakmidden(soort, i);
      for (let q = 0; q < 8; q++) kleding(v, soort, [m - 0.29 + q * 0.083, y + 0.014, z + 0.008 * ((q * 7) % 3)], k);
      for (const d of [-0.18, 0.18])
        for (let q = 0; q < 3; q++) gevouwenPlat(v, [m + d, 1.83 + q * 0.055, s * 4.53], k);
    });
  }
  // het losse rek met shirts, met een plank eronder
  const [a, b, c, d] = MEUBELS.shirts,
    z = (c + d) / 2,
    y = 1.48;
  staaf(v, [a, y, z], [b, y, z], 0.014, K.STAAL);
  for (const x of [a + 0.02, b - 0.02]) {
    staaf(v, [x, 0.07, z], [x, y, z], 0.016, K.STAAL);
    staaf(v, [x, 0.07, c + 0.03], [x, 0.07, d - 0.03], 0.016, K.STAAL);
    for (const r of [c + 0.06, d - 0.06]) v.rol([x, 0.035, r], 0, 0.035, 0.012, K.ZWART, 14);
  }
  v.doos(a, b, 0.2, 0.225, c + 0.06, d - 0.06, K.HOUT);
  REKKEN.shirt.forEach((_, i) => {
    const m = vakmidden('shirt', i);
    for (let q = 0; q < 6; q++) kleding(v, 'shirt', [m - 0.19 + q * 0.076, y + 0.014, z], K.STOF + 8 + i);
  });
  for (let i = 0; i < 5; i++)
    v.doos(a + 0.1 + i * 0.37, a + 0.4 + i * 0.37, 0.225, 0.345, z - 0.1, z + 0.1, i % 2 ? K.WIT : K.PAPIER);
}
/** voor op een plank: weinig driehoeken */
function gevouwenPlat(v, [x, y, z], k) {
  v.doos(x - 0.13, x + 0.13, y + 0.002, y + 0.026, z - 0.14, z + 0.14, k);
  v.doos(x - 0.126, x + 0.128, y + 0.028, y + 0.05, z - 0.136, z + 0.138, k);
}
function tafel(v) {
  const [a, b, c, d] = MEUBELS.tafel;
  v.doos(a, b, 0.72, 0.76, c, d, K.HOUT);
  for (const x of [a + 0.06, b - 0.06])
    for (const z of [c + 0.06, d - 0.06]) v.doos(x - 0.03, x + 0.03, 0, 0.72, z - 0.03, z + 0.03, K.HOUT);
  v.doos(a + 0.05, b - 0.05, 0.22, 0.25, c + 0.05, d - 0.05, K.HOUT);
  for (let i = 0; i < 3; i++)
    for (const s of [0, 1])
      for (let q = 0; q < 4 - ((i + s) % 3); q++)
        gevouwenPlat(v, [a + 0.22 + i * 0.38, 0.76 + q * 0.05, c + 0.27 + s * 0.45], K.DECOR + ((i * 2 + s * 3) % 6));
  for (let i = 0; i < 3; i++)
    v.doos(a + 0.12 + i * 0.36, a + 0.42 + i * 0.36, 0.25, 0.4, c + 0.2, d - 0.3, i % 2 ? K.WIT : K.PAPIER);
}
function hokken(v) {
  const x = HOK[0];
  vloer(v, x, D, SCHOTTEN[0], SCHOTTEN[3], 0.004, 1, K.TAPIJT);
  for (const z of SCHOTTEN.slice(1)) v.doos(x - 0.02, D, 0, 2.2, z - 0.02, z + 0.02, K.WIT);
  v.doos(x - 0.03, x + 0.03, 2.08, 2.24, SCHOTTEN[0], SCHOTTEN[3] + 0.02, K.WIT);
  staaf(v, [x + 0.05, 2.07, SCHOTTEN[0]], [x + 0.05, 2.07, SCHOTTEN[3]], 0.012, K.STAAL);
  for (let i = 0; i < 3; i++) {
    const z = (SCHOTTEN[i] + SCHOTTEN[i + 1]) / 2;
    // een bankje, twee haken en een lampje
    v.doos(D - 0.34, D, 0.42, 0.46, z - 0.46, z + 0.46, K.HOUT);
    for (const q of [-0.15, 0.15]) staaf(v, [D, 1.65, z + q], [D - 0.07, 1.69, z + q], 0.008, K.STAAL);
    v.rol([6.7, Y - 0.006, z], 1, 0.06, 0.006, K.LAMP, 16);
  }
  gordijn(v, x + 0.05, SCHOTTEN[0] + 0.02, SCHOTTEN[0] + 0.36, 6);
  gordijn(v, x + 0.05, SCHOTTEN[3] - 0.38, SCHOTTEN[3] - 0.03, 6);
}
function toonbank(v) {
  const [a, b, c, d] = MEUBELS.toonbank;
  v.doos(a + 0.05, b - 0.05, 0, 0.1, c + 0.03, d - 0.03, K.ZWART);
  v.doos(a + 0.02, b - 0.02, 0.1, BANK - 0.04, c, d, K.WIT);
  for (let i = 0; i < 26; i++) {
    const z = c + 0.05 + i * ((d - c - 0.1) / 25);
    v.doos(a, a + 0.02, 0.12, BANK - 0.05, z - 0.03, z + 0.03, K.HOUT);
  }
  v.doos(a - 0.03, b + 0.02, BANK - 0.04, BANK, c - 0.03, d + 0.03, K.HOUT);
  // kassa met pinapparaat
  const z = 2.55,
    y = BANK,
    x = 5.36;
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
  v.blok([5.12, y + 0.02, 2.18], [0.075, 0.01, 0], [-0.002, 0.016, 0], [0, 0, 0.04], K.ZWART);
  // tassen klaar, en een bakje met sokken
  for (let i = 0; i < 5; i++) v.doos(5.3 + i * 0.012, 5.304 + i * 0.012, y, y + 0.3, 2.9, 3.13, K.PAPIER);
  v.doos(5.05, 5.27, y, y + 0.09, 1.78, 2.0, K.HOUT);
  for (let i = 0; i < 6; i++)
    kussen(
      v,
      5.07 + (i % 3) * 0.06,
      5.13 + (i % 3) * 0.06,
      y + 0.05,
      y + 0.14,
      1.8 + 0.09 * ((i >> 1) & 1),
      1.89 + 0.09 * ((i >> 1) & 1),
      K.DECOR + i,
      0.7,
    );
}
function naaihoek(v) {
  const [a, b, c, d] = MEUBELS.naaitafel,
    [x, , z] = NAALD,
    y = TAFEL;
  v.doos(a, b, y - 0.04, y, c, d, K.HOUT);
  for (const r of [c + 0.04, 2.3, d - 0.04]) v.doos(a + 0.05, b, 0, y - 0.04, r - 0.03, r + 0.03, K.WIT);
  for (let i = 0; i < 3; i++) {
    v.doos(a + 0.04, a + 0.06, 0.08 + i * 0.22, 0.27 + i * 0.22, c + 0.08, 2.26, K.WIT);
    staaf(v, [a + 0.025, 0.19 + i * 0.22, 1.25], [a + 0.025, 0.19 + i * 0.22, 1.55], 0.007, K.ZWART);
  }
  // de machine: voet, kolom rechts, arm naar links met de naald
  kussen(v, x - 0.1, x + 0.11, y - 0.01, y + 0.02, z - 0.1, z + 0.36, K.MACHINE, 0.2);
  kussen(v, x - 0.065, x + 0.085, y, y + 0.34, z + 0.2, z + 0.35, K.MACHINE, 0.3);
  kussen(v, x - 0.055, x + 0.075, y + 0.2, y + 0.34, z - 0.07, z + 0.33, K.MACHINE, 0.3);
  kussen(v, x - 0.045, x + 0.05, y + 0.13, y + 0.3, z - 0.055, z + 0.045, K.MACHINE, 0.3);
  v.doos(x - 0.02, x + 0.02, y + 0.0205, y + 0.0215, z - 0.03, z + 0.03, K.STAAL);
  staaf(v, [x + 0.012, y + 0.03, z + 0.012], [x + 0.012, y + 0.15, z + 0.012], 0.004, K.STAAL);
  for (const s of [-1, 1])
    v.doos(x - 0.025, x + 0.02, y + 0.027, y + 0.031, z + s * 0.01 - 0.004, z + s * 0.01 + 0.004, K.STAAL);
  v.rol([x + 0.01, y + 0.25, z + 0.37], 2, 0.055, 0.014, K.STAAL, 24);
  v.rol([x - 0.066, y + 0.27, z + 0.27], 0, 0.022, 0.008, K.STAAL, 18);
  v.rol([x - 0.066, y + 0.12, z + 0.27], 0, 0.016, 0.008, K.STAAL, 18);
  klos(v, [x + 0.02, y + 0.34, z + 0.16], K.DECOR + 1);
  // klosjes garen aan de muur
  v.doos(D - 0.03, D, 1.3, 1.85, 2.5, 4.3, K.HOUT);
  for (let i = 0; i < 3; i++) {
    v.doos(D - 0.09, D - 0.03, 1.36 + i * 0.16, 1.37 + i * 0.16, 2.55, 4.25, K.HOUT);
    for (let q = 0; q < 17; q++)
      klos(
        v,
        [D - 0.06, 1.37 + i * 0.16, 2.62 + q * 0.1],
        q % 5 > 2 ? K.STOF + ((q + i * 5) % 12) : K.DECOR + ((q * 2 + i) % 6),
        10,
      );
  }
  // een strijkijzer, stof op rollen, en een krukje
  for (let i = 0; i < 5; i++)
    v.rol(
      [7.3, y + 0.06 + (i > 2 ? 0.1 : 0), 1.0 + (i % 3) * 0.14 + (i > 2 ? 0.07 : 0)],
      0,
      0.06,
      0.18,
      K.DECOR + ((i * 2 + 1) % 6),
      20,
    );
  kussen(v, 6.95, 7.17, y, y + 0.1, 2.0, 2.11, K.STOF + 1, 0.5);
  staaf(v, [6.97, y + 0.14, 2.055], [7.12, y + 0.14, 2.055], 0.012, K.ZWART);
  for (const q of [6.98, 7.11]) staaf(v, [q, y + 0.08, 2.055], [q, y + 0.14, 2.055], 0.009, K.ZWART);
  // het bord op de achterwand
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
function klos(v, [x, y, z], k, n = 16) {
  for (const h of [0.004, 0.071]) v.rol([x, y + h, z], 1, 0.024, 0.004, K.WIT, n);
  v.rol([x, y + 0.0375, z], 1, 0.02, 0.029, k, n);
}
/** het glas in de lijst van de spiegel: een zweem licht over het spiegelbeeld */
export function glas() {
  const v = new Vorm(),
    [a, b, c, d] = SPIEGEL,
    z = -H + 0.004;
  v.vlak(
    [
      [a, c, z],
      [b, c, z],
      [b, d, z],
      [a, d, z],
    ],
    [0, 0, 1],
    0,
  );
  return v;
}
