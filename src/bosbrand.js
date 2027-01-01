// Een bosbrand: waar het brandt, hoe het vuur groeit en overslaat, wat water ermee doet en hoeveel sterren je krijgt. Weet niets
// van beeld, geluid of knoppen.
import { Brandgroei, pitten } from './brandgroei.js';

/** plekken midden in een bos binnen de gemeente, ver van elk huis en met een plas in de buurt */
export const PLEKKEN = [
  [926, -1148],
  [1038, 1156],
  [630, 1728],
  [1650, 932],
  [1554, -212],
  [314, -1308],
  [702, 4696],
  [1998, 4116],
  [1302, 2128],
].map(([x, z]) => ({ x, z }));
/** plassen waar de zak ruim in past en de rotoren de bomen niet raken: het midden */
export const PLASSEN = [
  [558, 4996],
  [1782, 3900],
  [1210, 6460],
  [1138, 2568],
  [1586, 728],
  [1166, 2440],
  [2378, -576],
  [626, -668],
  [-1710, 552],
  [938, -296],
  [1834, 4320],
  [206, 3712],
  [438, 4504],
  [930, 2252],
  [98, -140],
  [2190, 1448],
  [654, 4104],
].map(([x, z]) => ({ x, z }));

const HAARDEN = 18,
  STRAAL = 15, // zo groot is de brand als hij begint
  MEEST = 30, // en meer haarden worden het nooit
  ERBIJ = { eerst: 110, om: 25, stil: 120, buur: 9, heet: 0.6 }, // zie brandgroei.js
  RAAK = 6.5, // zover van de plek waar het water valt werkt het nog
  BLUS = 0.0034, // zoveel zwakker wordt een haard van een liter er midden in
  GROEI = 0.003, // per seconde
  DROOG = 7, // zo lang na het water begint een haard weer te groeien
  OVER = 60, // en zo lang blijft een gedoofde haard veilig voor zijn buren
  BUUR = 9,
  VAART = 24, // m/s: zo snel vlieg je ongeveer
  RONDE = 55, // zo lang duurt vullen, zakken en mikken bij elke ronde
  RONDES = 4;

