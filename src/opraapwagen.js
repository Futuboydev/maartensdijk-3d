// De opraapwagen achter de trekker: raapt de rijen gras op of krijgt maïs van de hakselaar (maiswerk.js), en op de kuilplaat gaat de klep open en schuift de
// bodemketting alles eruit. Koppelen gaat zoals bij de kipper. Wat er met het gras gebeurt staat in land.js en kuilplaat.js,
// de knoppen staan in raapklus.js.
import { rondom } from './kar.js';
import { groep } from './maaier.js';
import { Kipper } from './kipper.js';
import { Snippers } from './snippers.js';
import { inStappen } from './stappen.js';
import { Voertuig } from './voertuig.js';

const NR = 19, // er is geen eigen bewegingsnummer meer vrij, zie AGENTS.md
  VRACHT = 120000, // zoveel los gras past erin, geteld als in land.js: ongeveer 130 meter rij
  TIL = 0.45, // zo ver kantelt de opraper omhoog, in radialen
  OPEN = 1.75, // en zo ver de achterklep
  WERK = 4.4, // harder rijdt de trekker niet tijdens het oprapen, in m/s: zo'n 16 km/u
  KRUIP = 0.02, // tijdens het lossen staat hij stil
  LEEG = 7, // zo lang duurt het om een volle wagen te lossen, in seconden
  KETTING = 0.55, // snelheid van de bodemketting, in m/s
  VER = 45, // meters; verder weg volstaat een grover net
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  naar = (v, doel, stap) => v + klem(doel - v, -stap, stap),
  zacht = (t) => t * t * (3 - 2 * t);

