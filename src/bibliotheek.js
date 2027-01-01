// De bibliotheek in De Vierstee, alleen rekenen: iemand zoekt een boek of brengt er een terug. Je zoekt de goede kast, schuift langs de
// letters en scant het boek aan de balie. Weet niets van beeld, geluid of knoppen. De ingang is de echte van het gebouw; hoe het er
// binnen uitziet, de boeken en de mensen zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

/** midden van de rechter glazen deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -748.861, z: 144.647, u: [-0.94336, -0.33176] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = {
  diep: 11,
  half: 6.5,
  links: -4.5,
  rechts: 6.5,
  hoog: 3.1,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-1.4, -0.6],
    [0.6, 1.4],
  ],
};
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  balie: [2.2, 2.9, 2.1, 4.5],
  kar: [3.35, 4.15, 5.0, 5.45],
  kasten: [10.62, 11, -4.5, 5.5],
  plant: [10.3, 10.8, 5.75, 6.25],
  links: [3.9, 9.9, -4.5, -4.14],
  rechts: [1.2, 5.4, 6.14, 6.5],
  zoek: [6.0, 9.0, 5.85, 6.5],
  laag1: [5.0, 5.5, -3.0, -0.8],
  laag2: [7.4, 7.9, -3.0, -0.8],
  tafel: [5.75, 7.75, 2.0, 3.9],
  bakken: [0.6, 1.1, -4.1, -2.5],
  zak1: [1.85, 2.6, -3.9, -3.15],
  zak2: [2.3, 3.05, -2.6, -1.85],
};
/** de vijf kasten achterin, van links naar rechts, en de letters op de plank */
export const KASTEN = ['dieren', 'ruimte', 'sport', 'koken', 'sprookjes'],
  LETTERS = ['A', 'D', 'G', 'K', 'M', 'P', 'S', 'V'],
  /** midden van elke kast naar rechts, hoe breed hij is, en de breedte van een letter */
  MIDDEN = [-3.5, -1.5, 0.5, 2.5, 4.5],
  KASTBREED = 1.84,
  VAK = 0.22;
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  balie: [3.5, 2.9, 0.8],
  ...Object.fromEntries(KASTEN.map((k, i) => [k, [9.75, MIDDEN[i], 0.85]])),
};
export const TEMPO = 0.8, // zoveel tellen staat je vinger bij een letter
  VLUG = 50; // binnen zoveel tellen ben je vlug
const BREED = 0.1; // de speler zelf is al ruim een kwart meter breed

/** staat hier iets vast, in maten van de bibliotheek */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (r < ZAAL.links + b || r > ZAAL.rechts - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** bij welke letter je vinger is: heen en weer langs de plank */
export function letterbij(tel) {
  const n = LETTERS.length,
    i = Math.floor(tel / TEMPO) % (2 * n);
  return i < n ? i : 2 * n - 1 - i;
}
/** wie er komt: { soort: leen of breng, kast, letter } */
export const bezoeker = (nr) => ({
  soort: nr % 3 === 2 ? 'breng' : 'leen',
  kast: KASTEN[(nr * 2) % 5],
  letter: (nr * 3 + 3) % LETTERS.length,
});

export class Bibliotheek extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    this.hand = null; // het boek dat je vasthoudt: { kast, letter }
    this.zoekt = null; // tellen sinds je langs de plank gaat
    this.kast = null; // bij welke kast
  }
  nieuw(nr) {
    const b = bezoeker(nr);
    return {
      ...b,
      ster: 3,
      werk: b.soort === 'leen' ? 'zoek' : 'neem',
      pad: [
        [1.1, 0],
        [1.5, 1.4],
        [1.62, 2.9],
      ],
    };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  /** links ervan zijn de deuren van de sporthal, en die vertelt daar zelf waar je bent */
  dichtbij(x, z) {
    return super.dichtbij(x, z) && this.plek({ x, z })[1] > -1.47;
  }
  get wacht() {
    return this.klant?.fase === 'wacht' ? this.klant : null;
  }
  /** de letter waar je vinger nu is, of niets */
  get letter() {
    return this.zoekt == null ? null : letterbij(this.zoekt);
  }
  /** ook 'tik' bij elke volgende letter */
  tik(dt, s) {
    const uit = super.tik(dt, s);
    if (!this.binnen || this.zoekt == null) return uit;
    const eerst = this.letter,
      [l, r] = this.plek(s),
      [a, b, d] = PLEK[this.kast];
    this.zoekt += dt;
    if (!this.wacht || Math.hypot(l - a, r - b) > d + 0.2) this.zoekt = this.kast = null;
    else if (this.letter !== eerst) uit.push('tik');
    return uit;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wacht: k } = this;
    if (!k) return;
    const { werk } = k;
    if (werk === 'zoek' || werk === 'zet') {
      for (const s of KASTEN)
        yield this.kast === s ? [werk === 'zoek' ? 'pak' : 'zet', PLEK[s], s] : ['kijk', PLEK[s], s];
    } else yield [werk, PLEK.balie]; // neem, scan of geef
  }
  /** geeft [wat, goed, vlug, ster] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      k = this.klant;
    if (wat === 'kijk') {
      const goed = soort === k.kast;
      if (goed) {
        this.zoekt = 0;
        this.kast = soort;
      } else k.ster = Math.max(1, k.ster - 1);
      return [wat, goed, soort];
    }
    if (wat === 'pak' || wat === 'zet') {
      const { letter } = this,
        goed = letter === k.letter;
      if (!goed) {
        k.ster = Math.max(1, k.ster - 1);
        return [wat, false, letter];
      }
      this.zoekt = this.kast = null;
      if (wat === 'zet') return [wat, true, ...this.klaar(k)];
      this.hand = { kast: soort, letter };
      k.werk = 'scan';
      return [wat, true, letter];
    }
    if (wat === 'neem') {
      this.hand = { kast: k.kast, letter: k.letter };
      k.werk = 'scan';
    } else if (wat === 'scan') k.werk = k.soort === 'leen' ? 'geef' : 'zet';
    else if (wat === 'geef') return [wat, true, ...this.klaar(k)];
    return [wat, true];
  }
  klaar(k) {
    this.leeg();
    this.keer++;
    Object.assign(k, {
      fase: 'weg',
      weg: [
        [1.5, 1.4],
        [1.1, 0],
        [-1.4, 0],
      ],
    });
    return [k.t < VLUG, k.ster];
  }
  /** waar je nu heen moet: [zin, plek] */
  get taak() {
    const { wacht: k } = this;
    if (!k) return ['wacht', null];
    const { werk } = k;
    if (werk === 'zoek' || werk === 'zet') {
      if (this.kast !== k.kast) return ['kijk', PLEK[k.kast]];
      return [werk === 'zoek' ? 'pak' : 'zet', PLEK[k.kast]];
    }
    return [werk, PLEK.balie];
  }
}
