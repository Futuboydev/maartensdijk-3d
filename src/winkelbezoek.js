// Een winkel in en uit lopen en er werken: de deur, het laden van het beeld, de meldingen en de knop. De bloemenwinkel en de snackbar
// bouwen hierop; wat je er doet staat in hun eigen bestand.
import { laadModel } from './voertuig.js';

export class Winkelbezoek {
  /**
   * op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop, vrij(), missie(id), loon(stuks, vlug) }, K = de winkel uit
   * winkelbaas.js, Beeld = de klasse die hem tekent, knop = per handeling de tekst op de knop
   */
  constructor(M, S, G, op, K, Beeld, knop) {
    Object.assign(this, { M, S, G, op, K, Beeld, knop });
  }
  get binnen() {
    return this.K.binnen;
  }
  haal() {
    return (this.model ||= this.maak());
  }
  async maak() {
    try {
      this.beeld = new this.Beeld(this.M, await laadModel(this.M.L, 'speler'), this.K, this.S);
    } catch (e) {
      // lukt de binnenkant niet, dan blijft de deur gewoon dicht
      console.error(e);
      this.kapot = true;
    }
  }
  in() {
    const { K, M, S, op } = this;
    if (S.fiets) op.fietsWeg();
    K.binnen = true;
    M.zaal = this.beeld;
    S.zaal = K.vast;
    this.beeld.tik(0.01, [0.95, 0]);
    op.deur(K.bijDeur(true), true);
    this.klank('bel');
    op.melding(this.welkom, 6500);
  }
  /** meteen naar buiten, zonder verplaatsen: ook als je via de kaart weggaat */
  uit() {
    if (!this.K.binnen) return;
    this.K.stop();
    this.M.zaal = this.S.zaal = null;
    this.M.belVers = true;
    this.op.knop.hidden = true;
  }
  naarBuiten() {
    if (!this.K.binnen) return;
    this.uit();
    this.op.deur(this.K.bijDeur(false), false);
    this.klank('bel');
  }
  tik(dt) {
    const { K, S, op } = this;
    if (this.kapot || (!K.binnen && !op.vrij())) return;
    if (!K.binnen && K.dichtbij(S.x, S.z)) {
      this.haal();
      if (!this.gezien) {
        this.gezien = true;
        if (!op.stil?.()) op.melding(this.buiten, 4200);
      }
    }
    for (const w of K.tik(dt, S)) {
      if (w === 'in') {
        // het beeld wordt al gemaakt als je aan komt lopen
        if (this.beeld) this.in();
        break;
      }
      if (w === 'uit') return this.naarBuiten();
      this.klank(w);
      this.gebeurt(w);
    }
    if (!K.binnen) return;
    this.beeld.tik(dt, K.plek(S));
    this.knopBij();
  }
  knopBij() {
    const { K, S, op } = this,
      wat = op.vrij() ? K.kan(S.x, S.z) : null,
      zin = wat && this.knop[wat[0]](wat[1], K);
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== zin) op.knop.firstElementChild.textContent = zin;
    this.wat = zin;
  }
}
