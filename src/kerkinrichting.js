// Inrichting van de Dorpskerk in maten van de kerk. Indeling naar het fotoalbum van de HHG.
// De speeltafel en de vorm van de trap achter de kansel zijn een invulling voor het spel.
import { BANKEN, MAAT, ORGEL, PREEK, HEK, VONT } from './kerk.js';
import { zwart } from './orgel.js';
import { staaf } from './schuurvorm.js';

// soorten materiaal, zie de shader
export const PLEISTER = 0,
  GEWELF = 1,
  VLOER = 2,
  EIKEN = 3,
  GLAS = 4,
  STEEN = 5,
  KAST = 6,
  PIJP = 7,
  KOPER = 8,
  LICHTJE = 9,
  WIT = 10,
  ZWART = 11,
  DEURHOUT = 12,
  BLAUW = 13,
  GROEN = 14,
  GLASWATER = 15,
  BALK = 16;

// De kroonluchters hangen in twee rijen. Dezelfde punten leveren het warme licht.
export const lampen = [8.6, 12.2, 15.6].flatMap((x) => [-2.65, 2.65].map((z) => [x, 3.38, z]));

/** De achtergalerij kijkt over het schip uit. Aan de overkant staat het orgel boven de kansel. */
function galerijen(v) {
  const b = MAAT.schip[2],
    x = 7.55;
  v.doos(MAAT.schip[0], x, 2.85, 3.06, -b, b, PLEISTER);
  v.doos(x - 0.11, x, 2.88, 3.76, -b, b, PLEISTER);
  for (const y of [2.91, 3.69]) v.doos(x, x + 0.035, y, y + 0.06, -b, b, STEEN);
  for (let i = -4; i <= 4; i++) {
    const z = i * 1.02;
    v.doos(x, x + 0.04, 2.92, 3.72, z - 0.03, z + 0.03, STEEN);
    v.rol([x - 0.06, 3.91, z], 1, 0.016, 0.18, ZWART, 6);
  }
  v.doos(x - 0.15, x + 0.05, 3.76, 3.81, -b, b, EIKEN);
  v.rol([x - 0.06, 4.09, 0], 2, 0.025, b, ZWART, 8);
  const { voor, vloer } = ORGEL,
    w = MAAT.koorboog;
  v.doos(voor, voor + 0.56, vloer - 0.18, vloer, -w, w, PLEISTER);
  v.doos(voor + 0.56, MAAT.koor[1], vloer - 0.18, vloer, -MAAT.koor[2], MAAT.koor[2], PLEISTER);
  // De balustrade stopt aan weerskanten van de orgelkas. Alleen de voet loopt door.
  v.doos(voor - 0.1, voor, vloer - 0.18, vloer + 0.25, -w, w, BLAUW);
  for (const y of [vloer - 0.17, vloer]) v.doos(voor - 0.18, voor, y, y + 0.075, -w, w, BLAUW);
  for (const s of [-1, 1]) {
    const z = s * 2.34;
    v.doos(voor - 0.1, voor, vloer + 0.25, vloer + 0.83, s * 2.06, s * w, BLAUW);
    v.doos(voor - 0.18, voor, vloer + 0.8, vloer + 0.875, s * 2.06, s * w, BLAUW);
    for (const y of [vloer + 0.17, vloer + 0.68])
      v.doos(voor - 0.127, voor - 0.1, y, y + 0.023, z - 0.31, z + 0.31, KOPER);
    for (const a of [-0.31, 0.31])
      v.doos(voor - 0.127, voor - 0.1, vloer + 0.17, vloer + 0.69, z + a - 0.009, z + a + 0.009, KOPER);
  }
}

/** Lichte muren, donkere lambrisering, hoge ruiten met smalle ijzeren roeden en groene gordijnen. */
function wandwerk(v, s) {
  const b = MAAT.schip[2],
    z = s * b;
  const plank = (a, b, onder, boven, d, k) => v.doos(a, b, onder, boven, z - s * d, z, k);
  plank(4.4, 13.2, 0, 1.02, 0.055, EIKEN);
  plank(4.4, 13.2, 1.02, 1.09, 0.09, KAST);
  for (let x = 4.55; x < 13.2; x += 0.49) plank(x, x + 0.046, 0, 1.02, 0.07, KAST);
  for (const x of [6.3, 9, 11.7]) {
    for (const kant of [-1, 1]) {
      const m = x + kant * 0.93;
      for (let j = 0; j < 4; j++)
        plank(m + j * 0.05 - 0.11, m + j * 0.05 - 0.055, 1.61, 4.91, j % 2 ? 0.12 : 0.16, GROEN);
    }
    plank(x - 0.84, x + 0.84, 1.17, 1.56, 0.098, PLEISTER);
    for (let i = -12; i <= 12; i++) plank(x + i * 0.063 - 0.018, x + i * 0.063 + 0.018, 1.18, 1.55, 0.118, WIT);
  }
}

