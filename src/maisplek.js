// Waar de maïs staat en waar je hem lost. De akker ligt op het lege stuk land achter het hooiland. In het echt is dat gras;
// deze akker is verzonnen.
import { losplek } from './kuilplaat.js';
import { Land } from './land.js';

/** het hele perceel, op dezelfde manier als WEILAND in land.js: p = meters naar het oosten, q = meters naar het noorden */
export const PERCEEL = { x: 66, noord: 260, graden: 18.5, breed: 28, lang: 105 };
/** de maïs daarin. Aan de westkant blijft een strook vrij voor de eerste kipper, aan de korte kanten is ruimte om te keren */
export const MAIS = { p: 6, q: 12, breed: 18, lang: 75 };
export const RIJ = 0.75, // meter tussen de rijen
  PLANT = 0.5; // zo lang is een vakje in een rij

const L = new Land(PERCEEL);
export const inPerceel = (x, z) => L.naar(x, z),
  uitPerceel = (p, q) => L.uit(p, q),
  /** kijkrichting van wie naar het noorden (1) of zuiden (-1) van het perceel rijdt */
  NOORD = Math.atan2(-L.langs[0], -L.langs[1]);

const plek = (p, q) => {
  const [x, z] = uitPerceel(p, q);
  return { x, z, kijk: NOORD };
};
/** hier zet je de trekker met de kipper neer: naast de hakselaar aan het begin van de eerste baan */
export const LAADPLEK = plek(MAIS.p - 2, 9);
/** hier los je de maïs, zie kuilplaat.js; je rijdt er over de kuil heen naartoe */
export const KUIL = losplek('mais');
/** zoveel meter verder op de kuil, in de rijrichting */
export const naKuil = (m) => ({
  x: KUIL.x - Math.sin(KUIL.kijk) * m,
  z: KUIL.z - Math.cos(KUIL.kijk) * m,
  kijk: KUIL.kijk,
});
/** hier staat de trekker als de kipper erachter goed staat om te lossen */
export const KUILWEG = naKuil(10.5);
