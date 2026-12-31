// Landhuis Eyckenstein in en uit lopen, de speurtocht en de vleugel: knoopt landgoed.js, het beeld, het geluid en de knop aan elkaar.
import { t } from './taal.js';
import { Landgoed, VLOER } from './landgoed.js';
import { Landgoedbeeld } from './landgoedbeeld.js';

const KNOP = {
    brief: () => t('Lees de brief'),
    klok: () => t('Wind de klok op'),
    boek: () => t('Trek aan het rode boek'),
    kist: () => t('Open de kist'),
    vleugel: () => t('Speel op de vleugel'),
    haard: () => t('Pook het vuur op'),
  },
  SCHAT = 250;

export class Landgoedbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop: element, vrij(), bewaar, geef(som, tekst), speel() } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Landgoed();
    this.tel = 0;
    this.K.schat = op.bewaar.lees('landgoed', false) === true;
  }
  get binnen() {
    return this.K.binnen;
  }
  /** hoe hoog je voeten zijn */
  get h() {
    return this.K.h + VLOER;
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, G, op } = this;
    if (!op.vrij()) return false;
    const wat = K.doe(S.x, S.z);
    if (!wat) return false;
    if (wat === 'vleugel') op.speel();
    else G.landgoed?.(wat);
    if (wat === 'brief')
      op.melding(
        K.sleutel
          ? t('In de brief staat: gebruik de sleutel bij het rode boek.')
          : t(
              'In de brief staat: boven staat een klok stil. Wind hem op, dan krijg je de sleutel. Zoek daarna het rode boek.',
            ),
        8000,
      );
    else if (wat === 'klok')
      op.melding(t('De klok loopt weer! Er valt een sleuteltje uit. Zoek nu het rode boek in de bibliotheek.'), 6500);
    else if (wat === 'dicht') op.melding(t('Achter het rode boek zit een klein slot. Waar zou de sleutel zijn?'), 4500);
    else if (wat === 'boek') op.melding(t('Klik! De boekenkast beweegt...'), 3000);
    else if (wat === 'kist') this.schat();
    this.knopBij();
    return true;
  }
  schat() {
    const { K, op } = this;
    if (K.schat) return op.melding(t('De schat ligt er nog. Die had je al gevonden.'), 4000);
    K.schat = true;
    op.bewaar.zet('landgoed', true);
    op.geef(SCHAT, t('Je hebt de schat van het landhuis gevonden!'));
  }
  in() {
    const { K, M, S, op } = this;
    try {
      this.beeld ||= new Landgoedbeeld(M, K);
    } catch (e) {
      // lukt de binnenkant niet, dan blijft de deur gewoon dicht
      console.error(e);
      this.kapot = true;
      return;
    }
    if (S.fiets) op.fietsWeg();
    K.begin();
    K.binnen = true;
    M.zaal = this.beeld;
    S.zaal = K.vast;
    this.beeld.tik(0.01);
    op.deur(K.bijDeur(true), true);
    this.G.deur?.();
    op.melding(t('Welkom in het landhuis. Rechts is de bibliotheek, daar ligt een brief op het bureau.'), 6500);
  }
  /** meteen naar buiten, zonder verplaatsen: ook als je via de kaart weggaat */
  uit() {
    if (!this.K.binnen) return;
    this.K.begin();
    this.M.zaal = this.S.zaal = null;
    this.M.belVers = true;
    this.op.knop.hidden = true;
  }
  naarBuiten() {
    if (!this.K.binnen) return;
    this.uit();
    this.op.deur(this.K.bijDeur(false), false);
    this.G.deur?.();
  }
  tik(dt) {
    const { K, S, G, op } = this;
    if (this.kapot || (!K.binnen && !op.vrij())) return;
    if (!this.gezien && K.dichtbij(S.x, S.z)) {
      this.gezien = true;
      op.melding(t('Het landhuis is open. Loop door de glazen deur naar binnen.'), 4200);
    }
    for (const w of K.tik(dt, S)) {
      if (w === 'in') this.in();
      else if (w === 'uit') return this.naarBuiten();
      else if (w === 'slag') G.landgoed?.('slag');
      else if (w === 'kast') op.melding(t('Een geheime kamer! Ga kijken wat er in de kist zit.'), 4500);
    }
    if (!K.binnen) return;
    // de klok tikt, boven harder dan beneden
    const s = Math.floor(K.klok);
    if (K.gaat && s !== this.tel) G.landgoed?.('tik', K.h > 1.8 ? 1 : 0.25);
    this.tel = s;
    this.beeld.tik(dt);
    this.knopBij();
  }
  knopBij() {
    const { K, S, op } = this,
      wat = op.vrij() ? K.kan(S.x, S.z) : null;
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== wat) op.knop.firstElementChild.textContent = KNOP[wat]();
    this.wat = wat;
  }
}
