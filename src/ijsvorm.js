// De ijssalon als vormen: de vitrine met zes bakken ijs, de softijsmachine, hoorntjes en bakjes, en het ijsje dat je zelf maakt.
// Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts. Alles is bedacht, zonder merken.
import { doos, K as E } from './eetvorm.js';
import { BAKR, MEUBELS, PLEK, SMAKEN, ZAAL } from './ijssalon.js';
import { draai, kussen } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';
import { toeval } from './winkelbeeld.js';

export const K = {
  ...E,
  ROZE: 40,
  MINT: 41,
  WAFEL: 42,
  KARTON: 43, // een bakje
  SOFT: 44,
  ROOM: 45,
  KERS: 46,
  SAUS: 47,
  NEON: 48,
  TEGEL: 49,
  KAARTJE: 50, // en de vijf erna
  TUB: 60, // ijs in de bak, zes smaken
  IJS: 70, // een bolletje, zes smaken
  SPIK: 80, // vijf kleuren spikkels
  SCHERM: 86,
  DRUP: 87,
  KOORD: 88,
};
const { diep: D, half: H, hoog: Y } = ZAAL;
export const PUI = [0.5, 2.55, 0.6, 2.1];
export const LAMPEN = [
  [1.7, 2.05, -1.35],
  [1.7, 2.05, 1.35],
  [4.35, 2.0, -1.5],
  [4.35, 2.0, 1.35],
  [6.35, 2.62, -1.2],
  [6.35, 2.62, 1.3],
];
export const BANK = 0.92, // werkblad achterin
  BLAD = 0.98, // toonbank
  IJSHOOG = 0.9, // bovenkant van het ijs in de vitrine
  TUIT = [7.02, BANK + 0.5, PLEK.soft[1]], // onderkant van de tuit
  BORD = [-1.75, 1.75, 1.72, 2.5], // achterwand
  STRAAL = 0.031, // van een bolletje
  TOREN = 0.1; // hoogte van het softijs
/** waar de bolletjes zitten; 0 = de rand van het hoorntje of bakje */
export const STAPEL = {
  hoorn: [
    [0, 0.02, 0],
    [0, 0.064, 0],
  ],
  bak: [
    [-0.02, 0.008, -0.022],
    [-0.02, 0.008, 0.022],
    [0.018, 0.016, 0],
  ],
};

