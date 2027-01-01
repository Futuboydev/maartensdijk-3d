// Zes kalfjes in witte iglo's naast de melkstal: je vult flessen bij de melkkar en hangt ze in de houder. Alleen rekenen; het
// beeld staat in koeienerfbeeld.js. De plek is verzonnen.
import { uit } from './voerplek.js';

const punt = (a, b) => {
  const [x, z] = uit(a, b);
  return { x, z };
};
/** midden van elke iglo; ze staan langs het pad, met de opening naar de stal */
export const IGLOS = Array.from({ length: 6 }, (_, i) => punt(36, -29 - i * 3.3));
/** zo ver staan de iglo's en de kar gedraaid: 0 = opening naar +z */
const [ox, oz] = uit(0, 0),
  [vx, vz] = uit(1, 0);
export const DRAAI = Math.atan2(vx - ox, vz - oz);
/** r meter naar rechts en v meter voor een iglo of de kar, als je eruit kijkt van de stal af; en terug */
export const bij = (p, r, v) => ({
  x: p.x + r * Math.cos(DRAAI) + v * Math.sin(DRAAI),
  z: p.z - r * Math.sin(DRAAI) + v * Math.cos(DRAAI),
});
const van = (p, x, z) => [
  (x - p.x) * Math.cos(DRAAI) - (z - p.z) * Math.sin(DRAAI),
  (x - p.x) * Math.sin(DRAAI) + (z - p.z) * Math.cos(DRAAI),
];
/** maten vanaf het midden: halve breedte, tot hoever naar achteren en naar voren, en het hek van het rennetje */
export const IGLO = { half: 0.72, achter: 1.05, voor: 0.85, hek: 2.5 };
export const KAR = punt(37.5, -50);
export const HOUDER = IGLO.hek + 0.05;
const DRAAG = 2, // flessen die je tegelijk meeneemt
  DRINKT = 7; // seconden
export const VLUG = [45, 75];

export class Kalfjes {
  constructor() {
    this.begin();
  }
  begin() {
    this.flessen = 0;
    this.tijd = 0;
    this.klaar = false;
    this.L = IGLOS.map(() => ({ fles: 0, vol: false })); // fles = hoeveel melk er nog in zit, 0 = geen fles
  }
  get over() {
    return this.L.filter((k) => !k.vol).length;
  }
  get wacht() {
    return this.L.filter((k) => !k.vol && !k.fles).length;
  }
  static houder = (i) => bij(IGLOS[i], 0, HOUDER);
  /** het dichtstbijzijnde kalfje met honger: [nummer, meters] */
  dichtst(x, z) {
    let uit = [-1, 1e9];
    this.L.forEach((k, i) => {
      const h = Kalfjes.houder(i),
        d = Math.hypot(h.x - x, h.z - z);
      if (!k.vol && !k.fles && d < uit[1]) uit = [i, d];
    });
    return uit;
  }
  kan(x, z) {
    if (!this.wacht) return null;
    const [, d] = this.dichtst(x, z);
    if (this.flessen && d < 1.7) return 'geef';
    return this.flessen < Math.min(DRAAG, this.wacht) && Math.hypot(KAR.x - x, KAR.z - z) < 2.2 ? 'vul' : null;
  }
  doe(x, z) {
    const wat = this.kan(x, z);
    if (wat === 'vul') this.flessen = Math.min(DRAAG, this.wacht);
    else if (wat === 'geef') {
      this.flessen--;
      this.L[this.dichtst(x, z)[0]].fles = 1;
    }
    return wat;
  }
  /** geeft ['leeg', nummer] als een kalfje klaar is, en ['klaar', sterren] */
  tik(dt) {
    const uit = [];
    if (!this.klaar && (this.flessen || this.L.some((k) => k.fles || k.vol))) this.tijd += dt;
    this.L.forEach((k, i) => {
      if (!k.fles || (k.fles = Math.max(0, k.fles - dt / DRINKT))) return;
      k.vol = true;
      uit.push(['leeg', i]);
    });
    if (!this.klaar && !this.over) {
      this.klaar = true;
      uit.push(['klaar', 3 - VLUG.filter((q) => this.tijd > q).length]);
    }
    return uit;
  }
  /** [zin, plek] voor het kaartje van de missie */
  taak(x, z) {
    if (this.klaar) return ['klaar', null];
    if (!this.wacht) return ['wacht', null];
    return this.flessen ? ['geef', Kalfjes.houder(this.dichtst(x, z)[0])] : ['vul', KAR];
  }
  /** de iglo's met hun rennetje en de kar zijn vast */
  static raak(x, z, h = 0) {
    if (h > 1.4) return false;
    const [r, v] = van(KAR, x, z);
    if (Math.abs(r) < 0.85 && Math.abs(v) < 0.5) return true;
    return IGLOS.some((p) => {
      const [r, v] = van(p, x, z);
      return Math.abs(r) < IGLO.half && v > -IGLO.achter && v < IGLO.hek;
    });
  }
}