export class Bosbrand {
  /** land(x, z) = is dit bos al geladen, water(x, z) = ligt hier water, bos(x, z) = kan het hier branden; verre stukken komen pas na de start binnen */
  constructor(kans = Math.random, { land = () => true, water = () => true, bos = () => true } = {}) {
    Object.assign(this, { kans, land, water, bos });
    this.vorige = -1;
    this.rust();
  }
  rust() {
    this.gast = false; // de brand van een ander: die houdt bij hoe hard het brandt, zie samenbos.js
    this.plek = null;
    this.vuur = []; // { x, z, k, weg } met k van 0 (uit) tot 1 en weg = wat jouw water eraf haalde
    this.tijd = this.roet = this.klaar = 0;
    this.lozingen = 0;
  }
  get brandt() {
    return !!this.plek && !this.klaar;
  }
  get branden() {
    return this.vuur.filter((v) => v.k > 0).length;
  }
  /** 0 = uit, 1 = alles staat in lichterlaaie */
  get kracht() {
    return this.vuur.length ? this.vuur.reduce((s, v) => s + v.k, 0) / this.vuur.length : 0;
  }
  /** er breekt brand uit, niet twee keer achter elkaar op dezelfde plek en liefst niet te ver van bij */
  steekAan(bij, nr) {
    if (nr === undefined) {
      const ver = (p) => (bij ? Math.hypot(p.x - bij.x, p.z - bij.z) : 0),
        mag = PLEKKEN.map((p, i) => [ver(p), i])
          .filter(([d, i]) => i !== this.vorige && (!bij || d > 150) && this.land(PLEKKEN[i].x, PLEKKEN[i].z))
          .sort((a, b) => a[0] - b[0])
          .slice(0, bij ? 4 : PLEKKEN.length);
      nr = mag[Math.floor(this.kans() * mag.length) % mag.length][1];
    }
    this.rust();
    this.vorige = nr;
    this.plek = PLEKKEN[nr];
    const { x, z } = this.plek,
      om = STRAAL / Math.sqrt(HAARDEN);
    this.vuur = pitten(0, HAARDEN, om).map((p, i) => ({
      x: x + p.x,
      z: z + p.z,
      k: 0.5 + 0.08 * (i % 5),
      droog: 99,
      weg: 0,
    }));
    this.groei = new Brandgroei(pitten(HAARDEN, MEEST, om), ERBIJ);
    const plas = this.plas();
    this.ruim = RONDES * (RONDE + (2 * Math.hypot(plas.x - this.plek.x, plas.z - this.plek.z)) / VAART);
    return this.plek;
  }
  /** de handigste plas: voor wie op bij vliegt de kortste weg langs het water naar de brand */
  plas(bij = this.plek) {
    const { x, z } = this.plek,
      om = (p) => Math.hypot(p.x - bij.x, p.z - bij.z) + Math.hypot(p.x - x, p.z - z);
    return PLASSEN.filter((p) => this.water(p.x, p.z)).reduce((a, b) => (om(b) < om(a) ? b : a), PLASSEN[4]);
  }
  ver(x, z) {
    return this.plek ? Math.hypot(x - this.plek.x, z - this.plek.z) : Infinity;
  }
  get sterren() {
    return this.tijd < this.ruim ? 3 : this.tijd < this.ruim * 1.7 ? 2 : 1;
  }
  /** er valt water: geeft hoeveel haarden het raakt */
  nat(x, z, liter) {
    let n = 0;
    for (const f of this.vuur) {
      const d = Math.hypot(f.x - x, f.z - z);
      if (d > RAAK) continue;
      f.droog = 0;
      if (f.k <= 0) continue;
      n++;
      this.groei.water();
      const was = f.k;
      f.k -= liter * BLUS * (1 - 0.8 * (d / RAAK) ** 2);
      if (f.k < 0.03) f.k = 0;
      // bij een ander kan hij intussen gegroeid zijn: wat jij uit ziet gaan, gaat daar ook uit
      f.weg += was - f.k + (this.gast && !f.k ? 0.15 : 0);
    }
    return n;
  }
  /** een haard erbij, waar het vuur oversloeg */
  gras1(x, z) {
    this.vuur.push({ x, z, k: 0.2, droog: 99, weg: 0, gras: true });
  }
  /** hoeveel keer zo groot als toen hij begon */
  get maat() {
    return this.vuur.length / HAARDEN;
  }
  /** een beeld verder; geeft ['over'] als een haard weer aangaat, ['groter', hoeveel erbij] en ['klaar', sterren] */
  tik(dt) {
    const uit = [];
    if (!this.plek) return uit;
    if (!this.klaar) this.tijd += dt;
    this.roet = Math.min(1, this.roet + dt * 0.02 * this.kracht);
    if (this.klaar) return uit;
    if (this.gast) {
      for (const f of this.vuur) f.droog += dt;
      return uit;
    }
    // een grote brand groeit per haard langzamer terug, anders is hij niet meer bij te houden
    const traag = 1 / this.maat ** 2;
    for (const f of this.vuur) {
      f.droog += dt;
      if (f.k > 0) {
        if (f.droog > DROOG) f.k = Math.min(1, f.k + GROEI * traag * dt);
      } else if (
        f.droog > OVER &&
        this.kans() < dt * 0.03 * traag &&
        this.vuur.some((q) => q.k > 0.6 && Math.hypot(q.x - f.x, q.z - f.z) < BUUR)
      ) {
        f.k = 0.15;
        uit.push(['over']);
      }
    }
    const { x, z } = this.plek,
      erbij = this.groei.tik(
        dt,
        this.vuur.map((f) => ({ x: f.x - x, z: f.z - z, k: f.k })),
        (p) => this.bos(x + p.x, z + p.z),
      );
    if (erbij) {
      this.gras1(x + erbij.x, z + erbij.z);
      uit.push(['groter', this.groei.erbij]);
    }
    if (!this.branden) {
      this.klaar = this.sterren;
      uit.push(['klaar', this.klaar]);
    }
    return uit;
  }
}
