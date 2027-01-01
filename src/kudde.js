// De koeien in de wei naast het erf van de boerderij aan de Dorpsweg: ze lopen voor je uit, blijven bij elkaar en zoeken vanaf het erf zelf de stal op. Alleen
// rekenen; het beeld staat in koeienerfbeeld.js. Dat ze in deze wei lopen is verzonnen.
import { DEUR } from './stal.js';
import { naar, uit } from './voerplek.js';

/** het deel van de wei waar ze blijven, in de maten van voerplek.js, en vanaf welke b ze de stal ruiken */
export const WEI = { a0: 108, a1: 127, b0: -146, b1: -66, erf: -72 };
export const inWei = (x, z) => {
  const [a, b] = naar(x, z);
  return a > WEI.a0 && a < WEI.a1 && b > WEI.b0 && b < WEI.b1;
};
/** langs deze plekken lopen ze van de wei naar de grote deuren */
const PAD = [
  uit(110, -60),
  uit(71, -59.5),
  [DEUR.x - DEUR.u[0] * 3.4, DEUR.z - DEUR.u[1] * 3.4],
  [DEUR.x - DEUR.u[0] * 0.9, DEUR.z - DEUR.u[1] * 0.9],
];
export const AANTAL = 8;
/** hier begin je: achter in de wei, met de koeien en het erf voor je */
const [sx, sz] = uit(117, -138),
  [ex, ez] = uit(117, -137);
export const START = { x: sx, z: sz, kijk: Math.atan2(sx - ex, sz - ez) };
/** binnen zoveel seconden krijg je drie sterren, of twee */
export const VLUG = [124, 190];
const BANG = 9, // vanaf hier loopt een koe voor je uit
  RUIM = 2.4, // zoveel plek wil ze om zich heen
  DRAAI = 1.9;
