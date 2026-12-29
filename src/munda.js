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
    this.verkoop = maak('div', venster);
    this.vraag = maak('section', venster);
    this.vraag.hidden = true;
    this.vraagtekst = maak('p', this.vraag);
    const rij = maak('div', this.vraag);
    rij.className = 'rij';
    this.nee = maak('button', rij);
    this.ja = maak('button', rij);
    this.nee.onclick = () => this.annuleer();
    this.ja.onclick = () => this.koop();
    this.innen = maak('button', venster);
    this.innen.onclick = () => {
      const huur = this.kas.huurinkomsten();
      this.ververs();
      this.bericht.textContent = huur ? t('Huur ontvangen: €{0}', this.bedrag(huur)) : t('Vandaag al geïnd');
      if (huur) this.gekocht();
    };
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
    this.titel.textContent = this.knop.textContent = t('Munda · Vastgoed');
    this.dicht.textContent = t('Sluiten');
    this.nee.textContent = t('Annuleren');
    const verkopen = this.kas.bezitVastgoed(this.keuze);
    this.ja.textContent = t(verkopen ? 'Verkopen' : 'Kopen');
    this.saldo.textContent = this.kas.sandbox
      ? t('Sandbox · gratis vastgoed, zonder huur.')
      : t(
          'Saldo {0} · {1} huur per dag. Verkoop voor 80% van de koopprijs.',
          '€' + this.bedrag(this.kas.geld),
          '€' + this.bedrag(this.kas.huur),
        );
    this.uitleg.textContent =
      t('Fictieve woningen en spelprijzen.') + (this.kas.sandbox ? ' ' + t('Sandbox: woningen zijn gratis.') : '');
    this.verkoop.replaceChildren();
    this.verkoop.hidden = !!this.keuze;
    let bezit = 0;
    for (const [id, woning] of Object.entries(VASTGOED)) {
      const knop = this.knoppen[id],
        eigen = this.kas.bezitVastgoed(id),
        tekort = this.kas.sandbox ? 0 : Math.max(0, woning.prijs - this.kas.geld);
      if (eigen) {
        bezit++;
        const b = maak('button', this.verkoop);
        b.className = 'kaal';
        b.dataset.verkoop = id;
        b.textContent =
          t(woning.naam) + ' · ' + t('Verkopen') + (this.kas.sandbox ? '' : ' €' + this.bedrag(woning.prijs * 0.8));
        b.onclick = () => this.bevestig(id);
      }
      knop.disabled = eigen || tekort > 0;
      knop.classList.toggle('eigen', eigen);
      knop.firstChild.textContent = t(woning.naam);
      knop.lastChild.textContent =
        t(woning.buurt) +
        ' · ' +
        (this.kas.sandbox ? t('Gratis') : '€' + this.bedrag(woning.prijs)) +
        ' · ' +
        (this.kas.sandbox ? '' : t('€{0} huur per dag', this.bedrag(woning.huur)) + ' · ') +
        (eigen ? t('In bezit') : tekort ? t('Nog €{0} nodig', this.bedrag(tekort)) : t('Beschikbaar'));
    }
    this.innen.textContent = t('Huur innen');
    this.innen.hidden = this.kas.sandbox;
    this.innen.disabled = !bezit || !!this.keuze;
    this.bezit.textContent = t('Mijn vastgoed: {0} van {1} panden', bezit, Object.keys(VASTGOED).length);
    this.vraag.hidden = !this.keuze;
    this.lijst.hidden = !!this.keuze;
    if (this.keuze) {
      const woning = VASTGOED[this.keuze],
        prijs = this.kas.sandbox ? 0 : woning.prijs;
      this.vraagtekst.textContent = verkopen
        ? t('{0} verkopen voor €{1}?', t(woning.naam), this.bedrag(prijs * 0.8))
        : t(
            '{0} kopen voor €{1}? Je houdt €{2} over.',
            t(woning.naam),
            this.bedrag(prijs),
            this.bedrag(this.kas.geld - prijs),
          );
    }
  }
  bevestig(id) {
    if (this.keuze || (this.knoppen[id].disabled && !this.kas.bezitVastgoed(id))) return;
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
    const verkopen = this.kas.bezitVastgoed(id),
      gelukt = verkopen ? this.kas.verkoopVastgoed(id) : this.kas.koopVastgoed(id);
    this.ververs();
    this.bericht.textContent = gelukt
      ? t(verkopen ? '{0} verkocht.' : '{0} gekocht.', t(VASTGOED[id].naam))
      : t('Aankoop niet gelukt. Controleer je saldo.');
    if (gelukt) this.gekocht();
    this.dicht.focus();
  }
}
