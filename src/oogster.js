// Zelf rijden met de hakselaar: hij rijdt en botst als de auto, met eigen getallen, en stuurt met de achterwielen. Het model en
// alles wat eraan beweegt blijft van hakselaar.js; hier staat alleen het rijden. Rijd jij niet, dan loopt dit gewoon mee.
import { Auto, omtrek } from './auto.js';

const WERK = 3.4, // met de bek omlaag; in het land houdt hij daar ruim 2 m/s van over
  BASIS = 3.05,
  WAT = {
    soort: 'hakselaar',
    nr: 19,
    klok: { kmu: [40, 10, 35], toeren: [3, 1, 2.2] },
    basis: BASIS,
    top: 8.5, // 30 km/u
    achteruit: 3.2,
    bocht: 1.3,
    versn: [4, 9],
    trek: [2.2, 1.6],
    toeren: { stil: 1100, gas: 700, top: 2000, weg: 200 },
    uitslag: 0.62,
    greep: { weg: 7.5, los: 6.5, gras: 6.5 },
    stroef: { weg: 0.2, los: 0.3, gras: 0.4 },
    breedte: 6.4,
    hoog: 1.7,
    voet: [1.55, 3.6],
    // hij draait om zijn voorwielen, dus alles is vanaf de vooras gemeten: [rechts, achteruit]
    hoeken: [
      [-2.95, -3.9],
      [2.95, -3.9],
      [2.95, -1.9],
      [1.45, -1.4],
      [1.45, 4.45],
      [-1.45, 4.45],
      [-1.45, -1.4],
      [-2.95, -1.9],
    ],
  };

// met de smalle grasbek komt hij door een nauwer gat
const smal = (half, voor) =>
    WAT.hoeken.map(([a, b]) => (Math.abs(a) > 2 ? [Math.sign(a) * half, Math.max(b, voor)] : [a, b])),
  SMAL = smal(1.8, -2.95),
  // en de maïsbek past ingeklapt ook op de weg
  DICHT = smal(1.62, -3.9);

export class Oogster extends Auto {
  constructor(M, H) {
    super(M, H.model, WAT);
    this.H = H;
    H.baas = this;
    // geen eigen beeld: wat je ziet is de hakselaar zelf
    this.g = this.anker = H.W.g;
    this.sch = H.W.sch;
    this.U = H.W.U;
    this.nu = H.W.nu;
    this.vorig = H.W.vorig;
    this.maten = [8.5, 6, 3.8];
    const [sx, sz] = H.model.stoel;
    this.oog = [sx + 0.1, 0, sz + 0.78];
    this.beeld = { kap: [0, 3.95, -0.6], wiel: [-2.6, 1.6, 2.2], ver: 12.5, op: 1.9, kijk: 0.2, buig: -0.3 };
    this.wil = true; // de bek omlaag en alles aan
    this.buis = false; // de uitwerppijp omlaag, zoals op de weg
    this.stop = false; // staat er maïs voor de bek die er nu niet in kan?
    this.volg();
  }
  zetBek(gras) {
    this.gras = gras;
    this.smal = this.H.smal;
    this.omtrek = omtrek(gras ? SMAL : this.smal ? DICHT : WAT.hoeken);
  }
  /** meteen klaar voor de weg */
  klapIn() {
    const { H } = this;
    if (H.gras) return;
    H.vouw = H.wil.vouw = 1;
    H.laag = H.toeren = H.wil.laag = H.wil.toeren = 0;
    this.zetBek(false);
  }
  /** is er hier plek om de vleugels van de maïsbek uit te klappen? */
  get ruimte() {
    const { omtrek: nu } = this;
    this.omtrek = omtrek(WAT.hoeken);
    const past = this.past(this.x, this.z, this.kijk);
    this.omtrek = nu;
    return past;
  }
  bouw() {}
  toon(a) {
    // hij staat er altijd
    if (a) this.H.toon(true);
  }
  /** niemand achter het stuur: onthouden waar de hakselaar nu is */
  volg() {
    const { H } = this;
    Object.assign(this, { x: H.x, z: H.z, kijk: H.kijk, h: H.h, v: H.v, stuur: H.stuur, vz: 0, draai: 0 });
    this.midden.set(H.x, this.wat.hoog + H.h, H.z);
  }
  neerzetten(x, z, kijk, h) {
    super.neerzetten(x, z, kijk, h);
    this.H.verzet({ x, z, kijk });
    this.H.gerold = 0;
    this.H.sprong = true;
    this.H.plaats();
  }
  tik(dt) {
    if (!this.motor) return this.volg();
    super.tik(dt);
  }
  stap(dt) {
    if (this.smal !== this.H.smal) this.zetBek(this.gras);
    this.wat.top = this.H.wil.laag ? WERK : 8.5;
    const { gas } = this.in,
      wacht = this.stop && this.v >= 0;
    if (wacht) this.v = this.in.gas = 0;
    super.stap(dt);
    if (wacht) this.in.gas = gas;
  }
  /** de hakselaar gaat staan waar jij hem heen rijdt; hij beweegt zijn delen zelf, zie Hakselaar.tik */
  plaats() {
    const { H } = this;
    if (!H) return;
    H.verzet({ x: this.x, z: this.z, kijk: this.kijk });
    H.v = this.v;
    H.wil.stuur = this.stuur;
    H.stuur = this.stuur;
    this.midden.set(this.x, this.wat.hoog + this.h, this.z);
  }
  /** voor geluid.js */
  get klank() {
    return { x: this.x, z: this.z, v: this.snelheid, toeren: this.toeren, gas: this.in.gas, groot: true };
  }
}