function kansel(v) {
  const { l, r, straal } = PREEK;
  // De vlakke kant met de lessenaar is naar het middenpad gekeerd.
  for (const [y, h, breed, k] of [
    [0, 0.12, 0.52, ZWART],
    [0.12, 0.77, 0.28, EIKEN],
    [0.77, 0.21, 0.55, EIKEN],
    [0.98, 0.13, 0.82, EIKEN],
    [1.11, 0.9, straal, KAST],
    [2.01, 0.1, 0.82, EIKEN],
    [2.11, 0.04, 0.81, GROEN],
    [3.07, 0.08, 1.08, EIKEN],
    [3.15, 0.12, 1.01, KAST],
    [3.27, 0.08, 0.95, EIKEN],
  ]) {
    // De zeshoek van Vorm.rol heeft een punt op de z-as.
    v.rol([l, y + h / 2, r], 1, breed, h / 2, k, 6);
  }
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * i) / 3,
      c = Math.cos(a),
      s = Math.sin(a);
    const lijst = (u, y, b, h) =>
      v.blok(
        [l - c * 0.67 + u * s, y, r + s * 0.67 + u * c],
        [s * b, 0, c * b],
        [0, h, 0],
        [c * 0.024, 0, -s * 0.024],
        EIKEN,
      );
    for (const kant of [-1, 1]) lijst(kant * 0.332, 1.54, 0.035, 0.42);
    for (const y of [1.18, 1.92]) lijst(0, y, 0.315, 0.025);
  }
  v.doos(l + 0.38, l + 0.5, 2.1, 3.09, -0.43, 0.43, KAST);
  for (const z of [-0.46, 0.46]) v.rol([l + 0.4, 2.6, z], 1, 0.048, 0.5, EIKEN, 8);
  for (let i = 0; i < 6; i++) {
    const x = PREEK.trap - i * 0.24;
    v.doos(x - 0.24, x, 0, (i + 1) * 0.18, -0.45, 0.45, EIKEN);
  }
  for (const z of [-0.43, 0.43]) {
    staaf(v, [PREEK.trap, 1, z], [l + 0.66, 2.08, z], 0.032, EIKEN);
    v.rol([PREEK.trap - 0.06, 0.61, z], 1, 0.041, 0.48, EIKEN, 8);
  }
  boek(v, l - 0.82, 2.19, 1);
}

/** Een opengeslagen boek op een schuine koperen lessenaar. */
function boek(v, x, y, kant) {
  v.rol([x, y - 0.12, 0], 1, 0.027, 0.14, KOPER, 8);
  v.blok([x, y, 0], [0.18, -kant * 0.063, 0], [0.005, kant * 0.013, 0], [0, 0, 0.35], KOPER);
  for (const s of [-1, 1]) {
    v.blok([x, y + 0.026, s * 0.15], [0.17, -kant * 0.06, 0], [0.004, kant * 0.011, 0], [0, 0, 0.15], ZWART);
    v.blok([x, y + 0.055, s * 0.145], [0.163, -kant * 0.058, 0], [0.008, kant * 0.024, 0], [0, s * 0.012, 0.14], WIT);
  }
}

