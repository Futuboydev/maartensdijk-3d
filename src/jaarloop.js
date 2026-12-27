// Seizoenen die vanzelf wisselen, zonder beeld of knoppen. Een seizoen duurt ongeveer een speldag. Loopt de dag-nachtcyclus, dan
// komt het volgende seizoen rond middernacht, want in het donker valt de wissel niet op. Tijdens een wedstrijd wacht hij.
import { DAGDUUR } from './daglicht.js';

export const VOLGORDE = ['lente', 'zomer', 'herfst', 'winter'];
const BEWAREN = 5; // zoveel seconden spel tussen twee keer bewaren

export class Jaarloop {
  /** stand = wat er bewaard is, begin = het seizoen als er nog niets bewaard is, bewaar(stand) onthoudt het */
  constructor(stand, begin, bewaar = () => {}) {
    const goed = VOLGORDE.includes(stand?.seizoen) && stand.gespeeld >= 0;
    this.seizoen = goed ? stand.seizoen : VOLGORDE.includes(begin) ? begin : 'zomer';
    /** zoveel seconden is er in dit seizoen gespeeld, ook in vorige speelbeurten */
    this.gespeeld = goed ? stand.gespeeld : 0;
    this.bewaar = bewaar;
    this.sinds = 0;
  }
  /** geeft het nieuwe seizoen als het wisselt, anders null; klok = Dagklok */
  tik(dt, klok, bezig = false) {
    if (!(dt > 0) || !Number.isFinite(dt)) return null;
    this.gespeeld += dt;
    this.sinds += dt;
    const auto = klok.keuze === 'auto',
      nacht = auto && this.tijd > klok.tijd;
    this.tijd = auto ? klok.tijd : undefined;
    // elke speelbeurt begint om vier uur 's middags: een korte beurt telt mee, maar is geen heel seizoen
    if (nacht && this.gespeeld >= DAGDUUR / 2) this.toe = true;
    // staat de klok stil, dan wordt het nooit middernacht en telt alleen de speeltijd
    if (!auto && this.gespeeld >= DAGDUUR) this.toe = true;
    if (this.toe && !bezig) {
      this.toe = false;
      this.gespeeld = 0;
      this.seizoen = VOLGORDE[(VOLGORDE.indexOf(this.seizoen) + 1) % VOLGORDE.length];
      this.schrijf();
      return this.seizoen;
    }
    if (this.sinds >= BEWAREN) this.schrijf();
    return null;
  }
  schrijf() {
    this.sinds = 0;
    this.bewaar({ seizoen: this.seizoen, gespeeld: Math.round(this.gespeeld) });
  }
}
