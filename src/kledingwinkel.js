// De kledingwinkel aan het Maertensplein, alleen rekenen: het goede kledingstuk van het rek pakken, de klant laten passen, een te lange
// zoom afspelden en naaien, en daarna vouwen, in een tas doen en afrekenen. Weet niets van beeld, geluid of knoppen. De plek en de deur
// komen van het pand; alles binnen, het werk en de klanten zijn verzonnen. Zelf kleren kopen doe je voor de deur: kleedbezoek.js.
import { maten, Winkel } from './winkelbaas.js';

/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -580.66, z: 255.443, u: [-0.94114, -0.33802] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = { diep: 7.5, half: 4.75, hoog: 2.9, deur: 0.5, deurhoog: 2.15 };
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  etalageL: [0, 0.95, -4.75, -0.85],
  etalageR: [0, 0.95, 0.85, 4.75],
  truien: [1.5, 4.5, -4.75, -4.15],
  broeken: [1.5, 4.5, 4.15, 4.75],
  shirts: [1.9, 3.9, 1.6, 2.3],
  tafel: [2.0, 3.2, -2.55, -1.55],
  hokken: [5.95, 7.5, -4.75, -1.65],
  toonbank: [5.0, 5.7, 0.7, 3.3],
  naaitafel: [6.8, 7.5, 0.5, 4.75],
};
/** wat er hangt: op elk rek vier kleuren naast elkaar */
export const REKKEN = {
  trui: ['rood', 'blauw', 'groen', 'geel'],
  broek: ['blauw', 'zwart', 'beige', 'groen'],
  shirt: ['wit', 'roze', 'blauw', 'geel'],
};
const SOORTEN = Object.keys(REKKEN);
/** waar op het rek een kleur hangt: het midden, in de diepte */
export const vakmidden = (soort, i) => (soort === 'shirt' ? 1.9 + 0.5 * (i + 0.5) : 1.5 + 0.75 * (i + 0.5));
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  klant: [2.3, 0, 1.5], // hier vraagt de klant iets
  spiegel: [5.25, -3.2, 1.7], // hier staat hij als hij het aan heeft
  bank: [6.15, 1.35, 0.6],
  kassa: [6.15, 2.55, 0.6],
  machine: [6.4, 3.6, 0.6],
};
SOORTEN.forEach((soort) =>
  REKKEN[soort].forEach((kleur, i) => {
    const l = vakmidden(soort, i);
    PLEK[soort + i] = [l, soort === 'trui' ? -3.7 : soort === 'broek' ? 3.7 : 1.15, 0.75];
    if (soort === 'shirt') PLEK[soort + i + 'b'] = [l, 2.75, 0.5];
  }),
);
export const NAAD = 5, // tellen om tot de speld te naaien
  CM = 40, // lengte van de zoom
  KLAAR = 0.94; // vanaf hier zit de zoom dicht
const BREED = 0.1, // de speler zelf is al ruim een kwart meter breed
  HOK = [6.75, -3.2],
  BALIE = [4.5, 1.35],
  OMKLEDEN = 3.2;

/** staat hier iets vast, in maten van de winkel */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat een klant zoekt, en of het te lang is */
export const wens = (nr) => ({
  soort: SOORTEN[nr % 3],
  kleur: nr % 4,
  lang: nr % 3 !== 2 && Math.floor(nr / 2) % 2 === 0,
});
/** binnen zoveel tellen werk ben je vlug; het omkleden telt niet mee */
export const vlugIn = (lang) => (lang ? 75 : 50);
/** hoeveel sterren het kost als je voorbij de speld naait */
export const mis = (naad) => (naad <= 1.1 ? 0 : naad <= 1.3 ? 1 : 2);

