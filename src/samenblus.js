// Samen een brand blussen. In een kamer brandt het op een plek voor iedereen. Bij wie de brand uitbrak, die houdt bij hoe hard het
// brandt en vertelt dat steeds; de anderen vertellen hoeveel zij er met hun water af hebben gehaald. Dat is een optelling vanaf het
// begin, dus een gemist bericht maakt niets uit. Gaat hij weg, dan neemt een ander het over. Samenbos.js doet hetzelfde in het bos.
import { PAND, PLEKKEN } from './blus.js';

const SNEL = 0.25, // tellen tussen twee berichten
  LANG = 1, // als er niets gebeurt
  STIL = 8, // zo lang niets gehoord: de brand is nu van jou
  VERS = 1.2, // zo lang blijft het water van een ander lopen zonder nieuw bericht
  NATUIT = 0.8, // zolang jouw water erop valt, geloof je je eigen ogen
  GELIJK = 3, // tellen verschil: dan is het laagste nummer de baas
  TE_OUD = 800, // die gaat zo vanzelf weg
  MEEST = 24 + PAND.meest, // stukken vuur
  DICHTBIJ = 150,
  GRENS = 40000,
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  rond = (n) => Math.round(n * 1000) / 1000;

/** wat jij de anderen vertelt; straal = { p, v } van je straalpijp of niets, plekken = waar het kan branden */
export const eigenVuur = (W, straal, plekken = PLEKKEN) => ({
  nr: plekken.indexOf(W.plek),
  baas: !W.gast,
  tijd: rond(W.tijd),
  klaar: W.klaar,
  k: W.gast ? [] : W.vuur.map((f) => rond(f.k)),
  // wat er later bij kwam: gras, en met een hoogte erbij een gebouw
  gras: W.gast
    ? []
    : W.vuur.filter((f) => f.gras || f.pand).map((f) => (f.pand ? [f.x, f.z, f.y] : [f.x, f.z]).map(rond)),
  weg: W.vuur.map((f) => rond(f.weg)),
  roet: rond(W.roet),
  straal: straal ? [...straal.p, ...straal.v].map(rond) : null,
});

/**
 * Alles wat van een ander komt eerst nakijken; geeft een schoon bericht of niets. Meest = zoveel stukken vuur kunnen er zijn,
 * mag(plek, nr) = kan het vuur daar overslaan.
 */
export function keurVuur(
  w,
  plekken = PLEKKEN,
  meest = MEEST,
  mag = ([x, z, y]) => (y === undefined ? Math.hypot(x, z) < 12 : Math.hypot(x, z) < PAND.ver + 1 && y >= 0 && y < 70),
) {
  if (!w || typeof w !== 'object' || !plekken[w.nr] || !Number.isInteger(w.nr)) return null;
  const rij = (L, max) =>
      Array.isArray(L) ? L.slice(0, meest).map((n) => (Number.isFinite(n) ? klem(n, 0, max) : 0)) : [],
    getallen = (r, n) => Array.isArray(r) && r.length === n && r.every(Number.isFinite);
  return {
    nr: w.nr,
    baas: w.baas === true,
    tijd: Number.isFinite(w.tijd) ? klem(w.tijd, 0, 1e5) : 0,
    klaar: [1, 2, 3].includes(w.klaar) ? w.klaar : 0,
    k: rij(w.k, 1),
    gras: Array.isArray(w.gras)
      ? w.gras.slice(0, meest).filter((r) => (getallen(r, 2) || getallen(r, 3)) && mag(r, w.nr))
      : [],
    weg: rij(w.weg, 1e4),
    roet: Number.isFinite(w.roet) ? klem(w.roet, 0, 1) : 0,
    straal:
      getallen(w.straal, 6) &&
      w.straal.slice(0, 3).every((n) => Math.abs(n) < GRENS) &&
      w.straal.slice(3).every((n) => Math.abs(n) < 1.5)
        ? w.straal
        : null,
  };
}

/** wat een ander er af haalde sinds zijn vorige bericht, gaat er bij jou ook af; geeft de nieuwe stand om te onthouden */
export function verwerk(W, weg, was) {
  weg.forEach((n, i) => {
    const f = W.vuur[i],
      af = n - (was[i] || 0);
    if (!f || af <= 0 || f.k <= 0) return;
    f.k = Math.max(0, f.k - af);
    f.droog = 0;
    W.groei.water();
    W.pandgroei?.water();
  });
  return weg;
}
/** neem de stand over van wie de brand bijhoudt; natuit = zo lang na je eigen water geloof je je eigen ogen */
export function neemOver(W, b, natuit = NATUIT) {
  const { gras } = b,
    had = W.vuur.filter((f) => f.gras || f.pand).length;
  for (const [x, z, y] of gras.slice(had)) y === undefined ? W.gras1(x, z) : W.pand1?.(x, z, y);
  W.tijd = b.tijd;
  W.roet = Math.max(W.roet, b.roet);
  b.k.forEach((k, i) => {
    const f = W.vuur[i];
    if (f) f.k = f.droog < natuit ? Math.min(f.k, k) : k;
  });
}

