// De voorlader op het scherm: aankoppelen, optillen, neerleggen, uitleg en de teller. Het werk zelf doet voorlader.js. De rest
// gaat zoals bij het maaien, zie maaiklus.js.
import { Maaiklus } from './maaiklus.js';
import { Voorlader } from './voorlader.js';

const $ = (s) => document.querySelector(s);

export const HULP = {
  toetsen: [
    ['E', 'armen omhoog of omlaag'],
    ['Q', 'baal neerleggen'],
    ['W S', 'gas en rem'],
    ['A D', 'sturen'],
    ['C', 'andere camera'],
    ['B', 'voorlader afkoppelen'],
    ['X', 'uitstappen'],
  ],
  tik: [
    ['Armen', 'omhoog of omlaag'],
    ['Neerleggen', 'baal neerleggen'],
    ['Afkoppelen', 'voorlader afkoppelen'],
    ['Links slepen', 'gas, rem en sturen'],
  ],
  pad: [
    ['RB', 'armen omhoog of omlaag'],
    ['LB', 'baal neerleggen'],
    ['RT LT', 'gas en rem'],
    ['Linker stick', 'sturen'],
    ['Kruisje rechts', 'voorlader afkoppelen'],
  ],
};
const ZIN = {
  stilstaan: ['Zet de trekker eerst stil.', 2000],
  inklappen: ['De armen zakken nog. Druk daarna nog een keer.', 3000],
  vast: ['Leg eerst de baal neer.', 2400],
  leeg: ['Er zit geen baal op de tanden. Rijd er rustig recht in.', 3200],
  hoger: ['Til de baal eerst op, dan kan hij boven op deze twee.', 3200],
  hogerwagen: ['Til de baal eerst op, dan kan hij op de wagen.', 2800],
  vanopzij: ['Rijd van opzij naar de wagen, dan kan de baal erop.', 3200],
  dichter: ['Rijd nog iets naar voren, tot de baal boven de wagen hangt.', 3000],
  vakvol: ['Hier ligt al een baal op de wagen. Probeer het een stukje verder naar voren of naar achteren.', 4200],
  anderekant: ['Deze kant van de wagen is vol. Rijd naar de andere kant.', 3600],
  wagenvol: ['De wagen is vol.', 2200],
  wagenbezig: ['De wagen moet eerst stilstaan, met de kraan en de vloer in rust.', 3200],
  opwagen: ['De baal ligt op de wagen. Rijd een stukje achteruit.', 2800],
  vanwagen: ['Je hebt hem van de wagen. Rijd achteruit en leg hem neer waar je wilt.', 3600],
  bezet: ['Hier ligt al een baal. Leg hem ernaast, of boven op twee balen die tegen elkaar liggen.', 4600],
  geenplek: ['Hier is geen plek voor de baal.', 2600],
  plek: ['Hier is geen plek voor de voorlader. Rijd naar een recht stuk weg of het land in.', 4200],
  tikaf: [
    'Hij zit eraan! Til hem op met de armen en leg hem neer met de knop met de baal, ook op de balenwagen.',
    5200,
  ],
  padaf: ['Hij zit eraan! Til hem op met RB en leg hem neer met LB, ook op de balenwagen.', 5200],
  toetsaf: ['Hij zit eraan! Til hem op met E en leg hem neer met Q, ook op de balenwagen.', 5200],
  gelegd: ['De baal ligt. Rijd een stukje achteruit.', 2600],
  gestapeld: ['Netjes gestapeld! Rijd een stukje achteruit.', 2800],
  tik: ['De balen zijn de gele stippen op de kaart. Rijd er rustig recht in met de tanden.', 6500],
  pad: ['De balen zijn de gele stippen op de kaart. Rijd er rustig recht in met de tanden.', 6500],
  toets: ['De balen zijn de gele stippen op de kaart. Rijd er rustig recht in met de tanden.', 6500],
};
const TEKEN = '<path d="M3 19h4l3-11 7 4M17 6v11h5M17 9h4.500M17 13h4.500"/><circle cx="4.500" cy="19" r="2"/>',
  NEER = '<circle cx="12" cy="15" r="5"/><path d="M4 21h16M12 2v5M9.500 4.500 12 7l2.500-2.500"/>';

export class Laadklus extends Maaiklus {
  /** app met B = de balen */
  constructor(app) {
    super(app, {
      model: 'voorlader',
      Soort: Voorlader,
      vak: 'm_laadvak',
      zin: ZIN,
      hulp: HULP,
      teken: TEKEN,
      wissel: 'Baal neerleggen',
      wisselkort: 'Neerleggen',
      knop: 'Armen omhoog of omlaag',
      kort: 'Armen',
      eenheid: 'balen verplaatst',
    });
  }
  /** het teken op de tweede knop, zie wisselknop in balenklus.js */
  get wissels() {
    return NEER;
  }
  async laad() {
    await super.laad();
    this.W.B = this.B;
    this.W.op.geluid = (wat, k, x, z) => this.G[wat](k, x, z);
  }
  koppel(v) {
    const { W, R } = this,
      staat = W.zichtbaar;
    W.koppel(v);
    if (!v.past(v.x, v.z, v.kijk)) {
      const p = R.wegplek(v.x, v.z, v.kijk, v);
      if (!p) {
        W.koppel(null);
        W.toon(staat);
        this.zeg('plek');
        return false;
      }
      v.neerzetten(...p);
    }
    R.R.begin(v);
    this.M.belVers = true;
    this.zeg(this.tik ? 'tik' : this.pad() ? 'pad' : 'toets');
    return true;
  }
  los(v) {
    const { W } = this;
    if (v.snelheid > 0.6) this.zeg('stilstaan');
    else if (W.baal) this.zeg('vast');
    else if (W.wil || W.hoog > W.model.laag + 0.05) {
      W.wil = false;
      // anders houdt de baal die er net ligt de armen omhoog
      W.net = null;
      this.zeg('inklappen');
    } else {
      W.koppel(null);
      return true;
    }
    return false;
  }
  werk() {
    this.W.wil = !this.W.wil;
    this.toon(true);
  }
  leg() {
    const waarom = this.W.leg();
    if (waarom) this.zeg(waarom);
  }
  zeg(wat) {
    if (wat === 'geprikt') {
      if (this.verteld) return;
      this.verteld = true;
      wat = this.tik ? 'tikaf' : this.pad() ? 'padaf' : 'toetsaf';
    }
    super.zeg(wat);
  }
  toon(aan) {
    super.toon(aan);
    if (aan) this.licht();
  }
  /** de knop om neer te leggen licht op als de baal boven op een stapel of op een wagen past */
  licht() {
    const { W } = this,
      k = $('#d_los'),
      p = W.baal && !W.legt ? W.plek() : null;
    k.classList.toggle('in', !!W.legt);
    k.classList.toggle('kan', !!(p?.laag || p?.w));
  }
  meet() {
    this.teller.textContent = this.W.gestapeld;
    if (this.W.trekker) this.licht();
  }
  verder() {}
  bijLand() {
    return false;
  }
  get klank() {
    const { W } = this;
    return this.klaar && W.trekker && W.werkt ? { x: W.x, z: W.z, k: W.werkt } : null;
  }
}
