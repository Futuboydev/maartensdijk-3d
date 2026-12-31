// De hal van de wagenbouw als vormen: stalen spanten, kraanbaan, werkbank, verfkast en de bokken voor de opbouwen. Alles is
// bedacht, zonder naam en zonder merken. Maten: x = naar binnen vanaf de deur, y = omhoog, z = naar rechts.
import { Vorm } from './vorm.js';
import { bol, draai } from './koffiekamer.js';
import { staaf } from './schuurvorm.js';
import { BOK, MAAT, PLEK, SPUL, WAGEN } from './wagenbouw.js';

/** soorten met een eigen tekening in de shader */
export const K = { VLOER: 0, WAND: 1, DAK: 2, LAMP: 3, BUITEN: 4, HOUT: 5, BORD: 6, STREEP: 7, RUIT: 8, LICHT: 9 };
/** en gewone kleuren: [kleur, glans, hoe scherp de glans is] */
export const KLEUR = {
  spant: [[0.2, 0.225, 0.25], 0.1, 30],
  kraan: [[0.66, 0.36, 0.01], 0.14, 40],
  staal: [[0.4, 0.41, 0.42], 0.4, 60],
  donker: [[0.03, 0.033, 0.037], 0.1, 30],
  rubber: [[0.016, 0.016, 0.017], 0.02, 10],
  wit: [[0.66, 0.66, 0.63], 0.08, 30],
  rood: [[0.42, 0.02, 0.014], 0.16, 40],
  blauw: [[0.02, 0.09, 0.32], 0.16, 40],
  groen: [[0.02, 0.17, 0.06], 0.16, 40],
  geel: [[0.66, 0.36, 0.01], 0.16, 40],
  oranje: [[0.6, 0.15, 0.01], 0.16, 40],
  grijs: [[0.24, 0.25, 0.26], 0.08, 30],
  karton: [[0.36, 0.23, 0.12], 0, 10],
  beeld: [[0.05, 0.16, 0.3], 0.3, 60],
  blad: [[0.05, 0.16, 0.03], 0.05, 20],
};
Object.keys(KLEUR).forEach((k, i) => (K[k] = 20 + i));

const { diep: D, links: A, rechts: B, hoog: H, deur, deurhoog: DH } = MAAT;
/** lampen onder het dak: [naar binnen, naar rechts] */
export const LAMPEN = [3.4, 11.8].flatMap((l) => [-7.6, -2.4, 4, 10.4].map((r) => [l, r]));
/** ramen boven in de voorgevel: van en tot naar rechts, onder en boven */
export const RAAM = { r: [-9.6, -6.4, 4.2, 7.4, 10.6].map((r) => [r, r + 2.6]), y: [2.7, 3.9] };
export const BORD = { z: A + 0.06, x0: 1.2, x1: 3.6, y0: 1.35, y1: 2.75 };
const GANG = 6.02; // hoogte van de kraanbaan

