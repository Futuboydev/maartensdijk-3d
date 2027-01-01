// De ijssalon aan de Dorpsweg, alleen rekenen: een hoorntje of bakje pakken, bolletjes scheppen of softijs draaien, iets lekkers erop en
// geven voor het smelt. Weet niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; alles binnen, het werk en de
// klanten zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -355.17, z: -4.22, u: [-0.305046, 0.952338] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = {
  diep: 7.6,
  half: 2.6,
  links: -2.6,
  rechts: 2.6,
  hoog: 2.85,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-2.5, -0.6],
    [0.6, 2.5],
  ],
};
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  vitrine: [4.0, 4.85, -2.6, 0.95],
  balie: [4.0, 4.85, 0.95, 1.5],
  bank: [6.95, 7.6, -2.6, 2.6],
  zit: [0.75, 3.1, -2.6, -2.12],
  tafel: [1.35, 1.95, -1.95, -1.35],
  reus: [0.5, 1.0, 1.85, 2.35],
};
export const SMAKEN = ['vanille', 'chocola', 'aardbei', 'munt', 'citroen', 'bosbes'],
  TOP = ['spikkels', 'saus', 'slagroom'],
  BOLLEN = { hoorn: 2, bak: 3 };
/** midden van de bak met een smaak, naar rechts gemeten */
export const BAKR = (i) => -2.22 + i * 0.57;
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  ...Object.fromEntries(SMAKEN.map((s, i) => [s, [5.3, BAKR(i), 0.6]])),
  geef: [5.3, 1.25, 0.6],
  hoorn: [6.5, -2.1, 0.6],
  bak: [6.5, -1.5, 0.6],
  soft: [6.5, -0.65, 0.6],
  spikkels: [6.5, 0.15, 0.6],
  saus: [6.5, 0.7, 0.6],
  slagroom: [6.5, 1.25, 0.6],
  weg: [6.5, 2.0, 0.6],
};
export const DRAAI = 5, // tellen tot het softijs hoog genoeg is
  GENOEG = 0.9,
  VAL = 1.4, // zo hoog valt het om
  SMELT = [30, 48]; // na zoveel tellen druipt het, en na zoveel is het half gesmolten
const BREED = 0.1, // de speler zelf is al ruim een kwart meter breed
  STA = [3.45, 1.0];

/** staat hier iets vast, in maten van de winkel */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat een klant wil: { houder, bollen, soft, top } */
export function wens(nr) {
  const houder = nr % 2 ? 'bak' : 'hoorn',
    soft = nr % 3 === 2;
  return {
    houder,
    soft,
    bollen: soft ? [] : Array.from({ length: BOLLEN[houder] }, (_, i) => SMAKEN[(nr + i * 2 + (nr % 5)) % 6]),
    top: TOP[(nr + Math.floor(nr / 3)) % 3],
  };
}
/** binnen zoveel tellen ben je vlug */
export const VLUG = 38;
/** hoeveel sterren het kost als het softijs te hoog is */
export const mis = (vol) => (vol <= 1.2 ? 0 : 1);

