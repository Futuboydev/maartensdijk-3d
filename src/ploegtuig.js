// De werktuigen voor de akker: wentelploeg, rotorkopeg en maïszaaier. Ze hangen in de hef, dus ze draaien niet mee zoals een
// kar maar zitten vast aan de trekker. Wat ze met de grond doen staat in akker.js, de knoppen in akkerklus.js.
import { Kar, rondom } from './kar.js';
import { groep, Maaier } from './maaier.js';
import { inStappen } from './stappen.js';
import { Voertuig } from './voertuig.js';

const NR = 19, // er is geen eigen bewegingsnummer meer vrij, zie AGENTS.md
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  naarToe = (v, doel, stap) => v + klem(doel - v, -stap, stap),
  zacht = (t) => t * t * (3 - 2 * t);

/** doe = wat hij met de akker doet, top = m/s aan het werk, rust = zo hoog staat hij los op de grond */
export const SOORTEN = {
  ploeg: {
    doe: 'ploeg',
    top: 6.6,
    zwaar: 0.6,
    lift: 0.52,
    rust: 0.2,
    lak: [0.62, 0.13, 0.012],
    lak2: [0.05, 0.055, 0.06],
  },
  kopeg: { doe: 'eg', top: 6.2, zwaar: 0.45, lift: 0.5, rust: 0.12, lak: [0.03, 0.16, 0.05], lak2: [0.4, 0.4, 0.38] },
  zaaier: {
    doe: 'zaai',
    top: 6.2,
    zwaar: 0.3,
    lift: 0.5,
    rust: 0.06,
    lak: [0.42, 0.03, 0.02],
    lak2: [0.42, 0.42, 0.4],
  },
};

/** vast in de hef: hij kijkt altijd dezelfde kant op als de trekker */
class Hefkar extends Kar {
  star = true;
  mee(hx, hz, kijk) {
    const p = this.achter(hx, hz, kijk);
    return this.raakt(p).length ? null : p;
  }
}

