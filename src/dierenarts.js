// De dierenarts aan de Dorpsweg, alleen rekenen: naar het hart luisteren en vijf slagen tellen, het goede middel pakken, behandelen en
// iets lekkers geven. Weet niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; dat hier een dierenarts zit, de
// inrichting, de mensen en de dieren zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -315.14, z: 5.905, u: [-0.130124, 0.991498] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = {
  diep: 7.7,
  half: 3.4,
  links: -3.4,
  rechts: 3.4,
  hoog: 2.8,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-3.2, -0.6],
    [0.6, 3.2],
  ],
};
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  tafel: [4.3, 4.95, -0.75, 0.75],
  bank: [7.05, 7.7, -3.4, 3.4],
  stoelen: [0.9, 2.8, -3.4, -2.8],
  balie: [1.5, 2.15, 1.7, 3.4],
  hokken: [4.5, 6.2, 2.75, 3.4],
  voer: [3.5, 5.6, -3.4, -3.02],
  plant: [0.25, 0.7, -3.25, -2.8],
};
export const DIEREN = ['hond', 'poes', 'konijn'],
  /** wat een dier kan hebben, en wat ervoor helpt */
  KWALEN = ['mank', 'prik', 'vlooien', 'teek'],
  MIDDEL = { mank: 'verband', prik: 'spuit', vlooien: 'kam', teek: 'tang' },
  LEKKER = { hond: 'bot', poes: 'vis', konijn: 'wortel' };
const MIDDELEN = Object.values(MIDDEL),
  LEKKERS = Object.values(LEKKER);
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  tafel: [5.5, 0, 0.7],
  luisteraar: [6.5, -2.6, 0.55],
  verband: [6.5, -1.8, 0.55],
  spuit: [6.5, -1.15, 0.55],
  kam: [6.5, -0.5, 0.55],
  tang: [6.5, 0.15, 0.55],
  bot: [6.5, 0.9, 0.55],
  vis: [6.5, 1.5, 0.55],
  wortel: [6.5, 2.1, 0.55],
};
export const EET = 2, // tellen dat het dier kauwt
  TEL = 5, // zoveel slagen tel je
  TE = 9, // dan houdt het vanzelf op
  SLAG = { hond: 1.05, poes: 0.85, konijn: 0.7 }; // tellen tussen twee slagen; langzamer dan echt, anders is het niet te tellen
const BREED = 0.1, // de speler zelf is al ruim een kwart meter breed
  STA = [3.72, 0];

/** staat hier iets vast, in maten van de praktijk */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wie er komt: { dier, kwaal, kleur }; elke twaalf keer alles een keer */
export function patient(nr) {
  return { dier: DIEREN[nr % 3], kwaal: KWALEN[nr % 4], kleur: Math.floor(nr / 3) % 3 };
}
/** binnen zoveel tellen ben je vlug */
export const VLUG = 40;

export class Dierenarts extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    this.hand = null; // wat je vasthoudt
    this.hoort = null; // tellen sinds je luistert
    this.slagen = 0;
  }
  nieuw(nr) {
    return { ...patient(nr), ster: 3, gehoord: false, beter: false, pad: [[1.2, 0], [2.6, 0], [...STA]] };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  get wacht() {
    return this.klant?.fase === 'wacht' ? this.klant : null;
  }
  /** ook 'hart' bij elke slag, en 'telang' als je te lang luistert */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      k = this.wacht,
      e = this.klant;
    // eerst het lekkers op, dan pas naar huis
    if (e?.fase === 'eet' && (e.eet += dt) > EET) e.fase = 'weg';
    if (!this.binnen || !k || this.hoort == null) return uit;
    this.hoort += dt;
    const n = Math.floor(this.hoort / SLAG[k.dier]);
    if (n > this.slagen) {
      this.slagen = n;
      if (n > TE) {
        this.gehoord(k);
        uit.push('telang');
      } else uit.push('hart');
    }
    return uit;
  }
  gehoord(k) {
    const goed = this.slagen === TEL;
    k.ster -= !goed;
    k.gehoord = true;
    this.leeg();
    return goed;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wacht: k, hand: h } = this;
    if (!k) return;
    if (!k.gehoord) {
      if (h) yield [this.hoort == null ? 'luister' : 'stop', PLEK.tafel];
      else yield ['pak', PLEK.luisteraar, 'luisteraar'];
      return;
    }
    const rij = k.beter ? LEKKERS : MIDDELEN;
    if (h) yield [k.beter ? 'geef' : 'behandel', PLEK.tafel, h];
    for (const s of rij) if (s !== h) yield ['pak', PLEK[s], s];
  }
  /** geeft [wat, soort of goed, vlug, ster] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      k = this.klant;
    if (wat === 'pak') this.hand = soort;
    else if (wat === 'luister') {
      this.hoort = 0;
      this.slagen = 0;
    } else if (wat === 'stop') return [wat, this.gehoord(k)];
    else if (wat === 'behandel') {
      const goed = soort === MIDDEL[k.kwaal];
      this.hand = null;
      if (goed) k.beter = true;
      else k.ster = Math.max(1, k.ster - 1);
      return [wat, goed, soort];
    } else if (wat === 'geef') {
      const goed = soort === LEKKER[k.dier];
      k.ster = Math.max(1, k.ster - !goed);
      Object.assign(k, {
        fase: 'eet',
        eet: 0,
        weg: [
          [2.6, 0],
          [1.2, 0],
          [-1.4, 0],
        ],
      });
      this.leeg();
      this.keer++;
      return [wat, goed, k.t < VLUG, k.ster];
    }
    return [wat, soort];
  }
  /** waar je nu heen moet: [zin, plek, soort] */
  get taak() {
    const { wacht: k, hand: h } = this;
    if (!k) return ['wacht', null];
    if (!k.gehoord) {
      if (!h) return ['pakluister', PLEK.luisteraar];
      return [this.hoort == null ? 'luister' : 'tel', PLEK.tafel];
    }
    const s = k.beter ? LEKKER[k.dier] : MIDDEL[k.kwaal];
    return h === s ? [k.beter ? 'geef' : 'behandel', PLEK.tafel, s] : ['pak', PLEK[s], s];
  }
}
