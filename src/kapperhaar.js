// Het haar van een klant bij de kapper als vorm: een kap van lokken die van de kruin over het hoofd valt en daarna recht naar beneden
// hangt. Links, achter en rechts hebben hun eigen lengte. Maten zoals het hoofd in speler.json: vanaf de heup, y = omhoog, het
// gezicht kijkt naar -z. Alleen rekenen.

export const LOKKEN = 96, // rondom
  RIJEN = 30; // van de kruin naar de punt
const HART = [0, 0.752, 0.002], // midden van het hoofd
  MAAT = [0.0855, 0.117, 0.108],
  klem = (q, a = 0, b = 1) => Math.max(a, Math.min(b, q)),
  zacht = (q) => {
    const k = klem(q);
    return k * k * (3 - 2 * k);
  },
  toeval = (i, q = 0) => {
    const s = Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
/** hoe hoog de punten hangen bij een lengte van 0 tot 7 */
export const punt = (lang) => 0.728 - 0.034 * lang;

/** driehoeken tussen de punten van haarvorm */
export function haarindex() {
  const I = [];
  for (let i = 0; i < LOKKEN; i++)
    for (let j = 0; j + 1 < RIJEN; j++) {
      const a = i * RIJEN + j,
        b = ((i + 1) % LOKKEN) * RIJEN + j;
      I.push(a, b, b + 1, a, b + 1, a + 1);
    }
  return I;
}
/** per punt: de hoek (0 = voor, 1 = helemaal rond) en hoe ver langs de lok */
export function haarlokken() {
  const uit = new Float32Array(LOKKEN * RIJEN * 2);
  for (let i = 0; i < LOKKEN; i++)
    for (let j = 0; j < RIJEN; j++) uit.set([i / LOKKEN, j / (RIJEN - 1)], (i * RIJEN + j) * 2);
  return uit;
}
/**
 * Zet de plekken in P en de normalen in N. lang = [links, achter, rechts], bol = hoeveel het van het hoofd af staat (0 = nat, 1 = net
 * geföhnd), krul = hoe ver het golft
 */
export function haarvorm(P, N, lang, bol = 0.5, krul = 0) {
  const op = 0.007 + 0.013 * bol;
  for (let i = 0; i < LOKKEN; i++) {
    const h = (i / LOKKEN) * 2 * Math.PI, // 0 = voor, dan naar rechts
      rond = h > Math.PI ? h - 2 * Math.PI : h,
      ver = Math.abs(rond),
      achter = zacht((ver - 2.05) / 0.35),
      zij = rond > 0 ? lang[2] : lang[0],
      // boven het voorhoofd stopt het haar, met een zachte overgang naar opzij
      open = zacht((ver - 0.86) / 0.4),
      lok = Math.floor(i / 3),
      rafel = 0.007 * (toeval(lok, 1) - 0.5) + 0.004 * (toeval(i, 2) - 0.5),
      laag = punt(zij * (1 - achter) + lang[1] * achter) + rafel,
      eind = laag * open + (0.798 + 0.012 * Math.sin(rond * 2.4 + 0.5) + rafel) * (1 - open),
      s = Math.sin(h),
      c = Math.cos(h),
      dik = op * (0.8 + 0.35 * toeval(lok, 3)),
      A = MAAT[0] + dik,
      B = MAAT[1] + dik,
      C = MAAT[2] + dik,
      // straal van het hoofd in deze richting, en waar het haar los gaat hangen
      R = 1 / Math.hypot(s / A, c / C),
      los = HART[1] - 0.008,
      boog = 1.5 * 0.112, // ongeveer zo lang is het stuk over het hoofd
      hang = Math.max(0, los - eind),
      top = eind > los ? Math.acos(klem((eind - HART[1]) / B, -1, 1)) : Math.PI / 2,
      deel = hang ? boog / (boog + hang) : 1;
    for (let j = 0; j < RIJEN; j++) {
      const t = j / (RIJEN - 1),
        k = (i * RIJEN + j) * 3;
      let r, y;
      if (t <= deel) {
        const a = (t / deel) * top;
        r = R * Math.sin(a);
        y = HART[1] + B * Math.cos(a);
      } else {
        const v = ((t - deel) / (1 - deel)) * hang;
        y = los - v;
        // iets naar binnen langs de hals, en onderaan over de schouders weer naar buiten
        r = R - 0.02 * zacht(v / 0.12) * (1 - 0.5 * bol) + 0.05 * zacht((v - 0.13) / 0.12);
      }
      const golf = krul * zacht((t - 0.25) * 3) * Math.sin(y * 150 + lok * 2.1),
        uit = r + 0.006 * golf + 0.0018 * Math.sin(i * 2.4) * t;
      P[k] = HART[0] + s * uit + c * 0.004 * golf;
      P[k + 1] = y;
      P[k + 2] = HART[2] - c * uit + s * 0.004 * golf;
    }
  }
  // normalen uit de buren
  for (let i = 0; i < LOKKEN; i++)
    for (let j = 0; j < RIJEN; j++) {
      const q = (a, b) => (((a + LOKKEN) % LOKKEN) * RIJEN + klem(b, 0, RIJEN - 1)) * 3,
        [a, b, c, d] = [q(i - 1, j), q(i + 1, j), q(i, j - 1), q(i, j + 1)],
        u = [0, 1, 2].map((m) => P[b + m] - P[a + m]),
        v = [0, 1, 2].map((m) => P[d + m] - P[c + m]),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        k = q(i, j),
        l = Math.hypot(...n);
      if (l < 1e-9 || !j) {
        N[k] = N[k + 2] = 0;
        N[k + 1] = 1;
        continue;
      }
      // naar buiten wijzen
      const kant =
        n[0] * (P[k] - HART[0]) + n[1] * (P[k + 1] - HART[1]) * 0.2 + n[2] * (P[k + 2] - HART[2]) < 0 ? -1 : 1;
      for (let m = 0; m < 3; m++) N[k + m] = (n[m] / l) * kant;
    }
}
