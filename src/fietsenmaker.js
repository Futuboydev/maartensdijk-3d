// De fietsenmaker aan het Maertensplein, alleen rekenen: een lek zoeken in een bak water en plakken, een ketting, lampje, rem of bel
// maken, de banden oppompen en afrekenen. Weet niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; dat hier een
// fietsenmaker zit, de inrichting, het werk en de klanten zijn verzonnen.
import { maten, Winkel } from './winkelbaas.js';

/** midden van de deur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -551.987, z: 255.544, u: [0.94131, 0.33753] };
export const { naarZaal, naarDorp, kijk: KIJK } = maten(DEUR);

export const ZAAL = {
  diep: 8,
  half: 6.25,
  links: -1.35,
  rechts: 6.25,
  hoog: 2.85,
  deur: 0.5,
  deurhoog: 2.15,
  ruiten: [
    [-1.3, -0.6],
    [0.6, 2.4],
    [2.46, 4.3],
    [4.36, 6.2],
  ],
};
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  etalage: [0.25, 1.0, 1.1, 5.3],
  schap: [1.0, 2.9, -1.35, -1.0],
  toonbank: [3.3, 4.9, -1.35, -0.75],
  rek: [2.0, 5.0, 4.45, 6.25],
  standaard: [5.05, 5.75, 1.05, 2.95],
  bank: [7.4, 8, -1.35, 4.0],
  pomp: [7.45, 7.95, 4.1, 4.55],
  banden: [7.5, 8, 4.75, 6.25],
};
/** wat er aan een fiets kapot kan zijn, en wat ervoor nodig is; een lekke band plak je */
export const KWALEN = ['lek', 'ketting', 'donker', 'rem', 'bel'],
  MIDDEL = { ketting: 'olie', donker: 'lamp', rem: 'blokjes', bel: 'belletje' };
const MIDDELEN = Object.values(MIDDEL);
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  fiets: [6.25, 2, 0.6],
  bak: [6.85, -0.55, 0.6],
  plak: [6.85, 0.5, 0.55],
  olie: [6.85, 1.25, 0.55],
  lamp: [6.85, 1.9, 0.55],
  blokjes: [6.85, 2.55, 0.55],
  belletje: [6.85, 3.2, 0.55],
  pomp: [6.95, 4.25, 0.6],
  kassa: [4.1, -0.3, 0.8],
};
export const RONDE = 4, // zoveel tellen doet de band over een rondje door het water
  RONDES = 3, // daarna zie je het lek vanzelf
  SLAG = 0.55, // tellen tussen twee slagen met de pomp
  ERBIJ = 0.5, // bar per slag
  GOED = [3.5, 4.5], // zo hard moet de band zijn
  HARDST = 6, // dan moet er lucht uit
  VLUG = 60, // binnen zoveel tellen ben je vlug
  PAKT = 1.3; // tellen dat de klant zijn fiets van de standaard haalt
const BREED = 0.1; // de speler zelf is al ruim een kwart meter breed

