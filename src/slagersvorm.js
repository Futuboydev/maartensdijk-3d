// De slagerswinkel als vormen: de vitrine, de toonbank met weegschaal, de werkbank met snijmachine, hakblok en gehaktmolen, en het vlees.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { muur, vloer } from './bakkervorm.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { MEUBELS, ZAAL } from './slagerswinkel.js';
import { Vorm } from './vorm.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  STAAL: 3,
  WIT: 4,
  ROOD: 5,
  HOUT: 6,
  ZWART: 7,
  RAAM: 8,
  LAMP: 9,
  SCHERM: 10,
  BORD: 11,
  POSTER: 12,
  SCHAAL: 13,
  HAM: 14,
  VLEES: 15,
  GEHAKT: 16,
  WORST: 17,
  VET: 18,
  PETER: 19, // peterselie
  KAART: 20,
  PAPIER: 21,
  POT: 22,
  MOSTERD: 23,
  STEEN: 24, // blad van de toonbank
  KARTON: 25,
  BLOK: 26, // kops hout van het hakblok
  RUND: 27,
};
const { diep: D, links: L, rechts: R, hoog: Y, deur: DB, deurhoog: DH, ruiten } = ZAAL,
  toeval = (i, q = 0) => {
    const s = Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
/** het glas in de voorgevel: van en tot in hoogte staan op 0, 1 en 3 zoals bij de andere winkels */
export const PUI = [0.5, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [1.5, 2.6, -2.9],
  [1.5, 2.6, 0.1],
  [3.6, 2.2, -2.9],
  [4.6, 2.65, -0.3],
  [5.5, 2.5, -2.6],
];
export const BANK = 0.92, // werkbank
  BLAD = 0.98, // toonbank
  SCHAAL = -1.2, // naar rechts
  KASSA = 0.02;
export const BORD = [-3.55, -1.25, 1.95, 2.55], // prijzen, op de achterwand
  POSTER = [0.95, 2.35, 1.35, 2.15]; // een koe met de delen, op de linkerwand
/** waar het werk ligt */
export const SNIJ = [6.15, BANK, -0.85],
  HAK = [6.08, BANK + 0.09, -2.3],
  MOLEN = [6.18, BANK, -3.75],
  REK = [5.0, 1.62, R - 0.12]; // rail met worsten rechts
/** het schaaltje bij elke werkplek */
export const BAKJE = {
  ham: [6.0, BANK + 0.004, -0.5],
  gehakt: [6.0, BANK + 0.004, -3.75],
  biefstuk: [6.0, BANK + 0.004, -1.86],
  worst: [5.0, 0.93, R - 0.32],
  schaal: [3.42, BLAD + 0.1, SCHAAL],
};
const wit = (v, x0, x1, y0, y1, z0, z1, k = K.STAAL) => v.doos(x0, x1, y0, y1, z0, z1, k);

export function zaal() {
  const v = new Vorm(),
    [g0, g1, , gr] = PUI;
  vloer(v, 0, D, L, R, 0, 1, K.VLOER);
  vloer(v, -0.6, 0, -DB, DB, 0, 1, K.VLOER);
  vloer(v, 0, D, L, R, Y, -1, K.PLAFOND);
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
  wand(0, 0, 1, L, R, [[-DB, DB, 0, g1], ...ruiten.map(([a, b]) => [a, b, g0, g1])]);
  wand(1, L, 1, 0, D);
  wand(1, R, -1, 0, D);
  wand(0, D, -1, L, R);
  for (const [a, b] of ruiten) {
    ruit(g0, g1, a, b);
    for (const z of [a, b]) v.doos(-0.13, 0.03, g0, g1, z - 0.03, z + 0.03, K.WIT);
    for (const y of [g0, gr, g1]) v.doos(-0.13, 0.03, y - 0.025, y + 0.025, a, b, K.WIT);
    const n = Math.round((b - a) / 0.42);
    for (let i = 1; i < n; i++) {
      const z = a + ((b - a) * i) / n;
      v.doos(-0.11, -0.03, gr, g1, z - 0.015, z + 0.015, K.WIT);
    }
    v.doos(0, 0.2, g0 - 0.04, g0, a - 0.05, b + 0.05, K.STEEN);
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
  vitrine(v);
  toonbank(v);
  werkbank(v);
  molen(v);
  snijmachine(v);
  hakblok(v);
  hangen(v);
  worstrek(v);
  koelcel(v);
  potten(v);
  // prijzenbord en poster
  bord(v, 0, D - 0.03, BORD, K.BORD);
  bord(v, 1, L + 0.03, POSTER, K.POSTER);
  for (const [l, r] of [
    [1.5, -3.4],
    [1.5, -1.6],
    [1.5, 0.3],
    [4.7, -3.6],
    [4.7, -1.9],
    [4.7, -0.2],
  ]) {
    v.doos(l - 0.16, l + 0.16, Y - 0.03, Y, r - 0.34, r + 0.34, K.WIT);
    v.doos(l - 0.13, l + 0.13, Y - 0.034, Y - 0.03, r - 0.31, r + 0.31, K.LAMP);
  }
  // hanglampen boven de vitrine en de toonbank
  for (const r of [-4.0, -3.15, -2.3, -0.6]) {
    staaf(v, [3.42, 2.3, r], [3.42, Y, r], 0.005, K.ZWART);
    draai(
      v,
      [3.42, 2.08, r],
      [
        [0.15, 0],
        [0.145, 0.03],
        [0.1, 0.13],
        [0.035, 0.18],
        [0.03, 0.23],
        [0, 0.23],
      ],
      K.ROOD,
      24,
    );
    kussen(v, 3.38, 3.46, 2.08, 2.16, r - 0.04, r + 0.04, K.LAMP, 0.9);
  }
  return v;
}
/** een plat vlak met tekst: as 0 = op de achterwand, 1 = op de linkerwand */
function bord(v, as, plek, [a, b, y0, y1], k) {
  if (as) {
    v.doos(a - 0.03, b + 0.03, y0 - 0.03, y1 + 0.03, plek - 0.03, plek - 0.002, K.HOUT);
    v.vlak(
      [
        [a, y0, plek],
        [b, y0, plek],
        [b, y1, plek],
        [a, y1, plek],
      ],
      [0, 0, 1],
      k,
    );
  } else {
    v.doos(plek + 0.002, plek + 0.03, y0 - 0.03, y1 + 0.03, a - 0.03, b + 0.03, K.HOUT);
    v.vlak(
      [
        [plek, y0, a],
        [plek, y0, b],
        [plek, y1, b],
        [plek, y1, a],
      ],
      [-1, 0, 0],
      k,
    );
  }
}
/** gekoelde vitrine: schalen vol vlees achter schuin glas; het glas zelf staat in glazen() */
function vitrine(v) {
  const [a, b, c, d] = MEUBELS.vitrine;
  v.doos(a + 0.06, b - 0.04, 0.0, 0.1, c, d, K.ZWART);
  v.doos(a, b, 0.1, 0.72, c, d, K.WIT);
  v.doos(a - 0.006, a, 0.16, 0.3, c, d, K.ROOD);
  v.doos(a - 0.012, b, 0.72, 0.745, c, d, K.STAAL);
  // achterkant met schuifdeurtjes, bovenblad
  v.doos(b - 0.33, b + 0.02, 1.26, 1.285, c, d, K.STEEN);
  for (const z of [c + 0.02, (c + d) / 2, d - 0.02])
    v.doos(b - 0.04, b - 0.01, 0.745, 1.26, z - 0.015, z + 0.015, K.STAAL);
  v.doos(b - 0.3, b - 0.27, 1.235, 1.26, c + 0.03, d - 0.03, K.LAMP);
  v.doos(a + 0.02, b - 0.05, 0.75, 0.765, c, d, K.WIT);
  const n = 6,
    w = (d - c) / n;
  for (let i = 0; i < n; i++) {
    const z = c + (i + 0.5) * w,
      h = w / 2 - 0.02;
    for (const [x, y, q] of [
      [a + 0.2, 0.775, 0],
      [a + 0.55, 0.83, 1],
    ]) {
      v.doos(x - 0.16, x + 0.16, y, y + 0.012, z - h, z + h, K.STAAL);
      for (const s of [-1, 1]) v.doos(x - 0.16, x + 0.16, y, y + 0.03, z + s * h - 0.004, z + s * h + 0.004, K.STAAL);
      schaal(v, x, y + 0.012, z, h, (i * 2 + q * 3) % 7, i * 2 + q);
      // prijskaartje
      v.blok([x - 0.15, y + 0.055, z + h * 0.55], [0.006, 0.03, 0], [-0.003, 0.0005, 0], [0, 0, 0.045], K.KAART);
    }
    // groen tussen de schalen
    if (i) peterselie(v, a + 0.37, 0.8, c + i * w, 0.05, i);
  }
}
function schaal(v, x, y, z, h, wat, zaad) {
  if (wat === 0)
    for (let i = 0; i < 6; i++)
      plakje(v, [x - 0.02 + 0.02 * (i % 2), y + 0.012 + i * 0.004, z - h + 0.05 + i * ((2 * h - 0.1) / 5)], K.HAM);
  else if (wat === 1) kussen(v, x - 0.12, x + 0.12, y - 0.03, y + 0.09, z - h + 0.02, z + h - 0.02, K.GEHAKT, 0.7);
  else if (wat === 2)
    for (let i = 0; i < 4; i++)
      lapje(v, [x, y + 0.02 + 0.006 * i, z - h + 0.05 + i * ((2 * h - 0.1) / 3)], 0.022, K.VLEES);
  else if (wat === 3)
    for (let i = 0; i < 7; i++) {
      const q = z - h + 0.035 + (i * (2 * h - 0.07)) / 6;
      streng(v, [x - 0.12, y + 0.022, q], [x + 0.12, y + 0.022, q + 0.01], 0.019, K.WORST);
    }
  else if (wat === 4)
    for (let i = 0; i < 6; i++)
      kussen(
        v,
        x - 0.1 + 0.1 * (i % 2),
        x + 0.0 + 0.1 * (i % 2),
        y,
        y + 0.045,
        z - h + 0.02 + Math.floor(i / 2) * ((2 * h - 0.04) / 3),
        z - h + 0.01 + (Math.floor(i / 2) + 1) * ((2 * h - 0.04) / 3),
        i % 3 ? K.GEHAKT : K.VLEES,
        0.85,
      );
  else if (wat === 5) kussen(v, x - 0.09, x + 0.1, y, y + 0.13, z - h + 0.03, z + h - 0.03, K.HAM, 0.6);
  else {
    kussen(v, x - 0.08, x + 0.09, y, y + 0.1, z - h + 0.03, z + h - 0.03, K.RUND, 0.6);
    for (const s of [-0.4, 0, 0.4]) v.rol([x, y + 0.05, z + s * h], 2, 0.056, 0.002, K.WIT, 14);
  }
  peterselie(v, x + 0.11, y + 0.02, z + (toeval(zaad) - 0.5) * h, 0.03, zaad + 9);
}
/** een lapje vlees, plat op [x, y, z] */
function lapje(v, [x, y, z], h, k) {
  kussen(v, x - 0.085, x + 0.085, y - h / 2, y + h / 2, z - 0.05, z + 0.05, k, 0.55);
}
function plakje(v, [x, y, z], k) {
  kussen(v, x - 0.075, x + 0.075, y - 0.003, y + 0.003, z - 0.06, z + 0.06, k, 0.7);
}
/** een gladde worst door alle punten, met ronde uiteinden */
function slang(v, punten, r, k, m = 10) {
  const af = (a, b) => a.map((q, i) => q - b[i]),
    lengte = (a) => Math.hypot(...a) || 1,
    n = punten.length - 1,
    // ringen: plek langs de worst en hoe dik hij daar is
    ringen = [],
    richting = (i) => {
      const d = af(punten[Math.min(n, i + 1)], punten[Math.max(0, i - 1)]),
        l = lengte(d);
      return d.map((q) => q / l);
    };
  for (const h of [0, 0.5, 1])
    ringen.push([0, -r * (1 - Math.sin((h * Math.PI) / 2)), Math.sin(Math.acos(1 - h)) || 0.05]);
  for (let i = 1; i < n; i++) ringen.push([i, 0, 1]);
  for (const h of [1, 0.5, 0])
    ringen.push([n, r * (1 - Math.sin((h * Math.PI) / 2)), Math.sin(Math.acos(1 - h)) || 0.05]);
  // een vaste as dwars op de worst, anders draait hij in een bocht in de knoop
  const schuinst = [0, 1, 2].map((q) => Math.max(...punten.map((_, i) => Math.abs(richting(i)[q])))),
    dwars = [0, 0, 0];
  dwars[schuinst.indexOf(Math.min(...schuinst))] = 1;
  const eerste = v.K.length;
  for (const [i, uit, dik] of ringen) {
    const d = richting(i),
      u = kruis(d, dwars),
      lu = lengte(u);
    u.forEach((_, q) => (u[q] /= lu));
    const w = kruis(d, u);
    for (let j = 0; j <= m; j++) {
      const h = (j / m) * Math.PI * 2,
        rond = u.map((q, o) => Math.cos(h) * q + Math.sin(h) * w[o]),
        schuin = (1 - dik) * Math.sign(uit),
        nn = rond.map((q, o) => q * Math.max(dik, 0.05) + d[o] * schuin),
        ln = lengte(nn);
      v.punt(
        punten[i].map((q, o) => q + d[o] * uit + rond[o] * r * dik),
        nn.map((q) => q / ln),
        k,
      );
    }
  }
  for (let i = 0; i + 1 < ringen.length; i++)
    for (let j = 0; j < m; j++) {
      const a = eerste + i * (m + 1) + j,
        b = a + m + 1;
      v.I.push(a, b, b + 1, a, b + 1, a + 1);
    }
}
const streng = (v, a, b, r, k) => slang(v, [a, a.map((q, i) => (q + b[i]) / 2), b], r, k, r < 0.01 ? 6 : 10);
const kruis = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function peterselie(v, x, y, z, m, zaad) {
  for (let i = 0; i < 9; i++) {
    const h = i * 2.4 + zaad,
      [c, s] = [Math.cos(h), Math.sin(h)],
      u = m * (0.4 + 0.6 * toeval(i, zaad)),
      hh = m * (0.3 + 0.7 * toeval(i, zaad + 3)),
      p = (a, b, q) => [x + c * a - s * b, y + q, z + s * a + c * b];
    v.vlak(
      [p(0, -0.004, 0), p(u, -u * 0.5, hh), p(u * 1.2, 0, hh * 0.9), p(u, u * 0.5, hh)],
      [c * 0.4, 0.85, s * 0.4],
      K.PETER,
    );
  }
}
function toonbank(v) {
  const [a, b, c, d] = MEUBELS.toonbank;
  v.doos(a + 0.04, b - 0.05, 0, 0.1, c, d - 0.03, K.ZWART);
  v.doos(a + 0.02, b - 0.02, 0.1, BLAD - 0.04, c, d, K.HOUT);
  v.doos(a + 0.012, a + 0.02, 0.16, 0.3, c, d, K.ROOD);
  v.doos(a - 0.02, b + 0.02, BLAD - 0.04, BLAD, c, d + 0.02, K.STEEN);
  // weegschaal: voet, plateau en twee schermpjes
  const s = SCHAAL;
  v.doos(3.27, 3.57, BLAD, BLAD + 0.06, s - 0.17, s + 0.17, K.WIT);
  v.doos(3.26, 3.58, BLAD + 0.075, BLAD + 0.09, s - 0.18, s + 0.18, K.STAAL);
  staaf(v, [3.3, BLAD + 0.05, s + 0.15], [3.3, BLAD + 0.38, s + 0.15], 0.012, K.STAAL);
  v.doos(3.28, 3.32, BLAD + 0.36, BLAD + 0.52, s - 0.16, s + 0.17, K.WIT);
  for (const [x, q] of [
    [3.322, 1],
    [3.278, -1],
  ])
    v.vlak(
      [
        [x, BLAD + 0.375, s - 0.15],
        [x, BLAD + 0.375, s + 0.16],
        [x, BLAD + 0.505, s + 0.16],
        [x, BLAD + 0.505, s - 0.15],
      ],
      [q, 0, 0],
      K.SCHAAL,
    );
  // kassa en pinapparaat
  const z = KASSA,
    y = BLAD;
  v.rol([3.45, y + 0.008, z], 1, 0.09, 0.008, K.ZWART, 20);
  staaf(v, [3.45, y, z], [3.43, y + 0.14, z], 0.014, K.ZWART);
  v.blok([3.43, y + 0.21, z], [-0.02, 0.11, 0], [0.01, 0.002, 0], [0, 0, 0.16], K.ZWART);
  v.vlak(
    [
      [3.464, y + 0.11, z - 0.145],
      [3.464, y + 0.11, z + 0.145],
      [3.428, y + 0.31, z + 0.145],
      [3.428, y + 0.31, z - 0.145],
    ],
    [0.98, 0.17, 0],
    K.SCHERM,
  );
  v.blok([3.22, y + 0.02, -0.38], [0.075, 0.01, 0], [-0.002, 0.016, 0], [0, 0, 0.04], K.ZWART);
  // rol papier om in te pakken
  v.rol([3.68, y + 0.07, -0.72], 2, 0.055, 0.17, K.PAPIER, 22);
  for (const q of [-0.91, -0.53]) v.doos(3.66, 3.7, y, y + 0.1, q - 0.006, q + 0.006, K.STAAL);
}
function werkbank(v) {
  const [a, b, c, d] = MEUBELS.werkbank;
  v.doos(a + 0.06, b, 0, 0.1, c, d, K.ZWART);
  v.doos(a + 0.02, b, 0.1, BANK - 0.04, c, d, K.WIT);
  v.doos(a, b, BANK - 0.04, BANK, c, d, K.STAAL);
  v.doos(b - 0.02, b, BANK, BANK + 0.1, c, d, K.STAAL);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const w = (d - c) / n,
      z = c + (i + 0.5) * w;
    v.doos(a + 0.012, a + 0.02, 0.13, BANK - 0.06, z - w / 2 + 0.008, z + w / 2 - 0.008, K.STAAL);
    staaf(v, [a - 0.01, BANK - 0.13, z - 0.09], [a - 0.01, BANK - 0.13, z + 0.09], 0.007, K.ZWART);
  }
  // messen aan een magneetstrip boven het hakblok
  v.doos(D - 0.03, D, 1.42, 1.47, -2.75, -1.75, K.HOUT);
  for (let i = 0; i < 5; i++) {
    const z = -2.6 + i * 0.19,
      h = 0.16 + 0.05 * (i % 3);
    v.blok(
      [D - 0.035, 1.445 - h / 2 + 0.03, z],
      [0.0015, 0, 0],
      [0, h / 2, 0],
      [0, 0, 0.012 + 0.012 * (i % 2)],
      K.STAAL,
    );
    v.doos(D - 0.045, D - 0.022, 1.47, 1.59, z - 0.013, z + 0.013, K.ZWART);
  }
}
function molen(v) {
  const [x, y, z] = MOLEN;
  // motorblok achter, de buis naar voren, met de trechter erboven
  kussen(v, x + 0.02, x + 0.28, y + 0.03, y + 0.4, z - 0.14, z + 0.14, K.STAAL, 0.25);
  for (const s of [-1, 1])
    for (const q of [0.06, 0.24]) v.rol([x + q, y + 0.018, z + s * 0.1], 1, 0.02, 0.018, K.ZWART, 12);
  v.rol([x - 0.05, y + 0.27, z], 0, 0.058, 0.1, K.STAAL, 26);
  v.rol([x - 0.155, y + 0.27, z], 0, 0.068, 0.018, K.STAAL, 26);
  v.rol([x - 0.174, y + 0.27, z], 0, 0.052, 0.002, K.ZWART, 26);
  for (let i = 0; i < 12; i++) {
    const h = (i / 12) * Math.PI * 2;
    v.rol([x - 0.156, y + 0.27 + 0.068 * Math.cos(h), z + 0.068 * Math.sin(h)], 0, 0.008, 0.017, K.STAAL, 8);
  }
  staaf(v, [x - 0.03, y + 0.3, z], [x - 0.03, y + 0.45, z], 0.038, K.STAAL);
  draai(
    v,
    [x - 0.03, y + 0.42, z],
    [
      [0.038, 0],
      [0.06, 0.03],
      [0.2, 0.07],
      [0.215, 0.11],
      [0.205, 0.11],
      [0.19, 0.08],
      [0.05, 0.035],
      [0, 0.03],
    ],
    K.STAAL,
    30,
  );
  for (let i = 0; i < 9; i++) {
    const h = i * 2.4,
      r = 0.05 + 0.011 * i;
    kussen(
      v,
      x - 0.03 + r * Math.cos(h) - 0.04,
      x - 0.03 + r * Math.cos(h) + 0.04,
      y + 0.47,
      y + 0.53 + 0.02 * toeval(i),
      z + r * Math.sin(h) - 0.035,
      z + r * Math.sin(h) + 0.035,
      K.VLEES,
      0.6,
    );
  }
  v.rol([x + 0.014, y + 0.12, z + 0.08], 0, 0.018, 0.008, K.ROOD, 14);
}
function snijmachine(v) {
  const [x, y, z] = SNIJ;
  kussen(v, x - 0.17, x + 0.2, y + 0.02, y + 0.13, z - 0.24, z + 0.2, K.STAAL, 0.2);
  for (const a of [-0.13, 0.15])
    for (const b of [-0.19, 0.15]) v.rol([x + a, y + 0.012, z + b], 1, 0.02, 0.012, K.ZWART, 12);
  // het ronde mes staat rechtop, langs de diepte
  v.rol([x + 0.06, y + 0.28, z + 0.12], 2, 0.15, 0.003, K.STAAL, 44);
  v.rol([x + 0.06, y + 0.28, z + 0.13], 2, 0.115, 0.012, K.STAAL, 36);
  v.rol([x + 0.06, y + 0.28, z + 0.145], 2, 0.04, 0.01, K.ROOD, 20);
  kussen(v, x + 0.12, x + 0.24, y + 0.1, y + 0.4, z + 0.1, z + 0.24, K.STAAL, 0.3);
  v.doos(x - 0.18, x - 0.1, y + 0.13, y + 0.3, z + 0.112, z + 0.12, K.STAAL);
  v.rol([x - 0.18, y + 0.075, z + 0.02], 0, 0.028, 0.014, K.ZWART, 18);
}
/** de slede van de snijmachine met de ham erop; schuift langs het mes */
export function slede() {
  const v = new Vorm();
  v.doos(-0.12, 0.12, 0, 0.012, -0.24, 0.0, K.STAAL);
  v.doos(0.1, 0.112, 0, 0.12, -0.24, 0.0, K.STAAL);
  kussen(v, -0.085, 0.085, 0.012, 0.165, -0.23, -0.004, K.HAM, 0.3);
  v.doos(-0.03, 0.03, 0.16, 0.185, -0.17, -0.09, K.ZWART);
  staaf(v, [-0.12, 0.03, -0.12], [-0.19, 0.12, -0.12], 0.012, K.ZWART);
  return v;
}
function hakblok(v) {
  const [x, y, z] = HAK;
  v.doos(x - 0.2, x + 0.24, BANK, y, z - 0.3, z + 0.27, K.BLOK);
}
/** het stuk rund op het hakblok; aan het rechtereind snijd je */
export function rund() {
  const v = new Vorm();
  kussen(v, -0.075, 0.075, 0, 0.11, -0.2, 0.1, K.RUND, 0.32);
  return v;
}
export function mes() {
  const v = new Vorm();
  v.blok([0.02, 0.03, 0], [0.13, 0, 0], [0.004, 0.026, 0], [0, 0, 0.0012], K.STAAL);
  kussen(v, -0.225, -0.105, 0.028, 0.058, -0.011, 0.011, K.ZWART, 0.4);
  return v;
}
/** hammen en droge worsten aan een rail boven de werkbank */
function hangen(v) {
  const y = 2.42,
    x = 6.12;
  for (const [a, b] of [
    [-4.5, -3.7],
    [-1.05, -0.2],
  ]) {
    staaf(v, [x, y, a], [x, y, b], 0.014, K.STAAL);
    for (const z of [a + 0.05, b - 0.05]) staaf(v, [x, y, z], [x, Y, z], 0.008, K.STAAL);
    for (let i = 0; i < 3; i++) {
      const z = a + 0.15 + i * 0.25;
      staaf(v, [x, y - 0.12, z], [x, y + 0.02, z], 0.004, K.STAAL);
      if (i % 2)
        for (const s of [-0.05, 0, 0.05])
          streng(v, [x + s, y - 0.46 - s, z + s * 0.6], [x + s * 0.4, y - 0.1, z], 0.021, K.WORST);
      else
        draai(
          v,
          [x, y - 0.62, z],
          [
            [0, 0],
            [0.075, 0.03],
            [0.108, 0.12],
            [0.1, 0.24],
            [0.062, 0.38],
            [0.032, 0.47],
            [0.026, 0.51],
            [0, 0.52],
          ],
          K.HAM,
          22,
        );
    }
  }
}
/** rail met rookworsten rechts, met een plank eronder voor het schaaltje */
function worstrek(v) {
  const [x, y, z] = REK;
  staaf(v, [x - 0.55, y, z], [x + 0.55, y, z], 0.012, K.STAAL);
  for (const s of [-0.5, 0.5]) staaf(v, [x + s, y, z], [x + s, y, R], 0.01, K.STAAL);
  for (let i = 0; i < 9; i++) {
    const q = x - 0.44 + i * 0.11;
    // de worst hangt dubbel over de rail
    const d = q + 0.004 * i,
      punten = [
        [d, y - 0.36 + 0.02 * toeval(i, 1), z + 0.05],
        [d, y - 0.2, z + 0.046],
      ];
    for (let j = 0; j <= 6; j++)
      punten.push([d, y - 0.05 + 0.068 * Math.sin((j / 6) * Math.PI), z + 0.036 * Math.cos((j / 6) * Math.PI)]);
    punten.push([d, y - 0.2, z - 0.046], [d, y - 0.36 + 0.02 * toeval(i, 2), z - 0.05]);
    slang(v, punten, 0.019, K.WORST, 12);
  }
  v.doos(x - 0.6, x + 0.6, 0.89, 0.925, R - 0.42, R, K.HOUT);
  for (const s of [-0.5, 0.5]) v.doos(x + s - 0.02, x + s + 0.02, 0.6, 0.89, R - 0.3, R, K.STAAL);
}
function koelcel(v) {
  const [a, b] = [0.1, 1.05],
    x = D - 0.06;
  v.doos(x - 0.02, D, 0, 2.1, a - 0.06, b + 0.06, K.WIT);
  v.doos(x - 0.05, x - 0.02, 0.04, 2.04, a, b, K.STAAL);
  for (const y of [0.4, 1.65]) v.doos(x - 0.075, x - 0.05, y, y + 0.09, b - 0.12, b + 0.05, K.ZWART);
  v.doos(x - 0.09, x - 0.075, 0.98, 1.24, a + 0.08, a + 0.12, K.ZWART);
  for (const y of [1.0, 1.2]) v.doos(x - 0.08, x - 0.05, y, y + 0.02, a + 0.08, a + 0.12, K.ZWART);
}
/** rek met potten mosterd en appelmoes links bij de ingang */
function potten(v) {
  const [a, b, c, d] = MEUBELS.rek;
  for (const x of [a, b - 0.04]) for (const z of [c + 0.01, d - 0.05]) v.doos(x, x + 0.04, 0, 1.2, z, z + 0.04, K.HOUT);
  for (const y of [0.22, 0.62, 1.02]) {
    v.doos(a, b, y - 0.03, y, c + 0.01, d, K.HOUT);
    for (let i = 0; i < 11; i++)
      for (const z of [c + 0.12, c + 0.26]) {
        const x = a + 0.11 + i * 0.138;
        if (toeval(i + y * 40, z) < 0.12) continue;
        v.rol([x, y + 0.055, z], 1, 0.042, 0.055, (i + Math.round(y * 5)) % 3 ? K.MOSTERD : K.POT, 14);
        v.rol([x, y + 0.118, z], 1, 0.044, 0.01, K.ROOD, 14);
        v.rol([x, y + 0.055, z], 1, 0.0432, 0.025, K.PAPIER, 14);
      }
  }
}
/** het schaaltje waar je op werkt */
export function bakje() {
  const v = new Vorm();
  v.doos(-0.11, 0.11, 0, 0.006, -0.15, 0.15, K.WIT);
  for (const s of [-1, 1]) {
    v.blok([s * 0.114, 0.012, 0], [0.006, 0.008, 0], [-0.002, 0.002, 0], [0, 0, 0.155], K.WIT);
    v.blok([0, 0.012, s * 0.154], [0.115, 0, 0], [0, 0.008, s * 0.006], [0, 0.001, 0.002], K.WIT);
  }
  return v;
}
/** een lapje van een meter dik: het beeld maakt het zo dun als het moet */
export function lap() {
  const v = new Vorm();
  lapje(v, [0, 0.5, 0], 1, K.VLEES);
  return v;
}
export function plak() {
  const v = new Vorm();
  plakje(v, [0, 0.003, 0], K.HAM);
  return v;
}
export function worst() {
  const v = new Vorm(),
    p = (q) => {
      const h = (q / 6 - 0.5) * 1.5;
      return [0.11 * Math.cos(h) - 0.095, 0.021, 0.16 * Math.sin(h)];
    };
  slang(v, [0, 1, 2, 3, 4, 5, 6].map(p), 0.021, K.WORST, 12);
  return v;
}
/** een hoop gehakt van slierten; h = 1 is een kilo */
export function hoop() {
  const v = new Vorm();
  kussen(v, -0.075, 0.075, -0.03, 0.085, -0.095, 0.095, K.GEHAKT, 0.8);
  for (let i = 0; i < 46; i++) {
    const h = i * 2.4,
      r = Math.sqrt(i / 46),
      y = 0.088 * Math.sqrt(1 - 0.82 * r * r),
      [x, z] = [0.075 * r * Math.cos(h), 0.095 * r * Math.sin(h)],
      d = h + 1.2;
    streng(
      v,
      [x - 0.017 * Math.cos(d), y - 0.004, z - 0.017 * Math.sin(d)],
      [x + 0.017 * Math.cos(d), y, z + 0.017 * Math.sin(d)],
      0.0055,
      K.GEHAKT,
    );
  }
  return v;
}
/** de slierten die uit de molen komen */
export function slierten() {
  const v = new Vorm(),
    [x, y, z] = MOLEN;
  for (let i = 0; i < 19; i++) {
    const h = i * 2.4,
      r = 0.045 * Math.sqrt(i / 19),
      p = [y + 0.27 + r * Math.cos(h), z + r * Math.sin(h)],
      uit = 0.02 + 0.02 * toeval(i),
      val = [x - 0.176 - uit, p[0] - 0.02, p[1]];
    streng(v, [x - 0.17, ...p], val, 0.0048, K.GEHAKT);
    streng(v, val, [val[0] - 0.004, y + 0.06, p[1] * 0.4 + z * 0.6], 0.0048, K.GEHAKT);
  }
  return v;
}
/** een pakje in papier */
export function pakje() {
  const v = new Vorm();
  kussen(v, -0.075, 0.075, 0, 0.055, -0.11, 0.11, K.PAPIER, 0.25);
  v.doos(-0.03, 0.03, 0.0545, 0.056, -0.045, 0.045, K.ROOD);
  return v;
}
/** het schuine glas van de vitrine */
export function glazen() {
  const [a, b, c, d] = MEUBELS.vitrine,
    P = [
      [a + 0.005, 0.745],
      [a + 0.02, 1.0],
      [a + 0.13, 1.17],
      [a + 0.33, 1.25],
      [b - 0.33, 1.27],
    ],
    uit = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const [p, q] = [P[i], P[i + 1]];
    uit.push([
      [...p, c],
      [...q, c],
      [...q, d],
      [...p, d],
    ]);
  }
  for (const z of [d])
    for (let i = 0; i + 1 < P.length; i++)
      uit.push([
        [...P[i], z],
        [...P[i + 1], z],
        [b - 0.33, 0.745, z],
        [b - 0.33, 0.745, z],
      ]);
  return uit;
}
