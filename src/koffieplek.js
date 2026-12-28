// De koffie-ingang aan de Tolakkerweg. De bestaande BAG-gevel is de buitenkant; de kamer is verzonnen.
const h = Math.hypot(0.932, 0.362);
/** de voordeur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -1263.7, z: -196.6, u: [0.932 / h, 0.362 / h] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

/** van dorp naar huisje: hoe ver naar binnen, en hoe ver naar rechts */
export function naarHuis(x, z) {
  const [a, b] = DEUR.u,
    dx = x - DEUR.x,
    dz = z - DEUR.z;
  return [dx * a + dz * b, -dx * b + dz * a];
}
export function naarDorp(l, r) {
  const [a, b] = DEUR.u;
  return [DEUR.x + l * a - r * b, DEUR.z + l * b + r * a];
}
/** De kaart brengt je op het vrije pad voor de gevel, gericht naar de bel. */
const [x, z] = naarDorp(-1.6, 0);
export const KOFFIEPLEK = { x, y: -z, k: (-KIJK * 180) / Math.PI };
