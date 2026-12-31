// De supermarkt als vormen: schappen, koelwand, groentebakken, vriezers, kassa's, wagentjes, en van elk soort verpakking een. Alles is
// bedacht, zonder merken. Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts.
import { BAKKEN, BAND, KASSAS, PLANKEN, RIJ, SCHAPPEN, STELLING, ZAAL } from './supermarkt.js';
import { draai } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  RAAM: 3,
  KOZIJN: 4,
  LAMP: 5,
  STAAL: 6,
  WIT: 7,
  GRIJS: 8,
  GROEN: 9,
  BAND: 10,
  RAIL: 11,
  GAAS: 12,
  KRAT: 13,
  RIJP: 14,
  RUBBER: 15,
  SCHERM: 16,
  KOELLICHT: 17,
  GEEL: 18,
  STANG: 19,
};
const { diep: D, van: V, tot: T, hoog: Y, deur: DB, deurhoog: DH } = ZAAL;
/** het glas in de pui: onder en boven, en waar de stijlen staan */
export const PUI = [0.19, 2.6];
export const STIJLEN = [V + 0.05, -3.2, -DB - 0.05, DB + 0.05, 3.35, 5.7, 8.05, 10.4, 12.75, 15.1, 17.4, T - 0.05];
/** lampen in lange rijen boven de gangen: hoe ver naar rechts */
export const LAMPEN = [-3.9, -0.2, 3.05, 5.95, 8.85, 11.65, 15.05, 18.4];
export const LAMPHOOG = 2.86;

const plat = (v, a, b, c, d, y, n, k) =>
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
const wand = (v, as, plek, kant, van, tot, y0, y1, k) => {
  const p = (s, y) => (as === 'l' ? [s, y, plek] : [plek, y, s]);
  v.vlak([p(van, y0), p(tot, y0), p(tot, y1), p(van, y1)], as === 'l' ? [0, 0, kant] : [kant, 0, 0], k);
};
/** een doos langs een schap: s0..s1 langs, d0..d1 naar achteren vanaf de voorkant */
const langs = (v, { as, plek, kant }, s0, s1, y0, y1, d0, d1, k) => {
  const [a, b] = [plek - kant * d0, plek - kant * d1].sort((p, q) => p - q);
  if (as === 'l') v.doos(s0, s1, y0, y1, a, b, k);
  else v.doos(a, b, y0, y1, s0, s1, k);
};

export function zaal() {
  const v = new Vorm();
  plat(v, 0, D, V, T, 0, 1, K.VLOER);
  plat(v, -0.6, 0, -DB, DB, 0, 1, K.VLOER);
  plat(v, 0, D, V, T, Y, -1, K.PLAFOND);
  wand(v, 'l', V, 1, 0, D, 0, Y, K.MUUR);
  wand(v, 'l', T, -1, 0, D, 0, Y, K.MUUR);
  wand(v, 'r', D, -1, V, T, 0, Y, K.MUUR);
  // de pui: glas van muur tot muur, met een schuifdeur
  const [g0, g1] = PUI;
  wand(v, 'r', 0, 1, V, T, g1, Y, K.MUUR);
  for (const [a, b] of [
    [V, -DB],
    [DB, T],
  ]) {
    v.doos(-0.12, 0.04, 0, g0, a, b, K.KOZIJN);
    wand(v, 'r', -0.06, 1, a, b, g0, g1, K.RAAM);
  }
  wand(v, 'r', -0.06, 1, -DB, DB, DH, g1, K.RAAM);
  // de schuifdeur: twee glazen helften, die voor je opengaan als je erdoor loopt
  wand(v, 'r', -0.06, 1, -DB, DB, 0.1, DH, K.RAAM);
  v.doos(-0.08, -0.04, 0, 0.1, -DB, DB, K.KOZIJN);
  for (const z of [-0.035, 0.035]) v.doos(-0.08, -0.03, 0, DH, z - 0.03, z + 0.03, K.KOZIJN);
  v.doos(-0.1, 0.03, DH - 0.04, DH + 0.04, -DB, DB, K.KOZIJN);
  v.doos(-0.1, 0.03, g1 - 0.04, g1 + 0.04, V, T, K.KOZIJN);
  for (const z of STIJLEN) v.doos(-0.1, 0.03, 0, g1, z - 0.035, z + 0.035, K.KOZIJN);
  // twee poortjes die piepen als je niet betaald hebt
  for (const z of [-DB - 0.12, DB + 0.12]) {
    v.doos(0.55, 1.15, 0, 0.06, z - 0.09, z + 0.09, K.GRIJS);
    v.doos(0.6, 1.1, 0.06, 1.45, z - 0.025, z + 0.025, K.WIT);
    v.doos(0.68, 1.02, 0.3, 1.25, z - 0.027, z + 0.027, K.GRIJS);
  }
  // lampen
  for (const z of LAMPEN) {
    v.doos(1, 12, LAMPHOOG, LAMPHOOG + 0.05, z - 0.06, z + 0.06, K.WIT);
    plat(v, 1, 12, z - 0.045, z + 0.045, LAMPHOOG - 0.003, -1, K.LAMP);
  }
  stellingen(v);
  for (const b of BAKKEN) bak(v, b);
  KASSAS.forEach((r, i) => kassa(v, r, i));
  return v;
}

