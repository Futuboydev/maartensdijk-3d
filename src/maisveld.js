// De maïsakker: onthoudt per halve meter in elke rij of de maïs er nog staat, en welke weg de hakselaar over het land rijdt.
// Alleen rekenen; het beeld staat in maisbeeld.js.
import { MAIS, NOORD, PLANT, RIJ, inPerceel, uitPerceel } from './maisplek.js';

const BEK = 4.5, // zo breed is een baan
  STRAAL = 5, // van de bocht op de kopakker
  DOOR = 4.3, // zo ver rijdt hij door voor hij keert, anders staat de bek na de bocht al in de maïs
  AANLOOP = 5; // en zo ver voor de maïs begint hij

export class Maisveld {
  constructor() {
    this.n = Math.round(MAIS.breed / RIJ);
    this.m = Math.round(MAIS.lang / PLANT);
    this.vak = new Uint8Array(this.n * this.m);
    this.ronde = -1; // hoe vaak er al nieuwe maïs stond
    this.nieuw();
  }
  /** overal staat weer hoge maïs */
  nieuw() {
    this.vak.fill(1);
    this.over = this.vak.length;
    this.ronde++;
    this.vuil = true;
  }
  /** het laatste randje mag weg, dan is de akker klaar */
  leeg() {
    this.vak.fill(0);
    this.over = 0;
    this.vuil = true;
  }
  /** de hele akker voor de anderen in de kamer: [ronde, een bit per vakje] */
  tekst() {
    const B = new Uint8Array(Math.ceil(this.vak.length / 8));
    this.vak.forEach((a, i) => (B[i >> 3] |= a << (i & 7)));
    return [this.ronde, btoa(String.fromCharCode(...B))];
  }
  /** de akker van een ander erbij: wat ergens weg is blijft weg, en een latere ronde is nieuwe maïs */
  voeg(ronde, tekst) {
    if (ronde < this.ronde) return;
    let s;
    try {
      s = atob(tekst);
    } catch {
      return;
    }
    if (s.length !== Math.ceil(this.vak.length / 8)) return;
    const nieuw = ronde > this.ronde;
    this.ronde = ronde;
    let over = 0;
    for (let i = 0; i < this.vak.length; i++) {
      const staat = (s.charCodeAt(i >> 3) >> (i & 7)) & 1;
      over += this.vak[i] = nieuw ? staat : this.vak[i] & staat;
    }
    if (nieuw || over !== this.over) this.vuil = true;
    this.over = over;
  }
  /** deel dat al gehakseld is, 0 tot 1 */
  get deel() {
    return 1 - this.over / this.vak.length;
  }
  /** het vakje op deze plek, of -1 buiten de maïs */
  bij(x, z) {
    const [p, q] = inPerceel(x, z),
      i = Math.floor((p - MAIS.p) / RIJ),
      j = Math.floor((q - MAIS.q) / PLANT);
    return i < 0 || j < 0 || i >= this.n || j >= this.m ? -1 : i * this.m + j;
  }
  staat(x, z) {
    return this.vak[this.bij(x, z)] === 1;
  }
  /** de messen gingen van lijn A naar lijn B, elk [[x, z], [x, z]]; geeft hoeveel vierkante meter eraf ging */
  snij(A, B) {
    const ver = Math.max(...[0, 1].map((i) => Math.hypot(B[i][0] - A[i][0], B[i][1] - A[i][1])));
    if (ver > 6) return 0;
    const stappen = Math.ceil(ver / 0.2) + 1;
    let n = 0;
    for (let s = 1; s <= stappen; s++)
      for (let k = 0; k <= 24; k++) {
        const f = s / stappen,
          g = 0.02 + (k / 24) * 0.96,
          tussen = (as) => (A[0][as] * (1 - f) + B[0][as] * f) * (1 - g) + (A[1][as] * (1 - f) + B[1][as] * f) * g,
          i = this.bij(tussen(0), tussen(1));
        if (this.vak[i] !== 1) continue;
        this.vak[i] = 0;
        n++;
      }
    if (n) this.vuil = true;
    this.over -= n;
    return n * RIJ * PLANT;
  }
}

/**
 * De weg over het land: baan na baan heen en weer, van west naar oost, zodat de kipper altijd over het kale stuk kan rijden. Op de
 * kopakker keert hij met een lus, want de banen liggen dichter bij elkaar dan hij kan draaien.
 */
export class Hakselweg {
  constructor() {
    this.stukken = [];
    this.lang = 0;
    const banen = Math.round(MAIS.breed / BEK),
      draai = Math.acos((STRAAL + BEK / 2) / (2 * STRAAL)),
      zuid = MAIS.q,
      noord = MAIS.q + MAIS.lang;
    let p = MAIS.p + BEK / 2,
      q = zuid - AANLOOP,
      kijk = 0; // 0 = naar het noorden, plus = naar het oosten
    const recht = (l, baan) => {
        this.stukken.push({ van: this.lang, lang: l, p, q, kijk, bocht: 0, baan });
        p += Math.sin(kijk) * l;
        q += Math.cos(kijk) * l;
        this.lang += l;
      },
      bocht = (hoek) => {
        const l = Math.abs(hoek) * STRAAL,
          s = Math.sign(hoek);
        this.stukken.push({ van: this.lang, lang: l, p, q, kijk, bocht: s / STRAAL, baan: -1 });
        p += s * STRAAL * (Math.cos(kijk) - Math.cos(kijk + hoek));
        q += s * STRAAL * (Math.sin(kijk + hoek) - Math.sin(kijk));
        kijk += hoek;
        this.lang += l;
      };
    for (let b = 0; b < banen; b++) {
      const heen = b % 2 ? -1 : 1;
      recht((heen > 0 ? noord - q : q - zuid) + DOOR, b);
      if (b === banen - 1) break;
      bocht(-heen * draai);
      bocht(heen * (Math.PI + 2 * draai));
      bocht(-heen * draai);
    }
  }
  /** plek na s meter: { x, z, kijk, bocht, baan }; baan is -1 zolang hij keert */
  bij(s) {
    s = Math.max(0, Math.min(this.lang, s));
    const d = this.stukken.findLast((e) => e.van <= s),
      l = s - d.van;
    let { p, q, kijk } = d;
    if (d.bocht) {
      const r = 1 / d.bocht,
        na = kijk + l * d.bocht;
      p += r * (Math.cos(kijk) - Math.cos(na));
      q += r * (Math.sin(na) - Math.sin(kijk));
      kijk = na;
    } else {
      p += Math.sin(kijk) * l;
      q += Math.cos(kijk) * l;
    }
    const [x, z] = uitPerceel(p, q);
    return { x, z, kijk: NOORD - kijk, bocht: d.bocht, baan: d.baan, van: d.van };
  }
  /** tot waar kan hij doorrijden voor er weer maïs komt? Voor wie halverwege de akker overneemt */
  verder(veld) {
    const per = BEK / RIJ;
    for (const d of this.stukken) {
      if (d.baan < 0) continue;
      const heen = Math.cos(d.kijk) > 0,
        telt = (j) => {
          let n = 0;
          for (let i = 0; i < per; i++) n += veld.vak[(d.baan * per + i) * veld.m + j];
          return n;
        };
      for (let k = 0; k < veld.m; k++) {
        const j = heen ? k : veld.m - 1 - k;
        // een enkele plant die bleef staan telt niet
        if (telt(j) < 2) continue;
        const q = MAIS.q + (j + (heen ? 0 : 1)) * PLANT;
        return Math.max(d.van, d.van + Math.abs(q - d.q) - 5);
      }
    }
    return 0;
  }
}
