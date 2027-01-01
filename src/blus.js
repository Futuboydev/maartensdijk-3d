// Een brand in het dorp blussen: waar het brandt, hoe het vuur groeit, waar het water van de slang neerkomt en hoeveel sterren je
// krijgt. Weet niets van beeld, geluid of knoppen. Het water rekent net als in de kazerne (brandweer.js) elke druppel uit.
import { Brandgroei, pitten } from './brandgroei.js';
import { DEUR, STRAAL } from './brandweer.js';

/**
 * wat er in brand kan staan: maat = halve breedte en diepte en de hoogte, vuur = [rechts, hoogte, vooruit, grootte] van elk stuk
 * dat brandt. De vormen staan in blusding.js.
 */
export const DINGEN = {
  container: {
    maat: [1.05, 0.8, 1.35],
    vuur: [
      [-0.55, 1.2, 0, 0.9],
      [0.1, 1.3, 0.15, 1.1],
      [0.6, 1.2, -0.1, 0.9],
      [-0.2, 1.25, -0.3, 0.8],
    ],
  },
  stro: {
    maat: [2.1, 1.35, 2.6],
    vuur: [
      [-1.3, 0.7, 1.1, 1],
      [0, 0.8, 1.2, 1.1],
      [1.3, 0.7, 1.1, 1],
      [-0.6, 1.9, 0.5, 1.2],
      [0.7, 2, 0.4, 1.2],
      [0.1, 2.5, -0.3, 1.1],
    ],
  },
  hout: {
    maat: [1.5, 1.2, 1.6],
    vuur: [
      [-0.8, 0.6, 0.6, 1],
      [0.7, 0.6, 0.7, 1],
      [0, 1.1, 0.2, 1.3],
      [-0.6, 1.3, -0.4, 1],
      [0.7, 1.2, -0.4, 1],
    ],
  },
  auto: {
    maat: [0.95, 2.1, 1.5],
    vuur: [
      [-0.3, 0.95, 1.3, 1.1],
      [0.35, 0.95, 1.5, 1],
      [0, 1.35, 0.1, 1.3],
      [-0.4, 1.2, -0.8, 1],
      [0.4, 1.1, -1.3, 1],
    ],
  },
  schuur: {
    maat: [1.7, 1.35, 2.7],
    vuur: [
      [-1, 1, 1.35, 1.1],
      [0.1, 1.1, 1.4, 1.2],
      [1.1, 1, 1.35, 1.1],
      [-1.2, 2.3, 0.2, 1.2],
      [0, 2.7, 0, 1.5],
      [1.1, 2.3, 0.1, 1.2],
      [0.3, 2.4, -0.8, 1.1],
    ],
  },
};
/**
 * waar het kan branden: midden op een vrij stuk gras naast een doorgaande weg, ruim van elk huis af. De dingen horen bij niemand:
 * ze staan er alleen zolang er brand is. kijk wijst naar de weg.
 */
export const PLEKKEN = [
  [-953.7, -999.5, 1.2, 'schuur'],
  [-1070.2, 482.9, -1.02, 'container'],
  [-1096.2, 379.9, -1.9, 'hout'],
  [-1206.0, -373.2, 1.2, 'auto'],
  [-846.1, 790.9, -0.33, 'stro'],
  [-651.1, 708.2, 2.47, 'hout'],
  [-295.9, 182.7, -0.34, 'stro'],
  [-1084.1, -673.9, 1.19, 'auto'],
  [-447.1, 493.2, 1.23, 'container'],
  [-241.0, 88.4, 1.23, 'hout'],
  [-1194.4, -166.1, 1.19, 'schuur'],
].map(([x, z, kijk, soort]) => ({ x, z, kijk, soort }));

