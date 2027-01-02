// De kapper en de kledingwinkel: sta je voor de deur, dan pas je kleren en kapsels met de camera voor je, en koop je wat je mooi
// vindt van je speelgeld. Doet mee in de rij van gebouwen, maar je blijft op de stoep.
import { Dorpsvenster, tekst } from './dorpsvenster.js';
import { winkelBij } from './garderobe.js';
import { kleedrijen } from './kleedscherm.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';

export class Kleedbezoek {
  /** op = zoals bij de andere gebouwen, met { K: garderobe, toon(uiterlijk) = zo zie je eruit, klaar() = na het passen } */
  constructor(M, S, G, op) {
    Object.assign(this, { S, G, op });
    this.binnen = false;
    this.venster = new Dorpsvenster(op.open);
    const { d } = this.venster;
    d.id = 'passen';
    d.addEventListener('close', () => {
      // wat je niet kocht, gaat weer uit
      this.past = null;
      op.toon(op.K.aan);
      op.klaar();
    });
  }
  uit() {}
  naarBuiten() {}
  tik() {
    const { op, S } = this,
      w = op.vrij() && !op.bezig?.() && !this.past ? winkelBij(S.x, S.z) : null;
    if (w !== this.bij) {
      this.bij = w;
      op.knop.hidden = !w;
    }
    if (w) {
      const naam = t(w.soort === 'kapper' ? 'Naar de kapper' : 'Kleren passen');
      if (op.knop.firstElementChild.textContent !== naam) op.knop.firstElementChild.textContent = naam;
    }
  }
  doe() {
    const { bij: w, op, S } = this;
    if (!w || !op.vrij() || op.bezig?.()) return false;
    if (S.fiets) op.fietsWeg();
    this.past = { w, u: { ...op.K.aan } };
    op.knop.hidden = true;
    this.bij = null;
    const d = this.venster.toon(t(w.soort === 'kapper' ? 'Kapper' : 'Kledingwinkel'));
    this.rijen = tekst(d, 'div', null, 'kleedrijen');
    const rij = tekst(d, 'div', null, 'koop');
    this.stand = tekst(rij, 'p');
    this.stand.setAttribute('role', 'status');
    this.knop = tekst(rij, 'button', null, 'ja');
    this.knop.onclick = () => this.koop();
    this.ververs();
    return true;
  }
  /** rijen opnieuw, bij het openen en na het kopen */
  ververs(melding) {
    const { op, past } = this;
    kleedrijen(this.rijen, op.K, past.u, (u) => this.pas(u), past.w.soort);
    this.pas(past.u, melding);
  }
  pas(u, melding) {
    const { op, past, knop, stand } = this,
      { K } = op,
      { sandbox, geld } = K.PR;
    past.u = u;
    op.toon(u);
    const kost = K.kost(u),
      tekort = kost - geld;
    if (!kost) K.draag(u);
    knop.hidden = !kost;
    knop.disabled = tekort > 0;
    knop.textContent = t('Kopen voor {0}', bedrag(kost));
    past.kost = kost;
    stand.textContent =
      melding ||
      (tekort > 0 && kost
        ? t('Je hebt {0}. Je komt {1} tekort.', bedrag(geld), bedrag(tekort))
        : sandbox
          ? ''
          : t('Je hebt {0}.', bedrag(geld)));
  }
  koop() {
    const { op, past } = this;
    if (!past || !op.K.koop(past.u, past.kost)) return;
    op.klank();
    op.gekocht();
    this.ververs(t('Gekocht! Het hangt nu ook in het menu onder Jezelf.'));
    this.rijen.querySelector('input:checked')?.focus({ preventScroll: true });
  }
  /** het deel van het beeld dat het venster bedekt, rechts of onderaan */
  get vak() {
    const r = this.venster.d.getBoundingClientRect();
    return r.width > innerWidth * 0.8 ? [0, r.height / innerHeight] : [r.width / innerWidth, 0];
  }
}
