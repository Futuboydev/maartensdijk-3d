// De melkstal als vormen: spanten, de put met tegels, hekken, melkglazen, de melktank en het melkstel. Alles is bedacht.
// Maten van de stal: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts.
import { Vorm } from './vorm.js';
import { draai } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { MAAT, plekL, PLEKKEN, PUT, SPUL } from './stal.js';

export const K = {
  VLOER: 0,
  TEGEL: 1,
  MAT: 2,
  WAND: 3,
  DAK: 4,
  NOK: 5,
  BUIS: 6,
  RVS: 7,
  GLAS: 8,
  LAMP: 9,
  SEIN: 10,
  STRO: 11,
  FLAP: 12,
  GAAS: 13,
  BUITEN: 14,
  DEUR: 15,
  BLIK: 16,
  RUBBER: 17,
  BETON: 18,
  HOUT: 19,
  KAST: 20,
  WATER: 21,
  GROEN: 22,
  PEIL: 23,
};
const { diep: D, half: H, links: GL, rechts: GR, nok: N, nokr: NR, deur: B, deurhoog: DH } = MAAT,
  { van: PV, tot: PT, half: PH, hoog: PY } = PUT;
/** hoogte van het dak: de nok zit links van het midden */
export const dak = (r) => (r < NR ? N - ((N - GL) * (NR - r)) / (H + NR) : N - ((N - GR) * (r - NR)) / (H - NR));
/** buislampen: [van l, tot l, r, hoogte] boven de put, bij het wachten, en een dwars voorin */
export const LAMPEN = [
  [4.6, 13.8, -1.05, 2.95],
  [4.6, 13.8, 1.05, 2.95],
  [16, 23.5, -2.9, 3.3],
  [16, 23.5, 2.9, 3.05],
];
export const DWARS = [2, -4.6, 4.6, 3.1];
/** het melkglas hangt aan de rand van de put, tussen twee koeien */
export const GLAS = { dl: 0.95, r: 1.32, y0: 1.62, y1: 2.12, straal: 0.115 };
/** strokengordijn waar de koeien door naar buiten gaan */
export const FLAP = [3.95, 5.25, 2.5];

const vl = (v, q, n, k) => v.vlak(q, n, k);
const plat = (v, a, b, c, d, y, k) =>
  vl(
    v,
    [
      [a, y, c],
      [b, y, c],
      [b, y, d],
      [a, y, d],
    ],
    [0, 1, 0],
    k,
  );
/** wand langs de stal op r, van a tot b en van y0 tot y1 */
const langs = (v, a, b, y0, y1, r, n, k) =>
  vl(
    v,
    [
      [a, y0, r],
      [b, y0, r],
      [b, y1, r],
      [a, y1, r],
    ],
    [0, 0, n],
    k,
  );
/** wand dwars op l, met de bovenkant op y1, of tot aan het dak */
const dwars = (v, l, c, d, y0, y1, n, k) =>
  vl(
    v,
    [
      [l, y0, c],
      [l, y0, d],
      [l, y1 ?? dak(d), d],
      [l, y1 ?? dak(c), c],
    ],
    [n, 0, 0],
    k,
  );

