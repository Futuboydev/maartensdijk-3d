// De bloemenwinkel als vormen: zeven soorten bloemen, emmers op treden, de bindtafel, de koeling en alles wat erop en eraan staat.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht.
import { muur, vloer } from './bakkervorm.js';
import { MEUBELS, VAK, ZAAL } from './bloemist.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';

export const K = {
  VLOER: 0,
  MUUR: 1,
  PLAFOND: 2,
  EIKEN: 3,
  BRUIN: 4,
  WIT: 5,
  RAAM: 6,
  ZINK: 7,
  ZWART: 8,
  LAMP: 9,
  KOELWIT: 10,
  WATER: 11,
  POT: 12,
  AARDE: 13,
  BLAD: 14,
  BLOEM: 15,
  KRAFT: 16,
  LINT: 17,
  BORD: 18,
  KAART: 19,
  SCHERM: 20,
  TOUW: 21,
  STAAL: 22,
  STEEL: 23,
  ROL: 24,
  KARTON: 25,
};
/** in een losse bloem: steel, blad, kroonblad en hart */
export const F = { STEEL: 0, BLAD: 1, KROON: 2, HART: 3 };
const { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL;
/** het glas in de voorgevel: van en tot in hoogte, waar het begint naast de deur, en de regel onder de kleine ruiten */
export const PUI = [0.5, 2.5, 0.62, 2.1];
export const LAMPEN = [
  [2.4, 2.05, -1.6],
  [2.4, 2.05, 1.5],
  [5.1, 2.0, -0.8],
  [5.1, 2.0, 0.9],
];
export const TREDE = 0.52, // zo hoog staan de emmers
  BLADHOOG = 0.94, // de toonbank
  EMMER = 0.3,
  LANG = 0.52, // van de onderkant van de steel tot de bloem
  BIND = 0.17; // hier zit het touw om de stelen
/** planken in de koeling */
export const KOUD = [0.32, 1.12];
/** emmers en vazen waar altijd bloemen in staan: [x, y, z, soort, hoeveel] */
export const VAST = [
  [0.27, 0.5, -3.1, 2, 6],
  [0.27, 0.5, -1.25, 0, 7],
  [0.27, 0.5, 1.7, 3, 7],
  [0.27, 0.5, 3.15, 4, 6],
  ...[-3.2, -2.75, -2.3].flatMap((z, i) => [
    [7.2, KOUD[0], z, [1, 5, 0][i], 6],
    [7.2, KOUD[1], z, [3, 6, 1][i], 6],
  ]),
];

/**
 * Een bloemblad of een blad: begint in o, gaat naar h (rondom) en buigt van helling e0 naar e1. l = lang, b = halve breedte, hol = hoe
 * ver de randen omhoog staan, dik = waar het het breedst is (klein = dicht bij de steel), top = hoe stomp de punt is.
 */
function blad(v, [x, y, z], h, l, b, e0, e1, k, N = 3, hol = 0.3, dik = 0.8, top = 0.12) {
  const [c, s] = [Math.cos(h), Math.sin(h)],
    eerste = v.K.length;
  let r = 0,
    o = 0;
  for (let i = 0; i <= N; i++) {
    const q = i / N,
      e = e0 + (e1 - e0) * q,
      w = b * Math.max(i === N ? top : 0.25, Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * q ** dik)) ** 0.7);
    if (i) {
      const m = e0 + ((e1 - e0) * (i - 0.5)) / N;
      r += (Math.cos(m) * l) / N;
      o += (Math.sin(m) * l) / N;
    }
    for (const j of [-1, 0, 1]) {
      const op = Math.abs(j) * hol * w,
        nr = -Math.sin(e),
        ny = Math.cos(e),
        a = r + nr * op,
        d = [nr * c + j * hol * s, ny, nr * s - j * hol * c],
        m = Math.hypot(...d);
      v.punt(
        [x + a * c - j * w * s, y + o + ny * op, z + a * s + j * w * c],
        d.map((p) => p / m),
        k,
      );
    }
  }
  for (let i = 0; i < N; i++)
    for (const j of [0, 1]) {
      const p = eerste + i * 3 + j;
      v.I.push(p, p + 1, p + 4, p, p + 4, p + 3);
    }
}
/** een ronde steel langs punten, met drie kanten */
function steel(v, punten, d, k) {
  const eerste = v.K.length;
  for (const p of punten)
    for (let q = 0; q < 3; q++) {
      const a = (q / 3) * 2 * Math.PI;
      v.punt([p[0] + Math.cos(a) * d, p[1], p[2] + Math.sin(a) * d], [Math.cos(a), 0, Math.sin(a)], k);
    }
  for (let i = 0; i + 1 < punten.length; i++)
    for (let q = 0; q < 3; q++) {
      const a = eerste + i * 3 + q,
        b = eerste + i * 3 + ((q + 1) % 3);
      v.I.push(a, b, b + 3, a, b + 3, a + 3);
    }
}
const GULDEN = 2.39996;