function schil(v) {
  const vloer = (y, s, k) =>
      v.vlak(
        [
          [0, y, A],
          [D, y, A],
          [D, y, B],
          [0, y, B],
        ],
        [0, s, 0],
        k,
      ),
    lang = (x, m, a, b, y0, y1, k = K.WAND) =>
      v.vlak(
        [
          [x, y0, a],
          [x, y0, b],
          [x, y1, b],
          [x, y1, a],
        ],
        [m, 0, 0],
        k,
      ),
    kort = (z, m) =>
      v.vlak(
        [
          [0, 0, z],
          [D, 0, z],
          [D, H, z],
          [0, H, z],
        ],
        [0, 0, m],
        K.WAND,
      );
  vloer(0, 1, K.VLOER);
  vloer(H, -1, K.DAK);
  lang(D, -1, A, B, 0, H);
  kort(A, 1);
  kort(B, -1);
  // de voorgevel met de open deur en ramen
  let p = A;
  for (const [a, b, y0, y1] of [...RAAM.r.map((q) => [...q, ...RAAM.y]), [-deur, deur, 0, DH]].sort(
    (q, w) => q[0] - w[0],
  )) {
    lang(0, 1, p, a, 0, H);
    if (y0) lang(0, 1, a, b, 0, y0);
    lang(0, 1, a, b, y1, H);
    p = b;
  }
  lang(0, 1, p, B, 0, H);
  for (const [a, b] of RAAM.r) {
    lang(-0.08, 1, a, b, ...RAAM.y, K.RUIT);
    for (const z of [a, (a + b) / 2, b]) v.doos(-0.1, 0.03, ...RAAM.y, z - 0.035, z + 0.035, K.donker);
    for (const y of RAAM.y) v.doos(-0.1, 0.03, y - 0.035, y + 0.035, a - 0.03, b + 0.03, K.donker);
  }
  // buiten: een vlak waar de shader het terrein op tekent
  lang(-0.35, 1, -deur - 0.4, deur + 0.4, -0.3, DH + 0.4, K.BUITEN);
  for (const s of [-1, 1]) {
    v.doos(-0.35, 0.14, 0, DH + 0.1, s * (deur + 0.09) - 0.09, s * (deur + 0.09) + 0.09, K.staal);
    // gele aanrijpalen
    v.rol([0.6, 0.55, s * (deur + 0.32)], 1, 0.075, 0.55, K.STREEP, 14);
  }
  v.vlak(
    [
      [-0.35, 0, -deur],
      [0, 0, -deur],
      [0, 0, deur],
      [-0.35, 0, deur],
    ],
    [0, 1, 0],
    K.VLOER,
  );
  // de opgerolde deur met zijn motor
  v.rol([0.34, DH + 0.38, 0], 2, 0.27, deur + 0.1, K.grijs, 20);
  for (const s of [-1, 1])
    v.doos(0.05, 0.64, DH + 0.08, DH + 0.68, s * (deur + 0.14) - 0.03, s * (deur + 0.14) + 0.03, K.spant);
  v.doos(0.2, 0.5, DH + 0.2, DH + 0.5, deur + 0.2, deur + 0.62, K.oranje);
  // spanten met kraanbaan
  for (const r of [-11.2, -6, 0, 5.2, 9.8, 14.3].filter((q) => Math.abs(q) > 3))
    for (const [x, s] of [
      [0.16, 1],
      [D - 0.16, -1],
    ]) {
      v.doos(x - 0.13, x + 0.13, 0, H, r - 0.008, r + 0.008, K.spant);
      for (const q of [-0.13, 0.13]) v.doos(x + q - 0.01, x + q + 0.01, 0, H, r - 0.09, r + 0.09, K.spant);
      v.doos(Math.min(x, x + s * 0.5), Math.max(x, x + s * 0.5), GANG - 0.3, GANG - 0.08, r - 0.06, r + 0.06, K.spant);
    }
  for (const r of [-11.2, -6, 0, 5.2, 9.8, 14.3]) {
    v.doos(0, D, H - 0.36, H - 0.06, r - 0.01, r + 0.01, K.spant);
    for (const y of [H - 0.38, H - 0.05]) v.doos(0, D, y, y + 0.02, r - 0.09, r + 0.09, K.spant);
  }
  for (const x of [0.52, D - 0.52]) {
    v.doos(x - 0.09, x + 0.09, GANG - 0.08, GANG + 0.12, A + 0.1, B - 0.1, K.kraan);
    v.doos(x - 0.025, x + 0.025, GANG + 0.12, GANG + 0.17, A + 0.1, B - 0.1, K.staal);
  }
  // gordingen en leidingen
  for (let x = 1; x < D; x += 1.8) v.doos(x - 0.03, x + 0.03, H - 0.05, H, A, B, K.staal);
  v.rol([D - 0.1, 5.2, (A + B) / 2], 2, 0.03, (B - A) / 2, K.blauw, 8);
  v.rol([D - 0.1, 5.05, (A + B) / 2], 2, 0.02, (B - A) / 2, K.staal, 8);
  // verlichting
  for (const [l, r] of LAMPEN) {
    v.doos(l - 0.72, l + 0.72, 5.98, 6.08, r - 0.13, r + 0.13, K.donker);
    for (const s of [-0.6, 0.6]) v.rol([l + s, 6.55, r], 1, 0.008, 0.5, K.staal, 6);
    v.vlak(
      [
        [l - 0.69, 5.978, r - 0.11],
        [l + 0.69, 5.978, r - 0.11],
        [l + 0.69, 5.978, r + 0.11],
        [l - 0.69, 5.978, r + 0.11],
      ],
      [0, -1, 0],
      K.LAMP,
    );
  }
}

