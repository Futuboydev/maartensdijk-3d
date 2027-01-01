// De maaiers: een frontmaaier voor op de trekker en een zijmaaier in de hef erachter, samen ruim zes meter. Uitklappen, zakken en
// optillen, en het gras dat eronder valt. Hoe het gras verandert staat in land.js, de knoppen in maaiklus.js. Wat achter de trekker
// hangt bouwt hierop voort.
import * as T from 'three';
import { Hefkar, Kar, rondom } from './kar.js';
import { inStappen } from './stappen.js';
import { Voertuig } from './voertuig.js';
import { Snippers } from './snippers.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  naar = (v, doel, stap) => v + klem(doel - v, -stap, stap),
  zacht = (t) => t * t * (3 - 2 * t),
  RECHTOP = 2.06, // zo ver klapt de zijmaaier omhoog voor op de weg, in radialen
  KOP = 0.13, // en zo ver staat hij schuin als hij even niet maait
  SMAL = 1.3, // halve breedte op de weg
  DIEP = [0.78, 1.1], // van de schijven naar voren en naar achteren
  WEIDE = 4;

export const NR = 49, // nummer voor de bewegingsvector, zie beeld.js
  LOS = 19, // en voor wat geen eigen nummer heeft
  WERKTOP = 6.6; // harder rijdt de trekker niet tijdens het maaien, in m/s

/** groep op een plek van het voertuig: x vooruit, y links, z omhoog, zoals in bouw/maaier.py */
export const groep = (ouder, x, y, z) => {
  const g = new T.Group();
  g.position.set(-y, z, -x);
  ouder.add(g);
  return g;
};