/** een losse bloem om te herhalen: de steel begint iets onder nul, zodat er wat af te knippen is */
export function bloem(soort) {
  const v = new Vorm(),
    L = LANG;
  steel(
    v,
    [
      [0, -0.09, 0],
      [0, 0.02, 0],
      [0.004, L * 0.55, 0],
      [0, L, 0],
    ],
    [0.0036, 0.0042, 0.0065, 0.0048, 0.0052, 0.003, 0.0032][soort],
    F.STEEL,
  );
  const top = [0, L, 0];
  if (soort === 0) {
    // roos: van buiten open, van binnen strak om elkaar
    for (let i = 0; i < 16; i++) {
      const q = i / 15,
        a = i * GULDEN;
      blad(
        v,
        [Math.cos(a) * 0.004, L - 0.004 + 0.006 * q, Math.sin(a) * 0.004],
        a,
        0.05 - 0.004 * q,
        0.031 - 0.016 * q,
        0.42 + 0.7 * q,
        1.35 + 0.75 * q,
        F.KROON,
        4,
        0.5 + 0.5 * q,
        0.8,
        0.62,
      );
    }
    for (let i = 0; i < 5; i++) blad(v, top, i * 1.257, 0.03, 0.005, 0.1, -0.7, F.BLAD, 2);
    for (const [y, a] of [
      [0.27, 0.4],
      [0.35, 2.6],
      [0.41, 4.6],
    ])
      for (const d of [-0.5, 0, 0.5]) blad(v, [0, y, 0], a + d, d ? 0.055 : 0.085, 0.016, 0.7, 0.1, F.BLAD, 2);
  } else if (soort === 1) {
    // tulp: zes bladen als een kelk
    for (let i = 0; i < 6; i++)
      blad(v, top, i * 1.047 + (i % 2) * 0.1, 0.074, 0.025, 0.25 + (i % 2) * 0.12, 1.86, F.KROON, 5, 0.42, 0.72, 0.4);
    blad(v, [0, 0.1, 0], 0.5, 0.3, 0.021, 1.25, 0.75, F.BLAD, 4, 0.6, 0.6);
    blad(v, [0, 0.13, 0], 3.4, 0.24, 0.018, 1.3, 0.6, F.BLAD, 4, 0.6, 0.6);
  } else if (soort === 2) {
    // zonnebloem: twee ringen om een bruin hart
    for (let i = 0; i < 34; i++)
      blad(
        v,
        [Math.cos(i * GULDEN) * 0.032, L, Math.sin(i * GULDEN) * 0.032],
        i * GULDEN,
        0.052 + 0.008 * (i % 3),
        0.0125,
        i % 2 ? 0.45 : 0.15,
        i % 2 ? 0.1 : -0.2,
        F.KROON,
        2,
      );
    draai(
      v,
      [0, L, 0],
      [
        [0.012, -0.02],
        [0.036, -0.004],
        [0.037, 0.008],
        [0.022, 0.015],
        [0, 0.012],
      ],
      F.HART,
      14,
    );
    for (const [y, a] of [
      [0.25, 1],
      [0.36, 3.6],
    ])
      blad(v, [0, y, 0], a, 0.13, 0.042, 0.6, -0.4, F.BLAD, 3);
  } else if (soort === 3) {
    // gerbera: veel smalle bladen, en geen blad aan de steel
    for (let i = 0; i < 40; i++)
      blad(
        v,
        [Math.cos(i * GULDEN) * 0.012, L + (i > 24 ? 0.003 : 0), Math.sin(i * GULDEN) * 0.012],
        i * GULDEN,
        i > 24 ? 0.03 : 0.045,
        i > 24 ? 0.005 : 0.0075,
        i > 24 ? 0.6 : 0.28,
        0,
        F.KROON,
        2,
      );
    draai(
      v,
      [0, L, 0],
      [
        [0.006, -0.014],
        [0.014, 0],
        [0.014, 0.008],
        [0, 0.009],
      ],
      F.HART,
      12,
    );
  } else if (soort === 4) {
    // ridderspoor: een aar vol kleine bloempjes
    for (let i = 0; i < 30; i++) {
      const q = i / 29,
        a = i * GULDEN,
        m = 1 - 0.72 * q,
        p = [Math.cos(a) * 0.02 * m, L - 0.17 + 0.26 * q, Math.sin(a) * 0.02 * m];
      for (let j = 0; j < 4; j++)
        blad(v, p, a + (j - 1.5) * 0.85, 0.024 * m, 0.009 * m, 0.9 - 0.45 * j, 0.1, F.KROON, 1);
    }
    steel(
      v,
      [
        [0, L, 0],
        [0, L + 0.08, 0],
      ],
      0.002,
      F.STEEL,
    );
    for (const [y, a] of [
      [0.2, 0],
      [0.26, 2.2],
      [0.31, 4.3],
    ])
      for (const d of [-0.6, 0, 0.6]) blad(v, [0, y, 0], a + d, 0.075, 0.01, 0.7, 0, F.BLAD, 2);
  } else if (soort === 5) {
    // margriet: een tak met vier bloemen
    [
      [0, 0, 0],
      [0.045, -0.045, 0.02],
      [-0.03, -0.03, 0.045],
      [-0.02, -0.055, -0.045],
    ].forEach(([dx, dy, dz], n) => {
      const p = [dx, L + dy, dz];
      if (n) steel(v, [[0, L - 0.16, 0], p], 0.0018, F.STEEL);
      for (let i = 0; i < 13; i++)
        blad(v, [p[0], p[1], p[2]], i * 0.483 + n, 0.027, 0.0055, 0.22, -0.12, F.KROON, 2, 0.15);
      draai(
        v,
        p,
        [
          [0.009, -0.002],
          [0.009, 0.004],
          [0, 0.008],
        ],
        F.HART,
        8,
      );
    });
    for (let i = 0; i < 6; i++) blad(v, [0, 0.2 + i * 0.03, 0], i * GULDEN, 0.045, 0.007, 0.8, 0.2, F.BLAD, 2);
  } else {
    // eucalyptus: ronde blaadjes langs de hele tak
    for (let i = 0; i < 24; i++) {
      const q = i / 23;
      blad(
        v,
        [0, 0.2 + 0.37 * q, 0],
        i * GULDEN,
        0.062 - 0.03 * q,
        0.02 - 0.009 * q,
        0.75 + 0.4 * q,
        0.1 + 0.5 * q,
        F.BLAD,
        2,
        0.2,
      );
    }
  }
  return v;
}