export class IJssalon extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    // wat je maakt: { houder, bollen, soft, top, oud }; oud = tellen sinds er ijs in zit
    this.ijs = null;
    this.loopt = false; // de softijsmachine
  }
  nieuw(nr) {
    return { wil: wens(nr), ster: 3, pad: [[1.2, 0], [2.6, 0.5], [...STA]] };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  get wacht() {
    return this.klant?.fase === 'wacht' ? this.klant : null;
  }
  /** 0 = net geschept, 1 = het druipt, 2 = half gesmolten */
  get smelt() {
    const o = this.ijs?.oud ?? 0;
    return o < SMELT[0] ? o / SMELT[0] : Math.min(2, 1 + (o - SMELT[0]) / (SMELT[1] - SMELT[0]));
  }
  /** ook 'hoog' als het softijs hoog genoeg is, 'val' als het omvalt en 'druip' als het begint te smelten */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      { ijs: q } = this;
    if (!this.binnen || !q) return uit;
    if (this.loopt) {
      const was = q.soft;
      q.soft += dt / DRAAI;
      if (was < 1 && q.soft >= 1) uit.push('hoog');
      if (q.soft > VAL) {
        this.leeg();
        uit.push('val');
        return uit;
      }
    }
    if (q.soft || q.bollen.length) {
      const was = q.oud;
      q.oud += dt;
      if (was < SMELT[0] && q.oud >= SMELT[0]) uit.push('druip');
    }
    return uit;
  }
  /** zit er genoeg ijs in voor iets erop */
  get vol() {
    const q = this.ijs;
    return !!q && !this.loopt && (q.soft >= GENOEG || q.bollen.length === BOLLEN[q.houder]);
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wacht: k, ijs: q } = this;
    if (!k) return;
    if (!q) {
      for (const h of ['hoorn', 'bak']) yield ['pak', PLEK[h], h];
      return;
    }
    if (this.loopt) {
      yield ['stop', PLEK.soft];
      return;
    }
    if (q.top) yield ['geef', PLEK.geef];
    else if (this.vol) for (const s of TOP) yield ['top', PLEK[s], s];
    else {
      if (!q.soft) for (const s of SMAKEN) yield ['schep', PLEK[s], s];
      if (!q.bollen.length) yield ['draai', PLEK.soft];
    }
    yield ['weg', PLEK.weg];
  }
  /** is het wat de klant wil; de volgorde van de bolletjes maakt niet uit */
  klopt() {
    const { ijs: q, klant: k } = this,
      w = k.wil;
    return {
      soort:
        q.houder === w.houder && !!q.soft === w.soft && [...q.bollen].sort().join() === [...w.bollen].sort().join(),
      top: q.top === w.top,
    };
  }
  /** geeft [wat, soort of sterren, vlug, ster, koud] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      { klant: k, ijs: q } = this;
    if (wat === 'pak') this.ijs = { houder: soort, bollen: [], soft: 0, top: null, oud: 0 };
    else if (wat === 'schep') {
      q.bollen.push(soort);
      return [wat, k.wil.bollen.includes(soort)];
    } else if (wat === 'draai') this.loopt = true;
    else if (wat === 'stop') {
      this.loopt = false;
      return [wat, q.soft >= GENOEG && !mis(q.soft), q.soft >= GENOEG];
    } else if (wat === 'top') {
      q.top = soort;
      return [wat, soort === k.wil.top];
    } else if (wat === 'weg') this.leeg();
    else if (wat === 'geef') {
      const { soort: goed, top } = this.klopt(),
        koud = q.oud < SMELT[0],
        mee = { ...q };
      k.ster = Math.max(1, 3 - !goed - !top - (!koud + (q.oud >= SMELT[1])) - mis(q.soft));
      Object.assign(k, {
        fase: 'weg',
        mee,
        weg: [
          [2.6, 0.5],
          [1.2, 0],
          [-1.4, 0],
        ],
      });
      this.leeg();
      this.keer++;
      return [wat, k.ster, k.t < VLUG, k.ster, koud];
    }
    return [wat, soort];
  }
  /** waar je nu heen moet: [zin, plek, soort] */
  get taak() {
    const { wacht: k, ijs: q } = this;
    if (!k) return ['wacht', null];
    const w = k.wil;
    if (!q) return ['pak', PLEK[w.houder], w.houder];
    if (this.loopt) return ['stop', PLEK.soft];
    if (q.top) return ['geef', PLEK.geef];
    // verkeerd begonnen: opnieuw
    const over = [...w.bollen];
    for (const b of q.bollen) {
      const i = over.indexOf(b);
      if (i < 0) return ['weg', PLEK.weg];
      over.splice(i, 1);
    }
    if (q.houder !== w.houder || (q.soft && !w.soft)) return ['weg', PLEK.weg];
    if (this.vol) return ['top', PLEK[w.top], w.top];
    return w.soft ? ['draai', PLEK.soft] : ['schep', PLEK[over[0]], over[0]];
  }
}