function schil(v) {
  plat(v, 0, PV, -H, H, 0, K.VLOER);
  plat(v, PV, PT, -PH, PH, 0, K.VLOER);
  // de verhoging: rubber waar ze lopen, stro waar ze wachten
  for (const s of [-1, 1]) {
    const [c, d] = s > 0 ? [PH, H] : [-H, -PH];
    plat(v, PV, PT + 1.6, c, d, PY, K.MAT);
    langs(v, PV, PT, 0, PY, s * PH, -s, K.TEGEL);
    dwars(v, PV, c, d, 0, PY, -1, K.TEGEL);
    // rand van staal
    v.doos(PV - 0.02, PT, PY - 0.05, PY + 0.03, s * PH - 0.03, s * PH + 0.05, K.RVS);
    v.doos(PV - 0.03, PV + 0.05, PY - 0.05, PY + 0.03, c, d, K.RVS);
  }
  dwars(v, PT, -PH, PH, 0, PY, -1, K.TEGEL);
  plat(v, PT, PT + 1.6, -PH, PH, PY, K.MAT);
  plat(v, PT + 1.6, D, -H, H, PY, K.STRO);
  for (const s of [-1, 1]) {
    const g = s < 0 ? GL : GR,
      r = s * H,
      [fa, fb, fy] = FLAP,
      y0 = 1.75,
      y1 = g - 0.35;
    // betonnen voet, dan gaas waar licht door valt, en daarboven plaat; voorin zit een opening met stroken
    langs(v, 0, fa, 0, 1.2, r, -s, K.BETON);
    langs(v, fb, D, 0, 1.2, r, -s, K.BETON);
    for (const [a, b] of [
      [0, fa],
      [fb, D],
    ]) {
      langs(v, a, b, 1.2, y0, r, -s, K.WAND);
      langs(v, a, b, y0, y1, r, -s, K.GAAS);
      langs(v, a, b, y1, g, r, -s, K.WAND);
    }
    langs(v, fa, fb, fy, g, r, -s, K.WAND);
    langs(v, fa, fb, PY, fy, s * (H + 0.35), -s, K.BUITEN);
    for (let i = 0; i < 7; i++) {
      const a = fa + (i * (fb - fa)) / 7;
      langs(v, a, a + 0.2, PY + 0.04, fy, s * (H - 0.02 + (i % 2) * 0.03), -s, K.FLAP);
    }
    v.doos(fa - 0.07, fa, PY, fy + 0.07, r - 0.06, r + 0.06, K.BUIS);
    v.doos(fb, fb + 0.07, PY, fy + 0.07, r - 0.06, r + 0.06, K.BUIS);
    v.doos(fa - 0.07, fb + 0.07, fy, fy + 0.07, r - 0.06, r + 0.06, K.BUIS);
    // het dak, met bovenin een strook die licht doorlaat
    const w = Math.abs(r - NR),
      h = N - g,
      q = Math.hypot(w, h),
      no = [0, -w / q, (-s * h) / q],
      baan = (t0, t1, k) =>
        vl(
          v,
          [
            [0, dak(NR + (r - NR) * t0), NR + (r - NR) * t0],
            [D, dak(NR + (r - NR) * t0), NR + (r - NR) * t0],
            [D, dak(NR + (r - NR) * t1), NR + (r - NR) * t1],
            [0, dak(NR + (r - NR) * t1), NR + (r - NR) * t1],
          ],
          no,
          k,
        );
    baan(0, 0.55 / w, K.NOK);
    baan(0.55 / w, 1, K.DAK);
  }
  // kopgevels; in de voorste zitten de deuren
  for (const [c, d] of [
    [-H, -B],
    [B, H],
  ]) {
    dwars(v, 0, c, d, 0, 1.2, 1, K.BETON);
    dwars(v, 0, c, d, 1.2, null, 1, K.WAND);
  }
  dwars(v, 0, -B, NR, DH, null, 1, K.WAND);
  dwars(v, 0, NR, B, DH, null, 1, K.WAND);
  dwars(v, D, -H, H, 0, 1.9, -1, K.BETON);
  dwars(v, D, -H, NR, 1.9, null, -1, K.WAND);
  dwars(v, D, NR, H, 1.9, null, -1, K.WAND);
  dwars(v, -0.35, -B - 0.2, B + 0.2, 0, DH + 0.2, 1, K.BUITEN);
  plat(v, -0.35, 0.02, -B, B, 0.003, K.VLOER);
  for (const s of [-1, 1]) {
    // de deuren staan open, plat tegen de gevel
    const a = s > 0 ? B + 0.03 : -2 * B + 0.12,
      b = s > 0 ? 2 * B - 0.12 : -B - 0.03;
    v.doos(0.05, 0.1, 0.05, Math.min(DH, dak(s * (2 * B)) - 0.2), a, b, K.DEUR);
    for (const y of [0.12, 1.5, 2.75]) v.doos(0.1, 0.12, y, y + 0.12, a, b, K.BLIK);
    staaf(v, [0.11, 0.2, s > 0 ? a : b], [0.11, 1.5, s > 0 ? b : a], 0.05, K.BLIK);
    staaf(v, [0.11, 1.6, s > 0 ? a : b], [0.11, 2.75, s > 0 ? b : a], 0.05, K.BLIK);
  }
}