/** zinken emmer met water, open van boven */
function emmer(v, x, y, z, m = 1, k = K.ZINK) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.105 * m, 0],
      [0.108 * m, 0.01],
      [0.14 * m, EMMER * m - 0.012],
      [0.147 * m, EMMER * m - 0.012],
      [0.147 * m, EMMER * m],
      [0.137 * m, EMMER * m],
      [0.128 * m, 0.2 * m],
    ],
    k,
    26,
  );
  draai(
    v,
    [x, y + 0.2 * m, z],
    [
      [0.129 * m, 0],
      [0, 0.001],
    ],
    K.WATER,
    20,
  );
}
/** een plant in een pot: 0 = varen, 1 = grote bladen, 2 = orchidee, 3 = bloeiende potplant */
function plant(v, x, y, z, soort, m = 1, nr = 0) {
  const r = 0.085 * m,
    h = 0.15 * m;
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [r * 0.72, 0],
      [r * 0.96, h * 0.86],
      [r * 1.06, h * 0.86],
      [r * 1.06, h],
      [r * 0.92, h],
      [r * 0.9, h * 0.9],
    ],
    soort === 2 || nr % 3 === 1 ? K.WIT : K.POT,
    18,
  );
  draai(
    v,
    [x, y + h * 0.9, z],
    [
      [r * 0.92, 0],
      [0, 0.01],
    ],
    K.AARDE,
    12,
  );
  const o = [x, y + h * 0.92, z];
  if (soort === 0)
    for (let i = 0; i < 20; i++)
      blad(v, o, i * GULDEN + nr, (0.2 + 0.09 * (i % 3)) * m, 0.022 * m, 1.35 - 0.03 * i, -0.9 + 0.03 * i, K.BLAD, 5);
  else if (soort === 1)
    for (let i = 0; i < 9; i++) {
      const a = i * GULDEN + nr,
        q = (0.12 + 0.035 * i) * m,
        p = [x + Math.cos(a) * q * 0.45, o[1] + 0.09 * m + q * 0.75, z + Math.sin(a) * q * 0.45];
      steel(v, [o, p], 0.004 * m, K.STEEL);
      blad(v, p, a, 0.17 * m, 0.06 * m, 0.55, -0.7, K.BLAD, 4, 0.25, 0.65);
    }
  else if (soort === 2) {
    for (let i = 0; i < 6; i++) blad(v, o, i * 1.05 + nr, 0.16 * m, 0.03 * m, 0.7, -0.5, K.BLAD, 4, 0.35, 0.8);
    for (const s of [0, 1]) {
      const a = nr + s * 2.4,
        p = [0, 1, 2, 3, 4, 5, 6].map((i) => {
          const q = i / 6,
            u = 0.17 * m * q ** 2.2;
          return [x + Math.cos(a) * u, o[1] + (0.44 - 0.1 * s) * m * Math.sin(q * 1.75), z + Math.sin(a) * u];
        });
      steel(v, p, 0.003 * m, K.STEEL);
      for (const i of [3, 4, 5, 6])
        for (let j = 0; j < 5; j++) blad(v, p[i], j * 1.257 + i, 0.034 * m, 0.016 * m, 0.35, 0, K.BLOEM, 2, 0.1);
    }
  } else {
    for (let i = 0; i < 14; i++) blad(v, o, i * GULDEN, 0.13 * m, 0.034 * m, 0.9, -0.3, K.BLAD, 3);
    for (let i = 0; i < 16; i++) {
      const a = i * GULDEN,
        q = Math.sqrt(i / 16) * 0.085 * m,
        p = [x + Math.cos(a) * q, o[1] + 0.13 * m - q * 0.4, z + Math.sin(a) * q];
      for (let j = 0; j < 5; j++) blad(v, p, j * 1.257 + i, 0.021 * m, 0.011 * m, 0.3, 0, K.BLOEM, 1, 0.1);
    }
  }
}