function stellingen(v) {
  STELLING.midden.forEach((r) => {
    const [a, b, c, d] = [SCHAPPEN[4].van, SCHAPPEN[4].tot, r - STELLING.half, r + STELLING.half];
    v.doos(a, b, 0, STELLING.hoog, r - 0.02, r + 0.02, K.WIT);
    v.doos(a, b, 0, 0.09, c + 0.03, d - 0.03, K.GRIJS);
    for (const x of [a, b]) v.doos(x - 0.02, x + 0.02, 0, STELLING.hoog, c, d, K.WIT);
    v.doos(a, b, STELLING.hoog, STELLING.hoog + 0.03, c, d, K.WIT);
  });
  for (const s of SCHAPPEN) {
    const { van, tot, koel, P } = s,
      dik = s.vak === 'Brood' ? 0.55 : 0.6,
      los = !STELLING.midden.some((r) => Math.abs(r - s.plek) < 0.5) || s.as === 'r';
    if (los) {
      // tegen de muur: een kast met een luifel
      langs(v, s, van, tot, 0, 0.1, 0.03, dik, K.GRIJS);
      langs(v, s, van, tot, 0.1, 2.05, dik - 0.03, dik, koel ? K.WIT : K.GRIJS);
      langs(v, s, van, tot, 1.93, 2.12, koel ? 0.04 : 0, dik, koel ? K.STAAL : K.GROEN);
      for (const z of [van, tot]) langs(v, s, z - 0.03, z + 0.03, 0, 2.05, 0, dik, K.WIT);
      if (koel) langs(v, s, van + 0.04, tot - 0.04, 1.9, 1.93, 0.07, 0.13, K.KOELLICHT);
    }
    const diep = los ? dik - 0.03 : STELLING.half - 0.02;
    for (const y of PLANKEN) {
      langs(v, s, van, tot, y - 0.03, y, 0.012, diep, K.WIT);
      langs(v, s, van + 0.02, tot - 0.02, y - 0.038, y + 0.012, 0, 0.012, K.RAIL);
    }
    // stijlen tussen de vakken
    for (let i = 2; i < P.length; i += 2) {
      const z = van + ((tot - van) * i) / P.length;
      langs(v, s, z - 0.012, z + 0.012, 0.1, 1.86, 0.06, diep, K.WIT);
    }
  }
}
/** hoogte en helling van een bak met groente: hoog in het midden */
export const BAKHOOG = { rand: 0.72, top: 1.02 };
export const VRIESHOOG = 0.55;
function bak(v, { van, tot, l, r, vries, P }) {
  const m = (l + r) / 2;
  if (vries) {
    v.doos(van, tot, 0, 0.08, l + 0.05, r - 0.05, K.RUBBER);
    v.doos(van, tot, 0.08, VRIESHOOG - 0.04, l, r, K.WIT);
    plat(v, van + 0.05, tot - 0.05, l + 0.05, r - 0.05, VRIESHOOG - 0.03, 1, K.RIJP);
    for (const [a, b, c, d] of [
      [van, tot, l, l + 0.06],
      [van, tot, r - 0.06, r],
      [van, van + 0.06, l, r],
      [tot - 0.06, tot, l, r],
      [van, tot, m - 0.03, m + 0.03],
    ]) {
      v.doos(a, b, 0.08, 0.84, c, d, K.WIT);
      v.doos(a - 0.01, b + 0.01, 0.84, 0.88, c - 0.01, d + 0.01, K.STAAL);
    }
    for (let i = 1; i < P[0].length; i++) {
      const x = van + ((tot - van) * i) / P[0].length;
      v.doos(x - 0.01, x + 0.01, 0.5, 0.8, l + 0.05, r - 0.05, K.STAAL);
    }
    return;
  }
  const { rand, top } = BAKHOOG;
  v.doos(van + 0.06, tot - 0.06, 0, rand - 0.12, l + 0.12, r - 0.12, K.GROEN);
  for (const [z, k] of [
    [l, 1],
    [r, -1],
  ])
    for (let i = 0; i < P[0].length * 2; i++) {
      // twee houten kratten per soort, schuin naar je toe
      const b = (tot - van) / (P[0].length * 2),
        x0 = van + i * b + 0.012,
        x1 = van + (i + 1) * b - 0.012,
        z1 = m - k * 0.015,
        u = [(x1 - x0) / 2, 0, 0],
        lang = Math.hypot(z1 - z, top - rand) / 2,
        w = [0, (top - rand) / 2, (z1 - z) / 2],
        op = [0, ((z1 - z) * k) / 2 / lang, (-(top - rand) * k) / 2 / lang],
        c = [(x0 + x1) / 2, (rand + top) / 2, (z + z1) / 2],
        deel = (a, h, uu, ww) =>
          v.blok(
            c.map((q, j) => q + a[0] * u[j] + a[1] * w[j] + op[j] * h[0]),
            uu,
            op.map((q) => q * h[1]),
            ww,
            K.KRAT,
          );
      deel([0, 0], [-0.03, 0.012], u, w);
      for (const s of [-1, 1]) {
        deel([s, 0], [0.035, 0.06], [0.009, 0, 0], w);
        deel(
          [0, s],
          [0.035, 0.06],
          u,
          w.map((q) => (q / lang) * 0.009),
        );
      }
    }
}
/** een kassa met een lopende band, een scanner en een scherm */
function kassa(v, r, i) {
  const { van, tot, half, scan, hoog } = BAND,
    k = i === 2 ? K.GRIJS : K.GROEN;
  v.doos(van, tot, 0, hoog - 0.06, r - half + 0.03, r + half - 0.03, K.WIT);
  v.doos(van, tot, 0.12, 0.3, r + half - 0.03, r + half - 0.015, k);
  v.doos(van, tot, hoog - 0.06, hoog - 0.005, r - half, r + half, K.STAAL);
  plat(v, scan + 0.22, tot - 0.05, r - half + 0.05, r + half - 0.05, hoog, 1, K.BAND);
  for (const z of [r - half + 0.02, r + half - 0.02])
    v.doos(van, tot, hoog - 0.01, hoog + 0.045, z - 0.018, z + 0.018, K.STAAL);
  // de scanner: een donkere ruit in de band
  v.doos(scan - 0.17, scan + 0.17, hoog - 0.01, hoog + 0.003, r - 0.17, r + 0.17, K.RUBBER);
  v.doos(scan - 0.12, scan + 0.12, hoog + 0.003, hoog + 0.006, r - 0.12, r + 0.12, K.RAAM);
  // het scherm, een betaalautomaat en een schot achter de stoel
  staaf(v, [2.25, hoog, r - 0.24], [2.25, 1.24, r - 0.24], 0.018, K.RUBBER);
  v.doos(2.1, 2.4, 1.22, 1.44, r - 0.265, r - 0.225, K.RUBBER);
  wand(v, 'l', r - 0.224, 1, 2.115, 2.385, 1.235, 1.425, K.SCHERM);
  staaf(v, [1.95, hoog, r + 0.2], [1.95, 1.05, r + 0.2], 0.014, K.RUBBER);
  v.blok([1.95, 1.1, r + 0.21], [0.045, 0, 0], [0, 0.07, -0.03], [0, 0.008, 0.018], K.RUBBER);
  v.doos(van, tot, 0, 0.95, r - 1.15, r - 1.1, K.WIT);
  v.doos(van, tot, 0.95, 0.98, r - 1.16, r - 1.09, K.GROEN);
  // een kruk
  staaf(v, [scan, 0, r - 0.75], [scan, 0.56, r - 0.75], 0.03, K.STAAL);
  draai(
    v,
    [scan, 0.54, r - 0.75],
    [
      [0.2, 0],
      [0.21, 0.03],
      [0.18, 0.06],
      [0, 0.065],
    ],
    K.RUBBER,
    18,
  );
  // de paal met het nummer
  staaf(v, [van + 0.12, hoog, r - 0.2], [van + 0.12, 2.28, r - 0.2], 0.018, K.STAAL);
}