export function zaal() {
  const v = new Vorm();
  doos(v, ZAAL, PUI);
  // schrootjes met een lijst langs de muren
  for (const s of [-1, 1]) {
    const z = s * (H - 0.012);
    v.doos(0, MEUBELS.bank[0], 0, 1.05, Math.min(z, s * H), Math.max(z, s * H), K.MINT);
    v.doos(0, MEUBELS.bank[0], 1.05, 1.085, Math.min(s * (H - 0.035), s * H), Math.max(s * (H - 0.035), s * H), K.WIT);
    v.doos(0, MEUBELS.bank[0], 0, 0.12, Math.min(s * (H - 0.022), s * H), Math.max(s * (H - 0.022), s * H), K.WIT);
  }
  vitrine(v);
  balie(v);
  bank(v);
  zitje(v);
  reus(v);
  neon(v);
  for (const [x, y, z] of LAMPEN.slice(0, 4)) {
    v.doos(x - 0.004, x + 0.004, y + 0.14, Y, z - 0.004, z + 0.004, K.ZWART);
    v.rol([x, y + 0.14, z], 1, 0.035, 0.025, K.KOORD, 14);
    bolletje(v, [x, y, z], 0.13, K.LAMP, 16);
    v.rol([x, Y - 0.01, z], 1, 0.05, 0.01, K.WIT, 14);
  }
  for (const [x, , z] of LAMPEN.slice(4)) v.rol([x, Y - 0.01, z], 1, 0.11, 0.01, K.LAMP, 20);
  return v;
}
/** gladde bol */
function bolletje(v, [x, y, z], r, k, n = 12) {
  draai(
    v,
    [x, y, z],
    Array.from({ length: n + 1 }, (_, i) => {
      const h = (i / n - 0.5) * Math.PI;
      return [Math.max(0, r * Math.cos(h)), r * Math.sin(h)];
    }),
    k,
    n * 2,
  );
}
function vitrine(v) {
  const [a, b, c, d] = MEUBELS.vitrine;
  v.doos(a + 0.07, b - 0.04, 0, 0.1, c, d, K.ZWART);
  v.doos(a + 0.03, b, 0.1, 0.8, c, d, K.WIT);
  // ronde ribbels aan de voorkant
  const n = 44;
  for (let i = 0; i < n; i++) {
    const z = c + ((i + 0.5) * (d - c)) / n;
    v.rol([a + 0.03, 0.44, z], 1, (d - c) / n / 2, 0.33, K.ROZE, 10);
  }
  v.doos(a, b + 0.02, 0.78, 0.82, c, d, K.STAAL);
  v.doos(b - 0.1, b + 0.02, 0.82, 0.88, c, d, K.WIT);
  v.doos(a, a + 0.1, 0.82, 0.86, c, d, K.WIT);
  v.doos(a + 0.1, b - 0.1, 0.8, 0.822, c, d, K.STAAL);
  SMAKEN.forEach((_, i) => {
    const z = BAKR(i);
    tub(v, a + 0.14, b - 0.13, z - 0.26, z + 0.26, i);
    // naamkaartjes, aan jouw kant en aan de klantkant
    kaartje(v, b - 0.03, z, 1, i);
    kaartje(v, a + 0.06, z, -1, i);
  });
  // een plank boven het glas met een lichtbalk eronder
  v.doos(a + 0.28, a + 0.5, 1.32, 1.34, c, d, K.STEEN);
  v.doos(a + 0.31, a + 0.34, 1.3, 1.32, c + 0.05, d - 0.05, K.LAMP);
  for (const z of [c + 0.02, d - 0.02]) staaf(v, [a + 0.4, 0.86, z], [a + 0.4, 1.32, z], 0.011, K.STAAL);
  // papieren bekers en servetten op de plank
  for (let i = 0; i < 3; i++) stapel(v, [a + 0.39, 1.34, c + 0.3 + i * 0.16], 5 + i * 2);
  v.doos(a + 0.32, a + 0.45, 1.34, 1.42, c + 0.95, c + 1.1, K.KARTON);
}
const kaartje = (v, x, z, s, i) => {
  const y = 0.88,
    q = s * 0.025;
  v.vlak(
    [
      [x, y, z + s * 0.1],
      [x, y, z - s * 0.1],
      [x - q, y + 0.075, z - s * 0.1],
      [x - q, y + 0.075, z + s * 0.1],
    ],
    [s * 0.95, 0.3, 0],
    K.KAARTJE + i,
  );
};
/** een stalen bak met een berg ijs */
function tub(v, a, b, c, d, i) {
  const y = IJSHOOG;
  for (const [x0, x1, z0, z1] of [
    [a, a + 0.008, c, d],
    [b - 0.008, b, c, d],
    [a, b, c, c + 0.008],
    [a, b, d - 0.008, d],
  ])
    v.doos(x0, x1, 0.82, y, z0, z1, K.STAAL);
  const n = 22,
    m = 20,
    hoog = (p, q) => {
      const rand = (1 - (2 * p - 1) ** 4) * (1 - (2 * q - 1) ** 4),
        golf = Math.sin(p * 17 + 2.2 * Math.sin(q * 7 + i * 2.1) + i) * 0.5 + 0.5;
      // waar al geschept is, zit een kuil
      const kuil = Math.exp(-(((p - 0.72) / 0.16) ** 2) - ((q - 0.35 - 0.07 * (i % 4)) / 0.15) ** 2);
      return y - 0.03 + rand * (0.055 + 0.022 * golf) - 0.045 * kuil;
    },
    eerste = v.K.length,
    e = 0.02;
  for (let p = 0; p <= n; p++)
    for (let q = 0; q <= m; q++) {
      const [s, t] = [p / n, q / m],
        dx = (hoog(s + e, t) - hoog(s - e, t)) / (2 * e * (b - a)),
        dz = (hoog(s, t + e) - hoog(s, t - e)) / (2 * e * (d - c)),
        l = Math.hypot(dx, 1, dz);
      v.punt(
        [a + 0.006 + s * (b - a - 0.012), hoog(s, t), c + 0.006 + t * (d - c - 0.012)],
        [-dx / l, 1 / l, -dz / l],
        K.TUB + i,
      );
    }
  net(v, eerste, n, m);
}
/** driehoeken over een raster van (n + 1) keer (m + 1) punten */
function net(v, eerste, n, m) {
  for (let p = 0; p < n; p++)
    for (let q = 0; q < m; q++) {
      const a = eerste + p * (m + 1) + q,
        b = a + m + 1;
      v.I.push(a, b, a + 1, a + 1, b, b + 1);
    }
}
function balie(v) {
  const [a, b, c, d] = MEUBELS.balie;
  v.doos(a + 0.07, b - 0.04, 0, 0.1, c, d - 0.02, K.ZWART);
  v.doos(a + 0.02, b, 0.1, BLAD - 0.04, c, d - 0.02, K.WIT);
  for (let i = 0; i < 7; i++) v.rol([a + 0.03, 0.5, c + 0.04 + i * 0.075], 1, 0.036, 0.4, K.ROZE, 10);
  v.doos(a - 0.02, b + 0.02, BLAD - 0.04, BLAD, c, d, K.STEEN);
  // kassa: een scherm op een voet
  staaf(v, [a + 0.3, BLAD, d - 0.13], [a + 0.34, BLAD + 0.14, d - 0.13], 0.014, K.ZWART);
  v.blok([a + 0.36, BLAD + 0.2, d - 0.13], [0.008, 0.003, 0], [-0.03, 0.08, 0], [0, 0, 0.12], K.ZWART);
  v.vlak(
    [
      [a + 0.4, BLAD + 0.13, d - 0.02],
      [a + 0.4, BLAD + 0.13, d - 0.24],
      [a + 0.343, BLAD + 0.277, d - 0.24],
      [a + 0.343, BLAD + 0.277, d - 0.02],
    ],
    [0.93, 0.36, 0],
    K.SCHERM,
  );
  // een rekje waar een ijsje in kan staan
  v.doos(a + 0.15, a + 0.27, BLAD, BLAD + 0.008, c + 0.08, c + 0.26, K.STAAL);
}
function bank(v) {
  const [a, b, c, d] = MEUBELS.bank,
    y = BANK,
    n = 9,
    w = (d - c) / n;
  v.doos(a + 0.06, b, 0, 0.1, c, d, K.ZWART);
  v.doos(a + 0.02, b, 0.1, y - 0.04, c, d, K.WIT);
  v.doos(a - 0.01, b, y - 0.04, y, c, d, K.STEEN);
  for (let i = 0; i < n; i++) {
    const z = c + (i + 0.5) * w;
    v.doos(a + 0.006, a + 0.02, 0.14, y - 0.07, z - w / 2 + 0.01, z + w / 2 - 0.01, K.MINT);
    staaf(v, [a - 0.01, 0.76, z - 0.06], [a - 0.01, 0.76, z + 0.06], 0.007, K.KOORD);
  }
  v.vlak(
    [
      [D - 0.004, y, c],
      [D - 0.004, y, d],
      [D - 0.004, 1.52, d],
      [D - 0.004, 1.52, c],
    ],
    [-1, 0, 0],
    K.TEGEL,
  );
  // hoorntjes, in torentjes op een rek
  let z = PLEK.hoorn[1];
  v.doos(7.08, 7.42, y, y + 0.02, z - 0.24, z + 0.24, K.HOUT);
  for (let p = 0; p < 2; p++)
    for (let q = 0; q < 4; q++) toren(v, [7.17 + p * 0.16, y + 0.02, z - 0.18 + q * 0.12], 7 - ((p + q) % 3));
  // bakjes
  z = PLEK.bak[1];
  for (let p = 0; p < 2; p++)
    for (let q = 0; q < 3; q++) stapel(v, [7.16 + p * 0.15, y, z - 0.15 + q * 0.15], 6 + ((p * 2 + q) % 4));
  machine(v);
  // spikkels in een pot met een lepel
  z = PLEK.spikkels[1];
  v.rol([7.16, y + 0.05, z], 1, 0.085, 0.05, K.STAAL, 26);
  v.rol([7.16, y + 0.1005, z], 1, 0.078, 0.001, K.SPIK, 26);
  for (let i = 0; i < 240; i++) {
    const h = toeval(i, 1) * 6.28,
      r = 0.072 * Math.sqrt(toeval(i, 2));
    korrel(v, [7.16 + r * Math.cos(h), y + 0.104 + 0.006 * toeval(i, 4), z + r * Math.sin(h)], toeval(i, 3) * 6.28, i);
  }
  staaf(v, [7.13, y + 0.1, z + 0.02], [7.06, y + 0.23, z + 0.09], 0.005, K.STAAL);
  // drie knijpflessen met saus
  z = PLEK.saus[1];
  for (let i = 0; i < 3; i++) fles(v, [7.18, y, z - 0.14 + i * 0.14], i === 1 ? K.SAUS : i ? K.ROZE : K.KOORD);
  // slagroomspuiten
  z = PLEK.slagroom[1];
  for (const q of [-0.09, 0.09]) spuit(v, [7.18, y, z + q]);
  // spoelbak met een kraan, en een gat voor afval
  z = PLEK.weg[1];
  v.doos(7.04, 7.36, y, y + 0.006, z - 0.25, z + 0.13, K.STAAL);
  v.doos(7.07, 7.33, y + 0.0065, y + 0.007, z - 0.22, z + 0.1, K.ROET);
  staaf(v, [7.45, y, z - 0.06], [7.45, y + 0.3, z - 0.06], 0.012, K.STAAL);
  staaf(v, [7.45, y + 0.3, z - 0.06], [7.23, y + 0.27, z - 0.06], 0.011, K.STAAL);
  v.rol([7.2, y + 0.003, z + 0.32], 1, 0.11, 0.004, K.STAAL, 28);
  v.rol([7.2, y + 0.0075, z + 0.32], 1, 0.09, 0.001, K.ROET, 28);
  // het bord en planken met potten
  const [r0, r1, y0, y1] = BORD;
  v.doos(D - 0.06, D, y0 - 0.04, y1 + 0.04, r0 - 0.04, r1 + 0.04, K.WIT);
  v.vlak(
    [
      [D - 0.062, y0, r0],
      [D - 0.062, y0, r1],
      [D - 0.062, y1, r1],
      [D - 0.062, y1, r0],
    ],
    [-1, 0, 0],
    K.BORD,
  );
  for (const [van, tot] of [
    [-2.55, -1.9],
    [1.9, 2.55],
  ])
    for (const h of [1.62, 2.0]) {
      v.doos(D - 0.22, D, h, h + 0.025, van, tot, K.HOUT);
      for (let i = 0; i < 4; i++) {
        const q = van + 0.09 + i * 0.155,
          k = h > 1.9 ? K.TUB + ((i + (van > 0 ? 2 : 0)) % 6) : K.WIT;
        v.rol([D - 0.11, h + 0.095, q], 1, 0.052, 0.07, k, 18);
        v.rol([D - 0.11, h + 0.175, q], 1, 0.055, 0.012, K.KOORD, 18);
      }
    }
}
/** staafje van een spikkel */
const korrel = (v, [x, y, z], h, i, m = 1, op = 0) =>
  v.blok(
    [x, y, z],
    [0.0042 * m * Math.cos(h) * Math.cos(op), 0.0042 * m * Math.sin(op), 0.0042 * m * Math.sin(h) * Math.cos(op)],
    [0, 0.0011 * m, 0],
    [-0.0011 * m * Math.sin(h), 0, 0.0011 * m * Math.cos(h)],
    K.SPIK + (i % 5),
  );