/** staat hier iets vast, in maten van de winkel */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (r < ZAAL.links + b || r > ZAAL.rechts - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** waar het gat in de band zit terwijl je hem ronddraait: 0 = boven, 0,5 = onderin het water */
export const gat = (tel) => (tel / RONDE) % 1;
/** komen er nu bellen uit */
export const bubbelt = (tel) => Math.abs(gat(tel) - 0.5) < 0.19;
/** de fiets van klant nr */
export const fietsvan = (nr) => ({ kwaal: KWALEN[nr % 5], kleur: nr % 4, heren: nr % 3 === 1 });

export class Fietsenmaker extends Winkel {
  constructor() {
    super(DEUR, vastIn);
    this.leeg();
  }
  leeg() {
    this.hand = null; // wat je vasthoudt
    this.zoekt = null; // tellen sinds de band in het water ligt
    this.pompt = null; // tellen sinds de laatste slag
    this.slagen = 0;
  }
  nieuw(nr) {
    const f = fietsvan(nr);
    return {
      ...f,
      ster: 3,
      werk: f.kwaal === 'lek' ? 'haal' : 'maak',
      r: -0.24,
      pad: [
        [1.0, -0.24],
        [2.4, 0.5],
        [4.15, 1.5],
      ],
    };
  }
  stop() {
    this.binnen = false;
    this.leeg();
    this.geenKlant();
  }
  get wacht() {
    return this.klant?.fase === 'wacht' ? this.klant : null;
  }
  get druk() {
    return this.slagen * ERBIJ;
  }
  /** ook 'bubbel' en 'gevonden' bij het zoeken, en 'slag' en 'tehard' bij het pompen */
  tik(dt, s) {
    const uit = super.tik(dt, s),
      k = this.wacht,
      e = this.klant;
    if (e?.fase === 'pakt' && (e.pakt += dt) > PAKT) e.fase = 'weg';
    if (!this.binnen || !k) return uit;
    if (this.zoekt != null) {
      const eerst = bubbelt(this.zoekt);
      this.zoekt += dt;
      if (!eerst && bubbelt(this.zoekt)) uit.push('bubbel');
      if (this.zoekt > RONDE * RONDES) {
        k.ster--;
        this.gevonden(k);
        uit.push('gevonden');
      }
    }
    if (this.pompt != null && (this.pompt += dt) > SLAG) {
      this.pompt -= SLAG;
      this.slagen++;
      if (this.druk >= HARDST) {
        k.ster--;
        this.opgepompt(k);
        uit.push('tehard');
      } else uit.push('slag');
    }
    return uit;
  }
  gevonden(k) {
    this.zoekt = null;
    k.werk = 'plak';
  }
  opgepompt(k) {
    this.leeg();
    k.werk = 'reken';
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { wacht: k, hand: h } = this;
    if (!k) return;
    const { werk } = k;
    if (werk === 'haal' || werk === 'leg') yield [werk, PLEK.fiets];
    else if (werk === 'zoek') yield [this.zoekt == null ? 'zoek' : 'hier', PLEK.bak];
    else if (werk === 'plak') yield ['plak', PLEK.plak];
    else if (werk === 'reken') yield ['reken', PLEK.kassa];
    else if (werk === 'pomp') {
      if (h) yield [this.pompt == null ? 'pomp' : 'klaar', PLEK.fiets];
      else yield ['pak', PLEK.pomp, 'pomp'];
    } else {
      if (h) yield ['zet', PLEK.fiets, h];
      for (const s of MIDDELEN) if (s !== h) yield ['pak', PLEK[s], s];
    }
  }
  /** geeft [wat, soort of goed, vlug, ster] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, soort] = w,
      k = this.klant;
    if (wat === 'pak') this.hand = soort;
    else if (wat === 'haal') {
      this.hand = 'band';
      k.werk = 'zoek';
    } else if (wat === 'zoek') this.zoekt = 0;
    else if (wat === 'hier') {
      const goed = bubbelt(this.zoekt);
      if (goed) this.gevonden(k);
      else k.ster = Math.max(1, k.ster - 1);
      return [wat, goed];
    } else if (wat === 'plak') k.werk = 'leg';
    else if (wat === 'leg') {
      this.hand = null;
      k.werk = 'pomp';
    } else if (wat === 'zet') {
      const goed = soort === MIDDEL[k.kwaal];
      this.hand = null;
      if (goed) k.werk = 'pomp';
      else k.ster = Math.max(1, k.ster - 1);
      return [wat, goed, soort];
    } else if (wat === 'pomp') {
      this.pompt = 0;
      this.slagen = 0;
    } else if (wat === 'klaar') {
      const d = this.druk,
        goed = d >= GOED[0] && d <= GOED[1];
      k.ster = Math.max(1, k.ster - !goed);
      this.opgepompt(k);
      return [wat, goed, d];
    } else if (wat === 'reken') {
      Object.assign(k, {
        fase: 'pakt',
        pakt: 0,
        weg: [
          [2.4, 0.6],
          [1.0, 0.24],
          [-1.5, 0.24],
        ],
      });
      this.leeg();
      this.keer++;
      return [wat, k.ster > 2, k.t < VLUG, Math.max(1, k.ster)];
    }
    return [wat, soort];
  }
  /** waar je nu heen moet: [zin, plek, soort] */
  get taak() {
    const { wacht: k, hand: h } = this;
    if (!k) return ['wacht', null];
    const { werk } = k;
    if (werk === 'haal' || werk === 'leg') return [werk, PLEK.fiets];
    if (werk === 'zoek') return [this.zoekt == null ? 'zoek' : 'hier', PLEK.bak];
    if (werk === 'plak') return [werk, PLEK.plak];
    if (werk === 'reken') return [werk, PLEK.kassa];
    const s = werk === 'pomp' ? 'pomp' : MIDDEL[k.kwaal];
    if (h !== s) return ['pak', PLEK[s], s];
    return [werk === 'pomp' ? (this.pompt == null ? 'pomp' : 'klaar') : 'zet', PLEK.fiets, s];
  }
}
