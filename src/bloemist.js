// De bloemenwinkel aan de Dorpsweg, alleen rekenen: waar je loopt, bloemen pakken, snijden, binden, inpakken en klanten helpen. Weet
// niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; alles binnen, het werk en de klanten zijn verzonnen.

import { maten, Winkel } from './winkelbaas.js';

const n = Math.hypot(0.96077, 0.27734);
/** midden van de winkeldeur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -377.32, z: 3.435, u: [-0.96077 / n, -0.27734 / n] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

export const { naarZaal, naarDorp } = maten(DEUR);

export const ZAAL = { diep: 7.6, half: 3.6, hoog: 2.8, deur: 0.5, deurhoog: 2.15 };
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  etalage1: [0, 0.55, -3.6, -0.75],
  etalage2: [0, 0.55, 0.75, 3.6],
  links: [1.15, 4.45, -3.6, -2.75],
  rechts: [1.15, 3.65, 2.75, 3.6],
  planten: [1.95, 2.95, 0.6, 1.3],
  toonbank: [4.9, 5.55, -1.7, 1.7],
  koeling: [6.75, 7.6, -3.5, -2.0],
  papier: [7.2, 7.6, -1.5, 1.3],
  spoelbak: [7.05, 7.6, 1.7, 3.5],
};
/** roos, tulp, zonnebloem, gerbera, ridderspoor, margriet en groen: het midden van elke emmer */
export const VAK = [
  [1.56, -3.12],
  [2.38, -3.12],
  [3.2, -3.12],
  [4.02, -3.12],
  [1.56, 3.12],
  [2.4, 3.12],
  [3.24, 3.12],
];
export const SOORTEN = VAK.length,
  GROEN = 6,
  VOL = 14, // zoveel stelen in een emmer
  KRAT = 10, // en zoveel in een doos uit de koeling
  MEEST = 12, // meer kun je niet vasthouden
  SNEE = 3; // zo vaak knippen
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  tafel: [5.95, -0.75, 0.85],
  kassa: [5.95, 0.95, 0.75],
  koeling: [6.35, -2.7, 0.95],
  vak: VAK.map(([l, r]) => [l, r < 0 ? -2.15 : 2.15, 0.75]),
};
const BREED = 0.22,
  STA = [4.4, 0.75],
  som = (q) => q.reduce((a, b) => a + b, 0),
  leeg = () => new Array(SOORTEN).fill(0);

/** staat hier iets vast, in maten van de winkel */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** het boeket dat een klant wil: van elke soort hoeveel, met altijd wat groen erbij */
export function lijst(nr) {
  const e = (q) => {
      const s = Math.sin((nr + 1) * 12.9898 + q * 78.233) * 43758.5453;
      return s - Math.floor(s);
    },
    uit = leeg(),
    soorten = nr < 1 ? 1 : nr < 4 ? 2 : 2 + Math.floor(e(1) * 2);
  for (let i = 0, k = Math.floor(e(2) * GROEN); i < soorten; i++) {
    uit[k] = 1 + Math.floor(e(i + 3) * 3) + (nr < 1 ? 1 : 0);
    k = (k + 1 + Math.floor(e(i + 7) * (GROEN - 2))) % GROEN;
    while (uit[k]) k = (k + 1) % GROEN;
  }
  uit[GROEN] = 1 + Math.floor(e(11) * 2);
  return uit;
}
/** binnen zoveel tellen ben je vlug */
export const vlugIn = (stuks) => 22 + 5 * stuks;

