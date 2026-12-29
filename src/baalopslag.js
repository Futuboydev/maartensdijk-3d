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

/** De achterkant van de wagen staat voor de smalle deuropening en wijst naar binnen. */
export function losKlaar(w) {
  if (!w?.trekker) return false;
  const [l, r] = naarSchuur(...w.uit(-3.7, 0));
  const richting = Math.sin(w.kijk) * DEUR.u[0] + Math.cos(w.kijk) * DEUR.u[1];
  return l >= -8 && l <= 0 && Math.abs(r) <= 3 && richting >= Math.SQRT1_2;
}