export function zaal() {
  const v = new Vorm(),
    [g0, g1, g2, g3] = PUI;
  vloer(v, 0, D, -H, H, 0, 1, K.VLOER);
  vloer(v, -0.6, 0, -DB, DB, 0, 1, K.VLOER);
  vloer(v, 0, D, -H, H, Y, -1, K.PLAFOND);
  const wand = (as, plek, kant, van, tot, gaten = []) => muur(v, as, plek, kant, van, tot, gaten, K.MUUR, Y);
  wand(0, 0, 1, -H, H, [
    [-DB, DB, 0, DH],
    [-H + 0.08, -g2, g0, g1],
    [g2, H - 0.08, g0, g1],
  ]);
  wand(1, -H, 1, 0, D);
  wand(1, H, -1, 0, D);
  wand(0, D, -1, -H, H);
  const ruit = (y0, y1, a, b) =>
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
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * g2, s * (H - 0.08)), Math.max(s * g2, s * (H - 0.08))];
    ruit(g0, g1, a, b);
    for (const z of [a, (a + b) / 2, b]) v.doos(-0.13, 0.03, g0, g1, z - 0.035, z + 0.035, K.BRUIN);
    for (const y of [g0, g3, g1]) v.doos(-0.13, 0.03, y - 0.035, y + 0.035, a, b, K.BRUIN);
    // kleine ruiten bovenin
    for (let i = 1; i < 8; i++)
      if (i !== 4) v.doos(-0.12, -0.05, g3, g1, a + ((b - a) * i) / 8 - 0.014, a + ((b - a) * i) / 8 + 0.014, K.BRUIN);
    v.doos(-0.1, 0.02, 0, DH, s * DB - 0.03, s * DB + 0.03, K.BRUIN);
    v.doos(-0.09, -0.04, 0.08, DH - 0.03, s * (DB - 0.07) - 0.045, s * (DB - 0.07) + 0.045, K.BRUIN);
  }
  v.doos(-0.1, 0.02, DH - 0.03, DH + 0.03, -DB, DB, K.BRUIN);
  v.doos(-0.09, -0.04, 0.02, 0.36, -DB, DB, K.BRUIN);
  v.doos(-0.09, -0.04, DH - 0.14, DH - 0.03, -DB, DB, K.BRUIN);
  ruit(0.36, DH - 0.14, -DB, DB);
  staaf(v, [0, 0.95, DB - 0.16], [0, 1.35, DB - 0.16], 0.014, K.ZINK);
  // plinten
  for (const s of [-1, 1]) v.doos(0, D, 0, 0.11, s * H - 0.015, s * H + 0.015, K.WIT);
  v.doos(D - 0.015, D, 0, 0.11, -H, H, K.WIT);
  voorin(v);
  achterin(v);
  for (const [x, y, z] of LAMPEN) {
    staaf(v, [x, y + 0.2, z], [x, Y, z], 0.006, K.ZWART);
    draai(
      v,
      [x, y, z],
      [
        [0.2, 0],
        [0.19, 0.03],
        [0.13, 0.12],
        [0.05, 0.17],
        [0.035, 0.22],
        [0, 0.225],
      ],
      K.ZINK,
      22,
    );
    kussen(v, x - 0.045, x + 0.045, y - 0.01, y + 0.08, z - 0.045, z + 0.045, K.LAMP, 0.9);
  }
  return v;
}