function spanten(v) {
  for (let i = 0; i < 6; i++) {
    const l = 0.28 + (i * (D - 0.56)) / 5;
    for (const s of [-1, 1]) {
      const g = s < 0 ? GL : GR,
        r = s * (H - 0.14);
      v.doos(l - 0.07, l + 0.07, l > PV ? PY : 0, g - 0.05, r - 0.1, r + 0.1, K.BUIS);
      staaf(v, [l, g - 0.2, r], [l, N - 0.2, NR], 0.085, K.BUIS);
      staaf(v, [l, g - 0.9, r], [l, dak(s * (H - 1.1)) - 0.18, s * (H - 1.1)], 0.045, K.BUIS);
    }
  }
  // gordingen onder de platen
  for (let r = -6.4; r < 6.9; r += 1.28)
    if (Math.abs(r - NR) > 0.6) v.doos(0, D, dak(r) - 0.13, dak(r) - 0.02, r - 0.035, r + 0.035, K.HOUT);
  for (const [a, b, r, y] of LAMPEN)
    for (let l = a; l < b - 0.5; l += 1.6) {
      v.rol([l + 0.7, y, r], 0, 0.02, 0.68, K.LAMP, 10);
      v.doos(l, l + 1.4, y + 0.03, y + 0.08, r - 0.07, r + 0.07, K.BLIK);
      for (const q of [l + 0.15, l + 1.25]) staaf(v, [q, y + 0.08, r], [q, dak(r) - 0.05, r], 0.004, K.RUBBER);
    }
  const [dl, da, db, dy] = DWARS;
  for (let r = da; r < db - 0.5; r += 1.6) {
    v.rol([dl, dy, r + 0.7], 2, 0.02, 0.68, K.LAMP, 10);
    v.doos(dl - 0.07, dl + 0.07, dy + 0.03, dy + 0.08, r, r + 1.4, K.BLIK);
    for (const q of [r + 0.15, r + 1.25]) staaf(v, [dl, dy + 0.08, q], [dl, dak(q) - 0.05, q], 0.004, K.RUBBER);
  }
}

