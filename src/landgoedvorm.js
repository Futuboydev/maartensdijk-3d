// Landhuis Eyckenstein van binnen als vormen: de hal met de trap en de galerij, de salon, de bibliotheek en de geheime kamer. De
// ramen zitten waar ze buiten ook zitten; de rest is verzonnen. Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts.
import { Vorm } from './vorm.js';
import { bol, draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { DOORGANG, GEHEIM, HAL, KAMER, MEUBELS, TRAP } from './landgoed.js';

export const K = Object.fromEntries(
  `MARMER PARKET HALMUUR DAMAST BIEBMUUR WIT PLAFOND EIKEN MAHONIE LAK IVOOR MESSING GOUD RAAM GORDIJN VUUR VLAM KAARS KLEED LOPER
  SOFA LEER SPIEGEL WIJZERPLAAT PAPIER BOL BAKSTEEN ZWART BLAD BLOEM MUNT DAKLICHT KAP GROEN STEEN VAAS ROODBOEK BOEK0
  BOEK1 BOEK2 BOEK3 BOEK4 BOEK5 SCHILDERIJ`
    .split(/\s+/)
    .map((n, i) => [n, i]),
);
const {
    diep: D,
    half: H,
    hoog: Y,
    op: F,
    vide: [V0, V1, VR],
  } = HAL,
  { van: A, tot: B, diep: KD, hoog: KH } = KAMER,
  [D0, D1, DH] = DOORGANG,
  PL = F - 0.15; // onderkant van de galerij
/** ramen in de voorgevel: midden, halve breedte, onder en boven, vanaf de vloer binnen */
export const RAMEN = {
  hal: [
    [-2.5, 0.58, 0.36, 3.3],
    [2.5, 0.58, 0.36, 3.3],
    [-2.5, 0.58, 4.23, 6.39],
    [0, 0.58, 4.23, 6.39],
    [2.5, 0.58, 4.23, 6.39],
  ],
  kamer: [
    [5.57, 0.58, 0.63, 3.3],
    [8.18, 0.58, 0.63, 3.3],
  ],
  deur: [0, 0.71, 0, 2.95],
};
export const LICHT = {
  luchter: [3.4, 4.7, 0],
  salon: [3.8, 2.5, -7],
  bieb: [3.6, 2.6, 7.2],
  muur: [
    [8.6, 2, 3.3],
    [8.6, 2, -3.3],
    [12.3, 5.4, 1.5],
    [12.3, 5.4, -1.5],
  ],
  lampje: [3.4, 1.12, 7.95],
  kaars: [8.9, 1.33, 9.25],
};
export const KLOK = [12.05, F, 0];
export const VLEUGEL = { l: MEUBELS.vleugel[0], y: 0.72, r: (MEUBELS.vleugel[2] + MEUBELS.vleugel[3]) / 2 };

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
/** punt op een muur: s langs de muur, y omhoog, d de muur in. as 0: de muur staat dwars op x, as 2: dwars op z */
const op = (as, plek, kant) => ({
  p: (s, y, d) => (as ? [s, y, plek - kant * d] : [plek - kant * d, y, s]),
  n: as ? [0, 0, kant] : [kant, 0, 0],
});
const blokTussen = (v, p, q, k) => v.doos(...[0, 1, 2].flatMap((i) => [Math.min(p[i], q[i]), Math.max(p[i], q[i])]), k);
/** een muur met gaten: G = [van, tot, onder, boven, soort] met soort 'raam' of 'open' */
function muur(v, as, plek, kant, van, tot, y0, y1, G, k, gordijn) {
  const { p, n } = op(as, plek, kant),
    vlak = (a, b, c, d, st = k, z = 0) => v.vlak([p(a, c, z), p(b, c, z), p(b, d, z), p(a, d, z)], n, st),
    ss = [...new Set([van, tot, ...G.flatMap((g) => g.slice(0, 2))])].sort((a, b) => a - b),
    ys = [...new Set([y0, y1, ...G.flatMap((g) => g.slice(2, 4))])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < ss.length; i++)
    for (let j = 0; j + 1 < ys.length; j++) {
      const s = (ss[i] + ss[i + 1]) / 2,
        y = (ys[j] + ys[j + 1]) / 2;
      if (!G.some(([a, b, c, d]) => s > a && s < b && y > c && y < d)) vlak(ss[i], ss[i + 1], ys[j], ys[j + 1]);
    }
  const stuk = (s0, s1, a, b, e0, e1, st = K.WIT) => blokTussen(v, p(s0, a, -e0), p(s1, b, -e1), st);
  for (const [a, b, c, d, soort] of G) {
    if (soort === 'gat') continue;
    const z = soort === 'raam' ? 0.3 : KAMER.van - H,
      l = as ? [1, 0, 0] : [0, 0, 1],
      rand = (q, no) => v.vlak(q, no, K.WIT);
    rand([p(a, c, 0), p(a, d, 0), p(a, d, z), p(a, c, z)], l);
    rand(
      [p(b, c, 0), p(b, d, 0), p(b, d, z), p(b, c, z)],
      l.map((q) => -q),
    );
    rand([p(a, d, 0), p(b, d, 0), p(b, d, z), p(a, d, z)], [0, -1, 0]);
    if (c > y0) rand([p(a, c, 0), p(b, c, 0), p(b, c, z), p(a, c, z)], [0, 1, 0]);
    // een brede witte lijst eromheen, met een kroonlijstje
    stuk(a - 0.13, a, c, d, 0, 0.035);
    stuk(b, b + 0.13, c, d, 0, 0.035);
    stuk(a - 0.13, b + 0.13, d, d + 0.13, 0, 0.045);
    if (soort === 'open') stuk(a - 0.19, b + 0.19, d + 0.13, d + 0.18, 0, 0.09);
    if (soort !== 'raam') continue;
    stuk(a - 0.17, b + 0.17, c - 0.05, c, 0, gordijn ? 0.05 : 0.1);
    vlak(a, b, c, d, K.RAAM, z);
    const lat = (s0, s1, t0, t1, e = 0.04) => stuk(s0, s1, t0, t1, -z, e - z),
      dwars = c + (d - c) * 0.665;
    lat(a, a + 0.07, c, d, 0.06);
    lat(b - 0.07, b, c, d, 0.06);
    lat(a, b, c, c + 0.08, 0.06);
    lat(a, b, d - 0.07, d, 0.06);
    lat(a, b, dwars - 0.03, dwars + 0.03, 0.06);
    if (d - c < 2.9) lat((a + b) / 2 - 0.016, (a + b) / 2 + 0.016, c, dwars);
    if (!gordijn) continue;
    // gordijnen in plooien, opzij gebonden, met een kap erboven
    for (const [s, w] of [
      [a - 0.17, 1],
      [b + 0.17, -1],
    ]) {
      const m = 10,
        nY = 9,
        e = (j) => 0.1 + 0.035 * Math.cos(j * 2.6),
        // op heuphoogte ingenomen
        breed = (t) => 0.4 - 0.2 * Math.exp(-((t - 0.36) ** 2) / 0.02) - 0.1 * (t < 0.36 ? 1 : 0) * (0.36 - t);
      for (let i = 0; i < m; i++)
        for (let j = 0; j < nY; j++) {
          const q = (a_, b_) => {
              const t = b_ / nY;
              return p(s + w * ((a_ / m) * breed(t) - 0.1), 0.03 + t * (d + 0.06), -e(a_));
            },
            no = p(-0.028 * Math.sin((i + 0.5) * 2.6) * w * 2.2, 0, -0.06),
            nul = p(0, 0, 0),
            nn = no.map((x, t) => x - nul[t]),
            lang = Math.hypot(...nn);
          v.vlak(
            [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)],
            nn.map((x) => x / lang),
            K.GORDIJN,
          );
        }
    }
    stuk(a - 0.32, b + 0.32, d - 0.16, d + 0.1, 0, 0.2, K.GORDIJN);
    stuk(a - 0.34, b + 0.34, d + 0.1, d + 0.13, 0, 0.23, K.GOUD);
  }
  // plint en kroonlijst
  let s = van;
  for (const [a, b] of [...G.filter((g) => g[4] !== 'raam' && g[2] <= y0), [tot, tot]].sort((q, w) => q[0] - w[0])) {
    const e = a === tot ? a : a - 0.13;
    if (e > s) {
      stuk(s, e, y0, y0 + 0.17, 0, 0.03);
      stuk(s, e, y0 + 0.17, y0 + 0.2, 0, 0.018);
    }
    s = b + 0.13;
  }
  for (const [h, e] of [
    [0.05, 0.17],
    [0.1, 0.12],
    [0.16, 0.05],
  ])
    stuk(van, tot, y1 - h, y1, 0, e);
}
/** een lijst op de muur waar een paneel in zit */
function paneel(v, as, plek, kant, a, b, c, d, k = K.WIT, dik = 0.04) {
  const { p } = op(as, plek, kant),
    s = (s0, s1, y0, y1) => blokTussen(v, p(s0, y0, 0), p(s1, y1, -0.022), k);
  s(a, a + dik, c, d);
  s(b - dik, b, c, d);
  s(a, b, c, c + dik);
  s(a, b, d - dik, d);
}
/** een schilderij in een gouden lijst; elk doek krijgt een eigen nummer, zodat de voorstelling per lijst anders is */
let doeken = 0;
function schilderij(v, as, plek, kant, midden, y, b, h) {
  const { p, n } = op(as, plek, kant),
    s = (s0, s1, y0, y1, e) => blokTussen(v, p(s0, y0, 0), p(s1, y1, -e), K.GOUD),
    [a, c] = [midden - b / 2, midden + b / 2],
    [d, e] = [y - h / 2, y + h / 2];
  for (const [o, u] of [
    [0.09, 0.03],
    [0.055, 0.055],
  ]) {
    s(a - o, a, d - o, e + o, u);
    s(c, c + o, d - o, e + o, u);
    s(a, c, d - o, d, u);
    s(a, c, e, e + o, u);
  }
  v.vlak([p(a, d, -0.018), p(c, d, -0.018), p(c, e, -0.018), p(a, e, -0.018)], n, K.SCHILDERIJ + doeken++);
}
const vlam = (v, [x, y, z]) => {
  v.rol([x, y - 0.07, z], 1, 0.012, 0.055, K.KAARS, 8);
  bol(v, [x, y + 0.02, z], [0.012, 0.03, 0.012], K.VLAM, 5);
};
/** een kroonluchter: armen, kaarsen en slingers van kristal */
function luchter(v, [l, y, r], top, n, R) {
  staaf(v, [l, y + 0.3, r], [l, top, r], 0.012, K.MESSING);
  draai(
    v,
    [l, y - 0.2, r],
    [
      [0, -0.06],
      [0.03, -0.03],
      [0.1, 0.05],
      [0.13, 0.13],
      [0.08, 0.22],
      [0.035, 0.27],
      [0.05, 0.36],
      [0.02, 0.5],
    ],
    K.MESSING,
    18,
  );
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI,
      [c, s] = [Math.cos(a), Math.sin(a)],
      P = [
        [0.1, 0.04],
        [0.4, -0.2],
        [0.72, -0.22],
        [0.95, -0.03],
        [1, 0.1],
      ].map(([q, h]) => [l + c * q * R, y + h * R * 1.6, r + s * q * R]);
    for (let j = 0; j < 4; j++) staaf(v, P[j], P[j + 1], 0.01, K.MESSING);
    const t = P[4];
    v.rol([t[0], t[1], t[2]], 1, 0.042, 0.006, K.MESSING, 10);
    vlam(v, [t[0], t[1] + 0.14, t[2]]);
    // slingers van bolletjes naar het midden
    for (let j = 1; j < 7; j++) {
      const q = j / 7;
      bol(
        v,
        [l + c * R * q, y + 0.42 * (1 - q) + 0.14 * q - 0.16 * Math.sin(q * Math.PI), r + s * R * q],
        [0.014, 0.018, 0.014],
        K.IVOOR,
        3,
      );
    }
  }
}
function boeket(v, [x, y, z], R, n, zaad) {
  const h = (i) => (((Math.sin(i * 91.7 + zaad * 7.3) * 43758.5) % 1) + 1) % 1;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = Math.sqrt((i + 0.5) / n) * R,
      c = [x + Math.cos(a) * q, y + R * 0.8 * (1 - (q / R) ** 2) + 0.05 * h(i), z + Math.sin(a) * q];
    bol(v, c, [R * 0.2, R * 0.17, R * 0.2], K.BLOEM, 5);
    bol(v, [c[0], c[1] - R * 0.3, c[2]], [R * 0.3, R * 0.16, R * 0.3], K.BLAD, 4);
  }
}
const vaas = (v, p, m) =>
  draai(
    v,
    p,
    [
      [0.05, 0],
      [0.06, 0.01],
      [0.045, 0.03],
      [0.09, 0.1],
      [0.11, 0.18],
      [0.09, 0.26],
      [0.05, 0.31],
      [0.07, 0.35],
    ].map(([r, y]) => [r * m, y * m]),
    K.VAAS,
    20,
  );