export class Maaier {
  /** model uit maaier.bin; trekker.bin heeft het wiel voor wie op wielen staat; land = wat er te maaien valt */
  constructor(M, model, trekker, land, op = {}) {
    Object.assign(this, { M, model, land, op });
    this.trekker = null; // waar hij aan hangt
    this.wil = false; // moet hij maaien?
    this.inklap = false; // terug achter de trekker, ook op het weiland
    this.opzij = 0; // 0 = recht achter de trekker, 1 = helemaal opzij
    this.laag = 0; // 0 = opgetild, 1 = op de grond
    this.toeren = 0; // van de schijven, 0 tot 1
    this.poot = 1;
    this.werkt = this.zwaar = 0;
    this.gemaaid = 0; // vierkante meters, sinds het begin
    this.klemt = 0;
    this.gerold = 0;
    this.draai = 0;
    this.h = 0; // hoogte van de weg waar hij op staat, op een viaduct
    this.p = new T.Vector3();
    this.q = new T.Quaternion();
    this.e = new T.Euler(0, 0, 0, 'YXZ');
    this.sch = new T.Group();
    this.maak(model);
    this.kar = new (this.inHef ? Hefkar : Kar)({
      lang: this.lang,
      omtrek: this.vorm,
      vast: (x, z) => M.vast(x, z, this.trekker?.h ?? this.h) || !!M.hinder(x, z, this.trekker || this),
    });
    this.bouw({ ...model, delen: { ...model.delen, karwiel: trekker.delen.karwiel } });
    this.toon(false);
  }
  /** wat bij de hark en de andere werktuigen anders is, zie hark.js */
  maak() {
    this.soort = 'maaier';
    this.nr = NR;
    this.inHef = true;
    this.midden = [0, 0]; // hiermee duw je balen weg: het midden en de halve maten
    this.half = [0.8, 1.2];
    this.voor = { x: 0, z: 0, kijk: 0 }; // daar staat de frontmaaier
    this.vorm = this.omtrek(0);
  }
  /** de rand van alles wat aan de trekker hangt: achter, opzij en voor */
  omtrek(uit) {
    const [v, a] = DIEP,
      rechts = SMAL + (this.model.breed - this.model.binnen - SMAL) * uit,
      blok = (l, r, voor, achter) =>
        rondom([
          [l, -voor],
          [r, -voor],
          [r, achter],
          [l, achter],
        ]),
      F = this.vooruit,
      h = this.model.voor.breed / 2;
    return [...blok(-SMAL, rechts, v, a), ...(F ? blok(-h, h, F + v, 0.6 - F) : [])];
  }
  /** zo ver voor de zijmaaier hangt de frontmaaier aan deze trekker; 0 = hij staat los */
  get vooruit() {
    const t = (this.trekker || this.mee)?.model;
    return t ? this.lang - t.haak + t.voor + this.model.voor.lang : 0;
  }
  bouw(model) {
    const { M } = this,
      maak = (nr) => {
        const W = new Voertuig(M, model, nr);
        M.voertuigen.add(W.g);
        this.sch.add(W.sch);
        W.U.uLak.value.set(0.42, 0.035, 0.018);
        W.U.uLak2.value.set(0.05, 0.054, 0.058);
        return W;
      },
      schijf = (W, ouder, x, y, z, i) => {
        const g = groep(ouder, x, y, z);
        g.rotation.y = i * 0.8;
        W.deel('schijf', g);
        return g;
      },
      W = (this.W = maak(NR)),
      F = (this.F = maak(LOS)),
      [px, py, pz] = model.pen;
    this.romp = groep(W.g, 0, 0, 0); // gaat op en neer
    W.deel('bok', this.romp);
    this.arm = groep(this.romp, px, py, pz); // klapt omhoog
    W.deel('arm', this.arm);
    this.neus = groep(F.g, 0, 0, 0);
    F.deel('voorbak', this.neus);
    this.schijven = [
      ...model.schijven.map((y, i) => schijf(W, this.arm, -px, y - py, -pz, i)),
      ...model.voor.schijven.map((y, i) => schijf(F, this.neus, 0, y, 0, i)),
    ];
    if (!M.sc) return;
    this.snippers = new Snippers(M, { vooruit: -0.6, breed: 2.8, midden: model.breed / 2 - model.binnen });
    this.snippersVoor = new Snippers(M, { vooruit: -0.6, breed: 2.3 });
  }
  // ---- maten die meebewegen ----
  /** zoveel meter staat hij naar rechts */
  get zij() {
    return 0;
  }
  /** van de trekhaak tot de wielen, of tot de schijven */
  get lang() {
    return this.model.lang;
  }
  get x() {
    return this.kar.q.x;
  }
  get z() {
    return this.kar.q.z;
  }
  get kijk() {
    return this.kar.q.kijk;
  }
  /** plek op het werktuig naar de wereld: v = vooruit, l = naar links; q = waar het staat */
  uit(v, l, q = this.kar.q) {
    const s = Math.sin(q.kijk),
      c = Math.cos(q.kijk);
    l -= this.zij;
    return [q.x - s * v - c * l, q.z - c * v + s * l];
  }
  /** de lijn van de messen: [linker eind, rechter eind] */
  get messen() {
    const { binnen, breed } = this.model;
    return [this.uit(0, binnen), this.uit(0, binnen - breed)];
  }
  /** staat hij beneden en draaien de messen? */
  get maait() {
    return !!this.trekker && this.laag === 1 && this.toeren > 0.7;
  }
  /** zo hard mag de trekker, zie boer.js */
  get hooguit() {
    return this.wil || this.laag > 0 ? WERKTOP : 0;
  }
  set sprong(a) {
    if (a) {
      this.W.sprong = true;
      if (this.F) this.F.sprong = true;
      this.was = this.wasVoor = null;
    }
  }
  toon(a) {
    this.zichtbaar = a;
    this.W.toon(a);
    this.F?.toon(a);
    this.sch.visible = a;
  }
  verzet(p) {
    const { q } = this.kar;
    this.gerold += -(p.x - q.x) * Math.sin(p.kijk) - (p.z - q.z) * Math.cos(p.kijk);
    Object.assign(q, p);
    this.h = this.M.ophoging?.(p.x, p.z, this.h) || 0;
    // los staat de frontmaaier achter de zijmaaier
    if (this.F && !this.trekker && !this.mee) {
      const [x, z] = this.uit(-2.9, 0);
      this.voor = { x, z, kijk: q.kijk };
    }
  }
  /** aan- en afkoppelen */
  koppel(trekker) {
    const { M } = this;
    this.wil = this.inklap = false;
    this.was = null;
    if (trekker) {
      if (!this.zichtbaar) this.toon(true);
      // aankoppelen gaat altijd met de maaier recht achter de trekker
      this.zetOpzij(0);
      this.laag = 0;
      trekker.sch.add(this.sch);
      this.sprong = true;
    } else M.sch.add(this.sch);
    this.trekker = trekker;
    // met of zonder frontmaaier is de omtrek anders
    if (this.F) this.zetOpzij(this.opzij);
    M.schp = null;
  }
  // ---- een beeld verder ----
  /** opzij draaien; de omtrek en de lengte tot de trekhaak gaan mee */
  zetOpzij(v) {
    this.opzij = v;
    this.kar.lang = this.lang;
    this.kar.omtrek = this.omtrek(zacht(v));
  }
  /** een stukje opzij of terug; past het niet, dan blijft hij staan en geeft hij niets terug */
  schuif(doel, stap) {
    const { kar, opzij: was } = this;
    this.zetOpzij(naar(was, doel, stap));
    if (!this.trekker) return true;
    const p = kar.achter(...this.trekker.haak(), kar.q.kijk);
    if (kar.raakt(p).length) {
      this.zetOpzij(was);
      return false;
    }
    Object.assign(kar.q, p);
    return true;
  }
  beweeg(dt) {
    const t = this.trekker,
      // op het weiland blijft hij opzij, anders vouwt hij bij elke keer keren in en weer uit
      uit =
        this.wil || (!this.inklap && this.opzij > 0 && t && this.M.bodem(t.x, t.z, t.h) === WEIDE && Math.abs(t.v) < 9);
    let bezig = 0;
    if (this.laag > 0 && !this.wil) {
      this.laag = naar(this.laag, 0, dt / 1.3);
      bezig = 1;
    } else if (this.opzij !== (uit ? 1 : 0)) {
      if (this.schuif(uit ? 1 : 0, dt / 2.4)) {
        this.klemt = 0;
        bezig = 1;
      } else if ((this.klemt += dt) > 0.6 && this.wil) {
        this.wil = false;
        this.klemt = 0;
        this.op.zeg?.('geenplek');
      }
    } else if (this.wil && this.laag < 1) {
      this.laag = naar(this.laag, 1, dt / 1.3);
      bezig = 1;
    }
    this.toeren = naar(this.toeren, this.wil && this.opzij === 1 ? 1 : 0, dt / (this.wil ? 1.4 : 2.6));
    this.draai = (this.draai + this.toeren * dt * 47) % (Math.PI * 2);
    this.werkt = Math.max(bezig, this.toeren * 0.85);
  }
  /** van de vorige plek naar deze; geeft hoeveel er te doen was */
  werk(was, nu) {
    const { land } = this,
      h = this.model.voor.breed / 2,
      voor = [this.uit(0, h, this.voor), this.uit(0, -h, this.voor)];
    let m2 = land.maai(was, nu);
    this.raakt = m2;
    if (this.wasVoor) m2 += this.raaktVoor = land.maai(this.wasVoor, voor);
    this.wasVoor = voor;
    // voor de anderen is het een brede maaier: wat de frontmaaier doet, komt achter de zijmaaier langs
    if (m2) land.opWerk?.('maai', [this.links(was), was[1]], [this.links(nu), nu[1]]);
    return m2;
  }
  /** het linker eind van de frontmaaier, op de lijn van de zijmaaier */
  links([[x, z], [a, b]]) {
    const { binnen, breed, voor } = this.model,
      f = (voor.breed / 2 - binnen) / breed;
    return [x + (x - a) * f, z + (z - b) * f];
  }
  tik(dt) {
    if (!this.zichtbaar) return;
    const t = this.trekker;
    this.v = t ? t.v : 0;
    this.poot = naar(this.poot, t ? 0 : 1, dt * 1.6);
    // zonder draaiende trekker geen hydrauliek en geen aftakas
    if (t?.motor) inStappen(dt, (h) => this.beweeg(h));
    else {
      this.werkt = 0;
      this.toeren = naar(this.toeren, 0, dt / 2.6);
    }
    const nu = this.maait ? this.messen : null;
    let m2 = 0;
    if (nu && this.was) m2 = this.werk(this.was, nu);
    this.was = nu;
    if (!nu) this.wasVoor = null;
    this.gemaaid += m2;
    // hoe meer gras, hoe zwaarder hij trekt
    this.zwaar = naar(this.zwaar, m2 ? 0.75 : 0.15, dt * 1.5);
    this.plaats();
    this.snippers?.tik(dt, this.F ? m2 && this.raakt : m2, this);
    const { voor: q, v, p } = this;
    this.snippersVoor?.tik(dt, m2 && this.raaktVoor, { kijk: q.kijk, v, p, uit: (a, l) => this.uit(a, l, q) });
  }
  /** alles op zijn plek zetten om te tekenen */
  plaats() {
    const { W, F, M, model } = this,
      aan = !!this.trekker || !!this.mee,
      op = aan ? (1 - zacht(this.laag)) * 0.3 : 0,
      zet = (V, x, z, kijk) => {
        this.p.set(x, M.ophoging?.(x, z, this.h) || 0, z);
        V.zet(this.p, this.q.setFromEuler(this.e.set(0, kijk, 0)));
      };
    this.gerold = 0;
    this.romp.position.y = op;
    // rechtop voor de weg, een beetje schuin bij het keren, en plat aan het werk
    this.arm.rotation.z = (1 - zacht(this.opzij)) * RECHTOP + (aan ? (1 - zacht(this.laag)) * KOP : 0);
    this.schijven.forEach((g, i) => (g.rotation.y = (i % 2 ? -1 : 1) * this.draai + i * 0.8));
    if (aan) {
      const [x, z] = this.uit(this.vooruit, 0);
      this.voor = { x, z, kijk: this.kijk };
    }
    this.neus.position.y = op * 1.4;
    zet(F, this.voor.x, this.voor.z, this.voor.kijk);
    zet(W, this.x, this.z, this.kijk);
    this.vers = true;
    this.lampen();
    F.U.uLamp.value.copy(W.U.uLamp.value);
    F.U.uKubus.value = W.U.uKubus.value;
  }
  lampen() {
    const { W, trekker: t } = this;
    W.U.uLamp.value.set(0, t ? 0.35 : 0, t && t.in.rem > 0 && t.v > 0.4 ? 1 : 0, 0);
    if (t) W.U.uKubus.value = t.U.uKubus.value;
  }
  // ---- wat de motor van alles wat beweegt wil weten ----
  bij(oog, f) {
    this.W.g.visible = this.zichtbaar && Math.hypot(oog.x - this.x, oog.z - this.z, oog.y) < (this.ver || 900) * f;
    if (this.F) this.F.g.visible = this.W.g.visible;
  }
  dingen() {
    if (!this.vers) this.W.vorig.copy(this.W.nu);
    this.vers = false;
    return this.zichtbaar ? [[this.nr, this.W.nu, this.W.vorig]] : [];
  }
  /** donkere vlek op de grond eronder, zie baalbeeld.js */
  get vlek() {
    const uit = this.opzij * (this.model.breed / 2);
    const [x, z] = this.uit(0, -uit);
    return [x, this.M.ophoging?.(x, z, this.h) || 0, z, this.kijk, 1.1 + uit, 0.9, 0.7, 0.6];
  }
  /** staat de maaier hier? voor de trekker waar hij aan hangt niet */
  raak(x, z, h, zelf) {
    if (!this.zichtbaar || Math.abs((h || 0) - this.h) > 2 || zelf === this || (zelf && zelf === this.trekker))
      return null;
    const op = (q) => {
        const dx = x - q.x,
          dz = z - q.z,
          s = Math.sin(q.kijk),
          c = Math.cos(q.kijk);
        return [-s * dx - c * dz, -c * dx + s * dz];
      },
      [voor, achter] = DIEP,
      rechts = zacht(this.opzij),
      { binnen, breed } = this.model,
      [v, l] = op(this.kar.q),
      [a, b] = op(this.voor);
    if (v > -achter && v < voor && l < SMAL && -l < SMAL + (breed - binnen - SMAL) * rechts) return this;
    return a > -0.7 && a < voor && Math.abs(b) < this.model.voor.breed / 2 ? this : null;
  }
  /** voor het verkeer */
  hindernis() {
    if (!this.zichtbaar) return [];
    const [x, z] = this.uit(0.3, 0),
      v = this.v || 0;
    return [{ x, z, vx: -Math.sin(this.kijk) * v, vz: -Math.cos(this.kijk) * v, maat: [4.4, 3, 1.4] }];
  }
}
