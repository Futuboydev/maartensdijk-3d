// De snackbar aan de Dorpsweg, alleen rekenen: friet en snacks bakken, een bestelling klaarmaken en klanten helpen. Weet niets van
// beeld, geluid of knoppen. De plek en de deur komen van het pand; alles binnen, het werk en de klanten zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

const n = Math.hypot(0.25539, 0.96684);
/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -334.11, z: -0.396, u: [-0.25539 / n, 0.96684 / n] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = { diep: 6.6, half: 3.6, hoog: 2.8, deur: 0.5, deurhoog: 2.15 };
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  tafel1: [0.5, 1.75, -3.6, -1.75],
  tafel2: [0.5, 1.75, 1.75, 3.6],
  drank: [2.1, 2.75, -3.6, -2.85],
  toonbank: [3.0, 3.65, -3.6, 2.4],
  achter: [5.75, 6.6, -3.6, 3.1],
};
export const FRIET = 0,
  SOORTEN = 4, // friet, kroket, frikandel en kaassoufflé
  BAK = 15, // zoveel tellen tot het goudbruin is
  PORTIES = 4, // uit een mandje friet
  STUKS = 3, // snacks tegelijk in het vet
  GEEN = 2; // saus: 0 = mayonaise, 1 = ketchup, 2 = niets
/** het midden van elke soort in de warme vitrine, naar rechts */
export const REK = [1.55, 2.1, 2.65];
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  vriezer: [5.1, -2.75, 0.9],
  pan: [
    [5.1, -1.45, 0.7],
    [5.1, -0.5, 0.7],
  ],
  bak: [5.1, 0.6, 0.65],
  rek: REK.map((r) => [5.1, r, 0.6]),
  saus: [4.25, -0.9, 0.7],
  kassa: [4.25, 0.75, 0.7],
};
const BREED = 0.22,
  STA = [2.5, 0.75],
  som = (q) => q.reduce((a, b) => a + b, 0);

/** staat hier iets vast, in maten van de snackbar */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** wat een klant wil: [friet, kroket, frikandel, kaassoufflé] */
export function lijst(nr) {
  const e = (q) => {
      const s = Math.sin((nr + 1) * 12.9898 + q * 78.233) * 43758.5453;
      return s - Math.floor(s);
    },
    uit = [nr < 1 ? 1 : 1 + Math.floor(e(1) * 2), 0, 0, 0],
    snacks = nr < 1 ? 0 : nr < 3 ? 1 : 1 + Math.floor(e(2) * 2.4);
  for (let i = 0; i < snacks; i++) uit[1 + Math.floor(e(i + 3) * 3)]++;
  return uit;
}
/** hoe goed het gebakken is: 3 = goudbruin, 1 = te licht, 2 = donker, 0 = verbrand */
export const sterren = (g) => (g < 0.85 ? 1 : g <= 1.35 ? 3 : g < 1.95 ? 2 : 0);
/** binnen zoveel tellen ben je vlug */
export const vlugIn = (stuks) => 24 + 7 * stuks;