function doophek(v) {
  const { l: x, poort, opening, half } = HEK;
  const vak = (a, b) => {
    v.doos(x - 0.07, x + 0.07, 0, 0.19, a, b, EIKEN);
    v.doos(x - 0.07, x + 0.07, 0.86, 0.96, a, b, KAST);
    v.doos(x - 0.093, x + 0.093, 0.96, 1.01, a, b, EIKEN);
    const n = Math.round(Math.abs(b - a) / 0.16);
    for (let i = 0; i < n; i++) {
      const z = a + ((i + 0.5) * (b - a)) / n;
      v.rol([x, 0.53, z], 1, 0.025, 0.34, EIKEN, 6);
      v.rol([x, 0.5, z], 1, 0.046, 0.14, KAST, 8);
      for (const y of [0.26, 0.76]) v.rol([x, y, z], 1, 0.043, 0.036, EIKEN, 8);
    }
  };
  vak(-poort + opening, poort - opening);
  boek(v, x, 1.21, -1);
  for (const s of [-1, 1]) {
    vak(s * (poort + opening), s * half);
    const z = s * poort;
    // De twee geelkoperen bogen krullen boven de doorgangen naar binnen.
    for (const kant of [-1, 1]) {
      const paal = z + kant * opening;
      v.doos(x - 0.094, x + 0.094, 0, 1.09, paal - 0.064, paal + 0.064, KAST);
      v.doos(x - 0.105, x + 0.105, 1.08, 1.14, paal - 0.094, paal + 0.094, EIKEN);
      let vorig = [x, 1.21, paal - kant * 0.07];
      const verder = (breedte, hoogte) => {
        const punt = [x, hoogte, z + kant * breedte];
        staaf(v, vorig, punt, 0.018, KOPER);
        vorig = punt;
      };
      for (let i = 1; i <= 6; i++) {
        const a = (i / 6) * Math.PI;
        verder(opening - 0.07 * Math.cos(a), 1.21 - 0.07 * Math.sin(a));
      }
      for (let i = 1; i <= 12; i++) {
        const t = i / 12;
        verder(opening - 0.04 + 0.11 * Math.cos(t * Math.PI * 1.5), 1.21 + 0.74 * t);
      }
      for (let i = 1; i <= 9; i++) {
        const a = (i / 9) * Math.PI * 0.5;
        verder((opening - 0.04) * Math.cos(a), 1.95 + 0.31 * Math.sin(a));
      }
    }
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.63;
      staaf(v, [x, 2.25, z], [x, 2.27 + 0.14 * Math.cos(a), z + 0.14 * Math.sin(a)], 0.014, KOPER);
    }
    v.rol([x, 1.23, s * 0.55], 1, 0.026, 0.22, KOPER, 8);
    v.rol([x, 1.45, s * 0.55], 1, 0.073, 0.02, KOPER, 12);
    v.rol([x, 1.57, s * 0.55], 1, 0.019, 0.11, WIT, 8);
  }
  const { l, r, straal } = VONT;
  v.rol([l, 0.43, r], 1, 0.13, 0.43, KAST, 8);
  v.rol([l, 0.055, r], 1, 0.24, 0.055, EIKEN, 8);
  v.rol([l, 0.87, r], 1, straal, 0.055, KAST, 8);
  v.rol([l, 0.93, r], 1, 0.22, 0.013, PIJP, 20);
  v.rol([l, 0.96, r], 1, 0.214, 0.024, PIJP, 20);
  v.rol([l, 0.986, r], 1, 0.191, 0.003, GLASWATER, 20);
}

/** De psalmborden hebben zes donkere regels met losse lichte cijferplaatjes. */
function psalmbord(v, z) {
  const x = MAAT.schip[1] - 0.1;
  v.doos(x, x + 0.09, 1.56, 2.95, z - 0.54, z + 0.54, KAST);
  for (const y of [1.53, 2.93]) v.doos(x - 0.055, x + 0.1, y, y + 0.064, z - 0.61, z + 0.61, EIKEN);
  // Gestileerde cijfers, geen tekst of afbeelding uit het fotoalbum.
  const strepen = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f];
  for (const [rij, getal] of [49, 86, 126, 84, 97, 23].entries()) {
    const y = 2.64 - 0.18 * rij;
    v.doos(x - 0.012, x, y - 0.075, y + 0.076, z - 0.48, z + 0.48, ZWART);
    for (const [i, cijfer] of [...String(getal)].entries()) {
      const a = z - 0.36 + 0.105 * i;
      for (let j = 0; j < 7; j++) {
        if (!(strepen[cijfer] & (1 << j))) continue;
        const h = y + 0.05 - (j / 6) * 0.1;
        if (j % 3 === 0) v.doos(x - 0.017, x - 0.012, h - 0.006, h + 0.006, a - 0.032, a + 0.032, WIT);
        else {
          const u = a + (j % 3 === 1 ? -0.03 : 0.03),
            b = y + (j < 3 ? 0.025 : -0.025);
          v.doos(x - 0.017, x - 0.012, b - 0.025, b + 0.025, u - 0.006, u + 0.006, WIT);
        }
      }
    }
  }
}