/** hoorntjes in elkaar, punt omhoog */
function toren(v, [x, y, z], n) {
  for (let i = 0; i < n; i++)
    draai(
      v,
      [x, y + i * 0.03, z],
      [
        [0.041, 0],
        [0.042, 0.012],
        [0.037, 0.016],
        [0.004, i === n - 1 ? 0.15 : 0.05],
        [0, i === n - 1 ? 0.152 : 0.05],
      ],
      K.WAFEL,
      18,
    );
}
function stapel(v, [x, y, z], n) {
  for (let i = 0; i < n; i++)
    draai(
      v,
      [x, y + i * 0.016, z],
      [
        [0.058, 0],
        [0.061, 0.004],
        [0.057, 0.008],
        [0.045, i === n - 1 ? 0.06 : 0.016],
        [0, i === n - 1 ? 0.06 : 0.016],
      ],
      K.KARTON,
      22,
    );
}
function fles(v, [x, y, z], k) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.035, 0],
      [0.037, 0.01],
      [0.037, 0.14],
      [0.03, 0.16],
      [0.014, 0.165],
      [0.012, 0.18],
      [0.003, 0.225],
      [0, 0.225],
    ],
    k,
    22,
  );
}
function spuit(v, [x, y, z]) {
  draai(
    v,
    [x, y, z],
    [
      [0, 0],
      [0.04, 0],
      [0.042, 0.01],
      [0.042, 0.17],
      [0.026, 0.2],
      [0.026, 0.225],
      [0, 0.23],
    ],
    K.STAAL,
    24,
  );
  v.rol([x, y + 0.235, z], 1, 0.03, 0.018, K.ROZE, 20);
  staaf(v, [x, y + 0.25, z], [x - 0.08, y + 0.262, z], 0.007, K.ROZE);
  staaf(v, [x - 0.02, y + 0.24, z], [x - 0.075, y + 0.22, z], 0.008, K.WIT);
}
/** de softijsmachine: stalen kast met een tuit, een hendel en een lekbak */
function machine(v) {
  const [x, top, z] = TUIT,
    y = BANK;
  kussen(v, 7.14, 7.56, y + 0.02, y + 0.86, z - 0.24, z + 0.24, K.STAAL, 0.12);
  kussen(v, 7.1, 7.16, y + 0.5, y + 0.82, z - 0.21, z + 0.21, K.ROZE, 0.2);
  v.doos(7.095, 7.1, y + 0.72, y + 0.79, z - 0.1, z + 0.1, K.NEON);
  for (const q of [-0.19, 0.19]) v.rol([7.2, y + 0.01, z + q], 1, 0.025, 0.012, K.ZWART, 12);
  // kop met tuit
  kussen(v, x - 0.05, 7.14, top + 0.05, top + 0.17, z - 0.07, z + 0.07, K.STAAL, 0.3);
  draai(
    v,
    [x, top, z],
    [
      [0, 0.002],
      [0.014, 0],
      [0.02, 0.012],
      [0.03, 0.03],
      [0.032, 0.06],
    ],
    K.STAAL,
    20,
  );
  staaf(v, [x - 0.02, top + 0.15, z], [x - 0.09, top + 0.25, z], 0.008, K.STAAL);
  bolletje(v, [x - 0.095, top + 0.258, z], 0.02, K.ZWART, 10);
  // lekbak
  v.doos(6.97, 7.16, y, y + 0.016, z - 0.15, z + 0.15, K.STAAL);
  for (let i = 0; i < 9; i++)
    v.doos(6.985, 7.145, y + 0.016, y + 0.019, z - 0.13 + i * 0.0325, z - 0.12 + i * 0.0325, K.ZWART);
}
function zitje(v) {
  const [a, b, c, d] = MEUBELS.zit;
  v.doos(a, b, 0, 0.1, c, d - 0.05, K.ZWART);
  v.doos(a, b, 0.1, 0.36, c, d - 0.01, K.WIT);
  const n = 4,
    w = (b - a) / n;
  for (let i = 0; i < n; i++) {
    kussen(v, a + i * w + 0.004, a + (i + 1) * w - 0.004, 0.36, 0.47, c, d, K.ROZE, 0.3);
    kussen(v, a + i * w + 0.004, a + (i + 1) * w - 0.004, 0.48, 0.95, c, c + 0.12, K.ROZE, 0.3);
  }
  const [ta, tb, tc, td] = MEUBELS.tafel,
    [x, z] = [(ta + tb) / 2, (tc + td) / 2];
  v.rol([x, 0.012, z], 1, 0.2, 0.012, K.KOORD, 28);
  v.rol([x, 0.36, z], 1, 0.025, 0.35, K.KOORD, 14);
  draai(
    v,
    [x, 0.71, z],
    [
      [0, 0],
      [0.27, 0],
      [0.3, 0.015],
      [0.3, 0.028],
      [0.29, 0.035],
      [0, 0.035],
    ],
    K.STEEN,
    36,
  );
  // een servettenbakje en een vaasje
  v.doos(x - 0.05, x + 0.05, 0.745, 0.8, z - 0.12, z - 0.06, K.KOORD);
  v.doos(x - 0.045, x + 0.045, 0.78, 0.83, z - 0.1, z - 0.08, K.KARTON);
}
/** een reuzenijsje als blikvanger bij het raam */
function reus(v) {
  const [a, b, c, d] = MEUBELS.reus,
    [x, z] = [(a + b) / 2, (c + d) / 2],
    m = 7.2;
  v.rol([x, 0.02, z], 1, 0.24, 0.02, K.KOORD, 32);
  for (let i = 0; i < 3; i++) {
    const h = (i * 2 * Math.PI) / 3,
      [p, q] = [Math.cos(h), Math.sin(h)];
    staaf(v, [x + p * 0.2, 0.03, z + q * 0.2], [x + p * 0.17, 0.72, z + q * 0.17], 0.011, K.KOORD);
  }
  hoornvorm(v, [x, 1.0, z], m);
  ijsbol(v, [x, 1.0 + 0.02 * m, z], STRAAL * m, K.TUB + 2, 1);
  ijsbol(v, [x, 1.0 + 0.064 * m, z], STRAAL * m * 0.97, K.TUB + 3, 2);
  bolletje(v, [x, 1.0 + 0.1 * m, z], 0.06, K.KERS, 12);
}
/** lichtgevende buizen in de vorm van een ijsje, op de rechtermuur */
function neon(v) {
  const z = H - 0.05,
    x = 2.75,
    y = 1.75,
    lijn = (punten, k) => {
      for (let i = 0; i + 1 < punten.length; i++) {
        staaf(v, [...punten[i], z], [...punten[i + 1], z], 0.011, k);
      }
    },
    boog = (cx, cy, r, van, tot, n = 18) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const h = van + ((tot - van) * i) / n;
        return [x + cx + r * Math.cos(h), y + cy + r * Math.sin(h)];
      });
  lijn(
    [
      [x - 0.22, y],
      [x, y - 0.55],
      [x + 0.22, y],
      [x - 0.22, y],
    ],
    K.NEON + 0,
  );
  lijn(
    [
      [x - 0.11, y - 0.28],
      [x + 0.11, y - 0.02],
    ],
    K.NEON,
  );
  lijn(
    [
      [x + 0.11, y - 0.28],
      [x - 0.11, y - 0.02],
    ],
    K.NEON,
  );
  lijn(boog(0, 0.02, 0.24, 0, Math.PI), K.VUUR);
  lijn(boog(0, 0.25, 0.17, -0.35, Math.PI + 0.35), K.GLOED);
}

