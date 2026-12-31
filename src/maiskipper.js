// De gele kipper voor de maïsmissie. Anders dan de gewone kipper begint hij leeg en kan alleen bij de kuil lossen.
import { GeleKipper } from './gelekipper.js';
import { KUIL, bijKuil } from './maisplek.js';

export class Maiskipper extends GeleKipper {
  constructor(M, model, trekker, land, op) {
    super(M, model, land, op);
    this.vol = 0;
    this.opslag = 0;
    this.volGeladen = false;
    this.inhoud = 'mais'; // of 'gras'
    // Nummer 19 is voor bewegende dingen zonder eigen bewegingsmatrix; deel nummer 52 niet met de gewone kipper.
    this.nr = this.W.nr = this.W.U.uNr.value = 19;
  }
  koppel(trekker) {
    const vol = this.vol;
    super.koppel(trekker);
    this.vol = vol;
  }
  /** er kwam zoveel van een vracht in de bak; geeft of hij vol is */
  krijg(deel, soort = 'mais') {
    if (!deel) return;
    if (!this.vol) this.inhoud = soort;
    this.vol = Math.min(1, this.vol + deel);
    if (this.vol > 1 - 1e-6) {
      this.vol = 1;
      this.volGeladen = true;
    }
  }
  get bijKuil() {
    return bijKuil(...this.uit(this.los, 0));
  }
  waarom() {
    if (Math.abs(this.v) > 0.6) return 'stilstaan';
    if (this.vol < 1 && !this.volGeladen) return 'vullen';
    if (!this.vol) return 'vullen';
    if (!this.bijKuil) return 'kuil';
    for (const v of [this.los + 0.7, this.los, this.los - 0.8])
      for (const l of [-1, 0, 1]) if (this.M.vast(...this.uit(v, l), this.h)) return 'geenplek';
    return null;
  }
  // Houd de lading in de bak als de trekker tijdens kiepen bij de plaat wegrijdt.
  beweeg(dt) {
    if (!this.bijKuil) {
      this.wil = false;
      this.kiep = Math.max(0, this.kiep - dt * 0.36);
      this.werkt = this.kiep > 0 ? 0.35 : 0;
      this.glijdt = false;
      return;
    }
    const was = this.vol;
    super.beweeg(dt);
    this.opslag += Math.max(0, was - this.vol);
    if (!this.vol) this.volGeladen = false;
  }
  leg() {
    this.maakHoop();
    this.gelost = 0;
  }
  maakHoop() {
    // In een kamer ligt de hoop voor iedereen in dezelfde richting.
    const kijk = this.kamerOpslag == null ? this.kijk : -Math.PI / 2;
    this.hoop = { x: KUIL.x, z: KUIL.z, kijk, y: this.M.ophoging?.(KUIL.x, KUIL.z, this.h) || 0 };
    this.H.sprong = true;
    this.H.toon(true);
  }
  // Alleen het beeld wordt gedeeld. Eigen vrachten en beloningen worden hierdoor niet verhoogd.
  samenOpslag(opslag) {
    if (opslag === this.kamerOpslag) return;
    this.kamerOpslag = opslag;
    if ((opslag ?? this.opslag) > 0) this.maakHoop();
    else {
      this.hoop = undefined;
      this.H.toon(false);
    }
    this.plaats();
  }
  vlakbij() {
    return this.bijKuil;
  }
  plaats() {
    super.plaats();
    if (this.hoop) {
      const schaal = Math.cbrt(Math.min(4, this.kamerOpslag ?? this.opslag));
      this.H.g.scale.set(schaal, schaal, schaal);
    }
  }
}