export class Ploegtuig extends Maaier {
  /** model uit ploeg.bin, kopeg.bin of zaaier.bin; land = de Akker */
  constructor(M, model, soort, akker, op) {
    super(M, { ...model, soort }, model, akker, op);
    this.kar = new Hefkar({ lang: this.lang, omtrek: this.vorm, vast: this.kar.vast });
  }
  maak(model) {
    const h = model.breed / 2 - 0.05,
      [voor, achter] = { ploeg: [1.3, 3.1], kopeg: [0.45, 1.05], zaaier: [0.7, 0.85] }[model.soort];
    this.soort = model.soort;
    this.S = SOORTEN[model.soort];
    this.nr = NR;
    this.half = [(voor + achter) / 2, h];
    this.midden = [(voor - achter) / 2, 0];
    this.kant = 1; // naar welke kant legt de ploeg de grond om? 1 = links
    this.wentel = 0; // 0 of een halve draai
    this.gewerkt = false; // deze baan iets gedaan
    this.trilt = 0;
    this.vorm = rondom([
      [-h, -voor],
      [h, -voor],
      [h, achter],
      [-h, achter],
    ]);
  }
  bouw(model) {
    const { M, S } = this,
      W = (this.W = new Voertuig(M, model, NR));
    M.voertuigen.add(W.g);
    this.sch.add(W.sch);
    W.U.uLak.value.set(...S.lak);
    W.U.uLak2.value.set(...S.lak2);
    this.romp = groep(W.g, 0, 0, 0);
    this.tanden = [];
    this.wielen = [];
    if (this.soort === 'ploeg') {
      W.deel('bok', this.romp);
      this.as = groep(this.romp, 0, 0, model.as);
      W.deel('ploeg', this.as);
      this.steun = groep(W.g, ...model.steun);
      this.wielen.push({ m: W.deel('steunwiel', this.steun), k: -1 / model.steun[2] });
    } else if (this.soort === 'kopeg') {
      W.deel('kopeg', this.romp);
      this.tanden = model.tand.map(([x, y], i) => {
        const g = groep(this.romp, x, y, 0);
        W.deel('tand', g, { schaduw: false });
        return { g, i };
      });
      const [x, z] = model.rol,
        g = groep(this.romp, x, 0, z);
      this.wielen.push({ m: W.deel('rol', g), k: -1 / z });
    } else {
      W.deel('zaaier', this.romp);
      const [x, y, r] = model.wiel;
      for (const s of [1, -1]) {
        const g = groep(this.romp, x, y * s, r);
        if (s < 0) g.rotation.y = Math.PI;
        this.wielen.push({ m: W.deel('zwiel', g), k: -s / r });
      }
    }
  }
  get zij() {
    return 0;
  }
  get lang() {
    return this.model.lang;
  }
  /** de lijn die bewerkt wordt: [linker eind, rechter eind]; bij de ploeg loopt hij schuin naar achteren */
  get messen() {
    const h = this.model.breed / 2;
    if (this.soort !== 'ploeg') return [this.uit(0, h), this.uit(0, -h)];
    const v = 0.9 * this.kant,
      m = -0.6;
    return [this.uit(m + v, h), this.uit(m - v, -h)];
  }
  get maait() {
    return !!this.trekker && this.laag === 1;
  }
  get hooguit() {
    return this.wil || this.laag > 0 ? this.S.top : 0;
  }
  /** hangt hij in de hef van jou, of van een andere speler? */
  get hangt() {
    return !!this.trekker || this.mee;
  }
  zetOpzij() {}
  koppel(trekker) {
    super.koppel(trekker);
    this.gewerkt = false;
  }
  beweeg(dt) {
    const doel = this.wil ? 1 : 0,
      draait = Math.abs(this.wentel - (this.kant > 0 ? 0 : 1)) > 1e-3;
    let bezig = 0;
    // eerst wentelen, dan pas zakken
    if (this.laag !== doel && !(doel && draait)) {
      this.laag = naarToe(this.laag, doel, dt / 1.3);
      bezig = 1;
      if (!this.laag && this.gewerkt) {
        this.gewerkt = false;
        if (this.soort === 'ploeg') this.kant = -this.kant;
      }
    }
    if (this.laag < 0.05 && draait) {
      this.wentel = naarToe(this.wentel, this.kant > 0 ? 0 : 1, dt / 2.2);
      bezig = 1;
    }
    const aftakas = this.soort === 'kopeg' ? 1 : this.soort === 'zaaier' ? 0.5 : 0;
    this.toeren = naarToe(this.toeren, this.wil ? aftakas : 0, dt / 1.4);
    this.draai = (this.draai + this.toeren * dt * 31) % (Math.PI * 2);
    this.werkt = Math.max(bezig, this.toeren * 0.85);
  }
  werk(was, nu) {
    // alleen vooruit: achteruit met de ploeg in de grond doet niets
    if (this.v < 0.2) return 0;
    const m2 = this.land[this.S.doe](was, nu);
    if (m2) {
      this.gewerkt = true;
      this.land.opWerk?.(this.S.doe, was, nu);
    }
    return m2;
  }
  tik(dt) {
    if (!this.zichtbaar) return;
    const t = this.trekker;
    this.v = t ? t.v : 0;
    if (t?.motor) inStappen(dt, (h) => this.beweeg(h));
    else this.werkt = this.toeren = 0;
    const nu = this.maait ? this.messen : null;
    let m2 = 0;
    if (nu && this.was) m2 = this.werk(this.was, nu);
    this.was = nu;
    this.gemaaid += m2;
    this.zwaar = naarToe(this.zwaar, m2 ? this.S.zwaar : 0.15, dt * 1.5);
    // in de kluiten schudt hij wat
    this.trilt = naarToe(this.trilt, m2 ? 1 : 0, dt * 3);
    this.tijd = (this.tijd || 0) + dt * Math.abs(this.v);
    this.plaats();
  }
  plaats() {
    const { W, M, S, soort } = this,
      y = M.ophoging?.(this.x, this.z, this.h) || 0,
      w = zacht(this.wentel),
      schud = this.trilt * (Math.sin(this.tijd * 5.3) + Math.sin(this.tijd * 8.9 + 1)) * 0.006,
      op = (this.hangt ? (1 - zacht(this.laag)) * S.lift : S.rust) + schud;
    // halverwege de draai steekt hij het diepst, dan gaat hij wat hoger
    this.romp.position.y = op + (soort === 'ploeg' ? 0.42 * Math.sin(Math.PI * w) : 0);
    if (this.as) {
      this.as.rotation.z = Math.PI * w;
      const [, l, r] = this.model.steun;
      this.steun.position.x = -l * Math.cos(Math.PI * w);
      this.steun.position.y = r + (this.hangt ? op : 0) + 0.7 * Math.sin(Math.PI * w);
    }
    for (const { g, i } of this.tanden) g.rotation.y = (i % 2 ? -1 : 1) * this.draai + (i * Math.PI) / 2;
    if (!this.hangt || this.laag > 0.5)
      for (const q of this.wielen) q.m.rotation.x = (q.m.rotation.x + q.k * this.gerold) % (2 * Math.PI);
    this.gerold = 0;
    this.p.set(this.x, y, this.z);
    this.q.setFromEuler(this.e.set(0, this.kijk, 0));
    W.zet(this.p, this.q);
    this.vers = true;
    this.lampen();
  }
  dingen() {
    return [];
  }
  get vlek() {
    const [x, z] = this.uit(...this.midden);
    return [x, this.M.ophoging?.(x, z, this.h) || 0, z, this.kijk, this.half[0], this.half[1], 0.6, 0.6];
  }
  raak(x, z, h, zelf) {
    if (!this.zichtbaar || Math.abs((h || 0) - this.h) > 2 || zelf === this || (zelf && zelf === this.trekker))
      return null;
    const dx = x - this.x,
      dz = z - this.z,
      s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      v = -s * dx - c * dz,
      l = -c * dx + s * dz;
    return Math.abs(v - this.midden[0]) < this.half[0] && Math.abs(l) < this.half[1] ? this : null;
  }
}