/** de hekken en leidingen bij de put, met een melkglas en een lamp per koe */
function melkplek(v) {
  const buis = (a, b, d = 0.024) => staaf(v, a, b, d, K.BUIS);
  for (const s of [-1, 1]) {
    const r = s * (PH + 0.08),
      voor = s * 4.05;
    // achter de koeien langs, en voor hun koppen
    for (const y of [1.02, 1.38]) buis([5.5, PY + y - 0.35, voor], [PT + 1, PY + y - 0.35, voor]);
    for (let l = 5.5; l < PT + 1.1; l += 1.98) buis([l, PY, voor], [l, PY + 1.1, voor], 0.03);
    // leidingen boven de rand: melk, lucht en water
    v.rol([(PV + PT) / 2, 2.52, r], 0, 0.038, (PT - PV) / 2, K.RVS, 14);
    v.rol([(PV + PT) / 2, 2.63, r], 0, 0.025, (PT - PV) / 2, K.RVS, 12);
    for (let i = -1; i < PLEKKEN; i++) {
      const l = plekL(i) + GLAS.dl;
      v.rol([l + 0.2, (PY + 2.75) / 2, r], 1, 0.028, (2.75 - PY) / 2, K.BUIS, 12);
      if (i < 0) continue;
      const { r: gr, y0, y1, straal: st } = GLAS;
      v.rol([l, (y0 + y1) / 2, s * gr], 1, st, (y1 - y0) / 2, K.GLAS, 24);
      for (const y of [y0 - 0.025, y1 + 0.025]) v.rol([l, y, s * gr], 1, st + 0.014, 0.025, K.RVS, 24);
      buis([l, y1 + 0.05, s * gr], [l, 2.5, r], 0.014);
      v.doos(l, l + 0.2, 1.85, 1.89, s * gr - 0.012, s * gr + 0.012, K.BUIS);
      // de lamp zit aan de kant van de put
      v.doos(l - 0.075, l + 0.075, 2.23, 2.38, s * (gr - 0.1) - 0.03, s * (gr - 0.1) + 0.03, K.RUBBER);
      v.rol([l, 2.305, s * (gr - 0.14)], 2, 0.052, 0.014, K.SEIN, 20);
      // haak voor het melkstel
      buis([l, 1.44, s * gr], [l, 1.44, s * (gr - 0.13)], 0.009);
      v.doos(l - 0.015, l + 0.015, 1.4, y0, s * gr - 0.015, s * gr + 0.015, K.BUIS);
    }
  }
  // achterin de put: een hek tussen de rijen, en twee trede blokken
  for (const y of [0.45, 0.8, 1.1]) buis([PT + 0.1, PY + y, -PH], [PT + 0.1, PY + y, PH]);
  for (const s of [-1, 0, 1]) buis([PT + 0.1, PY, s * PH], [PT + 0.1, PY + 1.12, s * PH], 0.03);
  for (const s of [-1, 1]) {
    for (const y of [0.45, 0.8, 1.1]) buis([PT + 0.1, PY + y, s * PH], [D - 0.2, PY + y, s * PH], 0.022);
    for (const l of [17, 19.6, 22.2, 24.7]) buis([l, PY, s * PH], [l, PY + 1.12, s * PH], 0.03);
    // leuning voor aan de verhoging
    for (const y of [0.55, 1.05]) buis([PV + 0.05, PY + y, s * (PH + 0.1)], [PV + 0.05, PY + y, s * (H - 0.1)]);
    for (const r of [PH + 0.1, 3.2, 5.1, H - 0.1]) buis([PV + 0.05, PY, s * r], [PV + 0.05, PY + 1.07, s * r], 0.028);
  }
  // slang met een spuitpistool aan het eind van de put
  for (let i = 0; i < 4; i++) {
    const p = (a) => [
      PT - 0.05 - i * 0.018,
      0.52 + Math.sin(a) * (0.19 - i * 0.008),
      0.5 + Math.cos(a) * (0.17 - i * 0.008),
    ];
    for (let j = 0; j < 20; j++) staaf(v, p((j / 20) * 6.2832), p(((j + 1.1) / 20) * 6.2832), 0.01, K.GROEN);
  }
  staaf(v, [PT, 0.7, 0.5], [PT - 0.16, 0.7, 0.5], 0.018, K.BUIS);
}

