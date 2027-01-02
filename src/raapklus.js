// De opraapwagen op het scherm: oprapen in het hooiland of maïs laden naast de hakselaar, lossen op de kuilplaat, uitleg, hoe vol hij is en waar je heen moet. Het
// werk zelf doet opraapwagen.js. De rest gaat zoals bij het persen, zie maaiklus.js.
import { losplek } from './kuilplaat.js';
import { RIJ } from './land.js';
import { Maaiklus, stip } from './maaiklus.js';
import { Opraapwagen } from './opraapwagen.js';
import { knopzin } from './knopzin.js';
import { t } from './taal.js';

export const HULP = {
  toetsen: [
    ['E', 'oprapen, of lossen op de kuil'],
    ['Q', 'zelf in de hakselaar'],
    ['W S', 'gas en rem'],
    ['A D', 'sturen, ook achteruit'],
    ['C', 'andere camera'],
    ['B', 'opraapwagen afkoppelen'],
    ['X', 'uitstappen'],
  ],
  tik: [
    ['Oprapen', 'oprapen, of lossen op de kuil'],
    ['Hakselen', 'zelf in de hakselaar'],
    ['Afkoppelen', 'opraapwagen afkoppelen'],
    ['Links slepen', 'gas, rem en sturen'],
  ],
  pad: [
    ['RB', 'oprapen, of lossen op de kuil'],
    ['LB', 'zelf in de hakselaar'],
    ['RT LT', 'gas en rem'],
    ['Linker stick', 'sturen, ook achteruit'],
    ['Kruisje rechts', 'opraapwagen afkoppelen'],
  ],
};
const ZIN = {
  stilstaan: ['Zet de trekker eerst stil.', 2000],
  inklappen: ['De opraapwagen is nog bezig. Druk daarna nog een keer.', 3000],
  ver: ['Hier liggen geen rijen. Ze staan geel op de kaart. Geen geel? Hark dan eerst.', 4200],
  kuil: ['Los op de kuilplaat bij het erf, in het vak met gras. Zet de wagen midden tussen de wanden.', 4600],
  vol: ['De wagen is vol. Breng het gras naar de kuilplaat bij het erf.', 5200],
  leeg: ['De wagen is leeg. Rijd over de losse berg om hem aan te drukken.', 5200],
  plek: ['Hier is geen plek voor de opraapwagen. Rijd naar een recht stuk weg of het land in.', 4200],
  tik: ['Rijd over een gele rij op de kaart en tik op Oprapen.', 6500],
  pad: ['Rijd recht over een gele rij op de kaart en druk op RB. De wagen raapt het gras op.', 6500],
  toets: ['Rijd recht over een gele rij op de kaart en druk op E. De wagen raapt het gras op.', 6500],
};
// en zo als het om maïs gaat
Object.assign(ZIN, {
  kuilmais: ['Los op de kuilplaat bij het erf, in het vak met maïs. Zet de wagen midden tussen de wanden.', 4600],
  volmais: ['De wagen is vol. Breng de maïs naar de kuilplaat bij het erf.', 5200],
  vermais: ['Er zit maïs in de wagen. Los die eerst op de kuilplaat, daarna kun je weer gras oprapen.', 4600],
  naast: ['Rijd naast de hakselaar mee. Die blaast de maïs vanzelf in de wagen.', 4600],
});
const DICHTBIJ = 70; // zo dicht bij de hakselaar ga je voor de maïs
const TEKEN =
  '<path d="M3 5v9h13V5M3 9h13M16 14l5-1"/><circle cx="7" cy="17.500" r="2.200"/><circle cx="12.500" cy="17.500" r="2.200"/><path d="M19.500 11V4M17 6.500 19.500 4 22 6.500"/>';

