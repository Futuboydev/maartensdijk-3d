// Koeien voeren, alleen rekenen: wat er in de mengwagen zit, hoe goed het gemengd is, hoeveel er waar voor het hek ligt en wie
// er eet. Een koe eet zo'n vijftig kilo voer per dag; het mengen en eten gaat hier veel sneller dan in het echt.
import { HEK, KOEIEN, koeplek, KUILEN } from './voerplek.js';

export const HAP = 200, // kilo per keer
  MEEST = 1400, // meer kan er niet in
  RECEPT = { mais: 600, gras: 400 }, // drie happen maïs, twee happen gras
  VAKKEN = HEK.a1 - HEK.a0; // een per meter hek
const MENGT = 18, // seconden
  PERMETER = 49, // kilo per meter: de band loopt mee met hoe hard je rijdt
  DRUPT = 4, // kilo per seconde, ook als je stilstaat
  HOOP = 120, // zoveel kan er op een meter liggen
  EET = 0.75, // kilo per seconde per koe
  GOED = 0.95, // zo ver gemengd is het klaar
  STAP = 0.35; // zo ver gaat de kuil per hap achteruit
export const TERUG = 3.4; // is er zoveel weg, dan wordt de kuil bijgevuld

export class Voerwerk {
  constructor() {
    this.kg = { mais: 0, gras: 0 };
    this.mix = 0;
    this.weg = KUILEN.map(() => 0); // hoe ver elke kuil al op is
    this.voer = new Float32Array(VAKKEN);
    this.koeien = Array.from({ length: KOEIEN }, (_, i) => ({
      a: koeplek(i),
      vak: Math.min(VAKKEN - 1, Math.floor(koeplek(i) - HEK.a0)),
      eet: 0, // 0 = kop omhoog, 1 = aan het eten
    }));
    this.gelegd = 0; // kilo in deze ronde
    this.goed = null; // hoe de lading was toen het lossen begon
    this.rondes = 0;
  }
  get inhoud() {
    return this.kg.mais + this.kg.gras;
  }
  get gemengd() {
    return this.mix >= GOED;
  }
  /** klopt de verhouding tussen maïs en gras? */
  get klopt() {
    const m = this.kg.mais / (this.inhoud || 1);
    return Math.abs(m - RECEPT.mais / (RECEPT.mais + RECEPT.gras)) < 0.11;
  }
  get genoeg() {
    return this.inhoud >= RECEPT.mais + RECEPT.gras - 1;
  }
  get ligt() {
    return this.voer.reduce((s, v) => s + v, 0);
  }
  /** past er nog een hap in? */
  past() {
    return this.inhoud + HAP <= MEEST;
  }
  hap(k) {
    const was = this.inhoud;
    this.kg[KUILEN[k].wat] += HAP;
    this.mix *= was / this.inhoud;
    this.weg[k] += STAP;
  }
  /** de vijzel draait */
  roer(dt) {
    if (this.kg.mais && this.kg.gras) this.mix = Math.min(1, this.mix + dt / MENGT);
  }
  /** lossen op a met snelheid v; geeft hoeveel kilo eruit kwam */
  los(a, dt, v = 1.1) {
    const i = Math.floor(a - HEK.a0);
    if (i < 0 || i >= VAKKEN || !this.inhoud) return 0;
    this.goed ||= { klopt: this.klopt, gemengd: this.gemengd };
    const n = Math.min((DRUPT + PERMETER * Math.min(2, Math.abs(v))) * dt, this.inhoud, HOOP - this.voer[i]);
    if (n <= 0) return 0;
    const deel = 1 - n / this.inhoud;
    this.kg.mais *= deel;
    this.kg.gras *= deel;
    // een restje blijft altijd aan de wand hangen, dat telt niet
    if (this.inhoud < 12) this.kg.mais = this.kg.gras = this.mix = 0;
    this.voer[i] += n;
    this.gelegd += n;
    return n;
  }
  /** de wagen is leeg: [sterren, klopt, gemengd, verdeeld] van deze ronde, of niets als er te weinig uitkwam */
  klaar() {
    if (this.inhoud || !this.goed) return null;
    const { klopt, gemengd } = this.goed,
      veel = this.gelegd >= 500,
      verdeeld = this.koeien.filter((k) => this.voer[k.vak] > 14).length >= KOEIEN - 1;
    this.goed = null;
    this.gelegd = 0;
    if (!veel) return null;
    this.rondes++;
    return [1 + (klopt && gemengd ? 1 : 0) + (verdeeld ? 1 : 0), klopt, gemengd, verdeeld];
  }
  /** de koeien; geeft of het hek net leeg is */
  tik(dt) {
    const was = this.ligt;
    for (const k of this.koeien) {
      // eerst wat voor haar ligt, anders bij de buren
      const j = [k.vak, k.vak - 1, k.vak + 1].find((i) => this.voer[i] > 0.5) ?? -1;
      k.eet = Math.max(0, Math.min(1, k.eet + (j < 0 ? -dt / 1.6 : dt / 1.1)));
      if (j >= 0 && k.eet === 1) this.voer[j] = Math.max(0, this.voer[j] - EET * dt);
    }
    // de laatste restjes tellen niet
    const nu = this.ligt;
    if (was > 0 && nu < 12 && !this.goed) {
      this.voer.fill(0);
      return true;
    }
    return false;
  }
  /** de kuilen zijn weer vol als er niemand bij is */
  vul() {
    this.weg.forEach((w, i) => w > TERUG && (this.weg[i] = 0));
  }
}
