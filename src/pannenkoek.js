// Het pannenkoekenhuis op de hoek van de Dorpsweg, alleen rekenen: beslag kloppen, bakken, omhoog gooien en weer vangen, stroop of suiker
// erop, naar de tafel brengen en afrekenen. Weet niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; alles binnen, de
// kaart en de gasten zijn verzonnen.
import { Eetzaal, STOEL } from './eetzaal.js';
import { maten } from './winkelbaas.js';

/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -112.755, z: 33.035, u: [0.9656, 0.26003] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = {
  diep: 7.8,
  half: 2.9,
  links: -2.9,
  rechts: 2.9,
  hoog: 2.9,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-2.8, -0.6],
    [0.6, 2.8],
  ],
};
/** midden van de tafels; de gast zit aan de kant van het raam en kijkt naar de keuken */
export const TAFELS = [
  [1.75, 1.9],
  [1.75, -1.9],
  [3.5, -1.9],
];
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  toonbank: [4.75, 5.4, -2.9, 1.35],
  fornuis: [7.1, 7.8, -2.9, 2.9],
  schouw: [3.1, 4.3, 2.5, 2.9],
  ...Object.fromEntries(
    TAFELS.flatMap(([l, r], i) => [
      ['tafel' + i, [l - 0.36, l + 0.36, r - 0.36, r + 0.36]],
      ...[-1, 1].map((s) => ['stoel' + i + s, [l + s * STOEL - 0.2, l + s * STOEL + 0.2, r - 0.2, r + 0.2]]),
    ]),
  ),
};
export const BELEG = ['appel', 'spek', 'kaas', 'rozijn'],
  TOP = ['stroop', 'suiker'],
  PAN = -0.3, // naar rechts
  KOM = -1.15,
  BAK = BELEG.map((_, i) => 0.5 + 0.42 * i);
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  kom: [6.7, KOM, 0.5],
  pan: [6.7, PAN, 0.45],
  ...Object.fromEntries(BELEG.map((q, i) => [q, [6.7, BAK[i], 0.45]])),
  stroop: [5.8, -1.3, 0.45],
  suiker: [5.8, -0.5, 0.45],
  ...Object.fromEntries(TAFELS.map(([l, r], i) => ['tafel' + i, [l, r - Math.sign(r) * 0.78, 0.55]])),
};
export const KLOP = 2,
  GOED = [7, 14], // tellen op een kant: eerder is hij bleek, later te donker
  VAST = 3, // zo lang is het beslag nog nat
  ZWART = 20,
  VLUCHT = 1.5, // zo lang is hij in de lucht
  VANG = 0.95; // en vanaf hier kun je hem vangen
const KAART = [
    [['spek'], 'stroop'],
    [['appel'], 'suiker'],
    [['kaas'], 'stroop'],
    [['appel', 'rozijn'], 'suiker'],
    [['spek', 'kaas'], 'stroop'],
    [['rozijn'], 'suiker'],
    [['spek', 'appel'], 'stroop'],
  ],
  BREED = 0.1; // de speler zelf is al ruim een kwart meter breed

/** staat hier iets vast, in maten van de zaal */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat de gast wil: wat er in moet, en wat erop */
export const wens = (nr) => {
  const [beleg, top] = KAART[nr % KAART.length];
  return { beleg, top };
};
/** hoe een gast naar zijn stoel loopt */
const pad = (i) => {
  const [l, r] = TAFELS[i],
    s = l - STOEL;
  return [
    [s, 0],
    [s, r],
  ];
};
/** binnen zoveel tellen ben je vlug */
export const vlugIn = (n) => 46 + 5 * n;
/** van een kant: 0 = goed, 1 = bleek of te donker, 2 = verbrand */
export const mis = (gaar) => (gaar > ZWART ? 2 : gaar < GOED[0] || gaar > GOED[1] ? 1 : 0);

