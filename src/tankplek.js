// Waar alles van het tankstation staat: winkel, wasgebouwtje, luifel en pompen. De omtrek komt uit de BAG en de open luchtfoto van PDOK;
// de hoogtes, de kleuren en de plek van de pompen onder de luifel zijn een aanname. Alleen maten, zonder beeld.

/** hoek van de winkel; as a gaat naar de weg, as s langs de weg naar het zuiden */
const X = -1826.2,
  Z = 1180.5,
  C = 0.945,
  D = 0.327;
export const HOEK = { x: X, z: Z, c: C, d: D };
export const uit = (a, s) => [X + a * C - s * D, Z + a * D + s * C],
  naar = (x, z) => [(x - X) * C + (z - Z) * D, (z - Z) * C - (x - X) * D];
export const WINKEL = [
    [0, 0],
    [0, 6.26],
    [-4.03, 10.07],
    [-4.3, 9.85],
    [-6.5, 7.44],
    [-7.7, 6.2],
    [-7.7, 0],
  ],
  WAS = [
    [-7.65, 8.15],
    [-11.5, 11.8],
    [-4.17, 19.4],
    [-0.36, 15.78],
  ],
  /** de deur van de winkel langs de gevel, en de ramen ernaast: van en tot */
  INGANG = 3.1,
  RAMEN = [
    [0.5, 2.3],
    [3.9, 5.7],
  ],
  HOOG = { winkel: 3.25, was: 3.7, luifel: 4.55, rand: 0.75 };
/** de luifel in L-vorm: twee rechthoeken [a0, a1, s0, s1] */
export const LUIFEL = [
  [-7.5, 7.1, -18.4, -5.3],
  [-7.5, 0.65, -5.3, 1.7],
];
export const PALEN = [
  [3.9, -16.9],
  [3.9, -6.6],
  [-3.6, -16.9],
  [-3.6, -6.6],
];
/** de pompen: [a, s], elk op een eilandje; 5 en 6 staan aan de overkant van de weg */
export const POMPEN = [
  [3.9, -14.1],
  [3.9, -9.4],
  [-3.6, -14.1],
  [-3.6, -9.4],
  [19.4, -12.5],
  [19.4, 2.2],
];
export const EILAND = { half: 0.55, voor: 3.4 }; // een eiland onder de luifel loopt van paal tot paal
export const ZUIL = [6.1, 3.6]; // het prijzenbord
export const POMP = { half: 0.27, lang: 0.48, hoog: 1.85 };
const binnen = ([a, s], p, q, b, l) => Math.abs(p - a) < b && Math.abs(q - s) < l;
/** loop of rijd je hier ergens tegenaan? De muren zelf staan al in de kaart van buiten.js */
export function raak(x, z, h = 0) {
  if (Math.abs(x - X) > 45 || Math.abs(z - Z) > 45) return false;
  const [a, s] = naar(x, z);
  if (h > HOOG.luifel - 0.3)
    return h < HOOG.luifel + HOOG.rand && LUIFEL.some(([a0, a1, s0, s1]) => a > a0 && a < a1 && s > s0 && s < s1);
  if (PALEN.some((p) => binnen(p, a, s, 0.2, 0.2)) || binnen(ZUIL, a, s, 0.75, 0.25)) return true;
  return h < POMP.hoog && POMPEN.some((p) => binnen(p, a, s, POMP.half + 0.05, POMP.lang + 0.05));
}