function voorin(v) {
  // etalage: een houten verhoging met emmers en potplanten
  for (const [a, b, c, d] of [MEUBELS.etalage1, MEUBELS.etalage2]) {
    v.doos(a, b, 0.46, 0.5, c, d, K.EIKEN);
    v.doos(a, b - 0.02, 0, 0.46, c + 0.01, d - 0.01, K.WIT);
  }
  for (const [x, y, z] of VAST) emmer(v, x, y, z, y === 0.5 ? 0.92 : 0.8);
  [
    [-2.68, 0, 1],
    [-2.18, 1, 1.1],
    [-1.7, 3, 0.9],
    [1.15, 2, 1],
    [2.15, 0, 1.05],
    [2.65, 3, 1],
  ].forEach(([z, s, m], i) => plant(v, 0.27, 0.5, z, s, m, i));
  // de treden met emmers langs de muren, met een kaartje bij elke soort
  for (const [a, b, c, d] of [MEUBELS.links, MEUBELS.rechts]) {
    const s = c < 0 ? 1 : -1,
      voor = c < 0 ? d : c,
      muur = c < 0 ? c : d;
    v.doos(a, b, TREDE - 0.035, TREDE, c, d, K.EIKEN);
    for (let i = 0; i < 5; i++) {
      const y = 0.03 + i * 0.09;
      v.doos(a + 0.02, b - 0.02, y, y + 0.07, voor - s * 0.04 - 0.01, voor - s * 0.04 + 0.01, K.EIKEN);
    }
    for (const x of [a + 0.02, b - 0.02]) v.doos(x - 0.02, x + 0.02, 0, TREDE - 0.035, c + 0.02, d - 0.06, K.EIKEN);
    // twee planken aan de muur, met planten en vazen
    for (const y of [1.42, 1.86]) {
      const [e, g] = [Math.min(muur, muur + s * 0.26), Math.max(muur, muur + s * 0.26)];
      v.doos(a, b, y, y + 0.03, e, g, K.EIKEN);
      for (const x of [a + 0.25, (a + b) / 2, b - 0.25])
        v.blok([x, y - 0.07, muur + s * 0.1], [0.012, 0, 0], [0, 0.07, s * 0.07], [0, 0.012, -s * 0.012], K.ZWART);
      const n = Math.floor((b - a) / 0.36);
      for (let i = 0; i < n; i++) {
        const x = a + ((b - a) * (i + 0.5)) / n,
          z = muur + s * 0.14,
          w = (i * 5 + Math.round(y * 7) + (s > 0 ? 1 : 0)) % 7;
        if (w < 4) plant(v, x, y + 0.03, z, w, 0.62, i + s);
        else vaas(v, x, y + 0.03, z, w - 4);
      }
    }
  }
  VAK.forEach(([x, z]) => {
    const s = z < 0 ? 1 : -1,
      p = (z < 0 ? MEUBELS.links[2] : MEUBELS.rechts[3]) + s * 0.262; // aan de rand van de plank erboven
    emmer(v, x, TREDE, z, 1.12);
    v.vlak(
      [
        [x - 0.24, 1.27, p + s * 0.004],
        [x + 0.24, 1.27, p + s * 0.004],
        [x + 0.24, 1.45, p + s * 0.004],
        [x - 0.24, 1.45, p + s * 0.004],
      ],
      [0, 0, s],
      K.KAART,
    );
  });
  // ronde tafel met planten midden in de winkel
  {
    const [a, b, c, d] = MEUBELS.planten,
      [x, z] = [(a + b) / 2, (c + d) / 2];
    v.doos(a, b, 0.68, 0.72, c, d, K.EIKEN);
    v.doos(a + 0.08, b - 0.08, 0.2, 0.23, c + 0.08, d - 0.08, K.EIKEN);
    for (const p of [a + 0.05, b - 0.05])
      for (const q of [c + 0.05, d - 0.05]) v.doos(p - 0.025, p + 0.025, 0, 0.68, q - 0.025, q + 0.025, K.EIKEN);
    [
      [-0.36, -0.22, 2, 1.1],
      [0.02, -0.24, 3, 1],
      [0.36, -0.2, 2, 1],
      [-0.33, 0.2, 3, 1.05],
      [0.05, 0.18, 1, 0.9],
      [0.38, 0.2, 0, 0.8],
    ].forEach(([dx, dz, s, m], i) => plant(v, x + dx, 0.72, z + dz, s, m, i * 2));
    plant(v, x - 0.25, 0.23, z, 0, 0.8, 3);
    plant(v, x + 0.22, 0.23, z, 1, 0.75, 4);
  }
  // een grote plant in de hoek achterin de winkel
  plant(v, 4.15, 0, 3.15, 1, 2.6, 1);
}
/** een lege vaas: bol, recht of een kruik */
function vaas(v, x, y, z, soort) {
  const p = [
    [
      [0, 0],
      [0.05, 0],
      [0.085, 0.07],
      [0.07, 0.14],
      [0.03, 0.18],
      [0.04, 0.21],
      [0.032, 0.21],
    ],
    [
      [0, 0],
      [0.055, 0],
      [0.06, 0.2],
      [0.052, 0.2],
    ],
    [
      [0, 0],
      [0.06, 0],
      [0.075, 0.1],
      [0.05, 0.19],
      [0.055, 0.24],
      [0.045, 0.24],
    ],
  ][soort];
  draai(v, [x, y, z], p, [K.WIT, K.ZINK, K.POT][soort], 18);
}

