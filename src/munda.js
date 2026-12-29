// Het vastgoedvenster: alleen het kasboek beslist of een aankoop mogelijk is.
import { VASTGOED } from './progressie.js';
import { t, bijTaal, huidig } from './taal.js';

const maak = (tag, ouder) => {
  const el = document.createElement(tag);
  ouder?.append(el);
  return el;
};

export class Munda {
  constructor(kas, open, gekocht) {
    this.kas = kas;
    this.gekocht = gekocht;
    this.keuze = null;
    const venster = (this.venster = maak('dialog'));
    venster.id = 'munda';
    venster.setAttribute('aria-labelledby', 'mundatitel');
    const kop = maak('header', venster);
    this.titel = maak('h2', kop);
    this.titel.id = 'mundatitel';
    this.dicht = maak('button', kop);
    this.dicht.className = 'kaal';
    this.dicht.onclick = () => venster.close();
    this.saldo = maak('p', venster);
    this.saldo.id = 'mundasaldo';
    this.uitleg = maak('p', venster);
    this.lijst = maak('div', venster);
    this.lijst.id = 'mundalijst';
    this.knoppen = {};
    for (const id of Object.keys(VASTGOED)) {
      const knop = maak('button', this.lijst);
      knop.className = 'shopitem';
      knop.dataset.vastgoed = id;
      maak('b', knop);
      maak('span', knop);
      knop.onclick = () => this.bevestig(id);
      this.knoppen[id] = knop;
    }
    this.bezit = maak('p', venster);
    this.huurvak = maak('section', venster);
    this.huurstand = maak('p', this.huurvak);
    this.innen = maak('button', this.huurvak);
    this.innen.id = 'mundahuur';
    this.innen.className = 'kaal';
    this.innen.onclick = () => this.inHuur();
    this.vraag = maak('section', venster);
    this.vraag.hidden = true;
    this.vraagtekst = maak('p', this.vraag);
    const rij = maak('div', this.vraag);
    rij.className = 'rij';
    this.nee = maak('button', rij);
    this.ja = maak('button', rij);
    this.nee.onclick = () => this.annuleer();
    this.ja.onclick = () => this.koop();
    this.bericht = maak('p', venster);
    this.bericht.setAttribute('role', 'status');
    venster.addEventListener('cancel', (e) => {
      if (!this.keuze) return;
      e.preventDefault();
      this.annuleer();
    });
    venster.addEventListener('close', () => {
      this.keuze = null;
    });
    this.knop = maak('button');
    this.knop.id = 'mundaknop';
    this.knop.className = 'kaal';
    this.knop.setAttribute('aria-haspopup', 'dialog');
    this.knop.onclick = () => {
      const menu = document.querySelector('#menu');
      if (menu.open) menu.close();
      if (document.querySelector('dialog[open]')) return;
      this.keuze = null;
      this.bericht.textContent = '';
      this.ververs();
      open(venster);
    };
    bijTaal(() => this.ververs());
    document.body.append(venster);
    document.querySelector('#shopknop').after(this.knop);
  }
  bedrag(geld) {
    return geld.toLocaleString(huidig() === 'en' ? 'en-GB' : 'nl-NL');
  }
  ververs() {
    this.titel.textContent = this.knop.textContent = t('Munda – Vastgoed');
    this.dicht.textContent = t('Sluiten');
    this.nee.textContent = t('Annuleren');
    this.ja.textContent = t('Kopen');
    this.saldo.textContent = t('Saldo: €{0}', this.bedrag(this.kas.geld));
    this.uitleg.textContent =
      t('Fictieve woningen en spelprijzen.') +
      ' ' +
      (this.kas.sandbox
        ? t('Sandbox: woningen zijn gratis, zonder huurinkomsten.')
        : t('Huur is eenmaal per kalenderdag (UTC) te innen. Gemiste dagen tellen niet mee.'));
    let bezit = 0;
    for (const [id, woning] of Object.entries(VASTGOED)) {
      const knop = this.knoppen[id],
        eigen = this.kas.bezitVastgoed(id),
        tekort = this.kas.sandbox ? 0 : Math.max(0, woning.prijs - this.kas.geld);
      if (eigen) bezit++;
      knop.disabled = eigen || tekort > 0;
      knop.classList.toggle('eigen', eigen);
      knop.firstChild.textContent = t(woning.naam);
      knop.lastChild.textContent =
        t(woning.buurt) +
        ' · ' +
        (this.kas.sandbox ? t('Gratis') : '€' + this.bedrag(woning.prijs)) +
        ' · ' +
        (eigen ? t('In bezit') : tekort ? t('Nog €{0} nodig', this.bedrag(tekort)) : t('Beschikbaar')) +
        (this.kas.sandbox ? '' : ' · ' + t('€{0} huur/dag', this.bedrag(woning.huur)));
    }
    this.bezit.textContent = t('Mijn vastgoed: {0} van {1} woningen', bezit, Object.keys(VASTGOED).length);
    const huur = this.kas.huurBeschikbaar();
    this.huurvak.hidden = this.kas.sandbox || !!this.keuze;
    this.huurstand.textContent =
      t('Huur per dag: €{0}', this.bedrag(this.kas.huurPerDag)) + ' · ' + t('Nu te innen: €{0}', this.bedrag(huur));
    this.innen.textContent = t('Huur innen');
    this.innen.disabled = huur === 0;
    this.vraag.hidden = !this.keuze;
    this.lijst.hidden = !!this.keuze;
    if (this.keuze) {
      const woning = VASTGOED[this.keuze],
        prijs = this.kas.sandbox ? 0 : woning.prijs;
      this.vraagtekst.textContent = t(
        '{0} kopen voor €{1}? Je houdt €{2} over.',
        t(woning.naam),
        this.bedrag(prijs),
        this.bedrag(this.kas.geld - prijs),
      );
    }
  }
  inHuur() {
    if (this.keuze) return;
    const bedrag = this.kas.huurinkomsten();
    this.ververs();
    this.bericht.textContent = bedrag
      ? t('Je ontvangt €{0} huurinkomsten.', this.bedrag(bedrag))
      : t('Geen huur beschikbaar.');
    if (bedrag) this.gekocht();
    this.dicht.focus();
  }
  bevestig(id) {
    if (this.keuze || this.knoppen[id].disabled) return;
    this.keuze = id;
    this.bericht.textContent = '';
    this.ververs();
    this.nee.focus();
  }
  annuleer() {
    const id = this.keuze;
    this.keuze = null;
    this.ververs();
    this.knoppen[id]?.focus();
  }
  koop() {
    const id = this.keuze;
    if (!id) return;
    this.keuze = null;
    const gelukt = this.kas.koopVastgoed(id);
    this.ververs();
    this.bericht.textContent = gelukt
      ? t('{0} gekocht.', t(VASTGOED[id].naam))
      : t('Aankoop niet gelukt. Controleer je saldo.');
    if (gelukt) this.gekocht();
    this.dicht.focus();
  }
}