export class Raapklus extends Maaiklus {
  constructor(app) {
    super(app, {
      model: 'opraapwagen',
      Soort: Opraapwagen,
      vak: 'm_raapvak',
      zin: ZIN,
      hulp: HULP,
      teken: TEKEN,
      knop: 'Oprapen of lossen',
      eenheid: '% vol',
      kleur: '#f2c230',
      wissel: 'Zelf in de hakselaar',
      wisselkort: 'Hakselen',
    });
    this.wissels = this.GK.wissels;
    this.missie = document.createElement('small');
    this.missie.className = 'baalmissie';
    this.vak.append(this.missie);
    this.GK.raapvak = this.vak;
  }
  get bezig() {
    return this.W.wil || this.W.lost;
  }
  /** is de hakselaar er, met maïs of gras dat hij kan laden? */
  get haksel() {
    const { mais } = this.GK || {};
    return mais && !mais.klaar ? mais : null;
  }
  get bijHakselaar() {
    const { haksel, W } = this;
    return !!haksel && haksel.ver(W) < DICHTBIJ;
  }
  /** gaat het nu om maïs? */
  get metMais() {
    const { W } = this;
    return W.vol ? W.inhoud === 'mais' : this.bijHakselaar && !this.haksel.gras;
  }
  koppel(v) {
    if (this.W.tweede) this.GK.team.weg();
    return super.koppel(v);
  }
  zeg(wat) {
    // rijdt een collega ermee, dan hoef je dit niet te horen
    const { trekker } = this.W || {};
    if (trekker && trekker !== this.R.v) return;
    // net aangekoppeld: ligt er geen gras, dan is er maïs
    if (['tik', 'pad', 'toets'].includes(wat)) {
      this.meet();
      if (this.haksel && !this.haksel.gras && (this.bijHakselaar || this.rij <= 40)) wat = 'naast';
    }
    const anders = wat + 'mais';
    super.zeg(ZIN[anders] && this.W?.vol && this.W.inhoud === 'mais' ? anders : wat);
  }
  /** geeft of hij los is */
  los(v) {
    const { W } = this;
    if (v.snelheid > 0.6) this.zeg('stilstaan');
    else if (W.wil || W.laag > 0 || W.lost || W.klep > 0) {
      W.wil = W.lost = false;
      this.zeg('inklappen');
    } else {
      W.koppel(null);
      v.zetKar(null);
      return true;
    }
    return false;
  }
  /** in het hooiland oprapen of optillen, op de kuilplaat lossen */
  werk() {
    const { W } = this;
    if (W.lost) W.zetLos(false);
    else if (W.wil) W.wil = false;
    else if (this.M.kuilplaat?.dichtbij(W.x, W.z)) {
      const nee = W.waarom();
      if (nee) return this.zeg(nee);
      W.zetLos(true);
    } else if (W.vol === 1) return this.zeg('vol');
    else if (W.vol && W.inhoud === 'mais') return this.zeg('ver');
    else if (!this.bijLand(W.trekker) && this.metMais) return this.zeg('naast');
    else if (!this.bijLand(W.trekker)) return this.zeg(W.vol > 0.05 ? 'kuil' : 'ver');
    else if (W.klep > 0) return this.zeg('inklappen');
    else W.wil = true;
    this.toon(true);
  }
  meet() {
    const { vak } = this.land,
      { W } = this;
    let rij = 0;
    for (let k = 1; k < vak.length; k += 2) if (vak[k] > RIJ) rij++;
    this.rij = rij;
    this.teller.textContent = W.vol === 1 ? 100 : Math.floor(W.vol * 100);
    const zin = this.stap().zin;
    if (this.missie.textContent !== zin) this.missie.textContent = zin;
  }
  verder() {}
  get kort() {
    return this.W.vak && this.W.vol > 0 && !this.W.wil ? 'Lossen' : 'Oprapen';
  }
  /** wat je nu moet doen: { zin, naar }, ook voor het missiekaartje */
  stap() {
    const { W, land, M } = this,
      v = W.trekker,
      plek = losplek('gras');
    if (W.lost || W.klep > 0) return { zin: t('Wacht tot de wagen leeg is') };
    if (this.metMais) return this.stapMais();
    if (W.vol > 0 && (W.vol === 1 || this.rij <= 40 || M.kuilplaat?.dichtbij(W.x, W.z)))
      return W.vak
        ? { zin: t('Sta stil.') + ' ' + knopzin(this, 'Lossen') }
        : { zin: t('Breng het gras naar de kuilplaat en stop tussen de wanden'), naar: plek };
    if (this.rij <= 40 && this.haksel && !this.haksel.gras)
      return { zin: t('Haal maïs: rijd naast de hakselaar mee'), naar: this.GK.H };
    if (this.rij <= 40) return { zin: t('Er liggen geen rijen. Maai en hark eerst het gras.') };
    if (!v || !this.bijLand(v))
      return { zin: t('Rijd naar het hooiland achter de maïs'), naar: { x: land.x, z: land.z } };
    return {
      zin: W.wil ? t('Rijd over de gele rijen op de kaart') : knopzin(this, 'Oprapen'),
    };
  }
  /** maïs laden naast de hakselaar en naar de kuil */
  stapMais() {
    const { W, M, haksel } = this,
      { H } = this.GK;
    if (W.vol && (W.vol === 1 || !haksel || M.kuilplaat?.dichtbij(W.x, W.z)))
      return W.vak
        ? { zin: t('Sta stil.') + ' ' + knopzin(this, 'Lossen') }
        : { zin: t('Breng de maïs naar de kuilplaat en stop tussen de wanden'), naar: losplek('mais') };
    if (haksel?.stroom && haksel.bak === W) return { zin: t('Maïs laden – rijd rustig mee') };
    if (W.wil) return { zin: t('Til eerst de opraper op') };
    if (haksel?.inDeWeg) return { zin: t('Je staat voor de hakselaar. Ga opzij.') };
    return {
      zin: haksel?.keert
        ? t('De hakselaar keert. Keer mee en ga er weer naast rijden.')
        : t('Rijd naast de hakselaar, op het kale stuk, in dezelfde richting'),
      naar: H,
    };
  }
  mini(x, punt) {
    super.mini(x, punt);
    const { naar } = this.metMais || (this.rij <= 40 && !this.W.vol) ? this.stap() : {};
    if (naar) stip(x, punt(naar.x, naar.z));
  }
  /** ligt hier een rij? */
  teDoen({ hooi }) {
    return hooi > RIJ;
  }
}