export function inrichting(v) {
  galerijen(v);
  for (const s of [-1, 1]) {
    wandwerk(v, s);
    psalmbord(v, s * 3.59);
  }
  kansel(v);
  doophek(v);
  orgel(v);
  const B = BANKEN,
    rijen = Math.round((B.tot - B.van) / B.stap) + 1;
  for (let i = 0; i < rijen; i++)
    for (const s of [-1, 1]) {
      const x = B.van + i * B.stap;
      const [a, b] = s > 0 ? [B.r0, B.r1] : [-B.r1, -B.r0];
      v.doos(x, x + 0.4, 0.43, 0.47, a, b, EIKEN);
      v.blok([x - 0.03, 0.55, (a + b) / 2], [0.02, 0, 0], [-0.05, 0.43, 0], [0, 0, (b - a) / 2], EIKEN);
      v.doos(x - 0.16, x + 0.02, 0.92, 0.95, a, b, KAST);
      v.doos(x - 0.105, x + 0.027, 0.84, 0.92, a, b, KAST);
      for (const z of [a, b]) {
        v.doos(x - 0.1, x + 0.42, 0, 0.62, z - 0.03, z + 0.03, EIKEN);
        v.doos(x - 0.12, x + 0.06, 0.62, 1.04, z - 0.03, z + 0.03, EIKEN);
      }
    }
  // koperen kronen met kaarsen
  for (const [x, y, z] of lampen) {
    v.rol([x, (y + 7.98) / 2, z], 1, 0.009, (7.98 - y) / 2, KOPER, 5);
    v.rol([x, y - 0.1, z], 1, 0.13, 0.09, KOPER, 12);
    v.rol([x, y - 0.28, z], 1, 0.07, 0.09, KOPER, 10);
    v.rol([x, y + 0.2, z], 1, 0.05, 0.25, KOPER, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * Math.PI + 0.2,
        [c, s] = [Math.cos(a), Math.sin(a)];
      let vorig = [x, y - 0.12, z];
      for (let j = 1; j <= 6; j++) {
        const t = j / 6,
          d = 0.58 * Math.sin((t * Math.PI) / 2);
        const punt = [x + c * d, y - 0.12 + 0.07 * t - 0.15 * Math.sin(t * Math.PI), z + s * d];
        staaf(v, vorig, punt, 0.012, KOPER);
        vorig = punt;
      }
      v.rol([x + c * 0.58, y - 0.04, z + s * 0.58], 1, 0.05, 0.012, KOPER, 8);
      v.rol([x + c * 0.58, y + 0.05, z + s * 0.58], 1, 0.014, 0.085, WIT, 6);
      v.rol([x + c * 0.58, y + 0.16, z + s * 0.58], 1, 0.012, 0.028, LICHTJE, 6);
    }
  }
}

