// Twee wegvoertuigen met de lak, lichtbronnen en bewegende wielnaven van de auto.
// Lokaal is -z vooruit. Geometrie wordt pas bij de eerste rit gemaakt en daarna gedeeld.
import * as T from 'three';
import { stofNr } from './voertuig.js';
export const WEGMODELLEN = ['auto', 'motorfiets', 'vrachtwagen'];
/** alles waar de auto in kan veranderen; de laatste twee kies je niet in het menu, die staan bij de kazerne en de wagenbouw */
const GELADEN = ['brandwagen', 'bakwagen'];
export const AUTOS = [...WEGMODELLEN, ...GELADEN];
const modellen = new Map();
/** een model uit public/data erbij, zie brandwagen.js */
export const legModel = (soort, model) => modellen.set(soort, model);
export const heeftModel = (soort) => !GELADEN.includes(soort) || modellen.has(soort);
export function wegmodel(soort) {
  if (!modellen.has(soort)) modellen.set(soort, soort === 'motorfiets' ? motorfiets() : vrachtwagen());
  return modellen.get(soort);
}

/** bouwt een model van losse blokken, buizen en bollen; ook voor wat er in brand staat (blusding.js) */
export function net() {
  const P = [],
    N = [],
    M = [],
    U = [],
    I = [];
  function voeg(g, stof, x, y, z) {
    const { position: p, normal: n } = g.attributes,
      basis = P.length / 4,
      m = stofNr(stof);
    for (let i = 0; i < p.count; i++) {
      P.push((x + p.getX(i)) * 4000, (y + p.getY(i)) * 4000, (z + p.getZ(i)) * 4000, 0);
      N.push(n.getX(i), n.getY(i), n.getZ(i), 0.92);
      M.push(m, m, 0, 255);
      U.push(0.5, 0.5);
    }
    for (const i of g.index.array) I.push(i + basis);
  }
  return {
    doos: (k, x, y, z, b, h, l, hoek = 0) => voeg(new T.BoxGeometry(b, h, l).rotateX(hoek), k, x, y, z),
    bol: (k, x, y, z, b, h, l) => voeg(new T.SphereGeometry(1, 16, 10).scale(b, h, l), k, x, y, z),
    as: (k, x, y, z, r, b) => voeg(new T.CylinderGeometry(r, r, b, 24).rotateZ(Math.PI / 2), k, x, y, z),
    stang(k, a, b, r) {
      const van = new T.Vector3(...a),
        tot = new T.Vector3(...b),
        lijn = tot.clone().sub(van);
      const vorm = new T.CylinderGeometry(r, r, lijn.length(), 10);
      vorm.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), lijn.normalize()));
      voeg(vorm, k, ...van.lerp(tot, 0.5).toArray());
    },
    /** een schuin dakvlak: s = kant, van de nok naar b opzij, van hoogte y omhoog met h, en l lang naar beide kanten */
    vlak(k, s, b, y, h, l) {
      const lang = Math.hypot(b, h),
        g = new T.BoxGeometry(lang, 0.04, 2 * l).rotateZ(-s * Math.atan2(h, b));
      voeg(g, k, (s * b) / 2, y + h / 2, 0);
    },
    klaar() {
      const g = new T.BufferGeometry();
      for (const [naam, waarden, n] of [
        ['a_p', P, 4],
        ['a_n', N, 4],
        ['a_m', M, 4],
        ['a_u', U, 2],
      ])
        g.setAttribute(naam, new T.Float32BufferAttribute(waarden, n));
      g.setIndex(I);
      g.boundingSphere = new T.Sphere(new T.Vector3(), 5);
      return g;
    },
  };
}
function wiel(r, b) {
  const w = net();
  w.as('rubber', 0, 0, 0, r, b);
  w.as('velg', 0, 0, 0, r * 0.66, b + 0.012);
  w.as('kunststof', 0, 0, 0, r * 0.57, b + 0.016);
  for (let i = 0; i < 5; i++) w.doos('metaal', 0, 0, 0, b + 0.021, r * 1.14, 0.033, (i * Math.PI) / 5);
  w.as('chroom', 0, 0, 0, 0.068, b + 0.034);
  return w.klaar();
}
function motorfiets() {
  const v = net();
  v.bol('metaal', 0, 0.47, 0, 0.192, 0.23, 0.27);
  v.bol('lak', 0, 0.76, -0.22, 0.195, 0.162, 0.29);
  v.bol('kunststof', 0, 0.805, 0.28, 0.19, 0.075, 0.42);
  v.doos('lak', 0, 0.71, 0.47, 0.33, 0.13, 0.69, -0.21);
  v.doos('achterlicht', 0, 0.814, 0.82, 0.22, 0.07, 0.045);
  v.doos('lak', 0, 0.86, -0.698, 0.315, 0.29, 0.145, 0.27);
  v.bol('koplamp', 0, 0.87, -0.77, 0.12, 0.092, 0.057);
  v.as('metaal', 0, 1.05, -0.51, 0.023, 0.8);
  for (const s of [-1, 1]) {
    const x = s * 0.112;
    v.stang('chroom', [x, 0.32, -0.76], [x, 1.05, -0.51], 0.037);
    v.stang('metaal', [x, 0.32, 0.76], [x, 0.5, 0], 0.042);
    v.stang('chroom', [x, 0.32, 0.76], [x, 0.68, 0.44], 0.026);
    v.stang('lak', [x, 0.33, 0.04], [x, 0.89, -0.53], 0.029);
    v.stang('lak', [x, 0.32, 0.04], [x, 0.76, 0.35], 0.031);
    v.bol('knipper', s * 0.218, 0.86, -0.68, 0.046, 0.032, 0.048);
    v.stang('metaal', [s * 0.23, 1.05, -0.5], [s * 0.33, 1.215, -0.545], 0.011);
    v.bol('spiegel', s * 0.34, 1.22, -0.545, 0.075, 0.046, 0.02);
    // Bestuurder met gebogen knieën, handschoenen en vizier.
    v.stang('stof', [x, 0.92, 0.19], [s * 0.216, 0.69, -0.146], 0.09);
    v.stang('stof', [s * 0.216, 0.69, -0.146], [s * 0.222, 0.365, 0.13], 0.073);
    v.bol('rubber', s * 0.22, 0.349, 0.08, 0.063, 0.071, 0.15);
    v.stang('kunststof', [s * 0.186, 1.318, -0.116], [s * 0.285, 1.09, -0.18], 0.079);
    v.stang('kunststof', [s * 0.285, 1.09, -0.18], [s * 0.32, 1.052, -0.48], 0.06);
    v.bol('rubber', s * 0.32, 1.05, -0.51, 0.063, 0.061, 0.084);
  }
  v.stang('chroom', [0.202, 0.32, 0.28], [0.202, 0.46, 0.88], 0.066);
  v.as('stof', 0, 0.94, 0.13, 0.14, 0.325);
  v.stang('kunststof', [0, 1, 0.08], [0, 1.335, -0.106], 0.202);
  v.bol('lak2', 0, 1.567, -0.228, 0.176, 0.198, 0.21);
  v.bol('pianolak', 0, 1.565, -0.302, 0.18, 0.091, 0.171);
  return {
    maten: [2.16, 0.85, 1.82],
    delen: { romp: v.klaar(), wiel: wiel(0.32, 0.155) },
    assen: [
      [0.76, 0],
      [-0.76, 0],
    ],
    straal: 0.32,
    oog: [0.44, 0, 1.63],
    beeld: { ver: 4.7, op: 0.54, kijk: 0.14, buig: -0.13, kap: [0, 1.16, -0.6], wiel: [-0.73, 0.49, 0.28] },
    wat: {
      voet: [0.425, 1.08],
      basis: 1.52,
      breedte: 1.45,
      hoog: 0.82,
      top: 49,
      uitslag: 0.49,
      trek: [11, 9, 7, 5, 3, 2],
    },
  };
}
function vrachtwagen() {
  const v = net(),
    glas = net();
  v.doos('kunststof', 0, 0.648, 0, 1.59, 0.41, 5.98);
  v.doos('lak2', 0, 2.1, 1.018, 2.2, 2.24, 4.145);
  v.doos('lak', 0, 1.225, -2.066, 2.07, 0.69, 1.91);
  v.doos('lak', 0, 2.06, -1.23, 2.07, 0.989, 0.212);
  v.doos('lak', 0, 2.703, -2.03, 2.08, 0.22, 1.804);
  v.doos('lak2', 0, 2.905, -1.46, 2, 0.365, 0.834, 0.28);
  glas.doos('kunststof', 0, 2.073, -2.896, 1.98, 1.05, 0.045, 0.147);
  v.doos('kunststof', 0, 0.827, -3.01, 2.08, 0.44, 0.21);
  v.doos('kunststof', 0, 1.27, -3.03, 1.32, 0.46, 0.038);
  for (let i = 0; i < 4; i++) v.doos('metaal', 0, 1.1 + i * 0.1, -3.06, 1.27, 0.025, 0.02);
  v.doos('metaal', 0, 0.52, 3.027, 2.147, 0.13, 0.145);
  for (const s of [-1, 1]) {
    v.doos('lak', s * 0.994, 2.063, -2.888, 0.09, 1.137, 0.095, 0.147);
    glas.doos('kunststof', s * 0.99, 2.05, -2.202, 0.037, 1.08, 1.249);
    v.doos('lak', s, 2.05, -1.43, 0.09, 1.19, 0.25);
    v.doos('metaal', s * 1.025, 1.995, -2.73, 0.34, 0.044, 0.042);
    v.doos('kunststof', s * 1.17, 2.105, -2.72, 0.181, 0.485, 0.08);
    v.doos('spiegel', s * 1.17, 2.105, -2.672, 0.155, 0.421, 0.016);
    v.doos('koplamp', s * 0.785, 0.85, -3.126, 0.336, 0.159, 0.025);
    v.doos('knipper', s * 0.985, 0.85, -3.126, 0.068, 0.159, 0.025);
    v.doos('kunststof', s * 0.902, 0.868, 1.017, 0.38, 0.204, 4.15);
    v.doos('lak', s * 1.106, 1.47, 1.017, 0.017, 0.181, 4.135);
    v.doos('metaal', s * 1.091, 2.07, 3.089, 0.061, 2.3, 0.055);
    v.doos('metaal', s * 0.05, 2.07, 3.102, 0.045, 2.26, 0.033);
    v.doos('chroom', s * 0.502, 2.039, 3.12, 0.025, 1.956, 0.023);
    v.doos('kunststof', s * 0.588, 1.624, 3.12, 0.226, 0.055, 0.036);
    v.doos('achterlicht', s * 0.858, 0.865, 3.112, 0.276, 0.119, 0.047);
    for (let i = 0; i < 4; i++) v.doos('knipper', s * 1.108, 1.058, -0.79 + i * 1.203, 0.015, 0.075, 0.12);
  }
  return {
    maten: [6.25, 2.2, 3.27],
    delen: { romp: v.klaar(), glas: glas.klaar(), wiel: wiel(0.445, 0.32) },
    assen: [
      [1.96, 0.89],
      [-1.95, 0.89],
    ],
    straal: 0.445,
    oog: [2.22, 0.52, 2.23],
    beeld: { ver: 11, op: 1.32, kijk: -0.32, buig: -0.09, neer: -0.36, kap: [0, 1.8, -3.05], wiel: [-1.6, 0.68, 0.85] },
    wat: {
      voet: [1.1, 3.13],
      basis: 3.91,
      breedte: 3.26,
      hoog: 1.5,
      top: 27,
      achteruit: 5,
      uitslag: 0.58,
      trek: [4.8, 3.6, 2.8, 2, 1, 0.8],
      versn: [6, 11, 16, 21, 25, 30],
    },
  };
}
