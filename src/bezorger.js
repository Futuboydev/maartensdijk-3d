// De dorpsbezorger: pakjes ophalen bij een winkel en ze te voet afgeven. Alleen de rondes en het rekenwerk; wat je ziet staat in
// bezorgbeeld.js en het spel in bezorgklus.js. Een plek is een gebouw dat je kunt zien, zonder adres en zonder wie er woont.
import { DEUR as bakker } from './bakker.js';
import { DEUR as brandweer } from './brandweer.js';
import { DEUR as kerk } from './kerk.js';
import { DEUR as koffie } from './koffieplek.js';
import { DEUR as maarten } from './maartenskerk.js';
import { PANDEN, uitPand } from './pand.js';
import { DEUR as raadhuis } from './raadhuis.js';
import { DEUR as school } from './klas.js';
import { DEUR as sport } from './sporthal.js';

/** de voordeur van een pand, zoveel meter langs de gevel; u wijst naar binnen */
function voordeur(id, langs) {
  const [x, z] = uitPand(id, [langs, 0]),
    [X, Z] = uitPand(id, [langs, 1]);
  return { x, z, u: [X - x, Z - z] };
}
/**
 * Waar je moet zijn bij een deur. opzij = zoveel meter ernaast, want voor de deur zelf ga je bij sommige gebouwen naar binnen.
 * x en z = midden van de ring, pak = waar de pakjes liggen (standaard midden voor de ring), kijk = met je gezicht naar de gevel.
 */
function plek(naam, { x, z, u: [a, b] }, opzij = 0, pak = opzij) {
  const op = (s, d) => [x - b * s - a * d, z + a * s - b * d],
    [X, Z] = op(opzij, 1.5);
  return { naam, x: X, z: Z, pak: op(pak, 0.45), kijk: Math.atan2(-a, -b) };
}

/** drie rondes door het dorp, elk vanaf een winkel; de namen gaan door de vertaling */
export const RONDES = [
  {
    winkel: plek('de bakkerij', bakker, -2.6),
    naar: [
      plek('het witte huisje', voordeur('studio', 4.6), 0, 0.85),
      plek('de dorpswoning', voordeur('dorpswoning', 10), 0, 0.85),
      plek('de vrijstaande woning', voordeur('vrijstaand', 6.6), 0, 0.85),
    ],
  },
  {
    winkel: plek('de supermarkt', { x: -564.7, z: 287.3, u: [0.927, 0.375] }),
    naar: [
      plek('de sporthal', sport, 2.4),
      plek('de Sint-Maartenskerk', maarten, 2.4),
      plek('de Kingschool', school, 2.4),
    ],
  },
  {
    winkel: plek('het koffiehuis', koffie, 2.6),
    naar: [
      plek('het raadhuis', raadhuis, 2.4),
      plek('de brandweerkazerne', brandweer, 2.4),
      plek('de Dorpskerk', kerk, 2.4),
    ],
  },
];
export const PAKJES = RONDES.reduce((n, r) => n + r.naar.length, 0),
  BIJ = 1.5, // meter: dan sta je in de ring
  SPRONG = 60; // verder dan dit in een keer is geen lopen meer, maar een sprong via de kaart

/** wat een pakje oplevert: met alle rondes samen koop je precies een voertuig van deze prijs */
export const perPakje = (prijs) => Math.ceil(prijs / PAKJES / 5) * 5;

/** wat er bewaard wordt: de ronde, en welke pakjes daarvan al weg zijn. Rommel uit de opslag wordt een nieuw begin. */
export function lees(oud) {
  const ronde = Number.isInteger(oud?.ronde) && RONDES[oud.ronde] ? oud.ronde : 0,
    n = RONDES[ronde].naar.length,
    af = Array.isArray(oud?.af) ? [...new Set(oud.af)].filter((i) => Number.isInteger(i) && i >= 0 && i < n) : [];
  return { ronde, af: af.length < n ? af : [] };
}

export class Bezorger {
  /** staat = wat lees() geeft; hij wordt hier bijgewerkt, bewaren doet progressie.js */
  constructor(staat) {
    this.staat = staat;
    this.mee = false; // heb je de pakjes bij je? Na opnieuw laden liggen ze weer bij de winkel
  }
  get ronde() {
    return RONDES[this.staat.ronde];
  }
  /** de nummers die nog weg moeten */
  get over() {
    return this.ronde.naar.map((_, i) => i).filter((i) => !this.staat.af.includes(i));
  }
  /** zoveel van alle pakjes zijn bezorgd */
  get gedaan() {
    const voor = RONDES.slice(0, this.staat.ronde).reduce((n, r) => n + r.naar.length, 0);
    return voor + this.staat.af.length;
  }
  /** waar je nu heen moet: de winkel, of de dichtstbijzijnde deur */
  doel(x, z) {
    if (!this.mee) return this.ronde.winkel;
    const ver = (p) => Math.hypot(p.x - x, p.z - z);
    return this.over.map((i) => this.ronde.naar[i]).sort((a, b) => ver(a) - ver(b))[0];
  }
  /** wat kan hier: 'pak', het nummer van een deur, of niets */
  hier(x, z) {
    const in_ = (p) => Math.hypot(p.x - x, p.z - z) < BIJ;
    if (!this.mee) return in_(this.ronde.winkel) ? 'pak' : null;
    return this.over.find((i) => in_(this.ronde.naar[i])) ?? null;
  }
  /** een pakje afgeven. Geeft null als dat hier niet hoort, en anders of de ronde, of alles, klaar is */
  geef(i) {
    const { staat } = this;
    if (!this.mee || !this.over.includes(i)) return null;
    staat.af.push(i);
    if (this.over.length) return { ronde: false, alles: false };
    const alles = staat.ronde === RONDES.length - 1;
    staat.ronde = alles ? 0 : staat.ronde + 1;
    staat.af = [];
    this.mee = false;
    return { ronde: true, alles };
  }
}
