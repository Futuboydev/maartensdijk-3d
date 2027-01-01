// Het eethuis aan het Maertensplein, alleen rekenen: deeg uitrollen, saus, kaas en beleg, bakken in de steenoven, snijden, naar de tafel
// brengen en afrekenen. Weet niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; alles binnen, de kaart en de gasten
// zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -578.362, z: 249.044, u: [-0.94114, -0.33802] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

/** de deur zit links in de pui */
export const ZAAL = {
  diep: 7.6,
  half: 3.05,
  links: -1.5,
  rechts: 4.6,
  hoog: 2.95,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-1.42, -0.6],
    [0.6, 2.5],
    [2.58, 4.5],
  ],
};
/** midden van de tafels; de gast zit aan de kant van het raam en kijkt naar de keuken */
export const TAFELS = [
  [1.5, 1.7],
  [1.5, 3.6],
  [3.3, 3.7],
];
export const STOEL = 0.62; // zover van het midden van de tafel
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  werkbank: [4.4, 5.1, 0.55, 4.6],
  oven: [6.65, 7.6, 2.0, 4.2],
  plank: [7.2, 7.6, -1.5, 1.6],
  ...Object.fromEntries(
    TAFELS.flatMap(([l, r], i) => [
      ['tafel' + i, [l - 0.36, l + 0.36, r - 0.36, r + 0.36]],
      ...[-1, 1].map((s) => ['stoel' + i + s, [l + s * STOEL - 0.2, l + s * STOEL + 0.2, r - 0.2, r + 0.2]]),
    ]),
  ),
};
export const BELEG = ['salami', 'ham', 'champignon', 'ananas', 'paprika', 'olijf'];
export const BAK = [1.75, 2.16, ...BELEG.map((_, i) => 2.58 + 0.34 * i)]; // naar rechts: saus, kaas en het beleg
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  deeg: [5.52, 1.0, 0.5],
  saus: [5.52, BAK[0], 0.45],
  kaas: [5.52, BAK[1], 0.45],
  ...Object.fromEntries(BELEG.map((q, i) => [q, [5.52, Math.min(BAK[i + 2], 4.2), 0.4]])),
  oven: [6.05, 3.1, 0.5],
  ...Object.fromEntries(TAFELS.map(([l, r], i) => ['tafel' + i, [l, r - 0.78, 0.55]])),
};
export const GOED = [9, 15], // tellen in de oven: eerder is hij bleek, later te donker
  ZWART = 21,
  ETEN = 9;
const KAART = [
    ['salami'],
    ['ham', 'ananas'],
    ['champignon', 'paprika'],
    ['salami', 'paprika', 'olijf'],
    ['ham', 'champignon'],
    ['olijf', 'salami'],
    ['ananas', 'salami'],
  ],
  BREED = 0.1; // de speler zelf is al ruim een kwart meter breed

