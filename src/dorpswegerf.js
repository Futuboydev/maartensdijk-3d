// Het erf achter de witte boerderij aan de Dorpsweg: welke machines er staan en waar je de boer vindt die werk voor je heeft.
// Alleen rekenen; het beeld staat in dorpswegbeeld.js. In het echt is dit een leeg grinderf: machines en boer zijn verzonnen.

const ZUID = Math.PI; // met de neus naar het erf

/**
 * wat er staat: soort, x en z van het midden, kijk = waar de neus heen wijst, half = halve breedte,
 * voor en achter = meters vanaf het midden, hoog = zo hoog, voor de schaduw
 */
export const MACHINES = [
  { soort: 'pers', x: -203, z: -104, kijk: ZUID + 0.05, half: 1.4, voor: 3.6, achter: 2.5, hoog: 2.6 },
  { soort: 'ploeg', x: -197.4, z: -103.6, kijk: ZUID - 0.04, half: 1.4, voor: 1.4, achter: 3.2, hoog: 1.4 },
  { soort: 'hark', x: -191.4, z: -104.2, kijk: ZUID + 0.03, half: 1.5, voor: 4, achter: 2, hoog: 2.6 },
  { soort: 'trekker', x: -183.4, z: -98.5, kijk: ZUID - 0.05, half: 1.35, voor: 2.9, achter: 2.7, hoog: 3.1 },
  { soort: 'kipper', x: -183.7, z: -105, kijk: ZUID - 0.05, half: 1.25, voor: 3.4, achter: 2.4, hoog: 2 },
];
/** hier staat de boer; u = de kant op waar jij kijkt als je voor hem staat, zoals bij een deur */
export const BOER = { x: -187.4, z: -95.4, u: [0, -1] };
export const MIDDEN = [-193, -101];
const BIJ = 3.2, // zo dichtbij praat je met hem
  ERF = 24, // en zo dichtbij ben je op het erf
  LIJF = 0.3;

/** sta je bij de boer? */
export const bijBoer = (x, z) => Math.hypot(x - BOER.x, z - BOER.z) < BIJ;
/** ben je op het erf? */
export const opErf = (x, z) => Math.hypot(x - MIDDEN[0], z - MIDDEN[1]) < ERF;

/** van het dorp naar de machine: [vooruit, opzij] */
export function naar({ x, z, kijk }, X, Z) {
  const s = Math.sin(kijk),
    c = Math.cos(kijk);
  return [-s * (X - x) - c * (Z - z), c * (X - x) - s * (Z - z)];
}
/** wat staat hier: het nummer van een machine, 'boer', of niets */
export function raak(x, z, h = 0) {
  if (h > 3 || !opErf(x, z)) return null;
  if (Math.hypot(x - BOER.x, z - BOER.z) < LIJF) return 'boer';
  const i = MACHINES.findIndex((m) => {
    const [v, l] = naar(m, x, z);
    return Math.abs(l) < m.half && v < m.voor && v > -m.achter;
  });
  return i < 0 ? null : i;
}
