// De slagerswinkel aan het Maertensplein, alleen rekenen: ham snijden, gehakt draaien, biefstuk afsnijden en worst pakken, en daarna wegen,
// inpakken en afrekenen. Weet niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; alles binnen, het werk en de
// klanten zijn verzonnen. Dit is niet 1906 aan de Industrieweg; die staat in slagerij.js.
import { maten, Winkel } from './winkelbaas.js';

/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -582.958, z: 261.843, u: [-0.94114, -0.33802] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

/** de deur zit rechts in de pui: de zaak loopt van links tot rechts */
export const ZAAL = {
  diep: 6.5,
  half: 3.05,
  links: -4.6,
  rechts: 1.5,
  hoog: 2.85,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-4.5, -2.62],
    [-2.54, -0.6],
    [0.6, 1.4],
  ],
};
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  vitrine: [3.0, 3.85, -4.6, -1.7],
  toonbank: [3.08, 3.8, -1.7, 0.35],
  werkbank: [5.85, 6.5, -4.6, -0.15],
  rek: [0.9, 2.5, -4.6, -4.22],
};
export const SOORTEN = ['ham', 'gehakt', 'biefstuk', 'worst'];
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  ham: [5.42, -0.85, 0.6],
  gehakt: [5.42, -3.75, 0.6],
  biefstuk: [5.42, -2.3, 0.6],
  worst: [5.0, 1.0, 0.65],
  schaal: [4.25, -1.25, 0.45],
  kassa: [4.25, -0.25, 0.5],
};
export const PLAK = 30, // gram per plak ham
  WORST = 250, // gram per rookworst
  MOLEN = 70, // gram per tel uit de gehaktmolen
  SPELING = 0.1; // zoveel mag het ernaast zitten
const VRAAG = [
    [90, 120, 150],
    [300, 400, 500],
    [150, 200, 250],
    [WORST, 2 * WORST, 3 * WORST],
  ],
  BREED = 0.1, // de speler zelf is al ruim een kwart meter breed
  STA = [2.45, -0.85],
  RONDE = 5; // tellen dat het mes over het vlees heen en weer gaat

/** staat hier iets vast, in maten van de winkel */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (r < ZAAL.links + b || r > ZAAL.rechts - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat een klant wil: een of twee keer [soort, gram] */
export function wens(nr) {
  const een = (s, q) => [SOORTEN[s], VRAAG[s][q % 3]],
    s = nr % 4;
  return nr % 3 === 1 ? [een(s, nr), een((s + 1 + (nr % 2)) % 4, nr + 1)] : [een(s, nr)];
}
/** binnen zoveel tellen ben je vlug */
export const vlugIn = (n) => 14 + 22 * n;
/** hoe zwaar de biefstuk is als je nu snijdt; het mes gaat heen en weer */
export const mesgram = (tijd) => {
  const f = (tijd / RONDE) % 1;
  return Math.round((80 + 240 * (1 - Math.abs(2 * f - 1))) / 10) * 10;
};
/** hoeveel sterren het kost als er zoveel op de schaal ligt */
export const mis = (gram, wil) => {
  const d = Math.abs(gram - wil) / wil;
  return d <= SPELING + 1e-6 ? 0 : d <= 0.35 ? 1 : 2;
};

export class Slagerswinkel extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    this.bak = null; // wat je klaarmaakt: { soort, stuks: [gram], gram, mee, schaal }
    this.draait = false; // de gehaktmolen
    this.vuil = false; // het hakblok
    this.pakjes = []; // ingepakt op de toonbank
    this.klok = 0;
  }
  nieuw(nr) {
    return { lijst: wens(nr), ster: 3, precies: true, pad: [[1.0, 0], [2.0, -0.4], [...STA]] };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  get wacht() {
    return this.klant?.fase === 'wacht' ? this.klant : null;
  }
  /** wat er nu gemaakt moet worden: [soort, gram] */
  get wil() {
    return this.wacht?.lijst[this.pakjes.length] ?? null;
  }
  tik(dt, s) {
    if (this.binnen) {
      this.klok += dt;
      const { bak } = this;
      if (this.draait) bak.gram = bak.stuks[0] = Math.min(1500, bak.gram + MOLEN * dt);
      // loop je weg bij de werkplek, dan neem je het schaaltje mee
      if (bak && !bak.schaal && !this.draait) {
        const [l, r] = this.plek(s),
          [a, b, d] = PLEK[bak.soort];
        bak.mee = bak.gram > 0 && Math.hypot(l - a, r - b) > d;
      }
    }
    return super.tik(dt, s);
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wil, bak } = this;
    if (this.vuil && !(wil?.[0] === 'biefstuk' && bak)) yield ['poets', PLEK.biefstuk];
    if (!this.wacht) return;
    if (!wil) {
      yield ['reken', PLEK.kassa];
      return;
    }
    const [soort] = wil;
    if (soort === 'gehakt') yield [this.draait ? 'stop' : 'draai', PLEK.gehakt];
    else if (soort !== 'biefstuk' || !this.vuil || bak) yield [soort, PLEK[soort]];
    if (bak && bak.gram > 0 && !this.draait) yield [bak.schaal ? 'pak' : 'weeg', PLEK.schaal];
  }
  /** geeft [wat, gram of sterren, vlug, ster, stuks, precies] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat] = w,
      { wacht: k, wil } = this;
    if (wat === 'poets') this.vuil = false;
    else if (wat === 'reken') {
      const n = k.lijst.length;
      Object.assign(k, {
        fase: 'weg',
        weg: [
          [2.0, -0.4],
          [1.0, 0],
          [-1.4, 0],
        ],
      });
      this.pakjes = [];
      this.keer++;
      return [wat, k.ster, k.t < vlugIn(n), k.ster, n, k.precies];
    } else if (wat === 'weeg') {
      Object.assign(this.bak, { schaal: true, mee: false });
      return [wat, this.bak.gram];
    } else if (wat === 'pak') {
      const er = mis(this.bak.gram, wil[1]);
      k.ster = Math.max(1, k.ster - er);
      if (er) k.precies = false;
      this.pakjes.push(this.bak.soort);
      this.bak = null;
      return [wat, er];
    } else if (wat === 'stop') this.draait = false;
    else {
      const b = (this.bak ||= { soort: wil[0], stuks: [], gram: 0 });
      b.mee = b.schaal = false;
      if (wat === 'draai') this.draait = true;
      else {
        const g = wat === 'ham' ? PLAK : wat === 'worst' ? WORST : mesgram(this.klok);
        b.stuks.push(g);
        b.gram += g;
        if (wat === 'biefstuk') this.vuil = true;
        return [wat, g];
      }
    }
    return [wat, this.bak?.gram ?? 0];
  }
  /** waar je nu heen moet: [zin, plek, soort, gram] */
  get taak() {
    const { wacht: k, wil, bak } = this;
    if (!k) return this.vuil ? ['poets', PLEK.biefstuk] : ['wacht', null];
    if (!wil) return ['reken', PLEK.kassa];
    const [soort, gram] = wil,
      genoeg = bak && bak.gram >= gram * (1 - SPELING);
    if (this.draait) return ['stop', PLEK.gehakt, soort, gram];
    if (genoeg) return [bak.schaal ? 'pak' : 'weeg', PLEK.schaal, soort, gram];
    if (soort === 'biefstuk' && this.vuil && !bak) return ['poets', PLEK.biefstuk];
    return [soort === 'gehakt' ? 'draai' : soort, PLEK[soort], soort, gram];
  }
}