/** een winkelwagen: x = vooruit, met de duwstang achteraan op x -0,5 */
export function kar() {
  const v = new Vorm(),
    // de mand loopt naar voren smaller toe
    P = (x, y, s) => [x, y, s * (0.27 - 0.05 * (x + 0.36))],
    [a, b] = [-0.36, 0.48],
    [o, t] = [0.56, 0.98],
    ob = b - 0.07;
  for (const s of [-1, 1]) {
    v.vlak([P(a, o, s), P(ob, o, s), P(b, t - 0.05, s), P(a, t, s)], [0, 0, s], K.GAAS);
    staaf(v, P(a, t, s), P(b, t - 0.05, s), 0.009, K.STAAL);
    staaf(v, P(a, o, s), P(ob, o, s), 0.007, K.STAAL);
    staaf(v, P(a, o, s), P(a, t, s), 0.008, K.STAAL);
    staaf(v, P(b, t - 0.05, s), P(ob, o, s), 0.008, K.STAAL);
    // onderstel en wielen
    staaf(v, P(a, t, s), [-0.5, 1.03, s * 0.25], 0.011, K.STAAL);
    staaf(v, P(a + 0.02, o, s), [-0.36, 0.14, s * 0.26], 0.013, K.STAAL);
    staaf(v, [-0.36, 0.14, s * 0.26], [0.4, 0.17, s * 0.19], 0.013, K.STAAL);
    for (const [x, z] of [
      [-0.36, 0.26],
      [0.38, 0.19],
    ]) {
      v.rol([x, 0.06, s * z], 2, 0.06, 0.014, K.RUBBER, 12);
      v.doos(x - 0.02, x + 0.02, 0.06, 0.17, s * z - 0.022, s * z + 0.022, K.GRIJS);
    }
  }
  v.vlak([P(a, o, -1), P(ob, o, -1), P(ob, o, 1), P(a, o, 1)], [0, 1, 0], K.GAAS);
  v.vlak([P(ob, o, -1), P(ob, o, 1), P(b, t - 0.05, 1), P(b, t - 0.05, -1)], [1, 0, 0], K.GAAS);
  v.vlak([P(a, o, -1), P(a, o, 1), P(a, t, 1), P(a, t, -1)], [-1, 0, 0], K.GAAS);
  staaf(v, P(b, t - 0.05, -1), P(b, t - 0.05, 1), 0.009, K.STAAL);
  staaf(v, [-0.5, 1.03, -0.27], [-0.5, 1.03, 0.27], 0.017, K.STANG);
  return v;
}
/** waar de wagentjes in elkaar geschoven staan */
export const RIJTJE = Array.from(
  { length: Math.floor((RIJ.tot - RIJ.van - 0.9) / 0.27) },
  (_, i) => RIJ.van + 0.55 + i * 0.27,
);

