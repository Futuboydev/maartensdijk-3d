// De krantenronde: dezelfde gecontroleerde plekken als bij de pakjes. De staat bevat alleen de voortgang van de krant.
import { BIJ, RONDES } from './bezorger.js';

export const KRANTLOON = 60;
export const WIJKEN = RONDES.slice(0, 2);
export function leesKrant(oud) {
  const rondes = Number.isSafeInteger(oud?.rondes) && oud.rondes >= 0 ? oud.rondes : 0,
    n = WIJKEN[rondes % WIJKEN.length].naar.length,
    af = Array.isArray(oud?.af) ? [...new Set(oud.af.filter((i) => Number.isInteger(i) && i >= 0 && i < n))] : [];
  // Een volle lijst kan nooit blijven staan: het loon en de volgende ronde gaan samen de opslag in.
  if (af.length === n) return { rondes, af: [], mee: false };
  return { rondes, af, mee: oud?.mee === true };
}
export const wijk = (staat) => WIJKEN[staat.rondes % WIJKEN.length];

/** Eerst het afhaalpunt, daarna de kortste volgorde vanaf hier. Je mag ook een andere bus eerst doen. */
export function route(staat, van) {
  const { winkel, naar } = wijk(staat);
  if (!staat.mee) return [winkel];
  const over = naar.filter((_, i) => !staat.af.includes(i)),
    pad = [];
  while (over.length) {
    const ver = (p) => Math.hypot(p.x - van.x, p.z - van.z);
    over.sort((a, b) => ver(a) - ver(b));
    van = over.shift();
    pad.push(van);
  }
  return pad;
}

export function hier(staat, speler) {
  const { winkel, naar } = wijk(staat);
  const bij = (p) => Math.hypot(p.x - speler.x, p.z - speler.z) <= BIJ;
  if (!staat.mee) return bij(winkel) ? 'haal' : null;
  const i = naar.findIndex((p, i) => !staat.af.includes(i) && bij(p));
  return i === -1 ? null : i;
}

/** Een korte stop met de fiets. Controleer de plek opnieuw bij het afleveren. */
export function bezorg(staat, speler) {
  if (!speler.fiets || !(Math.abs(speler.vaart) <= 1.4)) return null;
  const wat = hier(staat, speler);
  if (wat === null) return null;
  if (wat === 'haal') {
    staat.mee = true;
    return 'gehaald';
  }
  staat.af.push(wat);
  if (staat.af.length < wijk(staat).naar.length) return 'bezorgd';
  staat.rondes++;
  staat.af = [];
  staat.mee = false;
  return 'klaar';
}