export class Snackbar extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.voorraad = [3, 1, 1, 1]; // porties friet in de schepbak, snacks in de vitrine
    this.gaar = [1, 1, 1, 1]; // hoe gaar die zijn
    this.pan = [null, null]; // { soort, t } in het vet: links friet, rechts snacks
    // { wat: 'rauw', soort }, { wat: 'mand', soort, g } of { wat: 'blad', n, saus, ster }
    this.hand = null;
    this.blad = null; // een bestelling die je even op de toonbank zette
  }
  nieuw(nr) {
    return { lijst: lijst(nr), saus: nr % 3, pad: [[1.0, 0], [2.2, 0.3], [...STA]] };
  }
  stop() {
    this.binnen = false;
    for (const b of [this.hand, this.blad]) if (b?.wat === 'blad') b.n.forEach((q, i) => (this.voorraad[i] += q));
    this.hand = this.blad = null;
    this.pan = [null, null];
    this.geenKlant();
  }
  get wens() {
    return this.klant?.fase === 'wacht' ? this.klant.lijst : null;
  }
  /** de bestelling waar je mee bezig bent, in je hand of op de toonbank */
  get bestelling() {
    return this.hand?.wat === 'blad' ? this.hand : this.blad;
  }
  /** wat er nog bij moet, per soort */
  get nog() {
    const { wens, bestelling: b } = this;
    return wens && wens.map((q, i) => q - (b?.n[i] || 0));
  }
  get sausNodig() {
    return !!this.wens && this.klant.saus !== GEEN && !this.bestelling?.saus;
  }
  get klopt() {
    return !!this.bestelling && !!this.nog?.every((q) => !q) && !this.sausNodig;
  }
  /** wat je het beste uit de vriezer haalt, of -1 */
  get tekort() {
    const { nog, voorraad, pan } = this,
      over = voorraad.map((v, i) => v - (nog?.[i] || 0) + (pan[i ? 1 : 0]?.soort === i ? (i ? STUKS : PORTIES) : 0)),
      kan = over.map((q, i) => (pan[i ? 1 : 0] ? 99 : q)),
      min = Math.min(...kan);
    return min < 1 ? kan.indexOf(min) : -1;
  }
  hoeGaar(i) {
    return (this.pan[i]?.t || 0) / BAK;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { hand, blad, pan, nog, voorraad, klant } = this;
    if (hand?.wat === 'rauw') {
      const i = hand.soort ? 1 : 0;
      if (!pan[i]) yield ['erin', PLEK.pan[i], hand.soort];
    } else if (hand?.wat === 'mand')
      yield hand.soort ? ['leg', PLEK.rek[hand.soort - 1], hand.soort] : ['stort', PLEK.bak];
    if (!hand) {
      for (const i of [0, 1]) if (this.hoeGaar(i) > 0.4) yield ['eruit', PLEK.pan[i], pan[i].soort];
      if (this.tekort >= 0) yield ['haal', PLEK.vriezer, this.tekort];
      if (blad) yield ['neem', PLEK.saus];
    }
    if (nog && (hand?.wat === 'blad' || (!hand && !blad))) {
      if (nog[FRIET] > 0 && voorraad[FRIET]) yield ['schep', PLEK.bak];
      for (let i = 1; i < SOORTEN; i++) if (nog[i] > 0 && voorraad[i]) yield ['pak', PLEK.rek[i - 1], i];
    }
    if (hand?.wat === 'blad') {
      if (this.klopt) yield ['geef', PLEK.kassa];
      if (nog && !nog[FRIET] && this.sausNodig) yield ['saus', PLEK.saus, klant.saus];
      else if (!this.klopt) yield ['zet', PLEK.saus];
    }
  }
  /** geeft [wat, soort of aantal of sterren, vlug, ster] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, i] = w,
      { voorraad, gaar, pan, hand } = this;
    if (wat === 'haal') this.hand = { wat: 'rauw', soort: i };
    else if (wat === 'erin') {
      pan[i ? 1 : 0] = { soort: i, t: 0 };
      this.hand = null;
    } else if (wat === 'eruit') {
      const p = i ? 1 : 0,
        g = this.hoeGaar(p),
        s = sterren(g);
      pan[p] = null;
      this.hand = s ? { wat: 'mand', soort: i, g } : null;
      return [wat, s];
    } else if (wat === 'stort' || wat === 'leg') {
      const q = hand.soort,
        erbij = q ? STUKS : PORTIES;
      gaar[q] = (gaar[q] * voorraad[q] + hand.g * erbij) / (voorraad[q] + erbij);
      voorraad[q] += erbij;
      this.hand = null;
    } else if (wat === 'schep' || wat === 'pak') {
      const q = i || FRIET;
      this.hand ||= { wat: 'blad', n: [0, 0, 0, 0], saus: 0, ster: 3 };
      this.hand.n[q]++;
      this.hand.ster = Math.min(this.hand.ster, sterren(gaar[q]));
      voorraad[q]--;
    } else if (wat === 'saus') hand.saus = 1 + i;
    else if (wat === 'zet') [this.blad, this.hand] = [hand, null];
    else if (wat === 'neem') [this.hand, this.blad] = [this.blad, null];
    else if (wat === 'geef') {
      const { klant } = this,
        stuks = som(hand.n);
      Object.assign(klant, {
        fase: 'weg',
        blad: hand,
        weg: [
          [2.1, 0.2],
          [1.1, 0],
          [-1.4, 0],
        ],
      });
      this.hand = null;
      this.keer++;
      return [wat, stuks, klant.t < vlugIn(stuks), hand.ster];
    }
    return [wat, i];
  }
  /** ook 'klaar' en 'rook', met de kant van de frituur in kant */
  tik(dt, s) {
    const uit = super.tik(dt, s);
    if (this.binnen)
      for (const i of [0, 1]) {
        const p = this.pan[i];
        if (!p) continue;
        const was = p.t / BAK,
          g = (p.t += dt) / BAK;
        if (was < 0.95 && g >= 0.95) uit.push('klaar');
        if (was < 1.7 && g >= 1.7) uit.push('rook');
      }
    return uit;
  }
  /** waar je nu heen moet: [zin, plek, soort, stap] */
  get taak() {
    const { hand, blad, pan, nog, wens, voorraad, tekort, klant } = this,
      naar = (i) => PLEK.pan[i ? 1 : 0];
    if (hand?.wat === 'rauw')
      return pan[hand.soort ? 1 : 0] ? ['bezet', naar(hand.soort)] : ['erin', naar(hand.soort), hand.soort];
    if (hand?.wat === 'mand') return hand.soort ? ['leg', PLEK.rek[hand.soort - 1], hand.soort] : ['stort', PLEK.bak];
    if (this.klopt && hand) return ['geef', PLEK.kassa];
    if (hand && nog && !nog[FRIET] && this.sausNodig) return ['saus', PLEK.saus, klant.saus];
    const gaar = [0, 1].find((i) => this.hoeGaar(i) > 0.9);
    if (gaar !== undefined) return hand ? ['zet', PLEK.saus] : ['eruit', PLEK.pan[gaar], pan[gaar].soort];
    const bakt = (i) => ['bakt', naar(i), i, [Math.round(100 * Math.min(1, this.hoeGaar(i ? 1 : 0))), 100]];
    if (wens) {
      const i = nog.findIndex((q, j) => q > 0 && voorraad[j]),
        op = nog.findIndex((q, j) => q > voorraad[j]);
      if (i >= 0 || this.klopt || op < 0) {
        if (blad && !hand) return ['neem', PLEK.saus];
        const stap = [som(wens) - som(nog), som(wens)];
        return i ? ['pak', PLEK.rek[i - 1], i, stap] : ['schep', PLEK.bak, 0, stap];
      }
      if (hand) return ['zet', PLEK.saus];
      if (pan[op ? 1 : 0]) return bakt(pan[op ? 1 : 0].soort);
    }
    if (tekort >= 0) return ['haal', PLEK.vriezer, tekort];
    const bezig = pan.find((q) => q);
    return bezig ? bakt(bezig.soort) : ['wacht', null];
  }
}
