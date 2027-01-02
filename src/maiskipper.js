// De gele kipper voor de maïsmissie. Anders dan de gewone kipper begint hij leeg en kan alleen bij de kuil lossen.
import { GeleKipper } from './gelekipper.js';

export class Maiskipper extends GeleKipper {
  constructor(M, model, trekker, land, op) {
    super(M, model, land, op);
    this.vol = 0;
    this.opslag = 0;
    this.gebracht = 0; // alles wat je loste, in vrachten; een halve bak telt voor de helft
    this.ingehuurd = 0; // en wat je ingehuurde chauffeur loste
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
  /** maïs en gras hebben elk hun eigen vak op de kuilplaat */
  get vak() {
    return this.M.kuilplaat?.boven(this.inhoud, ...this.uit(this.los, 0)) ? this.inhoud : null;
  }
  get bijKuil() {
    return !!this.vak;
  }
  waarom() {
    if (Math.abs(this.v) > 0.6) return 'stilstaan';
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
    this.telMee(Math.max(0, was - this.vol), this.inhoud, this.voor);
    if (!this.vol) this.volGeladen = false;
  }
  /** er ligt zoveel van een vracht meer op de kuil; voor: telt hij voor 'jou', is het werk van wie je inhuurt ('huur'), of van niemand */
  telMee(n, soort = 'mais', voor = 'jou') {
    if (voor === 'jou') this.gebracht += n;
    else if (voor === 'huur') this.ingehuurd += n;
    this.vrachten = Math.floor(this.gebracht + 1e-4);
    // de graskuil telt kuilplaat.js zelf
    if (soort === 'mais') this.opslag += n;
  }
  /** hier komt de losse berg van een nieuwe vracht */
  leg() {
    this.maakHoop();
    this.gelost = 0;
  }
  maakHoop() {
    this.naarVak(this.inhoud);
  }
  // Alleen het beeld wordt gedeeld. Eigen vrachten en beloningen worden hierdoor niet verhoogd.
  samenOpslag(opslag) {
    if (opslag === this.kamerOpslag) return;
    this.kamerOpslag = opslag;
    this.M.kuilplaat?.zet('mais', opslag ?? this.opslag);
    this.plaats();
  }
  vlakbij() {
    return !!this.hoop && this.bijKuil;
  }
}