export class Kledingwinkel extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    // wat je verkoopt: { soort, kleur, plek: 'hand' | 'klant' | 'bank' | 'machine', lang, naad, vouw 0..2, tas }
    this.stuk = null;
    this.naait = false;
  }
  nieuw(nr) {
    const wil = wens(nr);
    return { wil, ster: 3, werk: 0, aan: null, hok: 0, pad: [[1.2, 0], PLEK.klant.slice(0, 2)] };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  /** ook 'past' of 'lang' als de klant voor de spiegel staat, 'balie' als het op de toonbank ligt, en 'speld' als de naald er is */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      { klant: k, stuk } = this;
    if (!this.binnen) return uit;
    if (this.naait) {
      const was = stuk.naad;
      stuk.naad = Math.min(1.5, was + dt / NAAD);
      if (was < 1 && stuk.naad >= 1) uit.push('speld');
      if (stuk.naad === 1.5) this.klaarGenaaid();
    }
    if (!k) return uit;
    if (k.fase === 'wacht' || k.fase === 'spiegel' || k.fase === 'balie') k.werk += dt;
    if (k.fase === 'naarhok' && this.loop(k, k.pad, dt, Math.PI)) Object.assign(k, { fase: 'om', t: 0 });
    else if (k.fase === 'om' && (k.t += dt) > OMKLEDEN) {
      // hij trekt het aan, en de tweede keer weer uit
      k.aan = k.aan ? null : stuk;
      k.fase = 'uithok';
      k.pad = k.aan ? [PLEK.spiegel.slice(0, 2)] : [[5.3, -3.2], [4.5, -0.6], [...BALIE]];
    } else if (k.fase === 'uithok' && this.loop(k, k.pad, dt, k.aan ? -Math.PI / 2 : 0)) {
      k.fase = k.aan ? 'spiegel' : 'balie';
      if (!k.aan) stuk.plek = 'bank';
      uit.push(k.aan ? (stuk.lang ? 'lang' : 'past') : 'balie');
    }
    k.hok = Math.max(0, Math.min(1, k.hok + (k.fase === 'om' ? dt : -dt) * 2.5));
    return uit;
  }
  /** het gordijn gaat pas open als hij klaar is */
  loop(p, ...q) {
    return p.fase === 'uithok' && p.hok > 0.1 && p.l > 6.5 ? false : super.loop(p, ...q);
  }
  klaarGenaaid() {
    const { stuk, klant } = this,
      er = mis(stuk.naad);
    this.naait = false;
    Object.assign(stuk, { plek: 'hand', lang: false });
    klant.ster = Math.max(1, klant.ster - er);
    return er;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { klant: k, stuk: q } = this;
    if (!k) return;
    if (k.fase === 'wacht') {
      for (const soort of SOORTEN)
        for (const i of REKKEN[soort].keys())
          if (q?.soort !== soort || q.kleur !== i) {
            yield ['pak', PLEK[soort + i], [soort, i]];
            if (soort === 'shirt') yield ['pak', PLEK[soort + i + 'b'], [soort, i]];
          }
      if (q) yield ['geef', PLEK.klant, [q.soort, q.kleur]];
    } else if (k.fase === 'spiegel') yield [q.lang ? 'speld' : 'mooi', PLEK.spiegel];
    else if (k.fase === 'balie') {
      if (this.naait) yield ['stop', PLEK.machine];
      else if (q.lang) {
        if (q.plek === 'bank') yield ['neem', PLEK.bank];
        else yield ['naai', PLEK.machine];
      } else if (q.tas) yield ['reken', PLEK.kassa];
      else yield [q.vouw < 2 ? 'vouw' : 'tas', PLEK.bank];
    }
  }
  /** geeft [wat, goed of sterren, vlug, ster, vermaakt] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      { klant: k, stuk: q } = this;
    if (wat === 'pak')
      this.stuk = { soort: soort[0], kleur: soort[1], plek: 'hand', lang: false, naad: 0, vouw: 0, tas: false };
    else if (wat === 'geef') {
      const goed = q.soort === k.wil.soort && q.kleur === k.wil.kleur;
      if (goed) {
        Object.assign(q, { plek: 'klant', lang: k.wil.lang });
        Object.assign(k, { fase: 'naarhok', pad: [[4.5, -0.9], [5.3, -3.2], [...HOK]] });
      } else k.ster = Math.max(1, k.ster - 1);
      return [wat, goed];
    } else if (wat === 'speld' || wat === 'mooi') Object.assign(k, { fase: 'naarhok', pad: [[...HOK]] });
    else if (wat === 'neem') q.plek = 'hand';
    else if (wat === 'naai') {
      q.plek = 'machine';
      this.naait = true;
    } else if (wat === 'stop') {
      if (q.naad >= KLAAR) return [wat, true, this.klaarGenaaid()];
      this.naait = false; // nog niet bij de speld: je kunt verder
      return [wat, false];
    } else if (wat === 'vouw') {
      q.plek = 'bank';
      q.vouw++;
    } else if (wat === 'tas') q.tas = true;
    else if (wat === 'reken') {
      const { lang } = k.wil;
      Object.assign(k, {
        fase: 'weg',
        weg: [
          [3.9, 0.2],
          [1.2, 0],
          [-1.4, 0],
        ],
      });
      this.stuk = null;
      this.keer++;
      return [wat, k.ster, k.werk < vlugIn(lang), k.ster, lang];
    }
    return [wat, soort];
  }
  /** waar je nu heen moet: [zin, plek, soort] */
  get taak() {
    const { klant: k, stuk: q } = this;
    if (k?.fase === 'wacht') {
      const { soort, kleur } = k.wil;
      return q?.soort === soort && q.kleur === kleur
        ? ['geef', PLEK.klant]
        : ['pak', PLEK[soort + kleur], [soort, kleur]];
    }
    if (k?.fase === 'spiegel') return [q.lang ? 'speld' : 'mooi', PLEK.spiegel];
    if (k?.fase === 'balie') {
      if (this.naait) return ['stop', PLEK.machine];
      if (q.lang) return q.plek === 'bank' ? ['neem', PLEK.bank] : ['naai', PLEK.machine];
      return q.tas ? ['reken', PLEK.kassa] : [q.vouw < 2 ? 'vouw' : 'tas', PLEK.bank];
    }
    return [k && k.fase !== 'komt' && k.fase !== 'weg' ? 'past' : 'wacht', null];
  }
}
