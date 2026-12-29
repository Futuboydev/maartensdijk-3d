// De maïsakker ligt op het vrije stuk gras tussen erf en hooiland; deze spelakker en kuilplaat zijn verzonnen.
import { uit } from './erf.js';

export const AKKER = { begin: -46, eind: -13, z: -184, breed: 4.5 };
export const HAKSELSTART = { x: -43, z: AKKER.z, kijk: -Math.PI / 2 };
export const LAADPLEK = { x: -36, z: -178, kijk: -Math.PI / 2 };
const [x, z] = uit(-16, 13);
export const KUIL = { x, z, straal: 3.5 };
export const KUILWEG = { x: x + 10.5, z, kijk: -Math.PI / 2 };

export function bijKuil(x, z) {
  return Math.hypot(x - KUIL.x, z - KUIL.z) < KUIL.straal;
}
