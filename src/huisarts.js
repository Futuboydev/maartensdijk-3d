// De huisarts aan het Maertensplein, alleen rekenen: een patiënt gaat in de wachtkamer zitten, jij roept hem, pakt wat je nodig hebt,
// onderzoekt op het goede moment en geeft een briefje mee. Weet niets van beeld, geluid of knoppen. Dat hier een huisarts zit klopt; de
// voordeur, de inrichting, de mensen en hun klachten zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

const N = Math.hypot(0.998, 0.062);
/** midden van de voordeur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -634.3, z: 298.1, u: [-0.998 / N, -0.062 / N] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = {
  diep: 8.2,
  half: 4.2,
  hoog: 2.8,
  links: -4.2,
  rechts: 4.2,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-3.65, -1.25],
    [1.25, 3.65],
  ],
};
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  stoelen: [0.9, 3.2, -4.2, -3.55],
  lectuur: [1.55, 2.15, -2.3, -1.7],
  wand: [3.55, 3.67, -4.2, -1.15],
  bureau: [3.6, 4.35, 1.9, 4.2],
  bank: [4.55, 6.65, -3.75, -3.0],
  kast: [7.6, 8.2, -2.1, 2.9],
  weeg: [5.6, 6.2, 3.55, 4.2],
  speel: [1.0, 1.9, 2.4, 3.3],
  plant: [0.25, 0.7, -3.95, -3.5],
  wasbak: [7.5, 8.2, 3.2, 4.2],
};
/** de spullen op de kast, van links naar rechts */
export const SPULLEN = ['thermometer', 'oorlamp', 'stethoscoop', 'bloeddruk', 'pleister'],
  KLACHTEN = ['oor', 'koorts', 'knie', 'hoest', 'duizelig'],
  /** wat je bij elke klacht nodig hebt */
  NODIG = { oor: 'oorlamp', koorts: 'thermometer', knie: 'pleister', hoest: 'stethoscoop', duizelig: 'bloeddruk' },
  MIDDEN = [-1.6, -0.6, 0.4, 1.4, 2.4];
export const STOEL = [2.05, -3.5], // hier wacht de patiënt
  BANK = [5.6, -2.95]; // en hier zit hij als jij hem onderzoekt
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  bureau: [4.85, 2.9, 0.85],
  patient: [5.6, -2.0, 0.85],
  ...Object.fromEntries(SPULLEN.map((s, i) => [s, [7.05, MIDDEN[i], 0.5]])),
};
export const SLAG = 3, // zoveel tellen doet de wijzer over een kant op
  BREEDTE = 0.28, // zo breed is het groene stuk, van de hele balk
  VLUG = 60; // binnen zoveel tellen ben je vlug
const DIK = 0.1; // de speler zelf is al ruim een kwart meter breed

