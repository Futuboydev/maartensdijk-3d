// Flares, raketten en kogels bijladen op het veld van Vliegtuigonderhoud: landen, even blijven staan, klaar. Alleen rekenen; de balk in
// de helm en de meldingen staan in droneklus.js.
import { GARAGES } from './garage.js';

export const VELD = GARAGES.find((g) => g.id === 'veld'),
  DUUR = 6; // seconden

/** staat hij op het veld */
export const opVeld = (v) => !!v?.staat && Math.hypot(v.x - VELD.x, v.z - VELD.z) < VELD.straal;

export class Bijladen {
  t = 0;
  /** hoe ver hij is, van 0 tot 1 */
  get deel() {
    return this.t / DUUR;
  }
  /** v = het toestel, vol = is er niets te laden. Geeft 'begin', 'klaar', 'weg' (te vroeg opgestegen) of niets */
  tik(dt, v, vol) {
    if (vol || !opVeld(v)) {
      const was = this.t;
      this.t = 0;
      return was && !vol ? 'weg' : null;
    }
    const begin = !this.t;
    this.t += dt;
    if (this.t < DUUR) return begin ? 'begin' : null;
    this.t = 0;
    return 'klaar';
  }
}
