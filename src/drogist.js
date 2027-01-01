// De drogist aan het Maertensplein, alleen rekenen: een fles of pot pakken, vullen tot de streep, een geur erin druppelen, roeren, dicht
// doen, en daarna inpakken en afrekenen. Weet niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; alles binnen,
// het werk en de klanten zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -558.545, z: 273.835, u: [0.94131, 0.33753] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = { diep: 7.4, half: 4.35, hoog: 2.85, deur: 0.5, deurhoog: 2.15 };
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  links: [1.1, 4.5, -4.35, -3.93],
  rechts: [1.1, 4.5, 3.93, 4.35],
  schapL: [1.5, 3.5, -2.35, -1.55],
  schapR: [1.5, 3.5, 1.75, 2.55],
  flessen: [5.0, 6.5, -4.35, -3.93],
  mengbank: [6.75, 7.4, -3.5, 1.75],
  toonbank: [4.9, 5.55, 0.3, 3.5],
};
export const SOORTEN = ['zeep', 'badzout', 'shampoo'],
  GEUREN = ['lavendel', 'citroen', 'roos', 'munt'];
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  zeep: [5.3, -3.5, 0.7],
  badzout: [5.8, -3.5, 0.7],
  shampoo: [6.25, -3.35, 0.7],
  kraan: [6.3, -2.75, 0.6],
  lavendel: [6.3, -2.0, 0.6],
  citroen: [6.3, -1.5, 0.6],
  roos: [6.3, -1.0, 0.6],
  munt: [6.3, -0.5, 0.6],
  meng: [6.3, 0.25, 0.6],
  spoel: [6.3, 1.15, 0.6],
  inpak: [6.0, 1.1, 0.6],
  kassa: [6.0, 2.65, 0.6],
};
export const VUL = 5, // tellen tot de streep
  DRUPPELS = 3,
  ROER = 3,
  DICHT = 0.93; // zo vol mag je verder
const BREED = 0.1, // de speler zelf is al ruim een kwart meter breed
  STA = [4.4, 1.5];

/** staat hier iets vast, in maten van de winkel */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat een klant wil: [soort, geur], en of het een cadeautje is */
export const wens = (nr) => ({
  soort: SOORTEN[(nr + 1) % 3],
  geur: GEUREN[nr % 4],
  cadeau: (nr % 5) % 2 === 0,
});
/** binnen zoveel tellen ben je vlug */
export const vlugIn = (cadeau) => (cadeau ? 62 : 54);
/** hoeveel sterren het kost als je boven de streep vult */
export const mis = (vol) => (vol <= 1.1 ? 0 : vol <= 1.22 ? 1 : 2);

export class Drogist extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    // wat je maakt: { soort, vol, geur, druppels, roer, dop, pak 0..2 }; het staat op de bank of de toonbank, of je hebt het vast
    this.fles = null;
    this.loopt = false; // de kraan
  }
  nieuw(nr) {
    return { wil: wens(nr), ster: 3, pad: [[1.2, 0], [3.9, 0.2], [...STA]] };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  get wacht() {
    return this.klant?.fase === 'wacht' ? this.klant : null;
  }
  /** ook 'streep' als de fles vol genoeg is, en 'over' als hij overloopt */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      { fles: q } = this;
    if (this.binnen && this.loopt) {
      const was = q.vol;
      q.vol = Math.min(1.3, was + dt / VUL);
      if (was < 1 && q.vol >= 1) uit.push('streep');
      if (q.vol === 1.3) {
        this.loopt = false;
        uit.push('over');
      }
    }
    return uit;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wacht: k, fles: q } = this;
    if (!k) return;
    if (!q) {
      for (const s of SOORTEN) yield ['pak', PLEK[s], s];
      return;
    }
    if (this.loopt) yield ['stop', PLEK.kraan];
    else if (q.dop) {
      if (q.pak < 2) yield [k.wil.cadeau ? (q.pak ? 'strik' : 'papier') : 'tas', PLEK.inpak];
      else yield ['reken', PLEK.kassa];
      return;
    } else {
      if (q.vol < DICHT) yield ['vul', PLEK.kraan];
      else if (q.druppels < DRUPPELS) {
        for (const g of GEUREN) if (!q.geur || q.geur === g) yield ['druppel', PLEK[g], g];
      } else yield [q.roer < ROER ? 'roer' : 'dop', PLEK.meng];
      yield ['spoel', PLEK.spoel];
    }
  }
  /** geeft [wat, goed of sterren, vlug, ster, cadeau] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      { klant: k, fles: q } = this;
    if (wat === 'pak') this.fles = { soort, vol: 0, geur: null, druppels: 0, roer: 0, dop: false, pak: 0 };
    else if (wat === 'vul') this.loopt = true;
    else if (wat === 'stop') {
      this.loopt = false;
      return [wat, q.vol >= DICHT && !mis(q.vol), q.vol >= DICHT];
    } else if (wat === 'druppel') {
      q.geur = soort;
      q.druppels++;
      return [wat, soort === k.wil.geur];
    } else if (wat === 'roer') q.roer++;
    else if (wat === 'spoel') this.fles = null;
    else if (wat === 'dop') {
      q.dop = true;
      const anders = (q.soort !== k.wil.soort) + (q.geur !== k.wil.geur);
      k.ster = Math.max(1, 3 - mis(q.vol) - anders);
      return [wat, !anders];
    } else if (wat === 'tas') q.pak = 2;
    else if (wat === 'papier' || wat === 'strik') q.pak++;
    else if (wat === 'reken') {
      Object.assign(k, {
        fase: 'weg',
        weg: [
          [3.9, 0.2],
          [1.2, 0],
          [-1.4, 0],
        ],
      });
      this.fles = null;
      this.keer++;
      return [wat, k.ster, k.t < vlugIn(k.wil.cadeau), k.ster, k.wil.cadeau];
    }
    return [wat, soort];
  }
  /** waar je nu heen moet: [zin, plek, soort] */
  get taak() {
    const { wacht: k, fles: q } = this;
    if (!k) return ['wacht', null];
    const { soort, geur, cadeau } = k.wil;
    if (!q) return ['pak', PLEK[soort], soort];
    if (this.loopt) return ['stop', PLEK.kraan];
    if (q.dop) return q.pak < 2 ? [cadeau ? (q.pak ? 'strik' : 'papier') : 'tas', PLEK.inpak] : ['reken', PLEK.kassa];
    // verkeerd begonnen: opnieuw
    if (q.soort !== soort || (q.geur && q.geur !== geur)) return ['spoel', PLEK.spoel];
    if (q.vol < DICHT) return ['vul', PLEK.kraan];
    if (q.druppels < DRUPPELS) return ['druppel', PLEK[geur], geur];
    return [q.roer < ROER ? 'roer' : 'dop', PLEK.meng];
  }
}