/** een bol of kussen met weinig hoekpunten; e onder 1 = vierkanter */
function bol(N, M, e) {
  const v = new Vorm(),
    m = (q) => Math.sign(q) * Math.abs(q) ** e;
  for (let i = 0; i <= N; i++)
    for (let q = 0; q <= M; q++) {
      const t = (i / N - 0.5) * Math.PI,
        a = (q / M) * 2 * Math.PI,
        c = Math.cos(t);
      v.punt(
        [0.5 * m(c) * m(Math.cos(a)), 0.5 + 0.5 * m(Math.sin(t)), 0.5 * m(c) * m(Math.sin(a))],
        [c * Math.cos(a), Math.sin(t), c * Math.sin(a)],
        0,
      );
    }
  for (let i = 0; i < N; i++)
    for (let q = 0; q < M; q++) {
      const c = i * (M + 1) + q;
      if (i) v.I.push(c, c + 1, c + M + 2);
      if (i < N - 1) v.I.push(c, c + M + 2, c + M + 1);
    }
  return v;
}
const lathe = (n, profiel) => () => {
  const v = new Vorm();
  draai(v, [0, 0, 0], profiel, 0, n);
  return v;
};
/** elke verpakking past in een blokje van 1 bij 1 bij 1, met de onderkant op nul; x is de breedte, z wijst naar je toe */
export const VORMEN = {
  doos() {
    const v = new Vorm();
    v.doos(-0.5, 0.5, 0, 1, -0.5, 0.5, 0);
    return v;
  },
  blik: lathe(9, [
    [0.48, 0],
    [0.48, 0.95],
    [0.45, 1],
    [0, 0.97],
  ]),
  fles: lathe(8, [
    [0.5, 0],
    [0.5, 0.58],
    [0.19, 0.84],
    [0.22, 0.88],
    [0.22, 1],
    [0, 1],
  ]),
  pot: lathe(9, [
    [0.5, 0],
    [0.5, 0.74],
    [0.44, 0.82],
    [0.47, 0.99],
    [0, 1],
  ]),
  pak() {
    // melkpak: een nok van links naar rechts met een rand erop
    const v = new Vorm(),
      y = 0.78,
      t = 0.95;
    v.doos(-0.5, 0.5, 0, y, -0.5, 0.5, 0);
    for (const s of [-1, 1]) {
      v.vlak(
        [
          [-0.5, y, s * 0.5],
          [0.5, y, s * 0.5],
          [0.5, t, 0],
          [-0.5, t, 0],
        ],
        [0, 0.9, s * 0.44],
        0,
      );
      v.vlak(
        [
          [s * 0.5, y, -0.5],
          [s * 0.5, y, 0.5],
          [s * 0.42, t, 0],
          [s * 0.42, t, 0],
        ],
        [s, 0.1, 0],
        0,
      );
    }
    v.doos(-0.5, 0.5, t - 0.02, 1, -0.05, 0.05, 0);
    return v;
  },
  zak() {
    // plat dichtgeplakt aan de boven- en onderkant, bol in het midden
    const v = new Vorm(),
      N = 5,
      M = 8;
    for (let i = 0; i <= N; i++)
      for (let q = 0; q <= M; q++) {
        const y = i / N,
          a = (q / M) * 2 * Math.PI,
          dik = Math.sin(Math.PI * Math.min(1, Math.max(0, y))) ** 0.55,
          x = 0.5 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.55 * (1 - 0.1 * dik);
        v.punt([x, y, 0.5 * (0.06 + dik) * Math.sin(a)], [0.5 * Math.cos(a), 0.9 * (y - 0.5), Math.sin(a)], 0);
      }
    for (let i = 0; i < N; i++)
      for (let q = 0; q < M; q++) {
        const c = i * (M + 1) + q;
        v.I.push(c, c + 1, c + M + 2, c, c + M + 2, c + M + 1);
      }
    return v;
  },
  bol: () => bol(4, 7, 1),
  lang() {
    // een banaan, wortel of komkommer: een staaf met een lichte bocht
    const v = new Vorm(),
      N = 5,
      M = 5;
    for (let i = 0; i <= N; i++)
      for (let q = 0; q <= M; q++) {
        const s = i / N - 0.5,
          a = (q / M) * 2 * Math.PI,
          r = 0.34 * Math.max(0.12, 1 - (2 * Math.abs(s)) ** 4),
          b = 0.6 * s * s;
        v.punt([s, 0.36 + b + r * Math.sin(a), r * 1.35 * Math.cos(a)], [0, Math.sin(a), Math.cos(a)], 0);
      }
    for (let i = 0; i < N; i++)
      for (let q = 0; q < M; q++) {
        const c = i * (M + 1) + q;
        v.I.push(c, c + 1, c + M + 2, c, c + M + 2, c + M + 1);
      }
    return v;
  },
  punt() {
    const v = new Vorm(),
      [a, b, c] = [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.1, 0.5],
      ];
    for (const y of [0, 1])
      v.vlak(
        [
          [a[0], y, a[1]],
          [b[0], y, b[1]],
          [c[0], y, c[1]],
          [c[0], y, c[1]],
        ],
        [0, y * 2 - 1, 0],
        0,
      );
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const [dx, dz] = [q[0] - p[0], q[1] - p[1]],
        l = Math.hypot(dx, dz);
      v.vlak(
        [
          [p[0], 0, p[1]],
          [q[0], 0, q[1]],
          [q[0], 1, q[1]],
          [p[0], 1, p[1]],
        ],
        [dz / l, 0, -dx / l],
        0,
      );
    }
    return v;
  },
  rol() {
    // vier rollen in een zak
    const v = new Vorm();
    for (const x of [-0.25, 0.25]) for (const y of [0.25, 0.75]) v.rol([x, y, 0], 2, 0.25, 0.5, 0, 10);
    return v;
  },
};