const rond = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Kudde {
  /** vast(x, z) = daar staat iets */
  constructor(vast = () => false) {
    this.vast = vast;
    this.begin();
  }
  begin() {
    this.tijd = 0;
    this.klaar = false;
    this.bezig = false;
    this.koeien = Array.from({ length: AANTAL }, (_, i) => {
      // verspreid over de wei, met de kop ongeveer dezelfde kant op
      const h = i * 2.4,
        r = 4 + 3.1 * Math.sqrt(i * 2),
        [x, z] = uit(117.5 + Math.cos(h) * r * 0.55, -107 + Math.sin(h) * r * 1.2);
      return {
        x,
        z,
        kijk: 1.2 + 1.3 * Math.sin(i * 5.1),
        pose: i % 3 ? 1 : 4,
        schaal: 0.95 + 0.1 * ((i * 0.37) % 1),
        v: 0,
        pas: i * 0.3,
        nek: 1,
        schrik: 0, // zo lang loopt ze nog door
        doel: -1, // de plek van PAD waar ze heen loopt
        om: 0, // langs welke kant ze ergens omheen loopt
        binnen: false,
      };
    });
  }
  get over() {
    return this.koeien.filter((k) => !k.binnen).length;
  }
  get inWei() {
    return this.koeien.filter((k) => !k.binnen && k.doel < 0);
  }
  /** achter welke koe moet je gaan staan: de verste van huis */
  get achter() {
    const huis = (k) => Math.hypot(PAD[0][0] - k.x, PAD[0][1] - k.z),
      k = this.inWei.sort((a, b) => huis(b) - huis(a))[0];
    return k && { x: k.x - ((PAD[0][0] - k.x) / huis(k)) * 3, z: k.z - ((PAD[0][1] - k.z) / huis(k)) * 3 };
  }
  mag(x, z, erf) {
    if (this.vast(x, z)) return false;
    return erf || inWei(x, z);
  }
  /** een beeld verder, met iemand op x, z; telt = de opdracht loopt. Geeft 'binnen' per koe en ['klaar', sterren] */
  tik(dt, x, z, telt) {
    const uit = [],
      { koeien } = this;
    if (telt && this.bezig && !this.klaar) this.tijd += dt;
    for (const k of koeien) {
      if (k.binnen) continue;
      const dx = k.x - x,
        dz = k.z - z,
        d = Math.hypot(dx, dz) || 1,
        duw = Math.max(0, Math.min(1, (BANG - d) / 5));
      let wx = 0,
        wz = 0,
        wil = 0;
      if (k.doel >= 0) {
        const [a, b] = PAD[k.doel],
          ver = Math.hypot(a - k.x, b - k.z);
        [wx, wz] = [(a - k.x) / ver, (b - k.z) / ver];
        wil = 1.55;
        if (ver < (k.doel > 1 ? 0.7 : 2.5) && ++k.doel === PAD.length) {
          k.binnen = true;
          uit.push('binnen');
          continue;
        }
      } else {
        if (duw) {
          k.schrik = 1.6;
          this.bezig ||= telt;
        } else k.schrik = Math.max(0, k.schrik - dt);
        // schrikt een koe, dan lopen de koeien om haar heen mee
        const mee = koeien.some((q) => q !== k && !q.binnen && q.schrik > 1.2 && Math.hypot(q.x - k.x, q.z - k.z) < 9);
        if (duw || k.schrik || mee) {
          const thuis = Math.hypot(PAD[0][0] - k.x, PAD[0][1] - k.z);
          // van jou af, maar ze weet ook de weg naar huis
          wx = (dx / d) * (0.5 + duw) + ((PAD[0][0] - k.x) / thuis) * 0.55;
          wz = (dz / d) * (0.5 + duw) + ((PAD[0][1] - k.z) / thuis) * 0.55;
          wil = d < 3 ? 2.6 : 1.1 + 1.1 * duw;
        }
        if (telt && naar(k.x, k.z)[1] > WEI.erf) k.doel = 0;
      }
      // niet door elkaar heen
      for (const q of koeien) {
        const a = k.x - q.x,
          b = k.z - q.z,
          e = Math.hypot(a, b);
        if (q === k || q.binnen || e > RUIM || !e) continue;
        const s = (RUIM - e) / RUIM;
        // op het pad wacht de achterste
        if (k.doel >= 0 && (q.doel > k.doel || (q.doel === k.doel && this.naarPad(q) < this.naarPad(k)))) wil *= 1 - s;
        else {
          wx += (a / e) * s * 1.6;
          wz += (b / e) * s * 1.6;
          wil = Math.max(wil, s);
        }
      }
      let h = wil > 0.05 ? Math.atan2(-wx, -wz) : k.kijk;
      if (wil > 0.05) {
        // staat er iets in de weg, dan eromheen, en steeds om dezelfde kant
        const vrij = (o) =>
            [0.12, 0.45, 0.9, 1.6].every((v) =>
              this.mag(k.x - Math.sin(h + o) * v, k.z - Math.cos(h + o) * v, k.doel >= 0),
            ),
          zoek = (kant) => [0.4, 0.8, 1.2, 1.7, 2.2, 2.7].map((o) => o * kant).find(vrij);
        if (vrij(0)) k.om = Math.max(0, Math.abs(k.om) - dt) * Math.sign(k.om);
        else {
          const kant = Math.sign(k.om) || 1,
            o = zoek(kant) ?? zoek(-kant) ?? 0;
          h += o;
          k.om = 2 * Math.sign(o || kant);
        }
      }
      const om = rond(h - k.kijk),
        sta = wil * Math.max(0.15, Math.cos(Math.min(1.5, Math.abs(om))));
      k.kijk = rond(k.kijk + Math.max(-DRAAI * dt, Math.min(DRAAI * dt, om)));
      k.v += Math.max(-3 * dt, Math.min(1.8 * dt, sta - k.v));
      const a = k.x - Math.sin(k.kijk) * k.v * dt,
        b = k.z - Math.cos(k.kijk) * k.v * dt;
      // schampt ze iets, dan schuift ze erlangs
      const stap = [
        [a, b],
        [a, k.z],
        [k.x, b],
      ].find((q) => this.mag(...q, k.doel >= 0));
      if (stap) [k.x, k.z] = stap;
      else k.v = Math.min(k.v, 0.2);
      k.pas = (k.pas + (k.v * dt) / 1.15) % 1;
      // wie rustig staat graast verder
      const graas = k.v < 0.1 && d > BANG ? 1 : 0;
      k.nek += Math.max(-dt * 1.6, Math.min(dt * 0.5, graas - k.nek));
    }
    if (!this.klaar && !this.over) {
      this.klaar = true;
      uit.push(['klaar', 3 - VLUG.filter((q) => this.tijd > q).length]);
    }
    return uit;
  }
  naarPad(k) {
    return Math.hypot(PAD[k.doel][0] - k.x, PAD[k.doel][1] - k.z);
  }
  /** de koe waar je tegenaan loopt */
  raak(x, z) {
    return this.koeien.find((k) => !k.binnen && Math.hypot(k.x - x, k.z - z) < 0.75) || null;
  }
}
