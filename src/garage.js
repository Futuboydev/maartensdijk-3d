// Waar je je voertuig laat maken: een garage aan de Industrieweg, de wagenbouw, een hoek op het erf en een veld voor vliegtuigen.
// Alleen rekenen; het beeld staat in garagebeeld.js. De garage en het onderhoudsveld zijn verzonnen, daar is in het echt niets.
import { uit as vanErf } from './erf.js';
import { DEUR, naarDorp as vanHal } from './wagenbouw.js';

/** half = halve breedte, voor en achter = meters vanaf het midden; hoog = onderkant van het dak */
export const HAL = { half: 5.8, voor: 4.2, achter: 4.2, hoog: 4.7, wand: 0.16 };
export const VELD = { half: 11, voor: 11, achter: 11 };
const erf = vanErf(12, 20),
  hal = vanHal(-7, 0);
/**
 * x en z van het midden, kijk = de open kant op; straal = zo dichtbij kan het; voor = wat ze er maken;
 * bord = waar het bord staat: [vooruit, naar links]
 */
export const GARAGES = [
  { id: 'garage', naam: 'Garage', x: -1175, z: -187, kijk: 1.216, straal: 9, voor: 'weg', bord: [4.6, 7.6] },
  {
    id: 'wagenbouw',
    naam: 'Garage bij de wagenbouw',
    x: hal[0],
    z: hal[1],
    kijk: 0,
    straal: 11,
    voor: 'weg',
    bord: [-6.4, 3.6],
  },
  { id: 'erf', naam: 'Werkplaats op het erf', x: erf[0], z: erf[1], kijk: 0, straal: 9, voor: 'land', bord: [0, 0] },
  { id: 'veld', naam: 'Vliegtuigonderhoud', x: -1300, z: -262, kijk: 0, straal: 24, voor: 'lucht', bord: [-12.4, 9] },
];
GARAGES[1].kijk = Math.atan2(...DEUR.u);
GARAGES[2].kijk = Math.atan2(erf[0] - vanErf(12, 19)[0], erf[1] - vanErf(12, 19)[1]);

/** van het dorp naar garage g: v = de open kant op, l = naar links */
export function naar({ x, z, kijk }, X, Z) {
  const s = Math.sin(kijk),
    c = Math.cos(kijk),
    a = X - x,
    b = Z - z;
  return [-a * s - b * c, -a * c + b * s];
}
/** en terug */
export function uit({ x, z, kijk }, v, l) {
  const s = Math.sin(kijk),
    c = Math.cos(kijk);
  return [x - v * s - l * c, z - v * c + l * s];
}
const LAND = ['trekker', 'hakselaar'];
/** maken ze dit voertuig hier? */
export const maakt = (g, v) =>
  g.voor === 'lucht' ? !!v.lucht : !v.lucht && (g.voor === 'weg' || LAND.includes(v.soort));
/** de garage waar dit voertuig nu gemaakt kan worden: dichtbij en stil, en een vliegtuig aan de grond */
export function garageBij(v) {
  if (v.lucht ? !v.staat : Math.abs(v.v) > 1.2) return null;
  return GARAGES.find((g) => maakt(g, v) && Math.hypot(v.x - g.x, v.z - g.z) < g.straal) || null;
}
/** de vloeren: [garage, maten]; daar groeit geen gras, zie erfvloer.js */
export const VLOEREN = [
  [GARAGES[0], HAL],
  [GARAGES[3], VELD],
];
export function opGarage(x, z) {
  return VLOEREN.some(([g, m]) => {
    const [v, l] = naar(g, x, z);
    return Math.abs(l) < m.half + 0.3 && v < m.voor + 0.3 && v > -m.achter - 0.3;
  });
}
/** wat vast staat: [garage, v van, v tot, l van, l tot] */
export const VAST = [
  [GARAGES[0], -HAL.achter, -HAL.achter + 0.3, -HAL.half, HAL.half],
  [GARAGES[0], -HAL.achter, HAL.voor, HAL.half - 0.3, HAL.half],
  [GARAGES[0], -HAL.achter, HAL.voor, -HAL.half, -HAL.half + 0.3],
  // de werkbank en de banden achterin
  [GARAGES[0], -3.95, -3.2, -4.9, 2.6],
  [GARAGES[0], -3.95, -2.9, 3.6, 5.5],
  // op het veld een container met gereedschap, en de mast van de windzak
  [GARAGES[3], -15.2, -12.8, -4, 2],
  [GARAGES[3], -13.2, -12.9, -9.2, -8.9],
  // en de kar en kisten voor het bijladen
  [GARAGES[3], -14.3, -13.1, 3.6, 9.3],
  ...GARAGES.flatMap((g) =>
    [-1, 1].map((s) => [g, g.bord[0] - 0.1, g.bord[0] + 0.1, g.bord[1] + s * 0.7 - 0.1, g.bord[1] + s * 0.7 + 0.1]),
  ),
];
/** zet dat op de botsingskaart; wat daarbuiten ligt, slaat hij over */
export function garagesVast({ bots, I }) {
  const [x0, y0, w, h, r] = I.h,
    rij = Math.ceil(w / 8);
  for (const [g, v0, v1, l0, l1] of VAST)
    for (let v = v0; v <= v1 + 1e-6; v += r / 2)
      for (let l = l0; l <= l1 + 1e-6; l += r / 2) {
        const [x, z] = uit(g, v, l),
          i = Math.floor((x - x0) / r),
          j = Math.floor((-z - y0) / r);
        if (i >= 0 && j >= 0 && i < w && j < h) bots[j * rij + (i >> 3)] |= 1 << (i & 7);
      }
}
