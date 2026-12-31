// De boekwinkel aan de Dorpsweg, alleen rekenen: het goede boek zoeken, inpakken als cadeau, afrekenen en de kasten bijvullen. Weet niets
// van beeld, geluid of knoppen. De plek en de deur komen van het pand; alles binnen, de boeken en de klanten zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

const n = Math.hypot(0.305, 0.952);
/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -349.97, z: -2.555, u: [-0.305 / n, 0.952 / n] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = { diep: 7, half: 2.55, hoog: 2.8, deur: 0.5, deurhoog: 2.15 };
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  etalage1: [0.12, 0.62, -2.55, -0.72],
  etalage2: [0.12, 0.62, 0.72, 2.55],
  kast1: [0.95, 5.87, -2.55, -2.22],
  kast2: [0.95, 5.87, 2.22, 2.55],
  tafel: [2.1, 3.4, -0.5, 0.4],
  balie: [5.0, 5.6, -1.05, 1.05],
  rek: [6.72, 7, -1.5, 1.1],
  dozen: [6.4, 7, 1.45, 2.3],
};
export const AFDELINGEN = 6, // dieren, sprookjes en ruimte links, koken, boerderij en reizen rechts
  RIJ = 4, // boeken met de kaft naar voren, per afdeling
  VAK = 1.64, // breedte van een afdeling
  KAST0 = 0.95; // hier begint de eerste kast
/** onderwerp en kleur van boek nr; in een afdeling heeft elk boek een andere kleur */
export const onderwerp = (nr) => Math.floor(nr / RIJ);
export const kleur = (nr) => (onderwerp(nr) * 2 + (nr % RIJ) * (onderwerp(nr) % 2 ? 1 : 5) + 6) % 6;
/** waar boek nr in de kast staat: diepte, en links (-1) of rechts (1) */
export function kastplek(nr) {
  const a = onderwerp(nr);
  return [KAST0 + (a % 3) * VAK + VAK * ((nr % RIJ) * 0.235 + 0.147), a < 3 ? -1 : 1];
}
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  boek: Array.from({ length: AFDELINGEN * RIJ }, (_, nr) => {
    const [l, s] = kastplek(nr);
    return [l, s * 1.62, 0.55];
  }),
  kassa: [6.1, 0.55, 0.6],
  inpak: [6.1, -0.55, 0.6],
  doos: [6.12, 1.75, 0.6],
};
const BREED = 0.22,
  STA = [4.6, 0.5];

/** staat hier iets vast, in maten van de winkel */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat een klant wil: { boek, cadeau } */
export function wens(nr) {
  // zo komt elk boek een keer aan de beurt voordat er een terugkomt
  return { boek: (nr * 11 + 17) % (AFDELINGEN * RIJ), cadeau: nr % 2 === 1 };
}
/** binnen zoveel tellen ben je vlug */
export const vlugIn = (cadeau) => (cadeau ? 38 : 28);
/** zo lang zoek je zelf; daarna wijst de pijl de kast aan */
export const HINT = 12;
export const STAPPEN = ['papier', 'vouw', 'strik'];

export class Boekwinkel extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.kast = Array(AFDELINGEN * RIJ).fill(true); // wat er met de kaft naar voren staat
    this.doos = []; // nieuwe boeken voor de lege plekken
    this.hand = null; // het nummer van het boek dat je vasthebt
    this.pakje = null; // op de balie: { boek, stap }
  }
  nieuw(nr) {
    return {
      ...wens(nr),
      ster: 3,
      pad: [[1, 0], [1.6, 0.9], [3.9, 0.95], [...STA]],
    };
  }
  stop() {
    this.binnen = false;
    this.kast.fill(true);
    this.doos = [];
    this.hand = this.pakje = null;
    this.geenKlant();
  }
  get wacht() {
    return this.klant?.fase === 'wacht' ? this.klant : null;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wacht: k, hand, pakje, kast, doos } = this;
    if (hand !== null) {
      if (!kast[hand]) yield ['terug', PLEK.boek[hand], hand];
      if (k && !pakje) yield ['toon', PLEK.kassa, hand];
      return;
    }
    if (doos.length) yield ['doos', PLEK.doos];
    if (pakje) {
      if (k.cadeau && pakje.stap < 3) yield [STAPPEN[pakje.stap], PLEK.inpak];
      else yield ['reken', PLEK.kassa];
    } else if (k) for (let i = 0; i < kast.length; i++) if (kast[i]) yield ['pak', PLEK.boek[i], i];
  }
  /** geeft [wat, soort of sterren, vlug, ster, cadeau] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, i] = w,
      { wacht: k, kast, doos } = this;
    if (wat === 'pak') {
      kast[i] = false;
      this.hand = i;
    } else if (wat === 'terug') {
      kast[i] = true;
      this.hand = null;
    } else if (wat === 'doos') this.hand = doos.shift();
    else if (wat === 'toon') {
      const goed = i === k.boek;
      if (goed) {
        this.pakje = { boek: i, stap: 0 };
        this.hand = null;
      } else k.ster = Math.max(1, k.ster - 1);
      return [wat, goed];
    } else if (STAPPEN.includes(wat)) this.pakje.stap++;
    else if (wat === 'reken') {
      doos.push(k.boek);
      Object.assign(k, {
        fase: 'weg',
        pakje: this.pakje,
        weg: [
          [3.9, 0.95],
          [1.6, 0.9],
          [1, 0],
          [-1.4, 0],
        ],
      });
      this.pakje = null;
      this.keer++;
      return [wat, k.ster, k.t < vlugIn(k.cadeau), k.ster, k.cadeau];
    }
    return [wat, i];
  }
  /** waar je nu heen moet: [zin, plek, soort] */
  get taak() {
    const { wacht: k, hand, pakje, kast, doos } = this;
    if (hand !== null)
      return k && !pakje && hand === k.boek ? ['toon', PLEK.kassa, hand] : ['terug', PLEK.boek[hand], hand];
    if (pakje) return k.cadeau && pakje.stap < 3 ? [STAPPEN[pakje.stap], PLEK.inpak] : ['reken', PLEK.kassa];
    if (k && kast[k.boek]) return ['pak', k.t > HINT ? PLEK.boek[k.boek] : null, k.boek];
    return doos.length ? ['doos', PLEK.doos] : ['wacht', null];
  }
}
