// De kapper aan de Dorpsweg, alleen rekenen: verven, wassen, knippen, föhnen en afrekenen. Weet niets van beeld, geluid of knoppen.
// De plek en de deur komen van het pand; alles binnen, het werk en de klanten zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

const n = Math.hypot(0.34998, 0.93676);
/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -784.14, z: -1.465, u: [-0.34998 / n, 0.93676 / n] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = { diep: 7, half: 2.6, hoog: 2.8, deur: 0.5, deurhoog: 2.15 };
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  bank: [0.4, 0.95, -2.6, -0.95],
  balie: [1.6, 2.2, 1.0, 2.6],
  plank: [1.5, 4.8, -2.6, -2.3],
  stoel: [3.7, 4.3, -1.65, -1.05],
  stoel2: [1.9, 2.5, -1.65, -1.05],
  wasbak: [4.7, 5.3, 0.95, 2.6],
  kast: [6.6, 7, -2.2, 1.2],
};
export const STOEL = [4, -1.35], // hier zit de klant voor de spiegel
  STOEL2 = [2.2, -1.35],
  WAS = [5, 1.3]; // en hier met het hoofd naar de wasbak
/** het midden van elke kleur verf in de kast, naar rechts */
export const REK = [-1.7, -0.9, -0.1, 0.7];
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  verf: REK.map((r) => [6.15, r, 0.55]),
  was: [4.32, 1.75, 0.65],
  // links, achter en rechts van wie in de stoel zit
  haar: [
    [3.25, -1.35, 0.55],
    [4, -0.5, 0.55],
    [4.78, -1.35, 0.55],
  ],
  kassa: [2.75, 1.7, 0.7],
};
export const TREK = 14, // zoveel tellen tot de verf goed is
  WASTIJD = 2.6,
  FOHN = 4,
  LANG = 7, // haar in stapjes: 0 = net over de oren, 7 = over de schouders
  LENGTES = [0, 2, 4]; // wat je kunt vragen: over de oren, tot de kin, tot de schouders
const BREED = 0.22,
  NAAR_SPIEGEL = -Math.PI / 2,
  rond = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** staat hier iets vast, in maten van de kapper */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat een klant wil: { lang = welke lengte, kleur = welke verf of -1, haar = hoe lang het nu is, links, achter en rechts } */
export function wens(nr) {
  const e = (q) => {
      const s = Math.sin((nr + 1) * 12.9898 + q * 78.233) * 43758.5453;
      return s - Math.floor(s);
    },
    lang = nr < 1 ? 1 : Math.floor(e(1) * 3),
    doel = LENGTES[lang];
  return {
    lang,
    doel,
    kleur: nr % 2 ? Math.floor(e(2) * 4) : -1,
    haar: [3, 4, 5].map((q) => Math.min(LANG, doel + 2 + Math.floor(e(q) * 2))),
    krul: nr % 3 === 2,
  };
}
/** hoe goed de verf pakte: 3 = precies, 2 = te lang gewacht, 1 = te kort */
export const verfster = (g) => (g < 1 ? 1 : g < 2 ? 3 : 2);
/** te kort geknipt kan niet terug: 3 = alles goed, 2 = een stapje te kort, 1 = meer */
export const knipster = (haar, doel) => {
  const mis = haar.reduce((a, q) => a + Math.max(0, doel - q), 0);
  return mis ? (mis < 2 ? 2 : 1) : 3;
};