function achterin(v) {
  // de toonbank: links bind je, rechts staat de kassa
  const [a, b, c, d] = MEUBELS.toonbank;
  v.doos(a - 0.03, b + 0.03, BLADHOOG - 0.045, BLADHOOG, c - 0.02, d + 0.02, K.EIKEN);
  v.doos(a + 0.03, a + 0.06, 0.08, BLADHOOG - 0.045, c + 0.02, d - 0.02, K.WIT);
  for (let i = 0; i < 9; i++) {
    const z = c + 0.05 + (i * (d - c - 0.1)) / 8;
    v.doos(a + 0.018, a + 0.03, 0.08, BLADHOOG - 0.045, z - 0.014, z + 0.014, K.WIT);
  }
  v.doos(a + 0.05, b - 0.05, 0, 0.08, c + 0.05, d - 0.05, K.ZWART);
  for (const z of [c + 0.03, 0.2, d - 0.03])
    v.doos(a + 0.05, b - 0.03, 0.08, BLADHOOG - 0.045, z - 0.015, z + 0.015, K.WIT);
  v.doos(a + 0.06, b - 0.04, 0.48, 0.5, c + 0.03, d - 0.03, K.EIKEN);
  for (let i = 0; i < 5; i++) vaas(v, 5.25, 0.5, -1.45 + i * 0.3, i % 3);
  // op het blad: schaar, touw en papier
  const y = BLADHOOG;
  touwbol(v, 5.08, y, 0.12);
  for (const s of [-1, 1]) {
    v.blok([5.4 + s * 0.012, y + 0.008, 0.02], [0.007, 0, 0], [0, 0.004, 0], [s * 0.022, 0, 0.07], K.STAAL);
    staaf(v, [5.4 - s * 0.012, y + 0.01, 0.08], [5.4 - s * 0.035, y + 0.01, 0.17], 0.009, K.LINT);
  }
  // kassa zonder merk
  const kz = 0.95;
  v.doos(5.02, 5.34, y, y + 0.1, kz - 0.19, kz + 0.19, K.ZWART);
  v.blok([5.18, y + 0.25, kz], [-0.03, 0.12, 0], [0.012, 0.003, 0], [0, 0, 0.19], K.ZWART);
  v.vlak(
    [
      [5.224, y + 0.14, kz - 0.17],
      [5.224, y + 0.14, kz + 0.17],
      [5.169, y + 0.36, kz + 0.17],
      [5.169, y + 0.36, kz - 0.17],
    ],
    [0.97, 0.24, 0],
    K.SCHERM,
  );
  plant(v, 5.12, y, 1.48, 2, 0.95, 5);
  // koeling met glazen deuren
  const [e, g, h, i] = MEUBELS.koeling;
  v.doos(e, g, 0, 0.22, h, i, K.ZWART);
  v.doos(e, g, 1.98, 2.14, h, i, K.ZWART);
  for (const z of [h, i - 0.05]) v.doos(e, g, 0.22, 1.98, z, z + 0.05, K.ZWART);
  v.doos(g - 0.06, g - 0.04, 0.22, 1.98, h, i, K.KOELWIT);
  v.vlak(
    [
      [e, 1.975, h],
      [g, 1.975, h],
      [g, 1.975, i],
      [e, 1.975, i],
    ],
    [0, -1, 0],
    K.KOELWIT,
  );
  for (const y of KOUD) v.doos(e + 0.12, g - 0.06, y - 0.02, y, h + 0.05, i - 0.05, K.STAAL);
  const mid = (h + i) / 2;
  v.doos(e - 0.01, e + 0.03, 0.22, 1.98, mid - 0.025, mid + 0.025, K.ZWART);
  for (const s of [-1, 1]) staaf(v, [e - 0.04, 0.85, mid + s * 0.06], [e - 0.04, 1.3, mid + s * 0.06], 0.011, K.STAAL);
  // rollen papier en lint aan de achterwand
  const [, m, n, o] = MEUBELS.papier;
  v.doos(m - 0.4, m, 0.82, 0.86, n, o, K.EIKEN);
  for (const z of [n + 0.02, o - 0.02]) v.doos(m - 0.38, m, 0, 0.82, z - 0.02, z + 0.02, K.EIKEN);
  v.doos(m - 0.36, m, 0.4, 0.43, n, o, K.EIKEN);
  for (const [k, y, r] of [
    [K.KRAFT, 0.96, 0.095],
    [K.ROL, 1.3, 0.07],
    [K.ROL, 1.52, 0.06],
  ]) {
    v.rol([m - 0.17, y, (n + o) / 2], 2, r, (o - n) / 2 - 0.12, k, 20);
    for (const z of [n + 0.06, o - 0.06]) v.doos(m - 0.19, m, y - 0.015, y + 0.015, z - 0.012, z + 0.012, K.ZWART);
  }
  for (let q = 0; q < 9; q++) v.rol([m - 0.14, 1.86, n + 0.25 + q * 0.29], 2, 0.05, 0.022, K.LINT, 16);
  staaf(v, [m - 0.14, 1.86, n + 0.1], [m - 0.14, 1.86, o - 0.1], 0.01, K.ZWART);
  for (let q = 0; q < 4; q++) emmer(v, m - 0.2, 0, n + 0.4 + q * 0.62, 0.95);
  for (let q = 0; q < 6; q++) vaas(v, m - 0.18, 0.43, n + 0.25 + q * 0.42, (q * 2 + 1) % 3);
  // krijtbord boven de spoelbak
  v.doos(m - 0.03, m, 1.18, 2.3, 1.98, 2.94, K.EIKEN);
  v.vlak(
    [
      [m - 0.034, 1.22, 2.02],
      [m - 0.034, 1.22, 2.9],
      [m - 0.034, 2.26, 2.9],
      [m - 0.034, 2.26, 2.02],
    ],
    [-1, 0, 0],
    K.BORD,
  );
  const [p, q, r, s] = MEUBELS.spoelbak;
  v.doos(p, q, 0.84, 0.88, r, s, K.STAAL);
  v.doos(p + 0.03, q, 0.08, 0.84, r + 0.03, s - 0.02, K.WIT);
  v.doos(p + 0.1, q - 0.14, 0.878, 0.884, r + 0.5, s - 0.3, K.ZWART);
  staaf(v, [q - 0.07, 0.88, 2.85], [q - 0.07, 1.14, 2.85], 0.013, K.STAAL);
  staaf(v, [q - 0.07, 1.14, 2.85], [q - 0.28, 1.1, 2.85], 0.013, K.STAAL);
  emmer(v, p + 0.24, 0.88, r + 0.24, 0.85);
}
function touwbol(v, x, y, z) {
  kussen(v, x - 0.045, x + 0.045, y, y + 0.08, z - 0.045, z + 0.045, K.TOUW, 0.9);
}

