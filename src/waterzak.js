// De waterzak onder de Chinook: hij slingert aan zijn kabel, loopt vol in een plas en stort zijn water weer uit. Weet niets van
// beeld, geluid of knoppen.
import { inStappen } from './stappen.js';

export const KABEL = 12, // van de haak onder de romp tot de bodem van de zak, in meters
  LITER = 7500, // zoveel gaat erin
  STRAAL = 1.35, // van de zak
  VULHOOG = 10.5; // lager dan dit boven het water hangt de zak diep genoeg
const G = 9.81,
  LIER = 4.5, // m/s waarmee de kabel uit- en inrolt
  UIT = 6, // boven deze hoogte gaat de zak naar buiten
  IN = 3.2, // en onder deze weer naar binnen, anders land je erop
  DIEP = 0.8, // zover moet de rand onder water
  VUL = 0.2, // deel per seconde, in een diepe plas
  SNEL = 5, // m/s: harder scheert de zak over het water
  LOOS = 0.31, // deel per seconde dat eruit stort
  STUKKEN = 70, // plukken water per seconde
  LUCHT = 0.36; // zo hard remt de lucht het vallende water
const klem = (v, a, b) => Math.max(a, Math.min(b, v));

/** Hoe ver is het hier naar de kant? Met water(x, z) = ligt hier water. */
export function breedte(water, x, z) {
  if (!water(x, z)) return 0;
  let was = 0;
  for (const r of [1.2, 2.2, 3.4, 5, 7]) {
    for (let i = 0; i < 8; i++) {
      const w = (i * Math.PI) / 4;
      if (!water(x + Math.cos(w) * r, z + Math.sin(w) * r)) return was;
    }
    was = r;
  }
  return was;
}
/** de oever loopt schuin af, dus midden in een brede plas is het dieper dan in een sloot */
export const diepte = (breed) => Math.min(3, breed * 0.55);