/** ronde vorm langs r: tank en deksels */
function spullen(v) {
  const [ta, tb, tc, td] = SPUL.tank,
    m = (ta + tb) / 2,
    y = 1.28,
    st = 1.02,
    n = 40;
  // liggende tank met bolle kanten
  const ring = [];
  for (let j = 0; j <= 10; j++) {
    const a = (j / 10) * Math.PI,
      q = Math.sin(a) ** 0.45 * st,
      z = (tc + td) / 2 - Math.cos(a) * ((td - tc) / 2 - 0.02),
      recht = Math.abs(Math.cos(a)) < 0.82 ? 0 : Math.sign(-Math.cos(a)) * 0.8;
    ring.push([q, z, recht]);
  }
  ring.slice(0, -1).forEach(([q0, z0, e0], j) => {
    const [q1, z1, e1] = ring[j + 1];
    for (let i = 0; i < n; i++) {
      const A = (i / n) * 2 * Math.PI,
        C = ((i + 1) / n) * 2 * Math.PI,
        p = (a, q, z, e) =>
          v.punt(
            [m + Math.cos(a) * q, y + Math.sin(a) * q, z],
            [Math.cos(a) * (1 - Math.abs(e)), Math.sin(a) * (1 - Math.abs(e)), e],
            K.RVS,
          ),
        o = [p(A, q0, z0, e0), p(C, q0, z0, e0), p(C, q1, z1, e1), p(A, q1, z1, e1)];
      v.I.push(o[0], o[1], o[2], o[0], o[2], o[3]);
    }
  });
  for (const r of [tc + 0.7, td - 0.7])
    for (const l of [m - 0.6, m + 0.6]) v.rol([l, 0.22, r], 1, 0.05, 0.22, K.RVS, 12);
  v.rol([m, y + st + 0.04, -4.8], 1, 0.26, 0.05, K.RVS, 28);
  v.rol([m, y + st + 0.16, -4.8], 1, 0.09, 0.09, K.KAST, 18);
  // peilglas en kraan aan de voorkant
  v.doos(tb - 0.03, tb + 0.05, 0.5, 2.02, -3.72, -3.6, K.RVS);
  v.doos(tb + 0.05, tb + 0.056, 0.56, 1.96, -3.69, -3.63, K.PEIL);
  v.rol([tb + 0.02, 0.62, -4.1], 0, 0.035, 0.16, K.RVS, 14);
  staaf(v, [tb + 0.17, 0.63, -4.1], [tb + 0.17, 0.5, -4.1], 0.022, K.RVS);
  v.doos(tb + 0.06, tb + 0.12, 0.66, 0.69, -4.18, -4.02, K.DEUR);
  // melkleiding van de put naar de tank
  staaf(v, [PV, 2.52, -PH - 0.08], [PV, 2.52, PH + 0.08], 0.03, K.RVS);
  staaf(v, [PV, 2.52, -PH - 0.08], [m, 2.52, -PH - 0.08], 0.03, K.RVS);
  staaf(v, [m, 2.52, -PH - 0.08], [m, 2.52, -4.8], 0.03, K.RVS);
  staaf(v, [m, 2.55, -4.8], [m, y + st, -4.8], 0.03, K.RVS);
  // kast met knoppen
  const [ka, kb, kc, kd] = SPUL.kast;
  v.doos(ka, kb, 0.95, 1.75, kc, kd, K.KAST);
  v.doos(ka - 0.006, ka, 1.38, 1.66, kc + 0.12, kd - 0.12, K.RUBBER);
  [K.GROEN, K.DEUR, K.BLIK].forEach((k, i) => v.rol([ka - 0.015, 1.18, kc + 0.22 + i * 0.2], 0, 0.045, 0.02, k, 18));
  // wasbak met kraan en een plank vol flessen
  const [wa, wb, wc, wd] = SPUL.wasbak;
  for (const [a, b, c, d] of [
    [wa, wb, wc, wc + 0.03],
    [wa, wb, wd - 0.03, wd],
    [wa, wa + 0.03, wc, wd],
    [wb - 0.03, wb, wc, wd],
    [wa, wb, (wc + wd) / 2 - 0.02, (wc + wd) / 2 + 0.02],
  ])
    v.doos(a, b, 0.5, 0.92, c, d, K.RVS);
  v.doos(wa, wb, 0.48, 0.5, wc, wd, K.RVS);
  plat(v, wa + 0.03, wb - 0.03, wc + 0.03, wd - 0.03, 0.72, K.WATER);
  for (const l of [wa + 0.06, wb - 0.06])
    for (const r of [wc + 0.06, wd - 0.06]) v.rol([l, 0.24, r], 1, 0.02, 0.24, K.RVS, 10);
  staaf(v, [wa, 1.2, 4.05], [wa + 0.3, 1.2, 4.05], 0.016, K.RVS);
  staaf(v, [wa + 0.3, 1.21, 4.05], [wa + 0.3, 1.08, 4.05], 0.016, K.RVS);
  v.doos(0.02, 0.26, 1.62, 1.65, 3.2, 4.9, K.HOUT);
  for (let i = 0; i < 6; i++) {
    const r = 3.4 + i * 0.26,
      h = 0.11 + (i % 3) * 0.025;
    v.rol([0.14, 1.65 + h, r], 1, 0.055, h, [K.BLIK, K.GROEN, K.KAST][i % 3], 16);
    v.rol([0.14, 1.67 + 2 * h, r], 1, 0.022, 0.025, K.RUBBER, 12);
  }
  // melkbussen van vroeger
  const [ba, bb, bc] = SPUL.bussen;
  for (const [l, r] of [
    [ba + 0.24, bc + 0.3],
    [ba + 0.66, bc + 0.55],
    [ba + 0.25, bc + 0.95],
    [bb - 0.24, bc + 1.25],
    [ba + 0.26, bc + 1.75],
  ])
    draai(
      v,
      [l, 0, r],
      [
        [0.185, 0],
        [0.19, 0.03],
        [0.18, 0.06],
        [0.18, 0.4],
        [0.165, 0.46],
        [0.105, 0.54],
        [0.1, 0.61],
        [0.13, 0.63],
        [0.13, 0.665],
        [0.04, 0.69],
        [0, 0.69],
      ],
      K.BUIS,
      24,
    );
}