/** staat hier iets vast, in maten van het eethuis */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (r < ZAAL.links + b || r > ZAAL.rechts - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat er op de pizza moet */
export const wens = (nr) => KAART[nr % KAART.length];
/** hoe een gast naar zijn stoel loopt */
const pad = (i) => {
  const [l, r] = TAFELS[i],
    s = l - STOEL;
  return i
    ? [
        [1.0, 0],
        [2.55, 0.5],
        [2.55, 2.65],
        [s, 2.75],
        [s, r],
      ]
    : [
        [0.9, 0.2],
        [s, 1.0],
        [s, r],
      ];
};
/** binnen zoveel tellen ben je vlug */
export const vlugIn = (n) => 52 + 4 * n;
/** 0 = goed, 1 = bleek of te donker, 2 = verbrand */
export const mis = (gaar) => (gaar > ZWART ? 2 : gaar < GOED[0] || gaar > GOED[1] ? 1 : 0);

export class Eethuis extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    this.pizza = null; // { rol 0..3, saus, kaas, beleg, gaar, plek: 'bank' | 'oven' | 'tafel', heet, snee }
    this.vuil = new Set(); // tafels met een leeg bord
  }
  nieuw(nr) {
    const vrij = [0, 1, 2].map((i) => (nr + i) % 3),
      tafel = vrij.find((i) => !this.vuil.has(i)) ?? vrij[0];
    this.vuil.delete(tafel);
    return { beleg: wens(nr), ster: 3, tafel, zit: 0, eet: 0, pad: pad(tafel) };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  get wacht() {
    const k = this.klant;
    return k?.fase === 'wacht' ? k : null;
  }
  /** ook 'gaar' en 'zwart' voor de pizza in de oven, en 'op' als de gast klaar is met eten */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      { klant: k, pizza: p } = this;
    if (!this.binnen) return uit;
    if (p?.plek === 'oven') {
      const was = p.gaar;
      p.gaar += dt;
      if (was < GOED[0] && p.gaar >= GOED[0]) uit.push('gaar');
      if (was < GOED[1] && p.gaar >= GOED[1]) uit.push('donker');
    }
    if (k) {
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
    }
    return uit;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { klant: k, pizza: p, vuil } = this;
    if (k?.fase === 'klaar') yield ['reken', PLEK['tafel' + k.tafel]];
    if (!p || p.plek === 'tafel') for (const i of vuil) yield ['ruim', PLEK['tafel' + i], i];
    if (!this.wacht) return;
    if (!p) yield ['deeg', PLEK.deeg];
    else if (p.plek === 'oven') yield ['haal', PLEK.oven];
    else if (p.rol < 3) yield ['rol', PLEK.deeg];
    else if (!p.saus) yield ['saus', PLEK.saus];
    else if (!p.kaas) yield ['kaas', PLEK.kaas];
    else if (!p.gaar) {
      for (const q of BELEG) if (!p.beleg.includes(q)) yield ['beleg', PLEK[q], q];
      yield ['oven', PLEK.oven];
    } else if (!p.snee) yield ['snij', PLEK.deeg];
    else yield ['breng', PLEK['tafel' + k.tafel]];
  }
  /** geeft [wat, soort of sterren, vlug, ster, schoon] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      { klant: k, pizza: p } = this;
    if (wat === 'ruim') this.vuil.delete(soort);
    else if (wat === 'reken') {
      const uit = [wat, k.ster, k.t < vlugIn(k.beleg.length), k.ster, !this.vuil.size];
      this.vuil.add(k.tafel);
      this.pizza = null;
      Object.assign(k, { fase: 'staat', weg: [...pad(k.tafel).reverse(), [-1.4, 0]] });
      this.keer++;
      return uit;
    } else if (wat === 'deeg')
      this.pizza = { rol: 0, saus: false, kaas: false, beleg: [], gaar: 0, plek: 'bank', snee: false };
    else if (wat === 'rol') p.rol++;
    else if (wat === 'saus' || wat === 'kaas') p[wat] = true;
    else if (wat === 'beleg') {
      p.beleg.push(soort);
      if (!k.beleg.includes(soort)) k.ster = Math.max(1, k.ster - 1);
      return [wat, k.beleg.includes(soort), soort];
    } else if (wat === 'oven') p.plek = 'oven';
    else if (wat === 'haal') {
      p.plek = 'bank';
      return [wat, mis(p.gaar)];
    } else if (wat === 'snij') p.snee = true;
    else if (wat === 'breng') {
      p.plek = 'tafel';
      k.fase = 'eet';
      k.ster = Math.max(1, k.ster - mis(p.gaar) - k.beleg.filter((q) => !p.beleg.includes(q)).length);
      return [wat, k.ster];
    }
    return [wat, soort];
  }
  /** waar je nu heen moet: [zin, plek, soort] */
  get taak() {
    const { klant: k, pizza: p, vuil } = this;
    if (k?.fase === 'klaar') return ['reken', PLEK['tafel' + k.tafel]];
    if (!this.wacht) {
      const [i] = vuil;
      return i !== undefined ? ['ruim', PLEK['tafel' + i], i] : [k?.fase === 'eet' ? 'eet' : 'wacht', null];
    }
    if (!p) return ['deeg', PLEK.deeg];
    if (p.plek === 'oven') return [p.gaar < GOED[0] ? 'bakt' : 'haal', PLEK.oven];
    if (p.rol < 3) return ['rol', PLEK.deeg];
    if (!p.saus) return ['saus', PLEK.saus];
    if (!p.kaas) return ['kaas', PLEK.kaas];
    if (!p.gaar) {
      const nog = k.beleg.find((q) => !p.beleg.includes(q));
      return nog ? ['beleg', PLEK[nog], nog] : ['oven', PLEK.oven];
    }
    return p.snee ? ['breng', PLEK['tafel' + k.tafel]] : ['snij', PLEK.deeg];
  }
}