export class Samenblus {
  /** SM = Samenspel, BL = Blusklus */
  constructor(SM, BL) {
    Object.assign(this, { SM, BL, plekken: PLEKKEN, oud: TE_OUD, natuit: NATUIT });
    this.T = 0;
    this.wis();
  }
  wis() {
    this.bron = null; // van wie de brand is waar jij aan meedoet
    this.gehoord = 0; // zo lang geleden hoorde je hem
    this.was = new Map(); // nummer -> wat hij er al af had gehaald
    this.water = new Map(); // nummer -> { p, t } zijn straal
    this.overgenomen = false;
    this.plek = null;
    this.klaar = 0;
  }
  /** ben jij al met een brand bezig? Dan laat je die niet in de steek */
  get bezet() {
    const { W, wagen, op } = this.BL,
      { S } = this.BL,
      { x, z } = op.R.v || S;
    return W.brandt && (!!wagen || W.slang || W.naaste(x, z).ver < DICHTBIJ);
  }
  /** kan de brand van een ander hier beginnen */
  get kan() {
    return !!this.BL.op.R.vloot?.auto;
  }
  hoor(id, b) {
    const { BL, SM } = this,
      { W } = BL,
      hier = W.plek && this.plekken.indexOf(W.plek) === b.nr;
    if (hier && b.straal) this.water.set(id, { p: b.straal, t: 0, rest: this.water.get(id)?.rest || 0 });
    else this.water.delete(id);
    if (!b.baas) {
      if (!hier || W.gast || W.klaar) return;
      // na het overnemen weet je niet wat er al verwerkt was: dan tellen vanaf nu
      const was = this.was.get(id) || (this.overgenomen ? b.weg : []);
      this.was.set(id, verwerk(W, b.weg, was));
      if (b.weg.some((n) => n > 0)) BL.gedeeld = true;
      return;
    }
    if (hier && !W.klaar) {
      if (W.gast ? this.bron !== id : !this.wijkt(id, b)) return;
      this.volg(id);
    } else if (!b.klaar) {
      // een brand die net uit is blijft nog even staan, tenzij het ergens anders weer brandt
      if (this.bezet || (W.klaar && this.klaar < 5) || (W.gast && !W.klaar) || BL.op.bezig()) return;
      if (hier && b.tijd > W.tijd) return;
      if (b.tijd > this.oud) return;
      if (W.brandt && id > SM.id) return;
      if (W.plek) BL.weg();
      if (!this.kan || !BL.brand(b.nr)) return;
      this.wis();
      this.plek = W.plek;
      this.volg(id);
    } else return;
    neemOver(W, b, this.natuit);
    if (b.klaar && !W.klaar) {
      W.klaar = b.klaar;
      BL.klaar(b.klaar);
    }
  }
  /** twee houden dezelfde brand bij: wie het langst bezig is wint, want de ander stond een tijd stil */
  wijkt(id, b) {
    const later = b.tijd - this.BL.W.tijd;
    return later > GELIJK || (later > -GELIJK && id < this.SM.id);
  }
  volg(id) {
    this.BL.W.gast = true;
    this.bron = id;
    this.gehoord = 0;
  }
  /** de brand is nu van jou */
  over() {
    this.BL.W.gast = false;
    this.bron = null;
    this.overgenomen = true;
  }
  eraf(id) {
    this.water.delete(id);
    this.was.delete(id);
    if (this.bron === id) this.over();
  }
  leeg() {
    if (this.bron !== null) this.over();
    this.water.clear();
    this.was.clear();
    this.BL.W.stralen = [];
  }
  tik(dt) {
    const { BL, SM } = this,
      { W } = BL;
    if (this.plek !== W.plek) {
      this.wis();
      this.plek = W.plek;
    }
    // zelf de kamer uit: dan is de brand van jou, anders blijft hij voor altijd hetzelfde
    if (!SM.aan && W.gast) this.leeg();
    if (!SM.aan || !W.plek) {
      W.stralen = [];
      return;
    }
    if (W.klaar) this.klaar += dt;
    if (W.gast && (this.gehoord += dt) > STIL && !W.klaar) this.over();
    for (const [id, q] of this.water) if ((q.t += dt) > VERS) this.water.delete(id);
    W.stralen = [...this.water.values()];
    this.T += dt;
    const spuit = this.spuit;
    if (this.T < (spuit || this.water.size ? SNEL : LANG)) return;
    this.T = 0;
    this.stuur(spuit);
  }
  /** is er nu iets te zien van wat jij doet */
  get spuit() {
    const { W } = this.BL;
    return (W.slang && W.water) || W.lucht > 0;
  }
  stuur(spuit) {
    const { BL, SM } = this,
      { W } = BL;
    if (W.gast && (W.klaar || !W.vuur.some((f) => f.weg))) {
      if (!spuit) return;
    }
    SM.lijn.stuurVuur(eigenVuur(W, W.slang && W.water ? W.straalpijp(BL.S) : null));
  }
}