const G = 9.81,
  PER_TEL = 110, // druppels per seconde
  BLUS = 0.0062, // zoveel zwakker wordt het vuur van een druppel er midden in
  RAAK = 0.85,
  GROEI = 0.06,
  SLANG = 48, // meter
  VAART = 13, // m/s: zo snel ben je er ongeveer, met bochten en al
  OMWEG = 1.45,
  BLUSTIJD = 75,
  // eerst vat het gras eromheen vlam, en wie dan nog niet blust ziet het overslaan op de gebouwen, zie brandgroei.js
  LAAT = 0.4, // van de tijd voor drie sterren
  ERBIJ = { om: 5, stil: 7, buur: 3.4, heet: 0.5 },
  GRAS = 14; // meer stukken gras worden het nooit
export const PAND = {
  meest: 30, // zoveel gebouwen tegelijk, meer wordt het nooit
  ver: 170, // en zo ver van het begin
  uiteen: 11, // een rij huizen is zoveel haarden, in meters uit elkaar
  laat: 0.75, // van de tijd voor drie sterren
  groei: { om: 8, stil: 12, buur: 36, heet: 0.55 },
  taai: 6, // zoveel meer water kost een dak dan een stuk gras
  veel: 8, // met meer gebouwen is het nog maar een ster
};
const ZAK = { raak: 8, blus: 0.0034, taai: 3 }; // water uit de lucht, zoals in bosbrand.js
export const BIJ = 4.6; // zo dicht bij de wagen kun je de slang pakken of instappen

/** de daken rond een brand, zo ver uit elkaar als in PAND: [[x, z, hoogte]], van dichtbij naar ver. Heggen en schuttingen tellen niet */
export function daken(M, { x, z }, straal) {
  const L = [],
    uit = [],
    laag = (X, Z) => M.dakhoogte(X, Z) < 2.4,
    STAP = 3;
  for (let a = -straal; a <= straal; a += STAP)
    for (let b = -straal; b <= straal; b += STAP) {
      const ver = Math.hypot(a, b),
        [X, Z] = [x + a, z + b];
      if (ver > straal || laag(X, Z) || laag(X + 2, Z) || laag(X - 2, Z) || laag(X, Z + 2) || laag(X, Z - 2)) continue;
      L.push([X, Z, M.dakhoogte(X, Z), ver]);
    }
  for (const p of L.sort((p, q) => p[3] - q[3]))
    if (uit.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) >= PAND.uiteen)) uit.push(p.slice(0, 3));
  return uit;
}