const poot = (v, x, z, h, y0 = 0, k = K.MAHONIE, r = 0.035) =>
  draai(
    v,
    [x, y0, z],
    [
      [r * 0.7, 0],
      [r, 0.03],
      [r * 0.6, 0.07],
      [r * 0.8, h * 0.4],
      [r * 1.25, h * 0.82],
      [r * 0.8, h * 0.88],
      [r * 1.1, h],
    ],
    k,
    12,
  );
/** een tafel op gedraaide poten */
function tafel(v, [a, b, c, d], h, k = K.MAHONIE) {
  for (const x of [a + 0.07, b - 0.07]) for (const z of [c + 0.07, d - 0.07]) poot(v, x, z, h - 0.12, 0, k);
  v.doos(a + 0.03, b - 0.03, h - 0.13, h - 0.03, c + 0.03, d - 0.03, k);
  v.doos(a, b, h - 0.03, h, c, d, k);
}
/** een fauteuil of bank; kijkt = waar je heen kijkt als je zit: [x, z] */
function zit(v, [a, b, c, d], [kx, kz], k) {
  const rug = 0.2,
    arm = 0.15,
    y = 0.44;
  v.doos(a + 0.04, b - 0.04, 0.12, 0.3, c + 0.04, d - 0.04, k);
  for (const x of [a + 0.09, b - 0.09]) for (const z of [c + 0.09, d - 0.09]) poot(v, x, z, 0.13);
  const [a1, b1] = [kx > 0 ? a + rug : a, kx < 0 ? b - rug : b],
    [c1, d1] = [kz > 0 ? c + rug : c, kz < 0 ? d - rug : d];
  if (kx) {
    kussen(v, kx > 0 ? a : b - rug, kx > 0 ? a + rug : b, 0.2, 1.02, c, d, k, 0.3);
    for (const s of [c, d - arm]) kussen(v, a1 - 0.03, b1 + 0.03, 0.2, 0.66, s, s + arm, k, 0.35);
    const n = Math.max(1, Math.round((d - c - 2 * arm) / 0.65)),
      w = (d - c - 2 * arm) / n;
    for (let i = 0; i < n; i++) kussen(v, a1, b1, 0.29, y, c + arm + i * w, c + arm + (i + 1) * w, k, 0.3);
  } else {
    kussen(v, a, b, 0.2, 1.02, kz > 0 ? c : d - rug, kz > 0 ? c + rug : d, k, 0.3);
    for (const s of [a, b - arm]) kussen(v, s, s + arm, 0.2, 0.66, c1 - 0.03, d1 + 0.03, k, 0.35);
    const n = Math.max(1, Math.round((b - a - 2 * arm) / 0.65)),
      w = (b - a - 2 * arm) / n;
    for (let i = 0; i < n; i++) kussen(v, a + arm + i * w, a + arm + (i + 1) * w, 0.29, y, c1, d1, k, 0.3);
  }
}