/** touw om de stelen, in de maten van het boeket: x en z rond de as, y omhoog */
export function strik() {
  const v = new Vorm();
  draai(
    v,
    [0, BIND - 0.014, 0],
    [
      [0.017, 0],
      [0.023, 0.007],
      [0.023, 0.021],
      [0.017, 0.028],
    ],
    K.TOUW,
    14,
  );
  for (const s of [-1, 1]) {
    blad(v, [0.02, BIND, s * 0.004], s * 0.8, 0.06, 0.007, 0.3, -0.9, K.TOUW, 3, 0.1);
    blad(v, [0.02, BIND, s * 0.004], s * 0.35, 0.09, 0.003, -0.6, -1.4, K.TOUW, 3, 0.1);
  }
  return v;
}
/** het papier om het boeket, met een golvende rand */
export function wikkel() {
  const v = new Vorm(),
    M = 40,
    N = 6,
    eerste = v.K.length;
  for (let i = 0; i <= N; i++)
    for (let q = 0; q <= M; q++) {
      const t = i / N,
        a = (q / M) * 2 * Math.PI,
        golf = Math.sin(a * 5) * 0.012 * t + Math.sin(a * 9 + 1) * 0.005 * t,
        r = 0.026 + 0.155 * t ** 1.15 + golf,
        y = 0.07 + 0.4 * t + (i === N ? 0.03 * Math.sin(a * 3 + 1) : 0),
        l = Math.hypot(1, 0.42);
      v.punt([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) / l, -0.42 / l, Math.sin(a) / l], K.KRAFT);
    }
  for (let i = 0; i < N; i++)
    for (let q = 0; q < M; q++) {
      const c = eerste + i * (M + 1) + q;
      v.I.push(c, c + 1, c + M + 2, c, c + M + 2, c + M + 1);
    }
  return v;
}
/** een kartonnen doos uit de koeling, open van boven, de onderkant op nul */
export function doos() {
  const v = new Vorm();
  v.doos(-0.16, 0.16, 0, 0.006, -0.22, 0.22, K.KARTON);
  for (const s of [-1, 1]) {
    v.doos(s * 0.16 - 0.004, s * 0.16 + 0.004, 0, 0.2, -0.22, 0.22, K.KARTON);
    v.doos(-0.16, 0.16, 0, 0.2, s * 0.22 - 0.004, s * 0.22 + 0.004, K.KARTON);
    v.blok([s * 0.2, 0.17, 0], [0.045, 0, 0], [s * 0.02, 0.035, 0], [0, 0, 0.21], K.KARTON);
  }
  return v;
}
/** afgeknipte stukjes steel op tafel, het midden op nul */
export function snippers() {
  const v = new Vorm();
  for (let i = 0; i < 12; i++) {
    const a = i * GULDEN,
      r = 0.02 + 0.007 * i,
      [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 1.3],
      [c, s] = [Math.cos(i * 1.7) * 0.025, Math.sin(i * 1.7) * 0.025];
    staaf(v, [x - c, 0.004, z - s], [x + c, 0.004, z + s], 0.0035, K.STEEL);
  }
  return v;
}
/** het glas van de koeling */
export function glas() {
  const v = new Vorm(),
    [e, , h, i] = MEUBELS.koeling;
  v.vlak(
    [
      [e + 0.01, 0.22, h + 0.05],
      [e + 0.01, 0.22, i - 0.05],
      [e + 0.01, 1.98, i - 0.05],
      [e + 0.01, 1.98, h + 0.05],
    ],
    [-1, 0, 0],
    0,
  );
  return v;
}