export class Pannenkoekenhuis extends Eetzaal {
  constructor() {
    super(DEUR, vastIn, pad);
    this.leeg();
  }
  leeg() {
    // wat je maakt: { plek: 'kom' | 'pan' | 'bord' | 'tafel', klop, gaar: [onder, boven], kant, lucht, beleg, scheef, top }
    this.koek = null;
    this.vuil.clear();
  }
  nieuw(nr) {
    return { ...wens(nr), ...this.gast(nr) };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  /** ook 'gaar' en 'donker' voor de kant die bakt, en 'plof' als je hem niet vangt */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      { koek: p } = this;
    if (!this.binnen || p?.plek !== 'pan') return uit;
    if (p.lucht) {
      p.lucht += dt;
      if (p.lucht > VLUCHT) {
        this.neer(true);
        uit.push('plof');
      }
      return uit;
    }
    const was = p.gaar[p.kant],
      nu = (p.gaar[p.kant] += dt);
    if (was < GOED[0] && nu >= GOED[0]) uit.push('gaar');
    if (was < GOED[1] && nu >= GOED[1]) uit.push('donker');
    return uit;
  }
  /** hij komt op zijn andere kant terug in de pan */
  neer(scheef) {
    Object.assign(this.koek, { lucht: 0, kant: 1, scheef });
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { klant: k, koek: p, vuil } = this;
    if (k?.fase === 'klaar') yield ['reken', PLEK['tafel' + k.tafel]];
    if (!p || p.plek === 'tafel') for (const i of vuil) yield ['ruim', PLEK['tafel' + i], i];
    if (!this.wacht) return;
    if (!p) yield ['klop', PLEK.kom];
    else if (p.plek === 'kom') yield p.klop < KLOP ? ['klop', PLEK.kom] : ['giet', PLEK.pan];
    else if (p.plek === 'pan') {
      if (p.lucht) yield ['vang', PLEK.pan];
      else if (p.gaar[p.kant] > VAST) yield [p.kant ? 'haal' : 'gooi', PLEK.pan];
      if (!p.kant && !p.lucht) for (const q of BELEG) if (!p.beleg.includes(q)) yield ['beleg', PLEK[q], q];
    } else if (!p.top) for (const q of TOP) yield ['top', PLEK[q], q];
    else yield ['breng', PLEK['tafel' + k.tafel]];
  }
  /** geeft [wat, goed of sterren, vlug, ster, schoon] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      { klant: k, koek: p } = this;
    if (wat === 'ruim') this.vuil.delete(soort);
    else if (wat === 'reken') {
      const uit = [wat, k.ster, k.t < vlugIn(k.beleg.length), k.ster, !this.vuil.size];
      this.koek = null;
      this.sta();
      return uit;
    } else if (wat === 'klop') {
      this.koek ||= { plek: 'kom', klop: 0, gaar: [0, 0], kant: 0, lucht: 0, beleg: [], scheef: false, top: null };
      this.koek.klop++;
    } else if (wat === 'giet') p.plek = 'pan';
    else if (wat === 'beleg') {
      p.beleg.push(soort);
      return [wat, k.beleg.includes(soort), soort];
    } else if (wat === 'gooi') {
      p.lucht = 0.001;
      return [wat, mis(p.gaar[0])];
    } else if (wat === 'vang') {
      const goed = p.lucht >= VANG;
      this.neer(!goed);
      return [wat, goed];
    } else if (wat === 'haal') {
      p.plek = 'bord';
      return [wat, mis(p.gaar[0]) + mis(p.gaar[1])];
    } else if (wat === 'top') {
      p.top = soort;
      return [wat, soort === k.top, soort];
    } else if (wat === 'breng') {
      p.plek = 'tafel';
      k.fase = 'eet';
      const fout =
        mis(p.gaar[0]) +
        mis(p.gaar[1]) +
        p.scheef +
        (p.top !== k.top) +
        k.beleg.filter((q) => !p.beleg.includes(q)).length +
        p.beleg.filter((q) => !k.beleg.includes(q)).length;
      k.ster = Math.max(1, 3 - fout);
      return [wat, k.ster];
    }
    return [wat, soort];
  }
  /** waar je nu heen moet: [zin, plek, soort] */
  get taak() {
    const { klant: k, koek: p, vuil } = this;
    if (k?.fase === 'klaar') return ['reken', PLEK['tafel' + k.tafel]];
    if (!this.wacht) {
      const [i] = vuil;
      return i !== undefined ? ['ruim', PLEK['tafel' + i], i] : [k?.fase === 'eet' ? 'eet' : 'wacht', null];
    }
    if (!p) return ['klop', PLEK.kom];
    if (p.plek === 'kom') return p.klop < KLOP ? ['klop', PLEK.kom] : ['giet', PLEK.pan];
    if (p.plek === 'pan') {
      if (p.lucht) return ['vang', PLEK.pan];
      const nog = k.beleg.find((q) => !p.beleg.includes(q));
      if (!p.kant && nog) return ['beleg', PLEK[nog], nog];
      return [p.gaar[p.kant] < GOED[0] ? 'bakt' : p.kant ? 'haal' : 'gooi', PLEK.pan];
    }
    return p.top ? ['breng', PLEK['tafel' + k.tafel]] : ['top', PLEK[k.top], k.top];
  }
}
