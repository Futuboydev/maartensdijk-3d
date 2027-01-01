// Waar de werktuigen van de akker staan, en de speld op de kaart.
import { Akker } from './akker.js';

/** de plek van werktuig i */
export function parkeer(akker, i) {
  const [x, z] = akker.uit(15 + i * 5.5, akker.lang + 13);
  return { x, z, kijk: Math.atan2(akker.langs[0], akker.langs[1]) };
}
/** is dit op de akker of op de rand eromheen? */
export function bijAkker(akker, x, z, rand = 16) {
  const [p, q] = akker.naar(x, z);
  return p > -rand && q > -rand && p < akker.breed + rand && q < akker.lang + rand;
}
/** de weg tussen de akker en het erf: er is een doorgang in de sloot. Van de akker naar het westen */
export const UITRIT = [
  [72, -131.7],
  [58, -131.7],
  [42, -131.7],
  [22, -134],
];
/** speld op de kaart: naast de werktuigen, met je neus naar de akker */
export function start(akker = new Akker()) {
  const [x, z] = akker.uit(6, akker.lang + 17),
    [a, b] = akker.langs;
  return { x, z, kijk: Math.atan2(a, b) };
}
