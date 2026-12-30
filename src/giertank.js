// De giertank met zodenbemester achter de trekker: tank, peilglazen, en een balk die uitklapt, zakt en de mest met schijfkouters in
// smalle sleuven in het gras brengt. Koppelen en uitklappen gaan zoals bij de maaier. Wat de grond ervan merkt staat in
// gierland.js, de sleuven tekent gierbeeld.js en de knoppen staan in gierklus.js.
import { rondom } from './kar.js';
import { groep, Maaier } from './maaier.js';
import { inStappen } from './stappen.js';
import { Voertuig } from './voertuig.js';

const NR = 19, // nummer voor wat beweegt zonder eigen bewegingsmatrix; er is er geen meer vrij, zie beeld.js
  WERK = 3.2, // harder trekt hij de bemester niet door de grond, in m/s; op gras rijd je dan zo'n 8 km/u
  GENOEG = 1500, // vierkante meters met een volle tank
  RECHTOP = (96 * Math.PI) / 180, // zo ver staat een ingeklapte vleugel omhoog
  VER = 45, // meters; verder weg volstaat een grover net
  DICHTBIJ = 14, // meter: staat de trekker aan de rand van het perceel, dan mag de balk zakken; de kouters gaan er pas op open
  WEG = 0.6, // zoveel seconden van het perceel af, dan gaat hij omhoog
  RIJDT = 0.15, // m/s; pas als hij rijdt gaat de kraan open
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  zacht = (t) => t * t * (3 - 2 * t),
  hoekpunten = (half, voor, achter) =>
    rondom([
      [-half, voor],
      [half, voor],
      [half, achter],
      [-half, achter],
    ]);