export class Blus {
  /**
   * gras(x, z) = kan het daar branden: gras zonder huis, weg of wagen; huizen(plek, straal) = [[x, z, hoogte van het dak]], of niets
   * zolang dat nog niet bekend is
   */
  constructor(kans = Math.random, gras = () => true, huizen = () => []) {
    Object.assign(this, { kans, gras, huizen });
    this.vorige = -1;
    this.stralen = []; // het water van anderen: { p: [x, y, z, richting] }
    this.rust();
  }
  rust() {
    this.plek = null; // { x, z, kijk, soort }
    this.vuur = [];
    this.slang = this.water = false;
    this.druppels = [];
    this.spat = [];
    this.rest = this.tijd = this.nat = 0;
    this.roet = 0; // hoe zwart het ding is
    this.klaar = 0; // hoeveel sterren, als de brand uit is
    this.pandgroei = null;
    this.lucht = 0; // zo lang valt er nog water uit een Chinook
    this.gast = false; // de brand van een ander: die houdt bij hoe hard het brandt, zie samenblus.js
  }
  get brandt() {
    return !!this.plek && !this.klaar;
  }
  get branden() {
    return this.vuur.filter((v) => v.k > 0).length;
  }
  /** de gebouwen waar het vuur op oversloeg */
  get panden() {
    return this.vuur.filter((v) => v.pand);
  }
  /** 0 = uit, 1 = alles staat in lichterlaaie */
  get kracht() {
    return this.vuur.length ? this.vuur.reduce((s, v) => s + v.k, 0) / this.vuur.length : 0;
  }
  /** er breekt brand uit, niet twee keer achter elkaar op dezelfde plek en niet vlak bij jou */
  steekAan(bij, nr) {
    const mag = PLEKKEN.map((_, i) => i).filter(
      (i) => i !== this.vorige && (!bij || Math.hypot(PLEKKEN[i].x - bij.x, PLEKKEN[i].z - bij.z) > 90),
    );
    nr ??= mag[Math.floor(this.kans() * mag.length) % mag.length];
    this.rust();
    this.vorige = nr;
    this.plek = PLEKKEN[nr];
    this.ding = DINGEN[this.plek.soort];
    this.vuur = this.ding.vuur.map(([x, y, z, m], i) => ({ x, y, z, m, k: 0.45 + 0.1 * (i % 4), droog: 9, weg: 0 }));
    this.ruim = (Math.hypot(this.plek.x - DEUR.x, this.plek.z - DEUR.z) * OMWEG) / VAART + BLUSTIJD;
    const [b, d] = this.ding.maat;
    this.groei = new Brandgroei(
      pitten(0, 60, 1.05)
        .filter((p) => (Math.abs(p.x) > b + 0.5 || Math.abs(p.z) > d + 0.5) && Math.hypot(p.x, p.z) < 7)
        .filter((_, i) => i % 2 === 0),
      { ...ERBIJ, eerst: this.ruim * LAAT },
    );
    return this.plek;
  }
  /** van dorp naar brand: rechts, vooruit naar de weg toe */
  naar(x, z) {
    const { x: X, z: Z, kijk } = this.plek,
      s = Math.sin(kijk),
      c = Math.cos(kijk),
      dx = x - X,
      dz = z - Z;
    return [dx * c - dz * s, -dx * s - dz * c];
  }
  uit(r, v) {
    const { x, z, kijk } = this.plek,
      s = Math.sin(kijk),
      c = Math.cos(kijk);
    return [x + r * c - v * s, z - r * s - v * c];
  }
  ver(x, z) {
    return this.plek ? Math.hypot(x - this.plek.x, z - this.plek.z) : Infinity;
  }
  /** het vuur het dichtst bij, in de wereld: { x, z, y, ver }; brandt er niets meer, dan het ding zelf */
  naaste(x, z) {
    let uit = null;
    for (const f of this.vuur) {
      if (f.k <= 0) continue;
      const [X, Z] = this.uit(f.x, f.z),
        ver = Math.hypot(X - x, Z - z);
      if (!uit || ver < uit.ver) uit = { x: X, z: Z, y: f.y, ver };
    }
    return uit || { x: this.plek?.x, z: this.plek?.z, y: 0, ver: this.ver(x, z) };
  }
  /** loop of rijd je hier tegen het ding aan? */
  raak(x, z) {
    if (this.ver(x, z) > 6) return false;
    const [r, v] = this.naar(x, z),
      [b, d] = this.ding.maat;
    return Math.abs(r) < b + 0.15 && Math.abs(v) < d + 0.15;
  }
  /** hoeveel sterren als je hem nu uit hebt */
  get sterren() {
    const n = this.panden.length;
    if (n > PAND.veel || this.tijd >= this.ruim * 1.6) return 1;
    return n || this.tijd >= this.ruim ? 2 : 3;
  }
  /** de punt van de straalpijp en de richting, in de wereld; s = de speler */
  straalpijp(s) {
    const c = Math.cos(s.hoogte),
      v = [-Math.sin(s.kijk) * c, Math.sin(s.hoogte), -Math.cos(s.kijk) * c],
      re = [Math.cos(s.kijk), 0, -Math.sin(s.kijk)],
      op = [Math.sin(s.kijk) * v[1], c, Math.cos(s.kijk) * v[1]],
      y = (s.h || 0) + s.oog;
    return {
      p: [s.x, y, s.z].map((q, i) => q + v[i] * 0.95 + re[i] * 0.15 - op[i] * 0.2),
      // de straal kruist je blik op een meter of vijf, en gaat iets omhoog omdat water valt
      v: v.map((q, i) => q - re[i] * 0.03 + op[i] * 0.06),
    };
  }
  /**
   * Een beeld verder; s = { x, z, kijk, hoogte, oog, h }, wagen = { x, z } waar de slang aan zit. Geeft wat er gebeurde: ['raak', x, y,
   * z] voor water op vuur, ['uitgeblust', hoeveel er nog branden], ['groter', hoeveel stukken gras erbij], ['pand', hoeveel gebouwen], ['strak'] als de slang op is en ['klaar', sterren].
   */
  tik(dt, s, wagen) {
    const uit = [];
    if (!this.plek) return uit;
    if (!this.klaar) this.tijd += dt;
    const { gast } = this;
    this.roet = Math.min(1, this.roet + this.kracht * dt * 0.012);
    for (const v of this.vuur) {
      v.droog += dt;
      if (!gast && v.k > 0 && v.droog > (v.pand ? 4 : 1.4)) v.k = Math.min(1, v.k + GROEI * (v.pand ? 0.5 : 1) * dt);
    }
    const erbij =
      !gast && this.groei.erbij < GRAS && this.groei.tik(dt, this.vuur, (p) => this.gras(...this.uit(p.x, p.z)));
    if (erbij) {
      this.gras1(erbij.x, erbij.z);
      uit.push(['groter', this.groei.erbij]);
    }
    if (!gast && !this.klaar && this.slaatOver(dt)) uit.push(['pand', this.panden.length]);
    for (const v of this.vuur) if (v.gras || v.pand) v.zwart = Math.min(1, v.zwart + v.k * dt * (v.pand ? 0.06 : 0.09));
    this.lucht = Math.max(0, this.lucht - dt);
    if (this.slang && wagen && Math.hypot(s.x - wagen.x, s.z - wagen.z) > SLANG) {
      this.slang = this.water = false;
      uit.push(['strak']);
    }
    if (this.slang && this.water) {
      const { p, v } = this.straalpijp(s);
      this.rest += dt * PER_TEL;
      for (; this.rest >= 1; this.rest--) {
        const w = () => (this.kans() - 0.5) * 0.045,
          t = this.kans() * dt;
        this.druppels.push({ p: p.map((q, i) => q + v[i] * STRAAL * t), v: v.map((q) => (q + w()) * STRAAL) });
      }
    }
    for (const straal of this.stralen) this.spuit(dt, straal);
    this.spat = [];
    this.druppels = this.druppels.filter((d) => this.valt(d, dt, uit));
    this.nat = Math.max(0, this.nat - dt * 0.01);
    if (!gast && !this.klaar && !this.branden) {
      this.klaar = this.sterren;
      uit.push(['klaar', this.klaar]);
    }
    return uit;
  }
  /** van gebouw naar gebouw, met de wind mee; geeft of er een bij kwam */
  slaatOver(dt) {
    const { x, z } = this.plek;
    if (!this.pandgroei) {
      if (this.tijd < this.ruim * PAND.laat) return false;
      const L = this.huizen(this.plek, PAND.ver);
      if (!L) return false;
      this.pandgroei = new Brandgroei(
        // wie de brand overneemt van een ander slaat over wat al brandt
        L.map(([X, Z, y]) => ({ x: X - x, z: Z - z, y })).filter((p) => {
          const [r, v] = this.naar(x + p.x, z + p.z);
          return !this.panden.some((f) => Math.hypot(f.x - r, f.z - v) < PAND.uiteen * 0.9);
        }),
        { ...PAND.groei, eerst: 0 },
      );
    }
    if (this.panden.length >= PAND.meest) return false;
    const vuur = this.vuur.map((f) => {
        const [X, Z] = this.uit(f.x, f.z);
        return { x: X - x, z: Z - z, k: f.k };
      }),
      p = this.pandgroei.tik(dt, vuur, () => true);
    if (!p) return false;
    this.pand1(...this.naar(x + p.x, z + p.z), p.y);
    return true;
  }
  /** er vlamt een dak op */
  pand1(x, z, y) {
    this.vuur.push({ x, y, z, m: 2.6, k: 0.2, droog: 9, pand: true, zwart: 0, weg: 0 });
  }
  /** water houdt het overslaan tegen */
  sus() {
    this.groei.water();
    this.pandgroei?.water();
  }
  /** water uit de zak van de Chinook valt hier neer; geeft hoeveel vuur het raakt */
  natte(x, z, liter) {
    if (!this.plek) return 0;
    const [r, v] = this.naar(x, z);
    let n = 0;
    for (const f of this.vuur) {
      const d = Math.hypot(f.x - r, f.z - v);
      if (d > ZAK.raak) continue;
      f.droog = 0;
      if (f.k <= 0) continue;
      n++;
      this.sus();
      this.lucht = 3;
      const was = f.k;
      f.k -= (liter * ZAK.blus * (1 - 0.8 * (d / ZAK.raak) ** 2)) / (f.pand ? ZAK.taai : 1);
      if (f.k < 0.03) f.k = 0;
      f.weg += was - f.k + (this.gast && !f.k ? 0.15 : 0);
    }
    return n;
  }
  /** er brandt een stuk gras bij */
  gras1(x, z) {
    this.vuur.push({ x, y: 0.25, z, m: 0.75, k: 0.25, droog: 9, gras: true, zwart: 0, weg: 0 });
  }
  /** het water van een ander: alleen om te zien, want wat het doet vertelt die ander zelf */
  spuit(dt, straal) {
    const [x, y, z, ...v] = straal.p;
    for (straal.rest = (straal.rest || 0) + (dt * PER_TEL) / 2; straal.rest >= 1; straal.rest--) {
      const w = () => (this.kans() - 0.5) * 0.045,
        t = this.kans() * dt;
      this.druppels.push({
        p: [x, y, z].map((q, i) => q + v[i] * STRAAL * t),
        v: v.map((q) => (q + w()) * STRAAL),
        ander: true,
      });
    }
  }
  /** een druppel verder; geeft of hij nog vliegt */
  valt(d, dt, uit) {
    const { p, v } = d;
    v[1] -= G * dt;
    // in stukjes, zodat hij nergens doorheen schiet
    const n = Math.max(1, Math.ceil((STRAAL * dt) / 0.35));
    for (let i = 0; i < n; i++) {
      for (let q = 0; q < 3; q++) p[q] += (v[q] * dt) / n;
      const [r, w] = this.naar(p[0], p[2]);
      for (const f of this.vuur) {
        // een gebouw brandt van de grond tot het dak
        const laag = f.pand ? Math.min(f.y, Math.max(0.5, p[1])) : f.y,
          ver = Math.hypot(r - f.x, p[1] - laag, w - f.z);
        if (f.k <= 0 || ver > RAAK * f.m) continue;
        if (d.ander) {
          this.spat.push([...p]);
          return false;
        }
        const af = Math.min(f.k, (BLUS * (1.35 - ver / (RAAK * f.m))) / (f.pand ? PAND.taai : 1));
        f.k -= af;
        f.weg += af; // zoveel heb jij er zelf af gehaald
        f.droog = 0;
        this.sus();
        this.nat = Math.min(1, this.nat + 0.0006);
        this.spat.push([...p]);
        if (this.kans() < 0.2) uit.push(['raak', ...p]);
        if (f.k <= 0) {
          f.k = 0;
          // bij de baas groeide het intussen door: een beetje extra, anders gaat hij daar nooit helemaal uit
          if (this.gast) f.weg += 0.15;
          uit.push(['uitgeblust', this.branden]);
        }
        return false;
      }
      const [b, diep, hoog] = this.ding.maat;
      if (p[1] < 0.02 || (Math.abs(r) < b * 0.9 && Math.abs(w) < diep * 0.9 && p[1] < hoog * 0.8)) {
        this.spat.push([p[0], Math.max(0.02, p[1]), p[2]]);
        // water op het ding zelf druipt naar het vuur ernaast
        for (const f of this.vuur) if (f.k > 0 && Math.hypot(r - f.x, w - f.z) < 0.8 && p[1] > 0.1) f.droog = 0;
        return false;
      }
    }
    return true;
  }
}