// ---- wat je maakt; 0 = het midden van de rand ----
function hoornvorm(v, [x, y, z], m = 1) {
  draai(
    v,
    [x, y, z],
    [
      [0, -0.125],
      [0.003, -0.125],
      [0.027, -0.018],
      [0.031, -0.014],
      [0.032, 0.0],
      [0.029, 0.001],
      [0.026, -0.012],
      [0, -0.03],
    ].map((p) => p.map((q) => q * m)),
    K.WAFEL,
    36,
  );
}
export const hoorn = () => {
  const v = new Vorm();
  hoornvorm(v, [0, 0, 0]);
  return v;
};
export const bakje = () => {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0, -0.048],
      [0.037, -0.048],
      [0.052, 0],
      [0.055, 0.001],
      [0.054, 0.005],
      [0.05, 0.003],
      [0.046, -0.02],
      [0, -0.022],
    ],
    K.KARTON,
    36,
  );
  // een houten lepeltje
  v.blok([0.05, 0.03, 0.022], [0.022, 0.04, 0.006], [-0.0012, 0.0006, 0], [0, 0, 0.0055], K.HOUT);
  return v;
};
/** een geschept bolletje: rond van boven, met een rafelige kraag */
function ijsbol(v, [x, y, z], r, k, zaad = 0) {
  const n = 18,
    m = 32,
    eerste = v.K.length,
    straal = (t, h) => {
      const kraag = Math.exp(-(((t + 0.62) / 0.13) ** 2)),
        ruis =
          Math.sin(h * 5 + zaad * 2.1 + t * 3) * 0.5 +
          Math.sin(h * 11 - t * 7 + zaad) * 0.3 +
          Math.sin(t * 23 + h * 3) * 0.2;
      return r * (1 + 0.018 * ruis + kraag * (0.16 + 0.09 * ruis));
    };
  for (let i = 0; i <= n; i++)
    for (let q = 0; q <= m; q++) {
      const t = -1 + (2 * i) / n, // -1..1 van onder naar boven
        hoek = (t * Math.PI) / 2,
        h = (q / m) * 2 * Math.PI,
        s = straal(t, h % (2 * Math.PI)),
        c = Math.cos(hoek);
      v.punt(
        [x + s * c * Math.cos(h), y + s * Math.sin(hoek), z + s * c * Math.sin(h)],
        [c * Math.cos(h), Math.sin(hoek), c * Math.sin(h)],
        k,
      );
    }
  net(v, eerste, n, m);
}
export const ijsje = (i) => {
  const v = new Vorm();
  ijsbol(v, [0, 0, 0], STRAAL, K.IJS + i, i);
  return v;
};
/** straal en hoogte van de softijstoren op s = 0..1 */
export const softmaat = (s) => [0.03 * (1 - s) ** 0.8 + 0.001, TOREN * s];
/** softijs: een dikke streng die in vier rondjes naar boven draait */
export function softijs() {
  const v = new Vorm(),
    n = 150,
    m = 12,
    R = 4.2,
    eerste = v.K.length;
  for (let i = 0; i <= n; i++) {
    const s = i / n,
      h = s * R * 2 * Math.PI,
      [rt, y] = softmaat(s),
      dik = 0.0155 * (1 - s) ** 0.55 + 0.0006,
      mid = Math.max(0, rt - dik * 0.55);
    for (let q = 0; q <= m; q++) {
      const a = (q / m) * 2 * Math.PI,
        [c, d] = [Math.cos(a), Math.sin(a)],
        u = mid + dik * c;
      v.punt([u * Math.cos(h), y + dik * 0.9 * d, u * Math.sin(h)], [c * Math.cos(h), d, c * Math.sin(h)], K.SOFT);
    }
  }
  net(v, eerste, n, m);
  // kern, zodat je er niet doorheen kijkt
  draai(
    v,
    [0, 0, 0],
    Array.from({ length: 8 }, (_, i) => [softmaat(i / 8)[0] * 0.6, softmaat(i / 8)[1]]),
    K.SOFT,
    16,
  );
  return v;
}
/** spikkels op een bolletje, of op de toren */
export function spikkels(soft) {
  const v = new Vorm();
  for (let i = 0; i < (soft ? 110 : 60); i++) {
    const h = i * 2.39996,
      s = (i + 0.5) / (soft ? 110 : 60);
    if (soft) {
      const [r, y] = softmaat(s * 0.9);
      korrel(
        v,
        [(r + 0.002) * Math.cos(h), y + 0.002, (r + 0.002) * Math.sin(h)],
        h + 1.57 + toeval(i, 1),
        i,
        0.9,
        1.4 * (toeval(i, 2) - 0.5),
      );
    } else {
      const y = 1 - s * 0.85,
        r = Math.sqrt(1 - y * y),
        q = STRAAL * 1.01;
      korrel(v, [q * r * Math.cos(h), q * y, q * r * Math.sin(h)], h + 1.57 + (toeval(i, 1) - 0.5), i, 0.9);
    }
  }
  return v;
}
/** een toef slagroom met een kers */
export function toef() {
  const v = new Vorm(),
    n = 72,
    m = 20,
    eerste = v.K.length;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    for (let q = 0; q <= m; q++) {
      const h = (q / m) * 2 * Math.PI,
        rib = 1 + 0.16 * Math.cos(8 * (h + s * 3.5)),
        r = (0.024 * (1 - s) ** 0.75 + 0.0005) * (1 + 0.14 * Math.sin(s * 15)) * rib;
      v.punt([r * Math.cos(h), s * 0.034, r * Math.sin(h)], [Math.cos(h) * 0.85, 0.5, Math.sin(h) * 0.85], K.ROOM);
    }
  }
  net(v, eerste, n, m);
  bolletje(v, [0, 0.036, 0], 0.0085, K.KERS, 10);
  staaf(v, [0, 0.043, 0], [0.006, 0.062, 0.003], 0.0006, K.DONKER);
  return v;
}
/** de schep; 0 = het midden van het kommetje, de steel wijst naar achter (-x) */
export function schep() {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    Array.from({ length: 9 }, (_, i) => {
      const h = (i / 8) * (Math.PI / 2);
      return [0.035 * Math.cos(h), 0.035 * Math.sin(h)];
    }),
    K.STAAL,
    24,
  );
  staaf(v, [-0.033, 0.006, 0], [-0.09, 0.03, 0], 0.006, K.STAAL);
  staaf(v, [-0.09, 0.03, 0], [-0.19, 0.055, 0], 0.011, K.ROZE);
  return v;
}
export function druppel() {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0, 0],
      [0.004, 0.002],
      [0.005, 0.006],
      [0.003, 0.011],
      [0, 0.018],
    ],
    K.DRUP,
    12,
  );
  return v;
}
/** de streng uit de machine, een meter lang */
export function streng() {
  const v = new Vorm();
  v.rol([0, 0.5, 0], 1, 0.011, 0.5, K.SOFT, 14);
  return v;
}
/** het ronde glas van de vitrine */
export function ruit() {
  const v = new Vorm(),
    [a, , c, d] = MEUBELS.vitrine,
    P = Array.from({ length: 9 }, (_, i) => {
      const h = (i / 8) * (Math.PI / 2);
      return [a + 0.33 - 0.31 * Math.cos(h), 0.86 + 0.44 * Math.sin(h)];
    });
  for (let i = 0; i + 1 < P.length; i++) {
    const [p, q] = [P[i], P[i + 1]],
      [dx, dy] = [q[0] - p[0], q[1] - p[1]],
      l = Math.hypot(dx, dy);
    v.vlak(
      [
        [...p, c],
        [...p, d],
        [...q, d],
        [...q, c],
      ],
      [-dy / l, dx / l, 0],
      K.RAAM,
    );
  }
  return v;
}