export function stal3d() {
  const v = new Vorm();
  schil(v);
  spanten(v);
  melkplek(v);
  spullen(v);
  return v;
}

/** slang door een rij punten */
function slang(v, P, d) {
  const k = (a, b, c, e, t) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3);
  let was = P[0];
  for (let i = 0; i < P.length - 1; i++)
    for (let j = 1; j <= 6; j++) {
      const q = [0, 1, 2].map((a) =>
        k(P[Math.max(0, i - 1)][a], P[i][a], P[i + 1][a], P[Math.min(P.length - 1, i + 2)][a], j / 6),
      );
      staaf(v, was, q, d, K.RUBBER);
      was = q;
    }
}
/**
 * Het melkstel van een plek: vier bekers, het klauwtje en de slang naar het melkglas. aan = het hangt aan de koe, anders aan de
 * haak. De spenen staan op de plek van het model uit bouw/koe.py.
 */
export function melkstel(kant, aan, stand) {
  const v = new Vorm(),
    s = kant,
    gl = plekL(0) + GLAS.dl,
    c = Math.cos(stand.h),
    q = Math.sin(stand.h),
    onder = [gl, GLAS.y0 - 0.05, s * GLAS.r];
  if (aan) {
    const plek = (x, y) => [stand.l + x * c - y * q, stand.r + x * q + y * c],
      [ml, mr] = plek(-0.51, 0),
      y = PY + 0.2;
    for (const x of [-0.44, -0.58])
      for (const z of [-0.065, 0.065]) {
        const [l, r] = plek(x, z);
        v.rol([l, PY + 0.415, r], 1, 0.027, 0.075, K.RVS, 14);
        v.rol([l, PY + 0.33, r], 1, 0.019, 0.02, K.RUBBER, 12);
        staaf(v, [l, PY + 0.32, r], [ml + (l - ml) * 0.4, y + 0.03, mr + (r - mr) * 0.4], 0.009, K.RUBBER);
      }
    v.rol([ml, y, mr], 1, 0.062, 0.035, K.RVS, 20);
    v.rol([ml, y + 0.045, mr], 1, 0.045, 0.014, K.GROEN, 18);
    slang(
      v,
      [
        [ml, y - 0.02, mr],
        [ml + 0.1, y - 0.14, mr - s * 0.18],
        [ml + 0.4, y - 0.05, s * (PH - 0.02)],
        [gl - 0.12, 1.32, s * (PH + 0.02)],
        onder,
      ],
      0.013,
    );
  } else {
    const r = s * (GLAS.r - 0.13);
    v.rol([gl, 1.36, r], 1, 0.062, 0.035, K.RVS, 20);
    v.rol([gl, 1.405, r], 1, 0.045, 0.014, K.GROEN, 18);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        staaf(v, [gl + a * 0.04, 1.34, r + b * 0.03], [gl + a * 0.075, 1.22, r + b * 0.045], 0.009, K.RUBBER);
        v.rol([gl + a * 0.08, 1.14, r + b * 0.045], 1, 0.027, 0.075, K.RVS, 14);
      }
    slang(v, [[gl, 1.36, r], [gl - 0.14, 1.16, r + s * 0.03], [gl - 0.2, 1.36, s * GLAS.r], onder], 0.013);
  }
  return v;
}
