// Samen op de akker, het rekenwerk. In een kamer is er een akker: die van wie de kamer maakte. Streken gaan net zo rond als op het
// hooiland, zie samenland.js. Groeien, de laatste hoekjes en oogsten doet alleen de maker. Weet niets van internet of beeld.
import { ZAAI } from './akker.js';
import { keurLand, Samenland } from './samenland.js';

const HIELP = 40, // zoveel vierkante meter moet je zelf gedaan hebben om mee te delen
  OOGST = 6,
  WERK = ['ploeg', 'eg', 'zaai'],
  TUIG = ['ploeg', 'kopeg', 'zaaier'],
  GROEI = 3,
  VUL = 4,
  LEEG = 5;

/** een bericht nakijken, zie keurLand; hier zijn er drie soorten meer */
export const keurAkker = (d) => {
  const goed = keurLand(d, OOGST, (r) => r[1] !== VUL || (r[2] >= 1 && r[2] <= 3));
  // a = welk veld, niets is de eigen akker van de maker
  const a = d?.a ?? 0;
  if (!Number.isInteger(a) || a < 0 || a > 63) return null;
  return goed && { t: goed.t, s: goed.s, h: goed.h, b: goed.b, v: goed.v, ...(a && { a }) };
};

export class Samenakker extends Samenland {
  soorten = Object.assign([...WERK], { [OOGST]: 'oogst' });
  seinen = { groei: GROEI, vul: VUL, leeg: LEEG };
  /** sein(wat, stap) = de maker rondde een stap af ('vul') of de akker is geoogst ('leeg') */
  constructor(land, { gewerkt, sein }) {
    super(land, gewerkt);
    this.sein = sein;
  }
  doe(id, soort, van, naar) {
    this.land[this.soorten[soort]](van, naar);
    this.gewerkt?.(id, TUIG[soort] || 'oogst');
  }
  seintje(soort, n) {
    const { land } = this;
    if (soort === GROEI) return land.groeiStap(n);
    if (soort === VUL) land.vul(n - 1);
    else land.nieuw();
    this.sein?.(soort === VUL ? 'vul' : 'leeg', n - 1);
  }
  leg(p, i, j, [soort, hoog]) {
    if (soort <= ZAAI) this.land.zet(p, i, j, soort, soort === ZAAI ? hoog : 0);
  }
}

/** wie wat deed: daar hangt je beloning van af. gedaan(i) = hoeveel m2 jij met werktuig i deed sinds je begon */
export class Aandeel {
  constructor(gedaan) {
    this.gedaan = gedaan;
    this.opnieuw();
  }
  opnieuw() {
    this.van = TUIG.map((_, i) => this.gedaan(i));
    this.ander = [false, false, false];
    this.ronde = { ik: false, ander: false };
    this.gehakseld = 0;
  }
  /** een ander deed iets met dit werktuig */
  hielp(soort) {
    if (TUIG.includes(soort)) this.ander[TUIG.indexOf(soort)] = true;
    this.ronde.ander = true;
  }
  /** stap i is klaar: krijg je er iets voor? gast = de akker is van een ander */
  stap(i, gast) {
    const ik = this.gedaan(i) - this.van[i] >= HIELP || (!gast && !this.ander[i]);
    this.van[i] = this.gedaan(i);
    this.ander[i] = false;
    this.ronde.ik ||= ik;
    return ik;
  }
  /** jij hakselde een stuk */
  hakselt(m2) {
    if ((this.gehakseld += m2) >= HIELP) this.ronde.ik = true;
  }
  oogst(gast) {
    this.gehakseld = 0;
    const { ik, ander } = this.ronde;
    this.ronde = { ik: false, ander: false };
    return ik || (!gast && !ander);
  }
}