// ---- de hal ----
/** leuning met witte spijlen, van a naar b, langs de vloer of schuin mee met de trap */
function balustrade(v, a, b) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.round(l / 0.145),
    bij = (q) => a.map((w, i) => w + (b[i] - w) * q);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = bij((i + 0.5) / n);
    draai(
      v,
      [x, y, z],
      [
        [0.018, 0],
        [0.026, 0.06],
        [0.014, 0.12],
        [0.03, 0.3],
        [0.016, 0.52],
        [0.013, 0.72],
        [0.024, 0.78],
        [0.018, 0.88],
      ],
      K.WIT,
      7,
    );
  }
  staaf(
    v,
    a.map((q, i) => q + (i === 1 ? 0.91 : 0)),
    b.map((q, i) => q + (i === 1 ? 0.91 : 0)),
    0.034,
    K.MAHONIE,
  );
}
const stijl = (v, x, y, z) => {
  v.doos(x - 0.055, x + 0.055, y, y + 1, z - 0.055, z + 0.055, K.MAHONIE);
  bol(v, [x, y + 1.06, z], [0.07, 0.07, 0.07], K.MAHONIE, 8);
};
export const TREDEN = 20;
function hal(v) {
  plat(v, -0.3, D, -H, H, 0, 1, K.MARMER);
  plat(v, 0, D, -H, H, Y, -1, K.PLAFOND);
  const raam = RAMEN.hal.map(([c, w, a, b]) => [c - w, c + w, a, b, 'raam']),
    [, dw, , dh] = RAMEN.deur,
    zij = (s) => [[D0, D1, 0, DH, 'open'], ...(s ? [] : [])];
  muur(v, 0, 0, 1, -H, H, 0, PL, [...raam.slice(0, 2), [-dw, dw, 0, dh, 'deur']], K.HALMUUR, false);
  muur(v, 0, 0, 1, -H, H, F, Y, raam.slice(2), K.HALMUUR, true);
  for (const s of [-1, 1]) {
    muur(v, 2, s * H, -s, 0, D, 0, PL, zij(), K.HALMUUR);
    muur(v, 2, s * H, -s, 0, D, F, Y, [], K.HALMUUR);
    for (const [a, b] of [
      [0.35, 2.6],
      [4.85, 6.1],
      [8.2, 10],
      [10.4, 12],
    ])
      paneel(v, 2, s * H, -s, a, b, 0.45, 2.9);
    // boven: dichte deuren naar de slaapkamers, met schilderijen ertussen
    for (const m of [2.6, 9.6]) {
      const z = s * H;
      blokTussen(v, [m - 0.5, F, z], [m + 0.5, F + 2.2, z - s * 0.03], K.WIT);
      for (const [y0, y1] of [
        [0.2, 0.95],
        [1.1, 2.02],
      ])
        paneel(v, 2, z - s * 0.03, -s, m - 0.36, m + 0.36, F + y0, F + y1);
      paneel(v, 2, z, -s, m - 0.62, m + 0.62, F, F + 2.33, K.WIT, 0.13);
      bol(v, [m + 0.4, F + 1.03, z - s * 0.08], [0.03, 0.03, 0.03], K.MESSING, 7);
    }
    for (const [m, b, h] of [
      [4.6, 1, 1.35],
      [6.2, 1.3, 1],
      [7.8, 1, 1.35],
    ])
      schilderij(v, 2, s * H, -s, m, F + 1.7, b, h);
  }
  muur(v, 0, D, -1, -H, H, 0, PL, [], K.HALMUUR);
  muur(v, 0, D, -1, -H, H, F, Y, [], K.HALMUUR);
  for (const s of [-1, 1]) schilderij(v, 0, D, -1, s * 2.5, F + 1.75, 1.1, 1.5);
  // de glazen voordeur
  v.vlak(
    [
      [-0.18, 0, -dw],
      [-0.18, 0, dw],
      [-0.18, dh, dw],
      [-0.18, dh, -dw],
    ],
    [1, 0, 0],
    K.RAAM,
  );
  for (const [a, b, c, d] of [
    [-dw, -dw + 0.09, 0, dh],
    [dw - 0.09, dw, 0, dh],
    [-0.06, 0.06, 0, 2.33],
    [-dw, dw, 2.28, 2.38],
    [-dw, dw, 0, 0.4],
    [-dw, dw, dh - 0.08, dh],
  ])
    v.doos(-0.2, -0.13, c, d, a, b, K.WIT);
  for (const s of [-1, 1]) bol(v, [-0.1, 1.05, s * 0.09], [0.028, 0.028, 0.028], K.MESSING, 8);
  // de galerij rondom: vloer, onderkant en rand
  for (const [a, b, c, d] of [
    [0, V0, -H, H],
    [V0, V1, VR, H],
    [V0, V1, -H, -VR],
    [V1, D, -H, H],
  ]) {
    plat(v, a, b, c, d, F, 1, K.PARKET);
    plat(v, a, b, c, d, PL, -1, K.PLAFOND);
  }
  const rand = (a, b, c, d) => {
    v.doos(a, b, PL - 0.06, F + 0.015, c, d, K.WIT);
  };
  rand(V0 - 0.03, V0 + 0.05, -VR, VR);
  rand(V1 - 0.05, V1 + 0.03, -VR, -TRAP.half);
  rand(V1 - 0.05, V1 + 0.03, TRAP.half, VR);
  for (const s of [-1, 1]) {
    rand(V0, V1, s > 0 ? VR - 0.05 : -VR - 0.03, s > 0 ? VR + 0.03 : -VR + 0.05);
    // slanke zuilen onder de galerij
    for (const l of [V0 + 0.02, 4.75, V1 - 0.1]) {
      draai(
        v,
        [l, 0, s * (VR + 0.02)],
        [
          [0.17, 0],
          [0.17, 0.09],
          [0.14, 0.12],
          [0.15, 0.17],
          [0.115, 0.21],
          [0.115, 1.2],
          [0.095, PL - 0.3],
          [0.12, PL - 0.27],
          [0.1, PL - 0.24],
          [0.16, PL - 0.12],
          [0.16, PL - 0.05],
        ],
        K.WIT,
        22,
      );
    }
    balustrade(v, [V0, F, s * VR], [V1, F, s * VR]);
    balustrade(v, [V1, F, s * VR], [V1, F, s * (TRAP.half + 0.05)]);
    stijl(v, V0, F, s * VR);
    stijl(v, V1, F, s * VR);
    stijl(v, V1, F, s * (TRAP.half + 0.03));
  }
  balustrade(v, [V0, F, -VR], [V0, F, VR]);
  // de trap: treden met een rode loper en messing roeden, en een dichte zijkant
  const dl = (TRAP.tot - TRAP.van) / TREDEN,
    dh_ = F / TREDEN,
    w = TRAP.half + 0.03;
  for (let i = 0; i < TREDEN; i++) {
    const x = TRAP.van + i * dl,
      y = (i + 1) * dh_;
    v.doos(x, x + dl + 0.02, i * dh_, y - 0.03, -w, w, K.WIT);
    v.doos(x - 0.035, x + dl, y - 0.03, y, -w - 0.03, w + 0.03, K.MAHONIE);
    plat(v, x - 0.037, x + dl, -0.6, 0.6, y + 0.006, 1, K.LOPER);
    v.vlak(
      [
        [x - 0.039, y - dh_ + 0.004, -0.6],
        [x - 0.039, y - dh_ + 0.004, 0.6],
        [x - 0.039, y + 0.006, 0.6],
        [x - 0.039, y + 0.006, -0.6],
      ],
      [-1, 0, 0],
      K.LOPER,
    );
    if (i) staaf(v, [x - 0.045, y - dh_ + 0.014, -0.66], [x - 0.045, y - dh_ + 0.014, 0.66], 0.008, K.MESSING);
    for (const s of [-1, 1]) v.doos(x, x + dl, 0, i * dh_ + 0.01, s > 0 ? w - 0.02 : -w, s > 0 ? w : -w + 0.02, K.WIT);
  }
  // schuine panelen tegen de zijkant van de trap
  for (const s of [-1, 1])
    for (const [a, b] of [
      [6.5, 8],
      [8.15, 9.35],
      [9.5, 10.65],
    ]) {
      const hoog = (x) => ((x - TRAP.van) / (TRAP.tot - TRAP.van)) * F - 0.3,
        z = s * (w + 0.012),
        P = [
          [a, 0.32],
          [b, 0.32],
          [b, hoog(b)],
          [a, hoog(a)],
        ];
      for (let i = 0; i < 4; i++) staaf(v, [...P[i], z], [...P[(i + 1) % 4], z], 0.018, K.WIT);
      v.doos(a - 0.05, b + 0.05, 0, 0.17, s > 0 ? w : -w - 0.03, s > 0 ? w + 0.03 : -w, K.WIT);
    }
  for (const s of [-1, 1]) {
    const z = s * TRAP.half;
    balustrade(v, [TRAP.van + 0.1, 0.14, z], [TRAP.tot, F, z]);
    stijl(v, TRAP.van - 0.02, 0, z);
  }
  // loper van de deur naar de trap, en op de overloop
  plat(v, 0.35, TRAP.van - 0.04, -0.6, 0.6, 0.012, 1, K.LOPER);
  plat(v, V1, 11.55, -0.6, 0.6, F + 0.012, 1, K.LOPER);
  // tegen de zijmuren: een tafel met bloemen en een spiegel erboven
  for (const s of [-1, 1]) {
    const m = MEUBELS[s > 0 ? 'tafel2' : 'tafel1'],
      x = (m[0] + m[1]) / 2;
    tafel(v, m, 0.86);
    vaas(v, [x, 0.86, s * 3.2], 0.95);
    boeket(v, [x, 1.24, s * 3.2], 0.24, 22, s + 3);
    const { p, n } = op(2, s * H, -s);
    v.vlak(
      [p(x - 0.45, 1.3, -0.03), p(x + 0.45, 1.3, -0.03), p(x + 0.45, 2.75, -0.03), p(x - 0.45, 2.75, -0.03)],
      n,
      K.SPIEGEL,
    );
    paneel(v, 2, s * (H - 0.012), -s, x - 0.53, x + 0.53, 1.22, 2.83, K.GOUD, 0.08);
  }
  for (const [l, y, r] of LICHT.muur) {
    const zij_ = l < 12 ? [0, 0, Math.sign(r) * 0.1] : [0.1, 0, 0];
    staaf(v, [l + zij_[0], y - 0.12, r + zij_[2]], [l, y - 0.12, r], 0.014, K.MESSING);
    v.rol([l + zij_[0], y - 0.12, r + zij_[2]], l < 12 ? 2 : 0, 0.05, 0.015, K.MESSING, 14);
    v.rol([l, y - 0.12, r], 1, 0.035, 0.01, K.MESSING, 12);
    vlam(v, [l, y, r]);
  }
  luchter(v, LICHT.luchter, Y, 12, 0.72);
  // een ovaal licht in het plafond, onder het koepeltje op het dak
  const n = 40,
    c = [7.4, Y - 0.004, 0],
    R = [2.1, 1.25],
    m = v.punt(c, [0, -1, 0], K.DAKLICHT);
  for (let i = 0; i < n; i++) {
    const punt = (j, q, y = c[1], no = [0, -1, 0], k = K.DAKLICHT) => {
        const h = (j / n) * 2 * Math.PI;
        return v.punt([c[0] + Math.cos(h) * R[0] * q, y, Math.sin(h) * R[1] * q], no, k);
      },
      h = ((i + 0.5) / n) * 2 * Math.PI,
      naar = [-Math.cos(h), 0, -Math.sin(h)];
    v.I.push(m, punt(i, 1), punt(i + 1, 1));
    // de rand eromheen
    const q = [
      [1, 1.13, Y - 0.09, Y - 0.09, [0, -1, 0]],
      [1, 1, Y, Y - 0.09, naar],
      [1.13, 1.13, Y - 0.09, Y, naar.map((e) => -e)],
    ];
    for (const [a, b, y0, y1, no] of q) {
      const w0 = punt(i, a, y0, no, K.WIT),
        w1 = punt(i + 1, a, y0, no, K.WIT),
        w2 = punt(i + 1, b, y1, no, K.WIT),
        w3 = punt(i, b, y1, no, K.WIT);
      v.I.push(w0, w1, w2, w0, w2, w3);
    }
  }
}