/** verfblik met een gekleurde rand */
function blik(v, x, y, z, k, r = 0.085, h = 0.19) {
  v.rol([x, y + h / 2, z], 1, r, h / 2, K.staal, 16);
  v.rol([x, y + h * 0.52, z], 1, r + 0.002, h * 0.3, k, 16);
  v.rol([x, y + h, z], 1, r * 0.9, 0.006, k, 16);
}
const band = (v, x, y, z, r = 0.46, h = 0.26) =>
  draai(
    v,
    [x, y, z],
    [
      [r * 0.55, 0.02],
      [r * 0.62, 0],
      [r * 0.92, 0],
      [r, h * 0.16],
      [r, h * 0.84],
      [r * 0.92, h],
      [r * 0.62, h],
      [r * 0.55, h - 0.02],
      [r * 0.5, h * 0.5],
      [r * 0.55, 0.02],
    ],
    K.rubber,
    22,
  );

function spullen(v) {
  // --- bureau met scherm, klembord en kruk ---
  const [a, b, c, d] = SPUL.bureau;
  v.doos(a, b, 0.72, 0.76, c, d, K.HOUT);
  for (const x of [a + 0.05, b - 0.45]) v.doos(x, x + 0.4, 0, 0.72, c + 0.05, d - 0.15, K.grijs);
  v.doos(a + 0.5, a + 1, 0.98, 1.3, c + 0.2, c + 0.23, K.donker);
  v.doos(a + 0.52, a + 0.98, 1, 1.28, c + 0.23, c + 0.235, K.beeld);
  v.doos(a + 0.72, a + 0.78, 0.76, 1, c + 0.16, c + 0.2, K.donker);
  v.doos(a + 0.55, a + 0.95, 0.76, 0.78, c + 0.5, c + 0.65, K.donker);
  v.doos(b - 0.42, b - 0.2, 0.76, 0.775, c + 0.45, c + 0.76, K.karton);
  v.doos(b - 0.4, b - 0.22, 0.776, 0.779, c + 0.48, c + 0.73, K.wit);
  v.rol([a + 0.25, 0.81, c + 0.5], 1, 0.042, 0.05, K.rood, 14);
  v.rol([2.2, 0.5, -5], 1, 0.19, 0.035, K.donker, 18);
  v.rol([2.2, 0.25, -5], 1, 0.03, 0.24, K.staal, 10);
  for (let i = 0; i < 5; i++)
    staaf(
      v,
      [2.2, 0.04, -5],
      [2.2 + 0.26 * Math.cos(i * 1.257), 0.03, -5 + 0.26 * Math.sin(i * 1.257)],
      0.018,
      K.donker,
    );
  // het bord met de opdracht
  v.doos(BORD.x0 - 0.05, BORD.x1 + 0.05, BORD.y0 - 0.05, BORD.y1 + 0.05, A, BORD.z - 0.01, K.staal);
  v.vlak(
    [
      [BORD.x0, BORD.y0, BORD.z],
      [BORD.x1, BORD.y0, BORD.z],
      [BORD.x1, BORD.y1, BORD.z],
      [BORD.x0, BORD.y1, BORD.z],
    ],
    [0, 0, 1],
    K.BORD,
  );
  // --- werkbank langs de linkerwand, met gereedschapsbord ---
  const [e, f, , g] = SPUL.bank;
  v.doos(e, f, 0.86, 0.93, A, g, K.HOUT);
  v.doos(e, f, 0.14, 0.18, A + 0.05, g - 0.05, K.staal);
  for (let x = e + 0.06; x < f; x += 1.47) {
    v.doos(x - 0.04, x + 0.04, 0, 0.86, g - 0.12, g - 0.04, K.blauw);
    v.doos(x - 0.04, x + 0.04, 0, 0.86, A + 0.04, A + 0.12, K.blauw);
  }
  for (let i = 0; i < 4; i++) {
    v.doos(e + 0.2, e + 1.2, 0.2 + i * 0.16, 0.34 + i * 0.16, A + 0.15, g - 0.05, K.rood);
    v.doos(e + 0.5, e + 0.9, 0.29 + i * 0.16, 0.31 + i * 0.16, g - 0.05, g - 0.02, K.staal);
  }
  v.doos(e, f, 1.15, 2.35, A, A + 0.025, K.grijs);
  for (let i = 0; i < 11; i++) {
    // steeksleutels van klein naar groot, en schroevendraaiers
    const x = e + 0.3 + i * 0.2,
      l = 0.16 + i * 0.022;
    v.doos(x - 0.012, x + 0.012, 2.15 - l, 2.15, A + 0.03, A + 0.045, K.staal);
    v.rol([x, 2.15, A + 0.04], 2, 0.026 + i * 0.001, 0.008, K.staal, 8);
    v.rol([x, 2.15 - l, A + 0.04], 2, 0.022 + i * 0.001, 0.008, K.staal, 8);
    v.rol([x, 1.52, A + 0.06], 1, 0.017, 0.055, [K.rood, K.geel, K.blauw][i % 3], 8);
    v.rol([x, 1.38, A + 0.06], 1, 0.005, 0.09, K.staal, 6);
  }
  for (let i = 0; i < 3; i++) {
    const x = e + 2.9 + i * 0.42;
    v.rol([x, 1.72, A + 0.05], 1, 0.016, 0.2, K.HOUT, 8);
    v.doos(x - 0.075, x + 0.075, 1.9, 1.97, A + 0.03, A + 0.075, K.donker);
  }
  for (let i = 0; i < 4; i++) {
    // ringsleutels als cirkels: slijpschijven aan een haak
    v.rol([e + 4.4 + i * 0.3, 1.95, A + 0.04], 2, 0.115, 0.004, i % 2 ? K.donker : K.karton, 22);
    v.rol([e + 4.4 + i * 0.3, 1.95, A + 0.045], 2, 0.022, 0.006, K.staal, 10);
  }
  // bankschroef, boormachine, bakjes met bouten
  const bx = f - 0.8;
  v.doos(bx - 0.09, bx + 0.09, 0.93, 1.02, g - 0.35, g - 0.05, K.blauw);
  v.doos(bx - 0.08, bx + 0.08, 1.02, 1.12, g - 0.16, g - 0.1, K.blauw);
  v.doos(bx - 0.08, bx + 0.08, 1.02, 1.12, g - 0.3, g - 0.22, K.blauw);
  v.rol([bx, 1.0, g + 0.02], 2, 0.014, 0.12, K.staal, 8);
  v.rol([bx, 1.0, g + 0.12], 0, 0.009, 0.11, K.staal, 8);
  v.doos(e + 3.4, e + 3.62, 1, 1.09, g - 0.4, g - 0.33, K.geel);
  v.doos(e + 3.56, e + 3.62, 0.93, 1.02, g - 0.4, g - 0.33, K.donker);
  v.rol([e + 3.32, 1.045, g - 0.365], 0, 0.02, 0.08, K.staal, 10);
  for (let i = 0; i < 6; i++) {
    const x = e + 1.6 + i * 0.24;
    v.doos(x - 0.1, x + 0.1, 0.93, 1.03, A + 0.1, A + 0.32, [K.rood, K.geel, K.blauw][i % 3]);
    v.doos(x - 0.085, x + 0.085, 1.0, 1.045, A + 0.12, A + 0.3, K.staal);
  }
  // --- hogedrukreiniger met haspel ---
  const [h, i1, j, m] = SPUL.haspel,
    hz = (j + m) / 2;
  v.rol([i1 - 0.22, 1.75, hz], 0, 0.34, 0.14, K.rubber, 26);
  for (const x of [i1 - 0.38, i1 - 0.07]) v.rol([x, 1.75, hz], 0, 0.42, 0.012, K.rood, 26);
  v.doos(i1 - 0.06, i1, 1.4, 2.1, hz - 0.2, hz + 0.2, K.donker);
  v.doos(h, i1 - 0.05, 0.12, 0.72, j + 0.1, m - 0.1, K.geel);
  v.doos(h + 0.05, i1 - 0.08, 0.72, 0.78, j + 0.14, m - 0.14, K.donker);
  for (const s of [j + 0.2, m - 0.2]) v.rol([h + 0.12, 0.13, s], 2, 0.13, 0.04, K.rubber, 16);
  v.rol([h - 0.005, 0.5, hz], 0, 0.07, 0.01, K.wit, 16);
  // --- verfkast ---
  const [p, , q, s] = SPUL.verfkast,
    kl = [K.rood, K.blauw, K.groen, K.geel, K.oranje, K.wit];
  for (const z of [q, (q + s) / 2, s]) v.doos(p, D, 0, 2.3, z - 0.02, z + 0.02, K.grijs);
  for (const y of [0.12, 0.7, 1.28, 1.86, 2.3]) {
    v.doos(p, D, y - 0.02, y, q, s, K.grijs);
    if (y < 2)
      for (let z = q + 0.16, n = 0; z < s - 0.1; z += 0.215, n++) {
        if ((n * 7 + y * 10) % 5 < 0.6 || Math.abs(z - (q + s) / 2) < 0.1) continue;
        const klr = kl[Math.floor(n / 2 + y * 3) % 6];
        blik(v, p + 0.16, y, z, klr);
        if ((n + Math.round(y * 5)) % 3) blik(v, p + 0.16, y + 0.2, z, klr);
        blik(v, p + 0.42, y, z, klr);
      }
  }
  // --- banden, compressor, gasflessen, brandblusser ---
  for (const [x, z, n] of [
    [13.1, -10.95, 5],
    [14.05, -10.9, 3],
  ])
    for (let k = 0; k < n; k++) band(v, x + 0.03 * Math.sin(k * 5), k * 0.265, z + 0.03 * Math.cos(k * 3));
  const [t, , u, w] = SPUL.ketel;
  v.rol([t + 0.5, 0.62, (u + w) / 2], 2, 0.33, 0.7, K.blauw, 24);
  for (const z of [u + 0.4, w - 0.4]) v.doos(t + 0.25, t + 0.75, 0, 0.32, z - 0.03, z + 0.03, K.donker);
  v.doos(t + 0.25, t + 0.75, 0.95, 1.25, u + 0.35, w - 0.7, K.donker);
  v.rol([t + 0.5, 1.12, w - 0.55], 2, 0.16, 0.12, K.staal, 18);
  for (const [z, k] of [
    [-0.25, K.blauw],
    [-0.62, K.rood],
  ]) {
    v.rol([15.95, 0.7, z], 1, 0.13, 0.7, k, 18);
    bol(v, [15.95, 1.4, z], [0.13, 0.12, 0.13], k, 12);
    v.rol([15.95, 1.55, z], 1, 0.035, 0.05, K.staal, 10);
  }
  v.rol([0.28, 1.1, 3.1], 1, 0.08, 0.24, K.rood, 16);
  bol(v, [0.28, 1.34, 3.1], [0.08, 0.07, 0.08], K.rood, 10);
  v.rol([0.28, 1.44, 3.1], 1, 0.025, 0.04, K.donker, 8);
  // laskar en een plant, want iemand geeft die water
  v.doos(12.1, 12.7, 0.2, 0.85, -9.6, -9.0, K.groen);
  v.rol([12.4, 0.12, -9.3], 2, 0.12, 0.34, K.rubber, 16);
  v.rol([0.55, 0.2, -7.6], 1, 0.17, 0.2, K.karton, 16);
  for (let k = 0; k < 9; k++) {
    const o = k * 0.7;
    staaf(
      v,
      [0.55, 0.4, -7.6],
      [0.55 + 0.3 * Math.cos(o), 0.85 + 0.12 * (k % 3), -7.6 + 0.3 * Math.sin(o)],
      0.022,
      K.blad,
    );
  }
  // --- bokken voor de losse opbouwen, met gele vakken op de vloer ---
  for (const r of Object.values(BOK))
    for (const x of [WAGEN.l - 0.62, WAGEN.l + 3.26]) {
      v.doos(x - 0.06, x + 0.06, 0.83, 0.945, r - 0.95, r + 0.95, K.geel);
      for (const z of [r - 0.75, r + 0.75])
        for (const o of [-0.24, 0.24]) staaf(v, [x, 0.84, z], [x + o, 0, z + 0.08 * Math.sign(z - r)], 0.028, K.geel);
    }
  // rooster in de vloer voor het waswater
  for (let x = WAGEN.l - 3.2; x < WAGEN.l + 4; x += 0.09) v.doos(x, x + 0.045, 0, 0.012, -2.02, -1.72, K.staal);
}