export class Giertank extends Maaier {
  /** model uit giertank.bin, met eigen wielen; land = Gierland */
  constructor(M, model, trekker, land, op) {
    super(M, model, model, land, op);
  }
  /** alles wat vastligt voor de eerste stap; de maaier roept dit aan */
  maak(model) {
    const { ketel, breed } = model;
    this.soort = 'giertank';
    this.nr = NR;
    this.vol = 0; // hoeveel er in de tank zit, 0 tot 1
    this.bemest = 0; // vierkante meters die nieuw waren, sinds het begin
    this.naast = 0; // zo lang hangt de balk al naast het perceel
    this.geweest = false; // was hij er sinds het zakken al op?
    this.stroomt = false; // gaat er nu mest de grond in?
    this.midden = [(ketel[0] + ketel[1]) / 2, 0];
    this.half = [(ketel[1] - ketel[0]) / 2, 1.25];
    this.tussen = breed / model.steek; // zoveel kouters
    // omtrek [opzij, naar achteren]: de tank zelf, en de ingeklapte balk erachter
    this.vorm = [...hoekpunten(1.27, -3.35, 3.0), ...hoekpunten(1.5, 3.0, 3.95), [0, 1 - model.dissel]];
  }
  bouw(model) {
    const { M } = this,
      { wielen, assen, arm, boven, scharnier, uit, peil, poot } = model,
      [, y, r] = wielen.kar,
      W = (this.W = new Voertuig(M, model, NR));
    M.voertuigen.add(W.g);
    this.sch.add(W.sch);
    W.U.uLak.value.set(0.42, 0.44, 0.45);
    W.U.uLak2.value.set(0.03, 0.17, 0.18);
    W.deel('tank');
    this.peilen = peil.slice(0, 2).map(([px, py]) => {
      const g = groep(W.g, px + 0.04 * Math.sign(px), py + 0.03, peil[2][0]);
      W.deel('peil', g);
      return g;
    });
    // vier hefarmen dragen de balk; aan weerskanten scharniert een vleugel
    this.armen = [1, -1].flatMap((s) =>
      [0, boven].map((h) => {
        const g = groep(W.g, arm[0], arm[1] * s, arm[2] + h);
        W.deel('arm', g);
        return g;
      }),
    );
    this.balk = groep(W.g, 0, 0, 0);
    W.deel('balk', this.balk);
    this.vleugels = [1, -1].map((s) => {
      const g = groep(this.balk, 0, scharnier[0] * s, scharnier[1]);
      W.deel(s > 0 ? 'vleugell' : 'vleugelr', g);
      return { g, s };
    });
    this.voeding = groep(W.g, ...uit);
    W.deel('voeding', this.voeding);
    this.steun = groep(W.g, poot[0], poot[1], 0);
    W.deel('poot', this.steun);
    this.wielen = assen.flatMap((as) =>
      [1, -1].map((s) => {
        const g = groep(W.g, as, y * s, r);
        if (s < 0) g.rotation.y = Math.PI;
        return { g, m: W.deel('karwiel', g), k: -s / r };
      }),
    );
  }
  // ---- maten die meebewegen ----
  get zij() {
    return 0;
  }
  get lang() {
    return this.model.dissel;
  }
  get hooguit() {
    return this.wil || this.laag > 0 ? WERK : 0;
  }
  /** zo ver staan de vleugels nog omhoog, in radialen */
  get rechtop() {
    return (1 - zacht(this.opzij)) * RECHTOP;
  }
  /** uitklappen; de omtrek wordt net zo breed als de balk */
  zetOpzij(v) {
    this.opzij = v;
    const { scharnier, vleugel, dissel } = this.model,
      half = Math.max(1.5, scharnier[0] + 0.06 + vleugel * Math.max(0, Math.cos(this.rechtop)));
    this.kar.omtrek =
      half > 1.5 ? [...hoekpunten(1.27, -3.35, 3.0), ...hoekpunten(half, 3.05, 3.85), [0, 1 - dissel]] : this.vorm;
  }
  /** hier zit de balk achter de as, en zo hoog hangt hij */
  get hangt() {
    const { arm, diep, lift } = this.model,
      z = diep + (1 - zacht(this.laag)) * lift,
      h = Math.asin(klem((z - arm[2]) / arm[3], -1, 1));
    return { x: arm[0] - Math.cos(h) * arm[3], z, h };
  }
  /** waar de sleuven beginnen: het linker en het rechter eind van de balk, op de grond */
  get lijn() {
    const { breed, voet } = this.model,
      v = this.hangt.x + voet;
    return [this.uit(v, breed / 2), this.uit(v, -breed / 2)];
  }
  /** aansluiting voor de zuigslang aan deze kant (1 = links): plek, hoogte en de richting naar buiten */
  aansluiting(s) {
    const [x, y, z] = this.model.kraan,
      [ax, az] = this.uit(x, y * s);
    return { x: ax, z: az, y: z + this.h, dx: -Math.cos(this.kijk) * s, dz: Math.sin(this.kijk) * s };
  }
  /** aan- en afkoppelen; wat erin zit blijft erin */
  koppel(trekker) {
    this.stroomt = false;
    super.koppel(trekker);
  }
  /** mag de balk hier omlaag? geeft waarom niet */
  waarom() {
    if (!this.vol) return 'leeg';
    const nee = this.land.nietNu(this.M.jaar, this.M.nat);
    if (nee) return nee;
    const [[ax, az], [bx, bz]] = this.lijn;
    return this.land.ver((ax + bx) / 2, (az + bz) / 2) < DICHTBIJ ? null : 'ver';
  }
  // ---- een beeld verder ----
  /** van de vorige stand van de balk naar deze; geeft hoeveel vierkante meter er nieuw bij kwam */
  werk(was, nu) {
    const [l0, r0] = was,
      [l1, r1] = nu,
      s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      vooruit = -((l1[0] + r1[0] - l0[0] - r0[0]) * s + (l1[1] + r1[1] - l0[1] - r0[1]) * c) / 2,
      open = this.land.open(nu, this.tussen);
    if (!open || vooruit <= 0) return 0;
    const { steek } = this.model,
      [a, b] = open,
      n = this.tussen,
      deel = ([p, q], t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
      van = [deel(was, a / n), deel(was, b / n)],
      tot = [deel(nu, a / n), deel(nu, b / n)];
    this.vol = Math.max(0, this.vol - ((b - a) * steek * vooruit) / GENOEG);
    if (this.vol < 1e-6) this.vol = 0;
    this.stroomt = true;
    this.op.sleuf?.(van, tot, a, b);
    return this.land.bemest(van, tot);
  }
  tik(dt) {
    if (!this.zichtbaar) return;
    const t = this.trekker;
    this.v = t ? t.v : 0;
    this.poot = this.poot + klem((t ? 0 : 1) - this.poot, -dt * 1.6, dt * 1.6);
    if (t?.motor) inStappen(dt, (h) => this.beweeg(h));
    else this.werkt = 0;
    this.stroomt = false;
    const nu = t && this.laag === 1 && this.vol > 0 ? this.lijn : null;
    if (nu && this.was && this.v > RIJDT) this.bemest += this.werk(this.was, nu);
    this.was = nu;
    this.pas(dt);
    if (this.stroomt) this.werkt = Math.max(this.werkt, 0.55);
    this.zwaar = 0.2 + 0.45 * this.vol + (this.laag === 1 ? 0.2 : 0);
    this.plaats();
  }
  /** de balk gaat vanzelf omhoog als de tank leeg is, je het perceel af rijdt of het niet meer mag */
  pas(dt) {
    if (!this.wil) {
      this.naast = 0;
      this.geweest = false;
      return;
    }
    const nee = this.waarom(),
      erop = !!this.land.open(this.lijn, this.tussen);
    this.geweest ||= erop;
    this.naast = erop ? 0 : this.naast + dt;
    const eind = this.geweest && this.naast > WEG;
    if (!nee && !eind) return;
    this.wil = false;
    this.op.zeg?.(eind && (!nee || nee === 'ver') ? 'eind' : nee === 'leeg' ? 'op' : nee);
  }
  /** alles op zijn plek zetten om te tekenen */
  plaats() {
    const { W, M, model } = this,
      { uit, in_, peil } = model,
      [hx, hz] = this.kar.oog(),
      y = M.ophoging?.(this.x, this.z, this.h) || 0,
      yh = M.ophoging?.(hx, hz, this.h) || 0,
      { x, z, h } = this.hangt;
    for (const g of this.armen) g.rotation.x = -h;
    this.balk.position.set(0, z, -x);
    for (const { g, s } of this.vleugels) g.rotation.z = -s * this.rechtop;
    // de dikke slang rekt mee van de tank naar de verdeler op de balk
    const dx = x + in_[0] - uit[0],
      dz = z + in_[2] - uit[2];
    this.voeding.rotation.x = -Math.atan2(dx, dz);
    this.voeding.scale.y = Math.hypot(dx, dz);
    for (const g of this.peilen) {
      g.visible = this.vol > 0.005;
      g.scale.y = Math.max(0.01, this.vol) * (peil[2][1] - peil[2][0]);
    }
    // de steunpoot staat met zijn voet op de grond, of zit opgetrokken
    this.steun.position.y = 0.4 * (1 - this.poot);
    for (const w of this.wielen) w.m.rotation.x = (w.m.rotation.x + w.k * this.gerold) % (2 * Math.PI);
    this.gerold = 0;
    this.p.set(this.x, y, this.z);
    this.q.setFromEuler(this.e.set(Math.atan2(yh - y, this.kar.lang), this.kijk, 0));
    W.zet(this.p, this.q);
    this.vers = true;
    this.lampen();
  }
  // ---- wat de motor van alles wat beweegt wil weten ----
  bij(oog, f) {
    super.bij(oog, f);
    this.W.ver(Math.hypot(oog.x - this.x, oog.z - this.z, oog.y) > VER * f, 0.06);
  }
  get vlek() {
    const [x, z] = this.uit(this.midden[0], 0);
    return [x, this.M.ophoging?.(x, z, this.h) || 0, z, this.kijk, 1.2, 2.9, 0.65, 0.7];
  }
  raak(x, z, h, zelf) {
    if (!this.zichtbaar || Math.abs((h || 0) - this.h) > 2 || zelf === this || (zelf && zelf === this.trekker))
      return null;
    const dx = x - this.x,
      dz = z - this.z;
    if (dx * dx + dz * dz > 36) return null;
    const s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      v = -s * dx - c * dz,
      l = Math.abs(-c * dx + s * dz),
      breed = this.opzij > 0.5 ? this.model.breed / 2 + 0.05 : 1.5;
    return (v > -3 && v < 3.35 && l < 1.27) ||
      (v > -3.85 && v <= -3 && l < breed) ||
      (v > 0 && v < this.model.dissel && l < 0.3)
      ? this
      : null;
  }
  /** voor het verkeer */
  hindernis() {
    if (!this.zichtbaar) return [];
    const [x, z] = this.uit(0.3, 0),
      v = this.v || 0;
    return [{ x, z, vx: -Math.sin(this.kijk) * v, vz: -Math.cos(this.kijk) * v, maat: [8.4, 3, 2.9] }];
  }
}
