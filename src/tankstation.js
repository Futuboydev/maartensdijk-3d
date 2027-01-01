// De winkel van het tankstation, alleen rekenen: een klant heeft getankt en wil er iets bij. Je pakt het, tikt de goede pomp aan op de
// kassa en rekent af. Weet niets van beeld, geluid of knoppen. Waar het gebouw staat komt uit de BAG, zie tankplek.js; hoe het er
// binnen uitziet, de prijzen en de mensen zijn verzonnen.
import { HOEK, INGANG, uit } from './tankplek.js';
import { maten, Winkel } from './winkelbaas.js';

const [X, Z] = uit(0, INGANG),
  LANG = Math.hypot(HOEK.c, HOEK.d);
/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: X, z: Z, u: [-HOEK.c / LANG, -HOEK.d / LANG] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = {
  diep: 7.4,
  half: 3,
  hoog: 2.9,
  links: -3,
  rechts: 3,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-2.6, -0.8],
    [0.8, 2.6],
  ],
};
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  balie: [2.4, 4.9, 1.35, 1.95],
  koeling: [6.75, 7.4, -1.65, 1.1],
  koffie: [6.85, 7.4, 1.4, 2.9],
  broodjes: [4.7, 6.3, -3, -2.45],
  autospul: [1.2, 4.0, -3, -2.6],
  eiland: [2.47, 4.9, -1.3, -0.6],
  krant: [0.45, 0.95, 1.1, 2.5],
  achter: [2.4, 4.9, 2.86, 3],
};
export const WAREN = ['koffie', 'water', 'broodje', 'vloeistof', 'snoep'];
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  balie: [3.7, 2.4, 0.85],
  koffie: [6.1, 2.0, 0.8],
  water: [6.15, -0.3, 0.8],
  broodje: [5.5, -1.95, 0.8],
  vloeistof: [2.5, -2.05, 0.9],
  snoep: [3.75, -0.1, 0.7],
};
export const POMPEN = 6,
  TEMPO = 0.85, // zoveel tellen licht een pomp op
  VOL = 5, // zo lang duurt het voor een beker overloopt
  GOED = [0.66, 0.88], // tussen de streepjes is hij vol genoeg
  VLUG = 40; // binnen zoveel tellen ben je vlug
const BREED = 0.1, // de speler zelf is al ruim een kwart meter breed
  WENS = ['koffie', 'water', 'was', 'broodje', 'vloeistof', 'snoep'],
  PRIJS = { koffie: 2.5, water: 1.75, was: 9.5, broodje: 3.95, vloeistof: 5.25, snoep: 1.95 };

/** staat hier iets vast, in maten van de winkel */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (r < ZAAL.links + b || r > ZAAL.rechts - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wie er komt: { waar: wat hij erbij wil, pomp: 0 tot en met 5 } */
export const bezoeker = (nr) => ({ waar: WENS[nr % 6], pomp: (nr * 5 + 3 + Math.floor(nr / 6)) % POMPEN });
/** wat er op elke pomp staat, in hele centen; bij elke klant anders */
export const stand = (nr) => Array.from({ length: POMPEN }, (_, i) => 1830 + ((nr * 1733 + i * 2719 + 611) % 6400));
export const totaal = (nr) => {
  const { waar, pomp } = bezoeker(nr);
  return stand(nr)[pomp] + Math.round(PRIJS[waar] * 100);
};

export class Tankstation extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    this.hand = null; // wat je vasthoudt
    this.vul = null; // hoe vol de beker is, 0 tot 1
    this.zoekt = null; // tellen sinds je bij de kassa staat om een pomp te kiezen
  }
  nieuw(nr) {
    return {
      ...bezoeker(nr),
      ster: 3,
      werk: 'pak',
      pad: [
        [1.2, 0],
        [2.6, 0.45],
        [3.7, 0.92],
      ],
    };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  get wacht() {
    return this.klant?.fase === 'wacht' ? this.klant : null;
  }
  /** de pomp die nu oplicht, of niets */
  get pomp() {
    return this.zoekt == null ? null : Math.floor(this.zoekt / TEMPO) % POMPEN;
  }
  /** ook 'tik' bij elke volgende pomp, 'vol' als de beker tussen de streepjes is en 'over' als hij overloopt */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      k = this.wacht;
    if (!this.binnen) return uit;
    const [l, r] = this.plek(s),
      bij = ([a, b, d]) => Math.hypot(l - a, r - b) < d + 0.15;
    if (this.vul != null) {
      const was = this.vul;
      this.vul += dt / VOL;
      if (!k) this.vul = null;
      else if (was < GOED[0] && this.vul >= GOED[0]) uit.push('vol');
      else if (this.vul >= 1) {
        this.vul = null;
        k.ster = Math.max(1, k.ster - 1);
        uit.push('over');
      }
    }
    if (k?.werk !== 'pomp' || !bij(PLEK.balie)) this.zoekt = null;
    else {
      const eerst = this.pomp;
      this.zoekt = (this.zoekt ?? 0) + dt;
      if (eerst != null && this.pomp !== eerst) uit.push('tik');
    }
    return uit;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wacht: k } = this;
    if (!k) return;
    if (k.werk === 'pomp') {
      if (this.pomp != null) yield ['kies', PLEK.balie];
    } else if (k.werk === 'reken') yield ['reken', PLEK.balie];
    else if (this.vul != null) yield ['stop', PLEK.koffie];
    else {
      for (const w of WAREN) yield ['pak', PLEK[w], w];
      if (k.waar === 'was') yield ['code', PLEK.balie];
    }
  }
  /** geeft [wat, goed, …] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      k = this.klant,
      mis = (...q) => ((k.ster = Math.max(1, k.ster - 1)), [wat, false, ...q]);
    if (wat === 'pak') {
      if (soort !== k.waar) return mis(soort);
      if (soort === 'koffie') {
        this.vul = 0;
        return ['zet', true];
      }
    } else if (wat === 'stop') {
      const v = this.vul;
      if (v < GOED[0]) return mis(); // hij loopt gewoon door
      this.vul = null;
      if (v > GOED[1]) k.ster = Math.max(1, k.ster - 1); // tot de rand: het kan nog net
    } else if (wat === 'kies') {
      if (this.pomp !== k.pomp) return mis(this.pomp);
      this.zoekt = null;
      k.werk = 'reken';
      return [wat, true];
    } else if (wat === 'reken') {
      this.leeg();
      this.keer++;
      Object.assign(k, {
        fase: 'weg',
        weg: [
          [2.6, 0.45],
          [1.2, 0],
          [-1.4, 0],
        ],
      });
      return [wat, true, k.t < VLUG, k.ster];
    }
    // pak, stop of code: je hebt het
    this.hand = k.waar;
    k.werk = 'pomp';
    return [wat, true];
  }
  /** waar je nu heen moet: [zin, plek] */
  get taak() {
    const { wacht: k } = this;
    if (!k) return ['wacht', null];
    if (k.werk === 'pomp') return ['kies', PLEK.balie];
    if (k.werk === 'reken') return ['reken', PLEK.balie];
    if (this.vul != null) return ['stop', PLEK.koffie];
    return k.waar === 'was' ? ['code', PLEK.balie] : ['pak', PLEK[k.waar]];
  }
}