export function hal() {
  const v = new Vorm();
  schil(v);
  spullen(v);
  return v.klaar();
}
/** de brug van de kraan, over de hele diepte; z = 0 is het midden */
export function brug() {
  const v = new Vorm();
  for (const z of [-0.32, 0.32]) {
    v.doos(0.4, D - 0.4, GANG + 0.24, GANG + 0.56, z - 0.07, z + 0.07, K.kraan);
    v.doos(0.4, D - 0.4, GANG + 0.56, GANG + 0.6, z - 0.03, z + 0.03, K.staal);
  }
  for (const x of [0.52, D - 0.52]) {
    v.doos(x - 0.12, x + 0.12, GANG + 0.18, GANG + 0.4, -0.7, 0.7, K.kraan);
    for (const z of [-0.55, 0.55]) v.rol([x, GANG + 0.22, z], 0, 0.1, 0.05, K.staal, 16);
  }
  const m = WAGEN.l + 1.32;
  v.doos(m - 0.5, m + 0.5, GANG + 0.6, GANG + 0.68, -0.5, 0.5, K.donker);
  v.rol([m, GANG + 0.82, 0], 0, 0.16, 0.34, K.staal, 18);
  v.doos(m + 0.36, m + 0.7, GANG + 0.68, GANG + 0.96, -0.16, 0.16, K.oranje);
  return v.klaar();
}
/** het hijsraam met kettingen; y = 0 is de grond als de opbouw op zijn plek ligt */
export function raam() {
  const v = new Vorm(),
    m = WAGEN.l + 1.32,
    y = 3.72;
  for (const z of [-1.32, 1.32]) v.doos(m - 1.9, m + 1.9, y - 0.06, y + 0.06, z - 0.05, z + 0.05, K.kraan);
  for (const x of [m - 1.85, m, m + 1.85]) v.doos(x - 0.05, x + 0.05, y - 0.05, y + 0.05, -1.32, 1.32, K.kraan);
  for (const x of [m - 1.8, m + 1.8])
    for (const z of [-1.32, 1.32]) {
      v.rol([x, (y + 1.1) / 2, z], 1, 0.013, (y - 1.1) / 2, K.staal, 6);
      v.doos(x - 0.07, x + 0.07, 1.0, 1.1, z - 0.11 * Math.sign(z) - 0.03, z + 0.03, K.rood);
      staaf(v, [x, y, z], [m, y + 0.62, 0], 0.012, K.staal);
    }
  v.rol([m, y + 0.68, 0], 0, 0.07, 0.03, K.staal, 14);
  return v.klaar();
}
/** staalkabel van een meter, naar boven */
export function kabel() {
  const v = new Vorm();
  for (const z of [-0.05, 0.05]) v.rol([0, 0.5, z], 1, 0.011, 0.5, K.staal, 6);
  return v.klaar();
}
/** wat je vasthoudt: x = naar rechts, y omhoog, z naar je toe */
export function lans() {
  const v = new Vorm();
  staaf(v, [0, 0, 0.1], [0, 0, -0.75], 0.011, K.staal);
  v.rol([0, 0, -0.78], 2, 0.018, 0.04, K.donker, 12);
  staaf(v, [0, 0, 0.32], [0, 0, 0.08], 0.024, K.donker);
  staaf(v, [0, -0.01, 0.24], [0, -0.16, 0.3], 0.02, K.donker);
  staaf(v, [0, -0.16, 0.3], [0.05, -0.6, 0.55], 0.014, K.rubber);
  return v.klaar();
}
export function pistool() {
  const v = new Vorm();
  staaf(v, [0, 0, 0.12], [0, 0, -0.1], 0.022, K.staal);
  v.rol([0, 0, -0.13], 2, 0.02, 0.035, K.donker, 12);
  staaf(v, [0, 0, 0.08], [0, -0.14, 0.12], 0.018, K.staal);
  v.rol([0, 0.09, -0.01], 1, 0.052, 0.055, K.staal, 18);
  v.rol([0, 0.15, -0.01], 1, 0.054, 0.008, K.donker, 18);
  staaf(v, [0, -0.14, 0.12], [0.04, -0.6, 0.4], 0.009, K.rubber);
  return v.klaar();
}
export const PUNT = { water: [0, 0, -0.82], verf: [0, 0, -0.16] };
/** een pijl die boven de volgende plek hangt */
export function pijl() {
  const v = new Vorm();
  draai(
    v,
    [0, 0, 0],
    [
      [0, 0],
      [0.13, 0.2],
      [0.05, 0.2],
      [0.05, 0.42],
      [0, 0.42],
    ],
    K.LICHT,
    14,
  );
  return v.klaar();
}