export class Kapper extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.hand = null; // het nummer van de verf die je vasthebt
    this.vuil = 0; // plukken haar op de vloer
  }
  nieuw(nr) {
    const w = wens(nr);
    return {
      ...w,
      wens: w,
      haar: [...w.haar],
      fase: 'bezig',
      zit: 0,
      plek: 'was',
      klus: w.kleur < 0 ? 'was' : 'verf',
      verf: null, // hoe lang de verf erin zit
      nat: 0,
      fohn: 0,
      knips: 0,
      ster: 3,
      rij: [
        [
          'loop',
          [
            [1, 0],
            [3, 0.3],
            [5, 0.5],
            [5, 0.85],
          ],
        ],
        ['draai', NAAR_SPIEGEL],
        ['zit', 1, WAS],
      ],
    };
  }
  stop() {
    this.binnen = false;
    this.hand = null;
    this.vuil = 0;
    this.geenKlant();
  }
  get trekt() {
    return (this.klant?.verf ?? 0) / TREK;
  }
  /** welke kanten nog te lang zijn: 0 = links, 1 = achter, 2 = rechts */
  get teLang() {
    const k = this.klant;
    return [0, 1, 2].filter((i) => k.haar[i] > k.doel);
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { klant: k, hand, vuil } = this,
      wacht = k?.fase === 'wacht';
    if (wacht && k.klus === 'verf') {
      if (hand === null) yield ['pak', PLEK.verf[k.kleur], k.kleur];
      else yield ['verf', PLEK.was, hand];
    }
    if (wacht && k.klus === 'was' && (k.kleur < 0 || this.trekt > 0.4)) yield ['was', PLEK.was, k.kleur < 0 ? 0 : 1];
    if (wacht && k.klus === 'mantel') yield ['mantel', PLEK.haar[1]];
    if (wacht && k.klus === 'knip') {
      const lang = this.teLang;
      if (!lang.length) for (const p of PLEK.haar) yield ['fohn', p];
      else for (let i = 0; i < 3; i++) if (k.haar[i] > 0) yield ['knip', PLEK.haar[i], i];
    }
    if (wacht && k.klus === 'spiegel') yield ['spiegel', PLEK.haar[1]];
    if (wacht && k.klus === 'reken') yield ['reken', PLEK.kassa];
    if (vuil && k?.plek !== 'stoel') yield ['veeg', PLEK.haar[1]];
  }
  /** geeft [wat, soort of sterren, vlug, ster, geverfd, schoon] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, i] = w,
      k = this.klant;
    if (wat === 'veeg') this.vuil = 0;
    else if (wat === 'pak') this.hand = i;
    else if (wat === 'verf') {
      this.hand = null;
      k.verf = 0;
      k.klus = 'was';
    } else if (wat === 'was') {
      const s = k.kleur < 0 ? 3 : verfster(this.trekt);
      k.ster = Math.min(k.ster, s);
      k.sterk = Math.min(1, this.trekt);
      k.schoon = !this.vuil;
      this.ga('mantel', 'stoel', [
        ['tel', WASTIJD, 'wast'],
        ['zit', 0, [5, 0.8]],
        [
          'loop',
          [
            [4.6, 0.3],
            [4, 0],
            [4, -0.8],
          ],
        ],
        ['draai', Math.PI / 2],
        ['zit', 1, STOEL],
        ['draai', NAAR_SPIEGEL],
      ]);
      return [wat, i ? s : 0];
    } else if (wat === 'mantel') {
      k.mantel = true;
      k.klus = 'knip';
    } else if (wat === 'knip') {
      k.haar[i]--;
      k.knips++;
      k.kant = i;
      this.vuil++;
      return [wat, i, k.haar[i] === k.doel ? 'goed' : k.haar[i] < k.doel ? 'kort' : ''];
    } else if (wat === 'fohn') this.ga('spiegel', 'stoel', [['tel', FOHN, 'fohnt']]);
    else if (wat === 'spiegel') {
      const s = Math.min(k.ster, knipster(k.haar, k.doel));
      k.ster = s;
      k.mantel = false;
      this.ga('reken', 'balie', [
        ['tel', 1.2, 'kijkt'],
        ['draai', Math.PI / 2],
        ['zit', 0, [4, -0.75]],
        [
          'loop',
          [
            [3.3, 0.2],
            [1.5, 0.4],
            [1.15, 1.3],
            [1.15, 1.6],
          ],
        ],
        ['draai', 0],
      ]);
      return [wat, s];
    } else if (wat === 'reken') {
      const knips = k.wens.haar.reduce((a, q) => a + q - k.doel, 0);
      k.fase = 'weg';
      k.weg = [
        [1.1, 0.6],
        [1, 0],
        [-1.4, 0],
      ];
      this.keer++;
      return [wat, k.ster, k.t < 26 + 2.5 * knips + (k.kleur < 0 ? 0 : 26), k.ster, k.kleur >= 0, k.schoon];
    }
    return [wat, i];
  }
  /** de klant doet eerst wat in rij staat, en daarna is klus aan de beurt */
  ga(klus, plek, rij) {
    Object.assign(this.klant, { fase: 'bezig', klus, naar: plek, rij });
  }
  /** ook 'klaar' als de verf goed is, 'telang' als hij er te lang in zit, en 'zit', 'droog' en 'balie' als de klant zover is */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      k = this.klant;
    if (!this.binnen || !k || uit[0] === 'uit') return uit;
    if (k.verf !== null) {
      const was = this.trekt;
      k.verf += dt;
      if (was < 1 && this.trekt >= 1) uit.push('klaar');
      if (was < 1.7 && this.trekt >= 1.7) uit.push('telang');
    }
    if (k.fase === 'bezig') {
      const op = k.rij[0];
      if (!op) {
        k.fase = 'wacht';
        k.plek = k.naar || k.plek;
        uit.push(!k.naar ? 'vraag' : k.klus === 'mantel' ? 'zit' : k.klus === 'spiegel' ? 'droog' : 'balie');
      } else if (this.stapje(k, op, dt)) k.rij.shift();
    }
    return uit;
  }
  /** een stukje van wat de klant doet; geeft of het klaar is */
  stapje(k, op, dt) {
    const [wat, a, b] = op;
    if (wat === 'loop') {
      if (k.plek !== 'onderweg') k.plek = 'onderweg';
      return !a.length || (this.loop(k, a, dt), !a.length);
    }
    k.loopt = Math.max(0, k.loopt - dt * 4);
    if (wat === 'draai') {
      this.draai(k, dt * 0.7, a);
      return Math.abs(rond(a - k.h)) < 0.01;
    }
    if (wat === 'zit') {
      const over = Math.abs(a - k.zit),
        q = Math.min(1, dt / 0.8 / Math.max(over, 1e-6));
      if (a) k.plek = k.naar || k.plek === 'onderweg' ? k.naar || 'was' : k.plek;
      k.l += (b[0] - k.l) * q;
      k.r += (b[1] - k.r) * q;
      k.zit += (a - k.zit) * q;
      return q >= 1;
    }
    // iets dat even duurt: wassen, föhnen of in de spiegel kijken
    op.t = (op.t || 0) + dt;
    const klaar = op.t >= a;
    k[b] = klaar ? 0 : Math.max(1e-3, op.t / a);
    if (b === 'wast') {
      k.nat = Math.max(k.nat, k[b]);
      if (klaar) [k.nat, k.verf, k.geverfd] = [1, null, k.kleur >= 0];
    } else if (b === 'fohnt') k.nat = klaar ? 0 : 1 - k[b];
    if (b === 'fohnt' && klaar) k.gefohnd = true;
    return klaar;
  }
  /** waar je nu heen moet: [zin, plek, soort, stap] */
  get taak() {
    const { klant: k, hand, vuil } = this,
      veeg = vuil && k?.plek !== 'stoel' && k?.naar !== 'stoel';
    if (k?.fase === 'bezig' || !k) {
      if (veeg && k?.klus !== 'reken') return ['veeg', PLEK.haar[1]];
      return k?.fohnt ? ['fohnt', null] : [k ? 'komt' : 'wacht', null];
    }
    if (k.fase === 'weg') return veeg ? ['veeg', PLEK.haar[1]] : ['wacht', null];
    if (k.klus === 'verf') return hand === null ? ['pak', PLEK.verf[k.kleur], k.kleur] : ['verf', PLEK.was, hand];
    if (k.klus === 'was') {
      if (k.kleur < 0 || this.trekt >= 1) return ['was', PLEK.was, k.kleur < 0 ? 0 : 1];
      return veeg ? ['veeg', PLEK.haar[1]] : ['trekt', PLEK.was, 0, [Math.round(100 * this.trekt), 100]];
    }
    if (k.klus === 'knip') {
      const lang = this.teLang,
        som = (q) => q.reduce((a, v) => a + Math.max(0, v - k.doel), 0),
        al = som(k.wens.haar);
      return lang.length ? ['knip', PLEK.haar[lang[0]], lang[0], [al - som(k.haar), al]] : ['fohn', PLEK.haar[1]];
    }
    return [k.klus, k.klus === 'reken' ? PLEK.kassa : PLEK.haar[1]];
  }
}