/** pijp met een voet, een mond en een schuine labiumrand; de voet staat op y */
function pijp(v, x, z, y, r, lang) {
  const voet = Math.min(0.34, 0.16 + r * 2.4),
    n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI,
      b = ((i + 1) / n) * 2 * Math.PI,
      p = (q, s, h) => [x + Math.cos(q) * s, h, z + Math.sin(q) * s],
      no = (q) => [Math.cos(q) * 0.97, -0.24, Math.sin(q) * 0.97],
      k = [
        v.punt(p(a, r * 0.28, y), no(a), PIJP),
        v.punt(p(b, r * 0.28, y), no(b), PIJP),
        v.punt(p(b, r, y + voet), no(b), PIJP),
        v.punt(p(a, r, y + voet), no(a), PIJP),
      ];
    v.I.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
  v.rol([x, y + voet + lang / 2, z], 1, r, lang / 2, PIJP, n);
  // de mond kijkt de kerk in
  v.doos(x - r - 0.004, x - r * 0.55, y + voet + r * 0.1, y + voet + r * 0.55, z - r * 0.62, z + r * 0.62, ZWART);
}
/** Drie uitstekende torens en twee vlakke velden in het houten front, boven de blauwgroene balustrade. */
function orgel(v) {
  const { voor, vloer, bank } = ORGEL;
  const voet = vloer + 0.26,
    achter = voor + 1.26;
  for (const s of [-1, 1]) {
    const z = s * 1.77;
    v.doos(voor, achter, vloer, voet, z - 0.31, z + 0.31, KAST);
  }
  v.doos(voor + 0.12, achter, vloer, voet, -1.47, 1.47, EIKEN);
  for (const [z, b, top, n, bol] of [
    [0, 0.455, 6.96, 5, 0.32],
    [-1.77, 0.32, 5.94, 5, 0.22],
    [1.77, 0.32, 5.94, 5, 0.22],
    [-0.95, 0.51, 5.58, 11, 0],
    [0.95, 0.51, 5.58, 11, 0],
  ]) {
    const x = voor - 0.18 - bol;
    v.doos(voor + 0.17, achter - 0.05, voet, top, z - b, z + b, ZWART);
    v.doos(achter - 0.05, achter - 0.018, voet, top, z - b, z + b, EIKEN);
    for (const s of [-1, 1]) v.doos(voor - 0.18, achter, voet, top, z + s * b - 0.038, z + s * b + 0.038, KAST);
    for (const y of [voet, top - 0.11]) {
      v.doos(x - 0.04, achter, y, y + 0.095, z - b - 0.04, z + b + 0.04, KAST);
      v.doos(x - 0.085, achter, y - 0.02, y + 0.02, z - b - 0.065, z + b + 0.065, EIKEN);
    }
    const r = (b - 0.055) / n;
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      const hoogte = (top - voet - 0.26 - Math.min(0.34, 0.16 + r * 2.4)) * (1 - (bol ? 0.12 : 0.23) * Math.abs(u));
      pijp(v, voor - 0.055 - bol * Math.sqrt(1 - u * u), z + u * (n - 1) * r, voet + 0.1, r * 0.98, hoogte);
    }
    // Opengewerkt hout boven de pijpen.
    for (const s of [-1, 1]) {
      const a = [x, top - 0.41, z + s * b],
        c = [x, top - 0.14, z + s * b * 0.17];
      staaf(v, a, c, 0.026, KAST);
      for (let i = 0; i < 4; i++) {
        const t = i / 4;
        staaf(
          v,
          [x, top - 0.41 + t * 0.27, z + s * b * (1 - 0.83 * t)],
          [x, top - 0.11, z + s * b * (0.78 - 0.81 * t)],
          0.021,
          EIKEN,
        );
      }
    }
  }

  // Eén klavier aan de achterkant, met de pedaaltoetsen onder de bank.
  const x = achter + 0.06,
    y = vloer + 0.83;
  v.doos(achter, x, vloer, y + 1.02, -0.97, 0.97, KAST);
  v.doos(x, x + 0.24, y - 0.07, y, -0.74, 0.74, EIKEN);
  const wit = [];
  for (let n = 36; n <= 91; n++) if (!zwart(n)) wit.push(n);
  for (const [i, n] of wit.entries()) {
    const z = (wit.length / 2 - i - 0.5) * 0.0235;
    v.doos(x, x + 0.2, y, y + 0.016, z - 0.011, z + 0.011, WIT);
    if (i < wit.length - 1 && zwart(n + 1)) v.doos(x, x + 0.124, y + 0.016, y + 0.035, z - 0.018, z - 0.006, ZWART);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = s * (0.51 + 0.11 * (i % 2)),
        h = y + 0.15 + 0.11 * Math.floor(i / 2);
      v.rol([x + 0.05, h, z], 0, 0.014, 0.05, EIKEN, 8);
      v.rol([x + 0.11, h, z], 0, 0.039, 0.02, WIT, 12);
    }
    v.doos(bank - 0.15, bank + 0.15, vloer, vloer + 0.55, s * 0.52 - 0.03, s * 0.52 + 0.03, EIKEN);
    v.blok([x + 0.098, y + 0.41, s * 0.134], [0.005, 0, 0], [-0.056, 0.16, 0], [0, 0, 0.129], WIT);
  }
  v.doos(x, x + 0.17, y + 0.2, y + 0.235, -0.36, 0.36, EIKEN);
  for (let i = -7; i <= 7; i++)
    v.doos(x, bank - 0.28, vloer + 0.05, vloer + 0.1, i * 0.074 - 0.022, i * 0.074 + 0.022, EIKEN);
  v.doos(bank - 0.16, bank + 0.16, vloer + 0.55, vloer + 0.61, -0.62, 0.62, EIKEN);
}
