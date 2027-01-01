// De losplek van de groene schuur en de afzonderlijke opslagplaatsen binnen. Alleen meetkunde, geen beeld of knoppen.
import { DEUR, naarDorp, naarSchuur } from './schuur.js';

// De baal is 1,25 m breed; laat voldoende ruimte tussen de rijen en voor het gangpad en de poes.
export const OPSLAG = Array.from({ length: 8 }, (_, i) => [14.1 + i * 1.26, 3.75, 5.02, 6.29]).flatMap(([l, ...rij]) =>
  rij.map((r) => [l, r]),
);
export const LOSPLEK = DEUR;

/** Nummer van de opslagplaats, uitsluitend als de baal daadwerkelijk binnen op die plek ligt. */
export function opslagvak(x, z) {
  const [l, r] = naarSchuur(x, z);
  const rij = Math.round((l - 14.1) / 1.26),
    kolom = Math.round((r - 3.75) / 1.27);
  if (rij < 0 || rij >= 8 || kolom < 0 || kolom >= 3) return -1;
  const i = rij * 3 + kolom;
  return Math.hypot(l - OPSLAG[i][0], r - OPSLAG[i][1]) < 0.18 ? i : -1;
}
export function opslagplek(i) {
  return naarDorp(...OPSLAG[i]);
}

/** Hier mag je overal lossen: in de schuur en op het erf voor de open deur, [van, tot] naar binnen en zover opzij. */
export const LOSZONE = { van: -20, tot: 24, opzij: 10 };
/** Langs deze lijn rollen de balen door het gangpad, rechts langs de wagen. */
const LAAN = 2.25,
  STOEP = -1.5; // en zo ver voor de gevel draaien ze naar de deur toe

/** De wagen staat in de schuur of op het erf voor de deur; hoe hij staat maakt niet uit. */
export function losKlaar(w) {
  if (!w?.trekker) return false;
  const [l, r] = naarSchuur(w.x, w.z);
  return l >= LOSZONE.van && l <= LOSZONE.tot && Math.abs(r) <= LOSZONE.opzij;
}
/**
 * In deze volgorde komt de schuur vol: per rij eerst tegen de wand. Iedere speler begint bij een andere rij, dan zoeken er geen twee
 * tegelijk dezelfde plek.
 */
export const volgorde = (speler = 0) =>
  Array.from({ length: 8 }, (_, i) => (i + speler * 3) % 8).flatMap((rij) => [2, 1, 0].map((k) => rij * 3 + k));

/** Waar een baal op (l, r) nu heen rolt op weg naar opslagplaats i: eerst naar de deur, dan door het gangpad en dan opzij. */
export function route(l, r, i) {
  const [a, c] = OPSLAG[i];
  if (Math.abs(l - a) < 0.12 && r > LAAN - 0.15) return [a, c];
  if (Math.abs(r - LAAN) > 0.05) return [l < 0.5 ? Math.min(l, STOEP) : l, LAAN];
  return [a, LAAN];
}
/** Hoe ver een baal nog achteraan in de rij is: wie het laagst is mag eerst. Wie al opzij rolt zit niemand meer in de weg. */
export function achteraan(l, r, i) {
  const inVak = Math.abs(l - OPSLAG[i][0]) < 0.12 && r > LAAN + 0.1;
  return inVak ? -1 : Math.abs(r - LAAN) + LOSZONE.tot - l;
}