// ---- de salon ----
function haard(v) {
  const [a, b, c, d] = MEUBELS.haard,
    m = (a + b) / 2;
  for (const s of [-1, 1]) {
    v.doos(m + s * 0.78 - 0.15, m + s * 0.78 + 0.15, 0, 1.02, c, d - 0.04, K.STEEN);
    v.doos(m + s * 0.78 - 0.1, m + s * 0.78 + 0.1, 0.18, 0.92, c, d - 0.02, K.STEEN);
    v.doos(m + s * 0.78 - 0.18, m + s * 0.78 + 0.18, 0, 0.12, c, d, K.STEEN);
  }
  v.doos(m - 0.93, m + 0.93, 1.02, 1.17, c, d - 0.02, K.STEEN);
  v.doos(m - 1.05, m + 1.05, 1.17, 1.22, c, d + 0.08, K.STEEN);
  v.doos(m - 0.64, m + 0.64, 0, 1.02, c, c + 0.02, K.ZWART);
  plat(v, m - 0.64, m + 0.64, c, d, 0.02, 1, K.ZWART);
  plat(v, m - 1, m + 1, d - 0.01, d + 0.35, 0.012, 1, K.STEEN);
  for (const [x, z, h] of [
    [-0.2, 0.18, 0.02],
    [0.14, 0.25, 0.08],
    [0, 0.13, 0.16],
  ])
    staaf(v, [m + x - 0.25, 0.09 + h, c + z], [m + x + 0.27, 0.11 + h, c + z + 0.03], 0.045, K.EIKEN);
  for (const s of [-1, 1]) {
    staaf(v, [m + s * 0.36, 0, c + 0.36], [m + s * 0.36, 0.34, c + 0.36], 0.013, K.MESSING);
    bol(v, [m + s * 0.36, 0.37, c + 0.36], [0.03, 0.04, 0.03], K.MESSING, 7);
    vaas(v, [m + s * 0.8, 1.22, c + 0.24], 0.7);
  }
  staaf(v, [m - 0.36, 0.13, c + 0.36], [m + 0.36, 0.13, c + 0.36], 0.009, K.MESSING);
  // klokje op de schoorsteen
  v.doos(m - 0.15, m + 0.15, 1.22, 1.27, c + 0.13, c + 0.33, K.GOUD);
  v.rol([m, 1.42, c + 0.23], 2, 0.13, 0.05, K.GOUD, 24);
  v.rol([m, 1.42, c + 0.285], 2, 0.1, 0.004, K.IVOOR, 24);
  staaf(v, [m, 1.42, c + 0.292], [m + 0.05, 1.45, c + 0.292], 0.004, K.ZWART);
  staaf(v, [m, 1.42, c + 0.292], [m, 1.5, c + 0.292], 0.003, K.ZWART);
  // hoge spiegel erboven
  const { p, n } = op(2, c, 1);
  v.vlak([p(m - 0.7, 1.72, -0.03), p(m + 0.7, 1.72, -0.03), p(m + 0.7, 3, -0.03), p(m - 0.7, 3, -0.03)], n, K.SPIEGEL);
  paneel(v, 2, c + 0.012, 1, m - 0.8, m + 0.8, 1.62, 3.1, K.GOUD, 0.1);
}
export function vuur() {
  const v = new Vorm(),
    [a, b, c] = MEUBELS.haard,
    m = (a + b) / 2;
  for (let i = 0; i < 6; i++) {
    const x = m - 0.33 + i * 0.13,
      h = [0.34, 0.5, 0.62, 0.56, 0.44, 0.3][i],
      z = c + 0.17 + (i % 2) * 0.07;
    v.vlak(
      [
        [x - 0.14, 0.12, z],
        [x + 0.14, 0.12, z],
        [x + 0.14, 0.12 + h, z - 0.02],
        [x - 0.14, 0.12 + h, z - 0.02],
      ],
      [0, 0, 1],
      K.VUUR,
    );
  }
  return v;
}
/** de omtrek van een vleugel van boven: x langs de snaren vanaf de toetsen, z naar rechts */
const OMTREK = (() => {
  const [a, b, c, d] = MEUBELS.vleugel,
    P = [[a + 0.28, c + 0.02]],
    n = 22;
  P.push([b - 0.25, c + 0.02]);
  for (let i = 0; i <= 8; i++) {
    const h = -Math.PI / 2 + (i / 8) * Math.PI;
    P.push([b - 0.25 + 0.25 * Math.cos(h), c + 0.31 + 0.29 * Math.sin(h)]);
  }
  // de zwierige kant
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      q = t * t * (3 - 2 * t);
    P.push([b - 0.25 - t * (b - a - 0.25 - 0.55), c + 0.6 + (d - c - 0.62) * q]);
  }
  P.push([a + 0.28, d - 0.02]);
  return P;
})();
function schijf(v, P, y, n, k, bij = (x) => x) {
  const m = P.reduce((q, p) => [q[0] + p[0] / P.length, q[1] + p[1] / P.length], [0, 0]),
    z = (p) => v.punt(bij([p[0], y, p[1]]), n, k),
    c = z(m);
  for (let i = 0; i < P.length; i++) v.I.push(c, z(P[i]), z(P[(i + 1) % P.length]));
}
function wandje(v, P, y0, y1, k) {
  for (let i = 0; i < P.length; i++) {
    const [a, b] = [P[i], P[(i + 1) % P.length]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    v.vlak(
      [
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [b[0], y1, b[1]],
        [a[0], y1, a[1]],
      ],
      [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l],
      k,
    );
  }
}
function vleugel(v) {
  const [a, b, c, d] = MEUBELS.vleugel,
    y0 = 0.62,
    y1 = 0.98;
  wandje(v, OMTREK, y0, y1, K.LAK);
  schijf(v, OMTREK, y0, [0, -1, 0], K.LAK);
  // binnenin: de gouden plaat met de snaren
  schijf(v, OMTREK, y1 - 0.09, [0, 1, 0], K.GOUD);
  for (let i = 0; i < 26; i++) {
    const z = c + 0.12 + i * 0.05,
      tot = z < c + 0.62 ? b - 0.12 : b - 0.35 - (z - c - 0.6) * 1.35;
    if (tot > a + 0.6) staaf(v, [a + 0.42, y1 - 0.075, z], [tot, y1 - 0.075, z], 0.002, K.MESSING);
  }
  // de klep staat open op een stok
  const h = 0.62,
    om = ([x, y, z]) => {
      const q = z - c;
      return [x, y1 + 0.02 + (y - y1) + q * Math.sin(h), c + q * Math.cos(h)];
    };
  schijf(v, OMTREK, y1, [0, -Math.cos(h), Math.sin(h)], K.LAK, om);
  schijf(v, OMTREK, y1 + 0.02, [0, Math.cos(h), -Math.sin(h)], K.LAK, om);
  staaf(v, [a + 1, y1 - 0.02, d - 0.35], [a + 1, y1 + 0.02 + 1.12 * Math.sin(h), c + 1.12 * Math.cos(h)], 0.011, K.LAK);
  // toetsenbak
  v.doos(a, a + 0.3, y0, 0.71, c, d, K.LAK);
  for (const z of [c, d - 0.1]) v.doos(a, a + 0.3, 0.71, 0.86, z, z + 0.1, K.LAK);
  v.doos(a + 0.21, a + 0.3, 0.71, 0.98, c, d, K.LAK);
  plat(v, a + 0.02, a + 0.21, c + 0.1, d - 0.1, 0.735, 1, K.IVOOR);
  v.doos(a + 0.018, a + 0.024, 0.71, 0.735, c + 0.1, d - 0.1, K.IVOOR);
  const n = 52,
    w = (d - c - 0.2) / n;
  for (let i = 0; i < n - 1; i++)
    if (![2, 6].includes((i + 5) % 7))
      v.doos(a + 0.085, a + 0.21, 0.735, 0.747, c + 0.1 + (i + 1) * w - 0.006, c + 0.1 + (i + 1) * w + 0.006, K.ZWART);
  // muziekstandaard met een blad
  v.blok([a + 0.42, 1.1, VLEUGEL.r], [0.05, 0.12, 0], [0.006, -0.003, 0], [0, 0, 0.36], K.LAK);
  for (const s of [-1, 1])
    v.blok([a + 0.408, 1.11, VLEUGEL.r + s * 0.11], [0.045, 0.11, 0], [0.002, -0.001, 0], [0, 0, 0.1], K.PAPIER);
  for (const [x, z] of [
    [a + 0.35, c + 0.12],
    [a + 0.35, d - 0.12],
    [b - 0.35, c + 0.3],
  ])
    poot(v, x, z, y0, 0, K.LAK, 0.06);
  staaf(v, [a + 0.5, 0.14, VLEUGEL.r], [a + 0.5, y0, VLEUGEL.r], 0.03, K.LAK);
  for (const s of [-1, 0, 1])
    v.doos(a + 0.33, a + 0.52, 0.09, 0.105, VLEUGEL.r + s * 0.08 - 0.02, VLEUGEL.r + s * 0.08 + 0.02, K.MESSING);
  // de kruk; die zit te laag om tegenaan te lopen
  const q = a - 0.42;
  for (const x of [q - 0.13, q + 0.13]) for (const z of [-0.28, 0.28]) poot(v, x, VLEUGEL.r + z, 0.4, 0, K.LAK, 0.03);
  kussen(v, q - 0.18, q + 0.18, 0.39, 0.49, VLEUGEL.r - 0.35, VLEUGEL.r + 0.35, K.LEER, 0.3);
}
function salon(v) {
  const M = MEUBELS;
  plat(v, 0, KD, -B, -H, 0, 1, K.PARKET);
  plat(v, 0, KD, -B, -A, KH, -1, K.PLAFOND);
  const raam = RAMEN.kamer.map(([c, w, a, b]) => [-c - w, -c + w, a, b, 'raam']);
  muur(v, 0, 0, 1, -B, -A, 0, KH, raam, K.DAMAST, true);
  muur(v, 2, -B, 1, 0, KD, 0, KH, [], K.DAMAST);
  muur(v, 2, -A, -1, 0, KD, 0, KH, [[D0, D1, 0, DH, 'open']], K.DAMAST);
  muur(v, 0, KD, -1, -B, -A, 0, KH, [], K.DAMAST);
  haard(v);
  vleugel(v);
  plat(v, 1.75, 5.85, -9.2, -6.2, 0.012, 1, K.KLEED);
  zit(v, M.bank, [0, -1], K.SOFA);
  zit(v, M.stoel1, [1, 0], K.SOFA);
  zit(v, M.stoel2, [-1, 0], K.SOFA);
  tafel(v, M.tafeltje, 0.46);
  vaas(v, [3.8, 0.46, -8.42], 0.6);
  boeket(v, [3.8, 0.71, -8.42], 0.15, 14, 9);
  for (const [x, z] of [
    [3.5, -8.35],
    [4.12, -8.52],
  ]) {
    v.rol([x, 0.466, z], 1, 0.07, 0.005, K.IVOOR, 18);
    draai(
      v,
      [x, 0.47, z],
      [
        [0.02, 0],
        [0.035, 0.02],
        [0.043, 0.055],
        [0.038, 0.055],
      ],
      K.IVOOR,
      16,
    );
  }
  schilderij(v, 0, KD, -1, -8.2, 1.95, 1.9, 1.25);
  schilderij(v, 0, KD, -1, -5, 2.35, 1.1, 0.85);
  schilderij(v, 2, -A, -1, 6, 1.95, 1.3, 1);
  for (const l of [1.4, 6.3]) schilderij(v, 2, -B, 1, l, 1.9, 0.8, 1.05);
  luchter(v, LICHT.salon, KH, 8, 0.52);
}

// ---- de bibliotheek ----
const PLANKEN = 7,
  KASTHOOG = 3.05;
/** een boekenkast tegen een muur: s0 tot s1 langs de muur, achterkant op plek, diep = hoe ver hij uitsteekt */
function boekenkast(v, as, plek, kant, s0, s1, zaad, zonder) {
  const { p } = op(as, plek, kant),
    diep = 0.34,
    blok = (a, b, y0, y1, e0, e1, k = K.MAHONIE) => blokTussen(v, p(a, y0, -e0), p(b, y1, -e1), k),
    n = Math.max(1, Math.round((s1 - s0) / 1)),
    w = (s1 - s0) / n;
  let t = zaad;
  const toeval = () => {
    t = (t * 16807) % 2147483647;
    return t / 2147483647;
  };
  toeval();
  blok(s0, s1, 0, KASTHOOG, 0, 0.02);
  blok(s0, s1, 0, 0.12, 0, diep);
  blok(s0 - 0.02, s1 + 0.02, KASTHOOG, KASTHOOG + 0.07, 0, diep + 0.04);
  blok(s0, s1, KASTHOOG + 0.07, KASTHOOG + 0.12, 0, diep + 0.01);
  for (let i = 0; i <= n; i++) {
    const c = s0 + i * w;
    blok(Math.max(s0, c - 0.03), Math.min(s1, c + 0.03), 0.12, KASTHOOG, 0, diep);
  }
  const vak = (KASTHOOG - 0.12) / PLANKEN;
  for (let j = 0; j < PLANKEN; j++) {
    const y = 0.12 + j * vak;
    if (j) blok(s0, s1, y - 0.025, y, 0, diep - 0.015);
    for (let i = 0; i < n; i++) {
      let s = s0 + i * w + 0.045;
      const eind = s0 + (i + 1) * w - 0.05;
      while (s < eind) {
        const dik = 0.022 + 0.034 * toeval(),
          h = Math.min(vak - 0.05, 0.22 + 0.13 * toeval()),
          voor = diep - 0.06 - 0.05 * toeval(),
          soort = Math.floor(toeval() * 6);
        if (toeval() < 0.045) {
          s += 0.07 + 0.1 * toeval();
          continue;
        }
        if (s + dik > eind) break;
        // op ooghoogte is een plek vrij voor het rode boek
        if (!(zonder && j === zonder[1] && Math.abs(s + dik / 2 - zonder[0]) < 0.05))
          blok(s, s + dik - 0.002, y, y + h, 0.05, voor, K.BOEK0 + soort);
        s += dik;
      }
    }
  }
}
export const ROOD = [(GEHEIM.deur[0] + GEHEIM.deur[1]) / 2 + 0.12, 3];
/** de kast die opendraait; het nulpunt zit bij het scharnier, links achter */
export function geheimekast() {
  const v = new Vorm(),
    [a, b] = GEHEIM.deur,
    w = b - a;
  boekenkast(v, 0, 0, -1, 0.005, w - 0.005, 77, [ROOD[0] - a, ROOD[1]]);
  return v;
}
export function rodeboek() {
  const v = new Vorm(),
    y = 0.12 + ROOD[1] * ((KASTHOOG - 0.12) / PLANKEN);
  v.doos(-0.3, -0.05, y, y + 0.33, ROOD[0] - GEHEIM.deur[0] - 0.027, ROOD[0] - GEHEIM.deur[0] + 0.027, K.ROODBOEK);
  return v;
}
function bibliotheek(v) {
  const M = MEUBELS,
    [g0, g1] = GEHEIM.deur;
  plat(v, 0, KD + 0.25, H, B, 0, 1, K.PARKET);
  plat(v, 0, KD, A, B, KH, -1, K.PLAFOND);
  muur(
    v,
    0,
    0,
    1,
    A,
    B,
    0,
    KH,
    RAMEN.kamer.map(([c, w, a, b]) => [c - w, c + w, a, b, 'raam']),
    K.BIEBMUUR,
    true,
  );
  muur(v, 2, B, -1, 0, KD, 0, KH, [], K.BIEBMUUR);
  muur(v, 2, A, 1, 0, KD, 0, KH, [[D0, D1, 0, DH, 'open']], K.BIEBMUUR);
  muur(v, 0, KD, -1, A, B, 0, KH, [[g0, g1, 0, KASTHOOG, 'gat']], K.BIEBMUUR);
  boekenkast(v, 2, B, -1, ...M.kastlang.slice(0, 2), 11);
  boekenkast(v, 0, KD, -1, A + 0.02, g0, 23);
  boekenkast(v, 0, KD, -1, g1, M.kastlang[2], 41);
  // boven het gat loopt de kroon van de kast door
  v.doos(KD - 0.38, KD, KASTHOOG, KASTHOOG + 0.12, g0, g1, K.MAHONIE);
  schilderij(v, 2, A, 1, 5.9, 1.95, 1.2, 1.5);
  schilderij(v, 2, A, 1, 1.7, 2.2, 0.8, 1);
  plat(v, 1.9, 6.1, 4.9, 9.3, 0.012, 1, K.KLEED);
  {
    // het bureau: ladeblokken, een groen leren blad en de brief
    const [a, b, c, d] = M.bureau;
    for (const z of [c + 0.05, d - 0.5]) {
      v.doos(a + 0.05, b - 0.05, 0, 0.74, z, z + 0.45, K.MAHONIE);
      for (let i = 0; i < 3; i++) {
        v.doos(b - 0.052, b - 0.035, 0.1 + i * 0.21, 0.28 + i * 0.21, z + 0.04, z + 0.41, K.MAHONIE);
        bol(v, [b - 0.02, 0.19 + i * 0.21, z + 0.225], [0.016, 0.016, 0.016], K.MESSING, 6);
      }
    }
    v.doos(a, b, 0.74, 0.79, c, d, K.MAHONIE);
    plat(v, a + 0.08, b - 0.08, c + 0.1, d - 0.1, 0.794, 1, K.GROEN);
    v.blok([a + 0.3, 0.799, 7.3], [0.105, 0, 0.02], [0, 0.003, 0], [-0.03, 0, 0.15], K.PAPIER);
    v.rol([a + 0.25, 0.825, 6.8], 1, 0.03, 0.03, K.ZWART, 14);
    staaf(v, [a + 0.25, 0.84, 6.8], [a + 0.36, 1.06, 6.87], 0.004, K.IVOOR);
    v.doos(a + 0.12, a + 0.36, 0.794, 0.83, 6.48, 6.66, K.BOEK2);
    v.doos(a + 0.13, a + 0.35, 0.83, 0.87, 6.5, 6.67, K.BOEK4);
    // lamp met een groene kap
    const [l, y, r] = LICHT.lampje;
    v.rol([l, 0.805, r], 1, 0.075, 0.011, K.MESSING, 20);
    staaf(v, [l, 0.81, r], [l, y + 0.02, r], 0.009, K.MESSING);
    v.blok([l, y + 0.03, r], [0.0, 0, 0.14], [0.045, 0.028, 0], [-0.006, 0.01, 0], K.KAP);
    v.blok([l + 0.055, y, r], [0, 0, 0.14], [0.02, -0.03, 0], [0.006, 0.004, 0], K.KAP);
    v.blok([l - 0.055, y, r], [0, 0, 0.14], [0.02, 0.03, 0], [-0.006, 0.004, 0], K.KAP);
  }
  zit(v, M.zetel, [-1, 0], K.LEER);
  zit(v, M.leesstoel, [1, 0], K.LEER);
  {
    // de wereldbol in een houten ring
    const [a, b, c, d] = M.wereldbol,
      q = [(a + b) / 2, (c + d) / 2];
    for (let i = 0; i < 4; i++) {
      const h = (i / 4) * 2 * Math.PI + 0.785,
        z = [q[0] + 0.3 * Math.cos(h), q[1] + 0.3 * Math.sin(h)];
      staaf(v, [z[0], 0, z[1]], [z[0], 0.78, z[1]], 0.018, K.MAHONIE);
    }
    draai(
      v,
      [q[0], 0.78, q[1]],
      [
        [0.28, 0],
        [0.33, 0],
        [0.33, 0.03],
        [0.28, 0.03],
        [0.28, 0],
      ],
      K.MAHONIE,
      30,
    );
    bol(v, [q[0], 0.8, q[1]], [0.265, 0.265, 0.265], K.BOL, 18);
  }
  {
    // een trapje op wielen langs de lange kast
    const x = 5.1,
      z = 9.7;
    for (const s of [-0.22, 0.22]) staaf(v, [x + s, 0.02, z - 0.75], [x + s, 2.95, z - 0.02], 0.02, K.EIKEN);
    for (let i = 1; i < 10; i++) {
      const q = i / 10;
      v.doos(x - 0.21, x + 0.21, 2.93 * q, 2.93 * q + 0.025, z - 0.78 + 0.73 * q, z - 0.68 + 0.73 * q, K.EIKEN);
    }
  }
  luchter(v, LICHT.bieb, KH, 6, 0.42);
}

// ---- de geheime kamer ----
function geheimekamer(v) {
  const [a, b] = GEHEIM.l,
    [c, d] = GEHEIM.r,
    h = GEHEIM.hoog,
    [g0, g1] = GEHEIM.deur;
  plat(v, a - 0.2, b, c, d, 0, 1, K.BAKSTEEN);
  plat(v, a, b, c, d, h, -1, K.BAKSTEEN);
  const vl = (as, plek, kant, s0, s1, y0 = 0, y1 = h) => {
    const { p, n } = op(as, plek, kant);
    v.vlak([p(s0, y0, 0), p(s1, y0, 0), p(s1, y1, 0), p(s0, y1, 0)], n, K.BAKSTEEN);
  };
  vl(0, b, -1, c, d);
  vl(2, c, 1, a, b);
  vl(2, d, -1, a, b);
  vl(0, a, 1, c, g0);
  vl(0, a, 1, g1, d);
  // de doorgang door de muur
  vl(2, g0, 1, KD, a);
  vl(2, g1, -1, KD, a);
  plat(v, KD, a, g0, g1, h, -1, K.BAKSTEEN);
  v.vlak(
    [
      [KD, h, g0],
      [KD, h, g1],
      [KD, KASTHOOG, g1],
      [KD, KASTHOOG, g0],
    ],
    [-1, 0, 0],
    K.BAKSTEEN,
  );
  // balken, een plank met oude spullen en een kaars
  for (const x of [8.4, 9.3, 10.2]) v.doos(x - 0.07, x + 0.07, h - 0.16, h, c, d, K.EIKEN);
  const [e, f, i0, i1] = MEUBELS.plank;
  for (const y of [0.35, 0.8, 1.2]) v.doos(e, f, y - 0.03, y, i0, i1, K.EIKEN);
  for (const x of [e + 0.03, f - 0.03])
    for (const z of [i0 + 0.03, i1 - 0.03]) staaf(v, [x, 0, z], [x, 1.5, z], 0.025, K.EIKEN);
  vaas(v, [8.45, 0.8, 9.25], 0.9);
  vaas(v, [9.3, 0.35, 9.25], 1);
  for (let i = 0; i < 5; i++)
    v.doos(8.75, 8.98, 0.8 + i * 0.045, 0.84 + i * 0.045, 9.14 + 0.01 * (i % 2), 9.33, K.BOEK0 + i);
  for (let i = 0; i < 4; i++)
    staaf(
      v,
      [8.4 + i * 0.1, 0.42 + (i % 2) * 0.07, 9.12],
      [8.4 + i * 0.1, 0.42 + (i % 2) * 0.07, 9.38],
      0.035,
      K.PAPIER,
    );
  const [l, y, r] = LICHT.kaars;
  v.rol([l, 1.21, r], 1, 0.06, 0.01, K.MESSING, 16);
  vlam(v, [l, y + 0.03, r]);
  // de kist met de schat
  const [a1, b1, c1, d1] = MEUBELS.kist;
  v.doos(a1, b1, 0.03, 0.44, c1, d1, K.EIKEN);
  for (const z of [c1 + 0.12, (c1 + d1) / 2, d1 - 0.12])
    v.doos(a1 - 0.012, b1, 0.03, 0.445, z - 0.03, z + 0.03, K.ZWART);
  v.doos(a1 - 0.03, a1, 0.3, 0.42, 7.74, 7.86, K.MESSING);
}
/** het goud in de kist; pas te zien als het deksel open is */
export function munten() {
  const v = new Vorm(),
    [a, b, c, d] = MEUBELS.kist;
  for (let i = 0; i < 260; i++) {
    const h = (q) => (((Math.sin(i * 12.9898 + q * 78.233) * 43758.5453) % 1) + 1) % 1,
      x = a + 0.06 + h(1) * (b - a - 0.12),
      z = c + 0.06 + h(2) * (d - c - 0.12),
      bult = 0.12 * (1 - ((x - (a + b) / 2) / 0.27) ** 2) * (1 - ((z - (c + d) / 2) / 0.5) ** 2),
      t = h(3) * 6.28,
      s = 0.35 * h(4),
      n = [Math.cos(t) * s, 1, Math.sin(t) * s],
      ln = Math.hypot(...n),
      u = [1, -n[0], 0],
      lu = Math.hypot(...u),
      no = n.map((q) => q / ln),
      e = u.map((q) => q / lu),
      w = [no[1] * e[2] - no[2] * e[1], no[2] * e[0] - no[0] * e[2], no[0] * e[1] - no[1] * e[0]],
      m = [x, 0.42 + bult + 0.02 * h(5), z],
      p0 = v.punt(m, no, K.MUNT),
      ring = Array.from({ length: 10 }, (_, j) => {
        const g = (j / 10) * 2 * Math.PI;
        return v.punt(
          m.map((q, k) => q + 0.026 * (e[k] * Math.cos(g) + w[k] * Math.sin(g))),
          no,
          K.MUNT,
        );
      });
    for (let j = 0; j < 10; j++) v.I.push(p0, ring[j], ring[(j + 1) % 10]);
  }
  bol(v, [a + 0.2, 0.55, c + 0.3], [0.035, 0.045, 0.035], K.ROODBOEK, 5);
  bol(v, [a + 0.33, 0.56, d - 0.32], [0.04, 0.04, 0.04], K.KAP, 5);
  // een kroontje bovenop
  const m = [(a + b) / 2 - 0.02, 0.58, (c + d) / 2];
  for (let i = 0; i < 10; i++) {
    const h0 = (i / 10) * 2 * Math.PI,
      h1 = ((i + 1) / 10) * 2 * Math.PI,
      p = (h, y) => [m[0] + 0.1 * Math.cos(h), m[1] + y, m[2] + 0.1 * Math.sin(h)];
    v.vlak([p(h0, 0), p(h1, 0), p(h1, 0.06), p(h0, 0.06)], [Math.cos(h0), 0, Math.sin(h0)], K.GOUD);
    staaf(v, p(h0, 0.05), p(h0, 0.13), 0.012, K.GOUD);
    bol(v, p(h0, 0.145), [0.014, 0.014, 0.014], i % 2 ? K.ROODBOEK : K.IVOOR, 4);
  }
  return v;
}
/** het deksel, met het scharnier op het nulpunt aan de achterkant */
export function deksel() {
  const v = new Vorm(),
    [a, b, c, d] = MEUBELS.kist,
    diep = b - a,
    n = 8,
    w = (d - c) / 2;
  const P = Array.from({ length: n + 1 }, (_, i) => {
    const h = (i / n) * Math.PI;
    return [-diep / 2 + (diep / 2) * Math.cos(h), 0.2 * Math.sin(h)];
  });
  for (const [z0, z1, e, k] of [
    [-w, w, 0, K.EIKEN],
    ...[-w + 0.12, 0, w - 0.12].map((z) => [z - 0.03, z + 0.03, 0.008, K.ZWART]),
  ])
    for (let i = 0; i < n; i++) {
      const [p, q] = [P[i], P[i + 1]],
        no = [(p[0] + q[0]) / 2 + diep / 2, ((p[1] + q[1]) / 2) * 1.6, 0],
        l = Math.hypot(...no);
      v.vlak(
        [
          [p[0], p[1] + e, z0],
          [p[0], p[1] + e, z1],
          [q[0], q[1] + e, z1],
          [q[0], q[1] + e, z0],
        ],
        no.map((g) => g / l),
        k,
      );
    }
  for (const s of [-1, 1]) {
    const m = v.punt([-diep / 2, 0, s * w], [0, 0, s], K.EIKEN),
      r = P.map(([x, y]) => v.punt([x, y, s * w], [0, 0, s], K.EIKEN));
    for (let i = 0; i < n; i++) v.I.push(m, r[i], r[i + 1]);
  }
  return v;
}

// ---- de staande klok op de overloop ----
function staandeklok(v) {
  const [l, y, r] = KLOK,
    x1 = D - 0.03,
    x0 = l;
  v.doos(x0 - 0.05, x1, y, y + 0.45, r - 0.29, r + 0.29, K.MAHONIE);
  v.doos(x0 - 0.02, x1, y + 0.45, y + 0.5, r - 0.27, r + 0.27, K.MAHONIE);
  // de kast met een ruitje waar je de slinger ziet
  for (const s of [-1, 1])
    v.doos(x0, x1, y + 0.5, y + 1.6, s > 0 ? r + 0.12 : r - 0.22, s > 0 ? r + 0.22 : r - 0.12, K.MAHONIE);
  v.doos(x1 - 0.02, x1, y + 0.5, y + 1.6, r - 0.12, r + 0.12, K.ZWART);
  v.doos(x0, x1, y + 0.5, y + 0.6, r - 0.12, r + 0.12, K.MAHONIE);
  v.doos(x0, x1, y + 1.5, y + 1.6, r - 0.12, r + 0.12, K.MAHONIE);
  v.doos(x0 - 0.05, x1, y + 1.6, y + 1.66, r - 0.29, r + 0.29, K.MAHONIE);
  v.doos(x0 - 0.02, x1, y + 1.66, y + 2.18, r - 0.26, r + 0.26, K.MAHONIE);
  v.doos(x0 - 0.07, x1, y + 2.18, y + 2.25, r - 0.31, r + 0.31, K.MAHONIE);
  for (const s of [-1, 0, 1])
    bol(v, [x0 + 0.1, y + (s ? 2.32 : 2.4), r + s * 0.24], [0.045, 0.07, 0.045], K.MESSING, 8);
  v.blok([x0 + 0.1, y + 2.29, r], [0.03, 0, 0], [0, 0.05, 0], [0, 0, 0.12], K.MAHONIE);
  v.rol([x0 - 0.022, y + 1.92, r], 0, 0.225, 0.008, K.MESSING, 36);
  v.rol([x0 - 0.028, y + 1.92, r], 0, 0.2, 0.006, K.WIJZERPLAAT, 36);
}
export function slinger() {
  const v = new Vorm();
  staaf(v, [0, 0, 0], [0, -0.72, 0], 0.006, K.MESSING);
  v.rol([0, -0.76, 0], 0, 0.075, 0.008, K.MESSING, 24);
  return v;
}
/** een wijzer die naar boven wijst */
export function wijzer(lang) {
  const v = new Vorm();
  v.doos(-0.004, 0, -0.03, lang, -0.006, 0.006, K.ZWART);
  bol(v, [-0.002, lang * 0.72, 0], [0.003, 0.02, 0.014], K.ZWART, 5);
  return v;
}

export function landgoed() {
  const v = new Vorm();
  doeken = 0;
  hal(v);
  salon(v);
  bibliotheek(v);
  geheimekamer(v);
  staandeklok(v);
  return v;
}