export class Opraapwagen extends Kipper {
  /** model uit opraapwagen.bin, met eigen wielen */
  constructor(M, model, trekker, land, op) {
    super(M, model, model, land, op);
  }
  maak(model) {
    super.maak();
    const [achter, voor, half, hoog] = model.bak;
    this.soort = 'opraapwagen';
    this.nr = NR;
    this.vol = 0; // hoeveel erin zit, 0 tot 1
    this.inhoud = 'gras'; // of 'mais'
    this.volGeladen = false; // vol, en nog niet begonnen met lossen
    this.lost = false; // moet de klep open?
    this.klep = 0; // 0 = dicht, 1 = open
    this.ketting = 0;
    this.ingekuild = 0; // hoeveel wagens er op de kuil liggen, sinds het begin
    this.stapel = 0; // zo hoog lag het gras toen het lossen begon
    this.los = achter - 1.1;
    this.maat = { achter: achter - 0.15, voor: voor + 0.4, half: half + 0.1, hoog };
    this.midden = [(achter + voor) / 2, 0];
    this.half = [(voor - achter) / 2, half];
    const h = half + 0.06;
    this.vorm = [
      ...rondom([
        [-h, -this.maat.voor],
        [h, -this.maat.voor],
        [h, -this.maat.achter],
        [-h, -this.maat.achter],
      ]),
      [0, 1 - model.dissel],
    ];
  }
  bouw(model) {
    const { M } = this,
      { klep, ophang, haspel, wielen, assen, poot } = model,
      [, y, r] = wielen.kar,
      W = (this.W = new Voertuig(M, model, NR));
    M.voertuigen.add(W.g);
    this.sch.add(W.sch);
    W.U.uLak.value.set(0.012, 0.135, 0.022);
    W.U.uLak2.value.set(0.83, 0.55, 0.004);
    W.deel('wagen');
    // een deel dat om een punt draait, terwijl het model zelf vanaf de as gemeten is
    const om = (naam, [x, z]) => {
      const g = groep(W.g, x, 0, z);
      W.deel(naam, groep(g, -x, 0, -z));
      return g;
    };
    this.deur = om('klep', klep);
    this.raper = om('opraper', ophang);
    this.haspel = groep(this.raper, haspel[0] - ophang[0], 0, haspel[1] - ophang[1]);
    W.deel('haspel', this.haspel);
    this.latten = groep(W.g, 0, 0, 0);
    W.deel('bodem', this.latten);
    this.vracht = groep(W.g, model.bak[0] + 0.06, 0, model.vloer);
    W.deel('vracht', this.vracht);
    this.steun = groep(W.g, poot[0], poot[1], 0);
    W.deel('poot', this.steun);
    this.wielen = assen.flatMap((as) =>
      [1, -1].map((s) => {
        const g = groep(W.g, as, y * s, r);
        if (s < 0) g.rotation.y = Math.PI;
        return { g, m: W.deel('karwiel', g), k: -s / r };
      }),
    );
    // de hoop ligt stil, dus zonder eigen nummer
    this.H = new Voertuig(M, model, 0);
    M.voertuigen.add(this.H.g);
    M.sch?.add(this.H.sch);
    this.H.deel('hoop');
    this.H.toon(false);
    if (M.sc) {
      this.snippers = new Snippers(M, { vooruit: this.los + 0.8, breed: 2, naarMidden: 0.2 });
      this.sprieten = new Snippers(M, { vooruit: haspel[0], breed: 1.9, naarMidden: 0.3, hooi: 1 });
    }
  }
  /** de lijn waar de tanden de grond raken */
  get messen() {
    const { breed, haspel } = this.model;
    return [this.uit(haspel[0], breed / 2), this.uit(haspel[0], -breed / 2)];
  }
  get hooguit() {
    if (this.lost || this.klep > 0) return KRUIP;
    return this.wil || this.laag > 0 ? WERK : 0;
  }
  /** aan- en afkoppelen; wat erin zit blijft erin */
  koppel(trekker) {
    const { vol } = this;
    super.koppel(trekker);
    this.vol = vol;
    this.lost = false;
  }
  /** maïs en gras hebben elk hun eigen vak op de kuilplaat */
  get vak() {
    return this.M.kuilplaat?.boven(this.inhoud, ...this.uit(this.los, 0)) ? this.inhoud : null;
  }
  /** hier valt de straal van de hakselaar in: het midden van de bak, op de hoogte van de rand */
  get mond() {
    return [...this.uit(this.midden[0], 0), this.maat.hoog + this.h];
  }
  /** de hakselaar blies er zoveel van een vracht in */
  krijg(deel, soort = 'mais') {
    if (!deel) return;
    if (!this.vol) this.inhoud = soort;
    this.vol = Math.min(1, this.vol + deel);
    if (this.vol < 1 - 1e-6) return;
    this.vol = 1;
    this.volGeladen = true;
    this.op.zeg?.('vol');
  }
  /** mag er hier gelost worden? geeft waarom niet */
  waarom() {
    if (Math.abs(this.v) > 0.6) return 'stilstaan';
    if (!this.vol) return 'leeg';
    return this.vak ? null : 'kuil';
  }
  beweeg(dt) {
    const { laag: was, klep: stond } = this;
    this.laag = naar(was, this.wil ? 1 : 0, dt / 1.1);
    this.klep = naar(stond, this.lost ? 1 : 0, dt / 1.8);
    this.toeren = naar(this.toeren, this.wil ? 1 : 0, dt / 1.5);
    this.draai = (this.draai + this.toeren * dt * 11) % (Math.PI * 2);
    this.glijdt = this.lost && this.klep === 1 && this.vol > 0;
    this.werkt = Math.max(this.laag !== was || this.klep !== stond ? 1 : 0, this.toeren * 0.8, this.glijdt ? 0.9 : 0);
    if (this.glijdt) this.losStuk(dt);
    else if (this.wil && this.toeren > 0.7) this.ketting += dt * KETTING * 0.15;
  }
  losStuk(dt) {
    const { vak } = this;
    if (!vak) {
      this.lost = false;
      return this.op.zeg?.('kuil');
    }
    if (!this.gelost || this.hoop?.vak !== vak) this.leg();
    const stap = Math.min(this.vol, dt / LEEG);
    this.ketting += dt * KETTING;
    this.vol = this.vol - stap < 1e-6 ? 0 : this.vol - stap;
    this.gelost = Math.min(1, this.gelost + stap);
    if (vak === 'mais') this.op.mais?.(stap, !this.gratis);
    else this.ingekuild += stap;
    this.M.kuilplaat.erbij(vak, stap);
    if (this.vol) return;
    this.lost = false;
    this.stapel = 0;
    this.op.zeg?.('leeg');
    this.inhoud = 'gras';
  }
  /** hele wagens die naar de kuil zijn gebracht */
  get gebracht() {
    return Math.floor(this.ingekuild + 1e-6);
  }
  /** beginnen met lossen, of de klep weer dicht */
  zetLos(aan) {
    this.lost = aan;
    this.wil = this.volGeladen = false;
    if (aan) {
      this.stapel = this.vol;
      this.gelost = 0;
    }
  }
  /** van de vorige plek naar deze: de rij gaat van het land de wagen in; geeft of er iets lag */
  werk(was, nu) {
    // gras gaat niet door de maïs
    const op = this.vol && this.inhoud === 'mais' ? 0 : this.land.raap(was, nu);
    if (!op) return 0;
    this.land.opWerk?.('raap', was, nu);
    this.inhoud = 'gras';
    this.vol = Math.min(1, this.vol + op / VRACHT);
    if (this.vol === 1) {
      this.wil = false;
      this.op.zeg?.('vol');
    }
    return op;
  }
  tik(dt) {
    if (!this.zichtbaar) return;
    const t = this.trekker;
    this.v = t ? t.v : 0;
    this.poot = naar(this.poot, t ? 0 : 1, dt * 1.6);
    this.glijdt = false;
    if (t?.motor) inStappen(dt, (h) => this.beweeg(h));
    else this.werkt = 0;
    const nu = this.maait && this.vol < 1 ? this.messen : null,
      op = nu && this.was ? this.werk(this.was, nu) : 0;
    this.was = nu;
    this.zwaar = 0.15 + 0.5 * this.vol + (op ? 0.2 : 0);
    this.plaats();
    this.snippers?.tik(dt, this.glijdt ? 1 : 0, this);
    this.sprieten?.tik(dt, op ? 1 : 0, this);
  }
  plaats() {
    const { W, H, M, vol, hoop, model } = this,
      [hx, hz] = this.kar.oog(),
      y = M.ophoging?.(this.x, this.z, this.h) || 0,
      yh = M.ophoging?.(hx, hz, this.h) || 0;
    this.deur.rotation.x = -OPEN * zacht(this.klep);
    this.raper.rotation.x = (1 - zacht(this.laag)) * TIL;
    this.haspel.rotation.x = this.draai;
    this.latten.position.z = this.ketting % model.lat;
    this.steun.position.y = 0.4 * (1 - this.poot);
    // bij het laden groeit de stapel, bij het lossen schuift hij in zijn geheel naar achteren
    const hoog = this.klep > 0 && this.stapel ? this.stapel : vol,
      lang = hoog ? vol / hoog : 0;
    this.vracht.visible = vol > 0.004;
    this.vracht.scale.set(1, Math.max(0.03, hoog), Math.max(0.02, lang));
    for (const w of this.wielen) w.m.rotation.x = (w.m.rotation.x + w.k * this.gerold) % (2 * Math.PI);
    this.gerold = 0;
    this.p.set(this.x, y, this.z);
    this.q.setFromEuler(this.e.set(Math.atan2(yh - y, this.kar.lang), this.kijk, 0));
    W.zet(this.p, this.q);
    if (hoop) {
      const plaat = M.kuilplaat.stand[hoop.vak],
        maat = Math.max(0.001, Math.cbrt(plaat.los));
      hoop.y = plaat.h;
      H.g.scale.set(maat, maat, maat);
      H.zet(this.p.set(hoop.x, hoop.y, hoop.z), this.q.setFromEuler(this.e.set(0, hoop.kijk, 0)));
      this.p.y = y;
    }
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
    return [x, this.M.ophoging?.(x, z, this.h) || 0, z, this.kijk, 1.2, 3.4, 0.65, 0.7];
  }
  raak(x, z, h, zelf) {
    if (!this.zichtbaar || Math.abs((h || 0) - this.h) > 2 || zelf === this || (zelf && zelf === this.trekker))
      return null;
    const { achter, voor, half } = this.maat,
      dx = x - this.x,
      dz = z - this.z,
      s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      v = -s * dx - c * dz,
      l = Math.abs(-c * dx + s * dz);
    return (v > achter && v < voor + 0.8 && l < half) || (v > 0 && v < this.model.dissel && l < 0.3) ? this : null;
  }
  hindernis() {
    if (!this.zichtbaar) return [];
    const [x, z] = this.uit(1.5, 0),
      v = this.v || 0;
    return [{ x, z, vx: -Math.sin(this.kijk) * v, vz: -Math.cos(this.kijk) * v, maat: [10.4, 2.6, 3.7] }];
  }
}