export class Bloemist extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.voorraad = [9, 8, 7, 9, 8, 9, 10];
    this.hand = null; // { wat: 'bos', n, volg, fase, snee } of { wat: 'krat', soort }
    this.tafel = null; // de bos op de bindtafel
  }
  /** wie er als volgende binnenkomt, en langs welke punten */
  nieuw(nr) {
    return { lijst: lijst(nr), pad: [[1.1, 0], [3.5, 0.1], [...STA]] };
  }
  stop() {
    this.binnen = false;
    // losse bloemen gaan terug in het water
    for (const bos of [this.hand, this.tafel])
      if (bos?.wat === 'bos') bos.n.forEach((q, i) => (this.voorraad[i] = Math.min(VOL, this.voorraad[i] + q)));
    this.hand = this.tafel = null;
    this.geenKlant();
  }
  get wens() {
    return this.klant?.fase === 'wacht' ? this.klant.lijst : null;
  }
  /** de bos waar je mee bezig bent, in je hand of op tafel */
  get bos() {
    return this.hand?.wat === 'bos' ? this.hand : this.tafel;
  }
  /** wat er nog bij moet, per soort; onder nul is te veel */
  get nog() {
    const { wens, bos } = this;
    return wens && wens.map((q, i) => q - (bos?.n[i] || 0));
  }
  get klopt() {
    return !!this.bos && !!this.nog?.every((q) => !q);
  }
  /** wat je het beste uit de koeling haalt, of -1 als er genoeg staat */
  get tekort() {
    const { nog, voorraad } = this,
      over = voorraad.map((v, i) => v - Math.max(0, nog?.[i] || 0)),
      min = Math.min(...over);
    return min < 5 ? over.indexOf(min) : -1;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { hand, tafel, nog, voorraad, klopt } = this;
    if (hand?.wat === 'krat') yield ['vul', PLEK.vak[hand.soort], hand.soort];
    if (!hand && this.tekort >= 0) yield ['haal', PLEK.koeling, this.tekort];
    if (nog && hand?.wat !== 'krat' && !(hand?.fase > 0) && !(tafel && !hand))
      for (let i = 0; i < SOORTEN; i++)
        if (nog[i] < 0) yield ['terug', PLEK.vak[i], i];
        else if (voorraad[i] && som(hand?.n ?? []) < MEEST) yield ['pak', PLEK.vak[i], i];
    if (hand?.wat === 'bos' && !hand.fase && !tafel) yield ['leg', PLEK.tafel];
    if (tafel && !hand) yield [klopt ? ['snij', 'bind', 'papier', 'neem'][tafel.fase] : 'neem', PLEK.tafel];
    if (hand?.fase === 3) yield ['geef', PLEK.kassa];
  }
  /** geeft [wat, soort of aantal, vlug] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, i] = w,
      { klant, voorraad } = this;
    if (wat === 'pak') {
      this.hand ||= { wat: 'bos', n: leeg(), volg: [], fase: 0, snee: 0 };
      voorraad[i]--;
      this.hand.n[i]++;
      this.hand.volg.push(i);
    } else if (wat === 'terug') {
      const { hand } = this;
      hand.n[i]--;
      hand.volg.splice(hand.volg.lastIndexOf(i), 1);
      voorraad[i] = Math.min(VOL, voorraad[i] + 1);
      if (!hand.volg.length) this.hand = null;
    } else if (wat === 'haal') this.hand = { wat: 'krat', soort: i };
    else if (wat === 'vul') {
      voorraad[i] = Math.min(VOL, voorraad[i] + KRAT);
      this.hand = null;
    } else if (wat === 'leg') [this.tafel, this.hand] = [this.hand, null];
    else if (wat === 'neem') [this.hand, this.tafel] = [this.tafel, null];
    else if (wat === 'snij') {
      if (++this.tafel.snee >= SNEE) this.tafel.fase = 1;
    } else if (wat === 'bind' || wat === 'papier') this.tafel.fase++;
    else if (wat === 'geef') {
      const stuks = this.hand.volg.length;
      Object.assign(klant, {
        fase: 'weg',
        bos: this.hand,
        weg: [
          [3.4, 0.1],
          [1.2, 0],
          [-1.4, 0],
        ],
      });
      this.hand = null;
      this.keer++;
      return [wat, stuks, klant.t < vlugIn(stuks)];
    }
    return [wat, i];
  }
  /** waar je nu heen moet: [zin, plek, soort, stap] */
  get taak() {
    const { hand, tafel, nog, wens, voorraad, tekort, klopt } = this;
    if (hand?.wat === 'krat') return ['vul', PLEK.vak[hand.soort], hand.soort];
    if (hand?.fase === 3) return ['geef', PLEK.kassa];
    if (!wens) return tekort >= 0 ? ['haal', PLEK.koeling, tekort] : ['wacht', null];
    if (klopt)
      return hand
        ? ['leg', PLEK.tafel]
        : [['snij', 'bind', 'papier', 'neem'][tafel.fase], PLEK.tafel, 0, tafel.fase ? null : [tafel.snee, SNEE]];
    const te = nog.findIndex((q) => q < 0),
      i = nog.findIndex((q, j) => q > 0 && voorraad[j]),
      stap = [som(wens.map((q, j) => Math.min(q, this.bos?.n[j] || 0))), som(wens)];
    if (te < 0 && i < 0) return hand ? ['weg', PLEK.tafel] : ['haal', PLEK.koeling, nog.findIndex((q) => q > 0)];
    if (tafel && !hand) return ['verder', PLEK.tafel];
    return te >= 0 ? ['terug', PLEK.vak[te], te, stap] : ['pak', PLEK.vak[i], i, stap];
  }
}