/** staat hier iets vast, in maten van de praktijk */
export function vastIn(l, r) {
  const b = DIK;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (r < ZAAL.links + b || r > ZAAL.rechts - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** waar de wijzer staat, 0 tot 1: heen en weer */
export const wijzer = (tel) => 1 - Math.abs(1 - ((tel / SLAG) % 2));
/** wie er komt: { klacht, groen: het midden van het groene stuk } */
export const patient = (nr) => ({ klacht: KLACHTEN[nr % 5], groen: 0.3 + 0.1 * ((nr * 3 + 2) % 5) });

export class Huisarts extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    this.hand = null; // wat je vasthoudt: een van de SPULLEN, of 'briefje'
    this.meet = null; // tellen sinds de wijzer loopt
  }
  nieuw(nr) {
    return {
      ...patient(nr),
      ster: 3,
      werk: 'roep',
      plek: 'stoel',
      zit: 0.001, // nooit helemaal 0: dan kijkt hij niet vanzelf jouw kant op
      naar: null,
      pad: [[1.0, 0], [1.2, -2.6], [STOEL[0], -2.75], STOEL],
    };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  /** de patiënt als hij zit en op jou wacht */
  get wacht() {
    const { klant: k } = this;
    return k?.fase === 'wacht' && !k.naar && k.zit >= 1 ? k : null;
  }
  /** waar de wijzer nu staat, of niets */
  get stand() {
    return this.meet == null ? null : wijzer(this.meet);
  }
  /** ook 'klacht' als de patiënt op de bank zit */
  tik(dt, s) {
    // wie nog zit, staat eerst op en loopt dan pas weg
    const op = this.klant?.fase === 'weg' && this.klant.zit > 0.3;
    if (op) this.klant.zit -= dt * 2;
    const uit = op ? [] : super.tik(dt, s),
      k = this.klant;
    if (!this.binnen || !k) return uit;
    if (k.fase === 'weg') k.zit = Math.max(0.001, k.zit - dt * 2.5);
    if (k.fase === 'wacht') {
      if (k.naar) {
        // eerst opstaan, dan lopen
        if (k.zit > 0.3) k.zit = Math.max(0.001, k.zit - dt * 2);
        else {
          k.zit = Math.max(0.001, k.zit - dt * 2);
          if (this.loop(k, k.naar, dt, Math.PI / 2)) k.naar = null;
        }
      } else if (k.zit < 1) {
        const was = k.zit;
        this.draai(k, dt, Math.PI / 2);
        k.loopt = Math.max(0, k.loopt - dt * 4);
        if (Math.abs(k.h - Math.PI / 2) < 0.1) k.zit = Math.min(1, k.zit + dt * 1.6);
        if (was < 1 && k.zit >= 1 && k.plek === 'bank') uit.push('klacht');
      }
    }
    const [l, r] = this.plek(s),
      [a, b, d] = PLEK.patient;
    if (this.wacht?.werk !== 'meet' || Math.hypot(l - a, r - b) > d + 0.15) this.meet = null;
    else this.meet = (this.meet ?? 0) + dt;
    return uit;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wacht: k } = this;
    if (!k) return;
    if (k.werk === 'roep' || k.werk === 'print') yield [k.werk, PLEK.bureau];
    else if (k.werk === 'haal') for (const s of SPULLEN) yield ['pak', PLEK[s], s];
    else if (k.werk === 'geef' || this.meet != null) yield [k.werk, PLEK.patient, k.klacht];
  }
  /** geeft [wat, goed, …] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      k = this.klant,
      mis = (...q) => ((k.ster = Math.max(1, k.ster - 1)), [wat, false, ...q]);
    if (wat === 'roep') {
      k.werk = 'haal';
      k.plek = 'bank';
      k.naar = [[2.05, -2.75], [2.9, -0.55], [4.6, -0.5], [5.6, -1.4], [...BANK]];
    } else if (wat === 'pak') {
      if (soort !== NODIG[k.klacht]) return mis(soort);
      this.hand = soort;
      k.werk = 'meet';
    } else if (wat === 'meet') {
      if (Math.abs(this.stand - k.groen) > BREEDTE / 2) return mis();
      this.leeg();
      k.werk = 'print';
    } else if (wat === 'print') {
      this.hand = 'briefje';
      k.werk = 'geef';
    } else {
      this.leeg();
      this.keer++;
      Object.assign(k, {
        fase: 'weg',
        weg: [
          [5.6, -1.4],
          [4.6, -0.5],
          [1.2, 0],
          [-1.4, 0],
        ],
      });
      return [wat, true, k.t < VLUG, k.ster];
    }
    return [wat, true];
  }
  /** waar je nu heen moet: [zin, plek] */
  get taak() {
    const { klant: k, wacht } = this;
    if (k?.fase === 'wacht' && k.werk === 'haal' && !wacht) return ['loopt', null];
    if (!wacht) return ['wacht', null];
    if (k.werk === 'haal') return ['pak', PLEK[NODIG[k.klacht]]];
    return [k.werk, k.werk === 'roep' || k.werk === 'print' ? PLEK.bureau : PLEK.patient];
  }
}
