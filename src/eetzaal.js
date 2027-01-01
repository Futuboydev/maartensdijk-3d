// Een zaak waar de gast aan een tafel gaat zitten en daar eet, alleen rekenen. Het eethuis en het pannenkoekenhuis bouwen hierop.
import { Winkel } from './winkelbaas.js';

export const STOEL = 0.62, // zover van het midden van de tafel
  ETEN = 9; // tellen

export class Eetzaal extends Winkel {
  /** pad(tafel) geeft hoe een gast van de deur naar zijn stoel loopt */
  constructor(deur, vastIn, pad) {
    super(deur, vastIn);
    this.pad = pad;
    this.vuil = new Set(); // tafels met een leeg bord
  }
  /** een gast aan een van de drie tafels, liefst een schone */
  gast(nr) {
    const vrij = [0, 1, 2].map((i) => (nr + i) % 3),
      tafel = vrij.find((i) => !this.vuil.has(i)) ?? vrij[0];
    this.vuil.delete(tafel);
    return { ster: 3, tafel, zit: 0, eet: 0, pad: this.pad(tafel) };
  }
  get wacht() {
    const k = this.klant;
    return k?.fase === 'wacht' ? k : null;
  }
  /** na het afrekenen staat hij op en laat een leeg bord staan */
  sta() {
    const k = this.klant;
    this.vuil.add(k.tafel);
    Object.assign(k, { fase: 'staat', weg: [...this.pad(k.tafel).reverse(), [-1.4, 0]] });
    this.keer++;
  }
  /** ook 'op' als de gast klaar is met eten */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      { klant: k } = this;
    if (!this.binnen || !k) return uit;
    const naar = k.fase === 'wacht' || k.fase === 'eet' || k.fase === 'klaar' ? 1 : 0;
    k.zit += Math.max(-dt * 1.8, Math.min(dt * 1.8, naar - k.zit));
    // zittend kijkt hij recht vooruit
    if (k.fase === 'wacht') this.draai(k, dt * 2, 0);
    if (k.fase === 'eet' && (k.eet += dt) > ETEN) {
      k.eet = ETEN;
      k.fase = 'klaar';
      uit.push('op');
    }
    if (k.fase === 'staat' && k.zit < 0.02) {
      k.zit = 0;
      k.fase = 'weg';
    }
    return uit;
  }
}