export class Waterzak {
  /** land = { water(x, z), grond(x, z), kroon(x, z) }: ligt er water, hoe hoog is wat vast is, en hoe hoog zijn de bomen */
  constructor(land, kans = Math.random) {
    this.land = land;
    this.kans = kans;
    this.rust();
  }
  rust() {
    this.los = false;
    this.val = 0;
    this.uit = 0; // hoe ver de kabel is uitgerold, 0 tot 1
    this.vol = 0;
    this.open = this.nat = this.vult = false;
    this.p = [0, 0, 0]; // midden van de bodem
    this.v = [0, 0, 0];
    this.haak = null;
    this.water = []; // plukken water in de lucht: { p, v, l, hoog }
    this.rest = 0;
    this.breed = 0;
  }
  ontkoppel() {
    if (!this.hangt || this.los) return false;
    this.los = true;
    this.vult = this.nat = this.open = false;
    this.val = 0;
    return true;
  }
  koppel() {
    const water = this.water;
    this.rust();
    this.water = water;
  }
  get hangt() {
    return !this.los && this.uit > 0.12;
  }
  get liter() {
    return Math.round((this.vol * LITER) / 50) * 50;
  }
  /** de klep open of dicht; geeft of dat iets betekent */
  klep() {
    if (!this.open && (this.vol <= 0 || !this.hangt)) return false;
    this.open = !this.open;
    return true;
  }
  /**
   * haak = [x, y, z] onder de romp, boven = hoogte van de helikopter boven wat eronder ligt, mee = false haalt de zak binnen.
   * Geeft wat er gebeurde: ['plons'], ['vol'], ['leeg'] en ['neer', x, z, liter] voor elke pluk die de grond raakt.
   */
  tik(dt, haak, boven, mee = true) {
    const er = [];
    if (this.los) {
      if (this.uit)
        inStappen(dt, (h) => {
          this.v[1] -= G * h;
          for (let i = 0; i < 3; i++) this.p[i] += this.v[i] * h;
          const grond = Math.max(0, this.land.grond(this.p[0], this.p[2]));
          if (this.p[1] <= grond) {
            this.p[1] = grond;
            this.v.fill(0);
            this.val += h;
            if (this.val >= 2) this.uit = this.vol = 0;
          }
        });
      this.valt(dt, er);
      return er;
    }
    if (!this.haak) {
      this.haak = [...haak];
      this.p = [...haak];
    }
    const van = this.haak,
      n = Math.max(1, Math.ceil(dt / 0.05 - 1e-6));
    // een sprong via de kaart is geen zwaai
    const sprong = Math.hypot(...haak.map((q, i) => q - van[i])) > 12 + 80 * dt;
    if (sprong) {
      for (let i = 0; i < 3; i++) this.p[i] += haak[i] - van[i];
      this.v = [0, 0, 0];
      this.haak = [...haak];
    }
    let k = 0;
    inStappen(dt, (h) => {
      k++;
      const nu = haak.map((q, i) => this.van(sprong ? q : van[i], q, k / n));
      this.stap(h, nu, boven, mee, er);
    });
    this.valt(dt, er);
    return er;
  }
  van(a, b, t) {
    return a + (b - a) * t;
  }
  stap(h, haak, boven, mee, er) {
    const { p, v, land } = this,
      wil = mee && boven > (this.uit > 0 ? IN : UIT) ? 1 : 0;
    this.uit = klem(this.uit + (Math.sign(wil - this.uit) * h * LIER) / KABEL, 0, 1);
    const lang = Math.max(0.05, this.uit * KABEL),
      hv = haak.map((q, i) => (q - this.haak[i]) / h);
    this.haak = haak;
    if (!this.uit) {
      this.p = [...haak];
      this.v = hv;
      this.nat = this.vult = this.open = false;
      return;
    }
    const was = this.nat;
    this.breed = p[1] < 1 && land.water(p[0], p[2]) ? breedte(land.water, p[0], p[2]) : 0;
    const diep = diepte(this.breed),
      in_ = this.breed > 0 && p[1] < 0;
    // een volle zak trekt zich minder van de wind aan; water en takken houden hem tegen
    const rem = in_ ? 2.4 : land.kroon(p[0], p[2]) > p[1] + 0.8 ? 1.5 : 0.34 - 0.24 * this.vol;
    v[1] -= G * (in_ ? 0.45 : 1) * h;
    for (let i = 0; i < 3; i++) {
      v[i] *= Math.exp(-rem * h);
      p[i] += v[i] * h;
    }
    // de kabel kan niet rekken
    const d = p.map((q, i) => q - haak[i]),
      l = Math.hypot(...d) || 1e-6;
    if (l > lang) {
      const u = d.map((q) => q / l),
        weg = v.reduce((s, q, i) => s + (q - hv[i]) * u[i], 0);
      for (let i = 0; i < 3; i++) {
        p[i] = haak[i] + u[i] * lang;
        if (weg > 0) v[i] -= u[i] * weg;
        // slingeren dooft langzaam uit
        v[i] -= (v[i] - hv[i]) * (1 - Math.exp(-0.16 * h));
      }
    }
    const bodem = this.breed > 0 ? -diep : land.water(p[0], p[2]) ? 0 : land.grond(p[0], p[2]);
    if (p[1] < bodem) {
      p[1] = bodem;
      v[1] = Math.max(0, v[1]);
      for (const i of [0, 2]) v[i] *= Math.exp(-3 * h);
    }
    this.nat = in_ || (this.breed > 0 && p[1] < 0.1);
    if (this.nat && !was) er.push(['plons']);
    const vaart = Math.hypot(v[0], v[2]);
    this.smal = this.nat && diep < DIEP + 0.1;
    this.snel = this.nat && vaart > SNEL;
    this.vult = !this.open && this.vol < 1 && !this.smal && !this.snel && p[1] < -DIEP;
    if (this.vult) {
      this.vol = Math.min(1, this.vol + VUL * klem(diep / 2.2, 0.4, 1) * h);
      if (this.vol === 1) er.push(['vol']);
    }
    if (this.open) this.stort(h, er);
  }
  stort(h, er) {
    const uit = Math.min(this.vol, LOOS * h),
      { p, v } = this;
    this.vol -= uit;
    this.over = (this.over || 0) + uit * LITER;
    this.rest += h * STUKKEN;
    const n = Math.floor(this.rest) || (this.vol <= 0 ? 1 : 0);
    this.rest -= Math.min(this.rest, n);
    for (let i = 0; i < n; i++) {
      const w = () => (this.kans() - 0.5) * 5;
      this.water.push({
        p: [p[0] + w() * 0.25, p[1] - 0.2, p[2] + w() * 0.25],
        v: [v[0] + w(), Math.min(0, v[1]) - 3 - this.kans() * 3, v[2] + w()],
        l: this.over / n,
        hoog: p[1],
        t: 0,
      });
    }
    if (n) this.over = 0;
    if (this.vol <= 1e-6) {
      this.vol = 0;
      this.open = false;
      er.push(['leeg']);
    }
  }
  /** vallend water: van hoog verwaait een deel tot mist */
  valt(dt, er) {
    const rem = Math.exp(-LUCHT * dt);
    this.water = this.water.filter((q) => {
      q.t += dt;
      q.v[1] -= G * dt;
      for (let i = 0; i < 3; i++) {
        q.v[i] *= rem;
        q.p[i] += q.v[i] * dt;
      }
      if (q.p[1] > 0) return q.t < 14;
      er.push(['neer', q.p[0], q.p[2], q.l / (1 + (q.hoog / 60) ** 2)]);
      return false;
    });
  }
}
