// Je garderobe: welke kleren, kapsels en spullen er zijn, waar je ze koopt, wat ze kosten en wat van jou is. Alleen rekenen; het
// beeld staat in jezelf.js en het kopen in kleedbezoek.js. De winkels staan er echt, wat ze verkopen is verzonnen.
import { betaal } from './conditie.js';
import { KLEDING } from './wandelbeeld.js';

/** waar je uit kunt kiezen; kleuren zijn lineair, zoals de wandelaars ze dragen */
export const KEUS = {
  jas: KLEDING.jas,
  broek: KLEDING.broek,
  haar: KLEDING.haar,
  huid: KLEDING.huid,
  model: ['Trui', 'Jas', 'Lange jas'],
  kapsel: ['Kort haar', 'Lang haar', 'Muts', 'Staart', 'Krullen'],
  bril: ['Geen bril', 'Zonnebril'],
  rug: ['Geen tas', 'Rugzak'],
  schoen: ['Gewone schoenen', 'Hardloopschoenen'],
};
/** wat je aanhebt als je begint */
const BEGIN = { jas: 6, broek: 0, haar: 1, huid: 0, model: 1, kapsel: 0, bril: 0, rug: 0, schoen: 0 },
  // prijs per stuk; wat hier niet in staat heeft iedereen
  duur = (n, euro, vrij) =>
    Object.fromEntries(Array.from({ length: n }, (_, i) => [i, euro]).filter(([i]) => !vrij.includes(i))),
  PRIJS = {
    jas: duur(KEUS.jas.length, 15, [0, 2, 6]),
    broek: duur(KEUS.broek.length, 15, [0, 1]),
    haar: duur(KEUS.haar.length, 25, [0, 1, 2, 3, 4]), // je eigen haarkleur is gratis, verven niet
    model: { 2: 40 },
    kapsel: { 2: 10, 3: 20, 4: 20 },
    bril: { 1: 20 },
    rug: { 1: 35 },
    schoen: { 1: 60 },
  };
/** zoveel harder ren je op hardloopschoenen */
export const VLUG = 1.15;
export const prijs = (soort, i) => PRIJS[soort]?.[i] || 0;
/** een muts pas je bij de kleren, de rest van je hoofd bij de kapper */
export const waar = (soort, i) => (soort === 'haar' || (soort === 'kapsel' && i !== 2) ? 'kapper' : 'kleding');

/** maakt van iets uit de opslag of van een ander altijd een geldige keuze */
export const keurig = (u) =>
  Object.fromEntries(
    Object.entries(BEGIN).map(([k, v]) => [k, Number.isInteger(u?.[k]) && KEUS[k][u[k]] !== undefined ? u[k] : v]),
  );
/** wat je draagt als rij getallen, voor over de lijn, en terug */
export const naarRij = (u) => Object.keys(BEGIN).map((k) => u[k]);
export const vanRij = (r) => keurig(Object.fromEntries(Object.keys(BEGIN).map((k, i) => [k, r[i]])));

/** de winkeldeuren: het midden, en de richting de straat op */
export const WINKELS = [
  { soort: 'kapper', x: -552, z: 255.54, uit: [-0.941, -0.337] },
  { soort: 'kapper', x: -784.13, z: -1.49, uit: [0.347, -0.938] },
  { soort: 'kapper', x: -141.23, z: 26.25, uit: [0.347, -0.938] },
  { soort: 'kleding', x: -580.64, z: 255.45, uit: [0.941, 0.337] },
  { soort: 'kleding', x: -431.25, z: -44.68, uit: [-0.047, 0.999] },
];
/** voor welke winkeldeur sta je? */
export const winkelBij = (x, z) =>
  WINKELS.find(({ x: X, z: Z, uit: [a, b] }) => {
    const v = (x - X) * a + (z - Z) * b;
    return v > -0.3 && v < 2.8 && Math.abs((x - X) * b - (z - Z) * a) < 1.6;
  }) || null;

export class Garderobe {
  /** PR = het kasboek; daar staat ook in wat je kocht, zodat geld en kleren samen bewaard worden */
  constructor(PR, bewaar) {
    Object.assign(this, { PR, bewaar });
    this.aan = keurig(bewaar.lees('uiterlijk', null));
    // van voor de winkels: wat je toen al aanhad, houd je
    if (!PR.staat.garderobe) {
      PR.staat.garderobe = [];
      if (!PR.sandbox) for (const [k, i] of this.mist(this.aan)) PR.staat.garderobe.push(k + i);
      if (PR.staat.garderobe.length) PR.bewaarNu();
    }
    for (const [k] of this.mist(this.aan)) this.aan[k] = BEGIN[k];
  }
  heeft(soort, i) {
    return this.PR.sandbox || !prijs(soort, i) || this.PR.staat.garderobe.includes(soort + i);
  }
  /** wat hiervan nog niet van jou is: [soort, nummer] */
  mist(u) {
    return Object.entries(u).filter(([k, i]) => !this.heeft(k, i));
  }
  kost(u) {
    return this.mist(u).reduce((som, [k, i]) => som + prijs(k, i), 0);
  }
  /** aantrekken wat van jou is; geeft of dat kon */
  draag(u) {
    if (this.mist(u).length) return false;
    this.bewaar.zet('uiterlijk', (this.aan = keurig(u)));
    return true;
  }
  /** alles kopen wat je past en het aanhouden, in een keer of niet; bedrag = wat er in beeld stond */
  koop(u, bedrag) {
    const nieuw = this.mist(u);
    if (!nieuw.length || this.kost(u) !== bedrag || this.PR.geld < bedrag) return false;
    this.PR.staat.garderobe.push(...nieuw.map(([k, i]) => k + i));
    betaal(this.PR, bedrag); // bewaart geld en kleren samen
    return this.draag(u);
  }
}
