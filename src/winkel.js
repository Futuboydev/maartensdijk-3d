// De winkel leest alleen het kasboek. Instappen, lopen en de machines blijven bij het spel.
import { BAAL, VOERTUIGEN, PULS } from './progressie.js';
import { t, bijTaal } from './taal.js';
import { TREKKERNAMEN } from './trekkerkeuze.js';

const $ = (s) => document.querySelector(s);
const aanbod = { ...VOERTUIGEN, puls: PULS };
const namen = {
  lopen: () => t('Loop 100 meter'),
  balen: () => t('Breng 8 balen naar de schuur'),
  kipper: () => t('Kiep een vracht gras'),
  gelekipper: () => t('Breng een vracht maïs naar de kuilplaat'),
  maaier: () => t('Maai 1.000 m² gras'),
  hark: () => t('Hark 1.000 m² gras'),
  pers: () => t('Pers 4 balen'),
  charcuterie: () => t('Maak bij 1906 drie dozen ossenworst of paté'),
  giertank: () => t('Bemest 1.000 m² gras'),
  opraapwagen: () => t('Breng een wagen gras naar de kuilplaat'),
};

// knoppen van spellen waar je dit voertuig voor nodig hebt
const SPELLEN = { heli: ['#b_rond', '#r_vlieg'], f35: ['#b_ringen', '#k_ringen'] };

export class Winkel {
  constructor(kas, open, melding, missies) {
    this.kas = kas;
    this.open = open;
    this.melding = melding;
    this.venster = $('#shop');
    $('#shopnee').onclick = () => this.overzicht(this.keuze);
    $('#shopja').onclick = () => this.koop();
    $('#shopmissies').onclick = () => {
      this.venster.close();
      missies();
    };
    this.venster.addEventListener('cancel', (e) => {
      if (!this.keuze) return;
      e.preventDefault();
      this.overzicht(this.keuze);
    });
    this.venster.addEventListener('close', () => (this.keuze = null));
    this.knoppen = {};
    for (const id of Object.keys(aanbod)) {
      const knop = document.createElement('button');
      knop.className = 'shopitem';
      if (id === 'puls') knop.dataset.uitrusting = id;
      else knop.dataset.voertuig = id;
      knop.onclick = () => this.bevestig(id);
      knop.append(document.createElement('b'), document.createElement('span'));
      $('#shoplijst').append(knop);
      this.knoppen[id] = knop;
    }
    bijTaal(() => this.ververs());
  }
  mag(soort) {
    if (this.kas.mag(soort)) return true;
    this.toon(soort);
    return false;
  }
  beloon(id, bedrag, vrijgespeeld) {
    this.ververs();
    this.melding(
      vrijgespeeld
        ? t(
            'Missie voltooid! +€{0}. {1} vrijgespeeld. Koppel af, sta stil en kies een andere trekker.',
            bedrag,
            t(TREKKERNAMEN[vrijgespeeld]),
          )
        : t('Missie voltooid! {0} · +€{1} · Saldo €{2}', namen[id](), bedrag, this.kas.geld),
      vrijgespeeld ? 8500 : 5000,
    );
  }
  toon(soort) {
    if (soort === 'hakselaar') soort = 'trekker';
    if ($('dialog[open]')) return;
    this.overzicht();
    this.open(this.venster);
    this.venster.scrollTop = 0;
    if (soort) {
      const knop = this.knoppen[soort];
      if (!knop.disabled) knop.focus();
      else
        $('#shopbericht').textContent = t(
          'Nog €{0} nodig voor {1}.',
          aanbod[soort].prijs - this.kas.geld,
          t(aanbod[soort].naam),
        );
    }
  }
  overzicht(focus) {
    this.keuze = null;
    $('#shopvraag').hidden = true;
    $('#shopinhoud').hidden = false;
    $('#shopbericht').textContent = '';
    this.ververs();
    if (focus) this.knoppen[focus].focus();
  }
  ververs() {
    const { kas } = this;
    $('#shoptip').textContent = kas.sandbox
      ? 'Sandbox: alle voertuigen zijn gratis beschikbaar.'
      : kas.voltooid('balen')
        ? t('Elke baal die je thuisbrengt is €{0} waard.', BAAL)
        : t('Te voet verdien je genoeg voor je eerste fiets of trekker.');
    $('#shopgeld').textContent = t('Saldo: €{0}', kas.geld);
    for (const [id, v] of Object.entries(aanbod)) {
      const knop = this.knoppen[id],
        eigen = id === 'puls' ? kas.puls : kas.eigen(id);
      knop.hidden = id === 'puls' && !kas.eigen('chinook');
      knop.disabled = eigen || kas.geld < v.prijs;
      knop.classList.toggle('eigen', eigen);
      knop.firstChild.textContent = t(v.naam);
      knop.lastChild.textContent = kas.sandbox
        ? 'Gratis beschikbaar'
        : eigen
          ? '✓ ' + t('In bezit')
          : kas.geld < v.prijs
            ? '€' + v.prijs + ' · ' + t('Nog €{0} nodig voor {1}.', v.prijs - kas.geld, t(v.naam))
            : '€' + v.prijs;
      for (const toegang of document.querySelectorAll(['#b_' + id, '#k_' + id, ...(SPELLEN[id] || [])])) {
        toegang.classList.toggle('tekoop', !kas.mag(id));
        if (!kas.mag(id)) toegang.setAttribute('aria-haspopup', 'dialog');
        else toegang.removeAttribute('aria-haspopup');
      }
    }
  }
  bevestig(id) {
    if (this.keuze || this.knoppen[id].disabled) return;
    this.keuze = id;
    const { prijs, naam } = aanbod[id];
    $('#shopvraag p').textContent = t(
      '{0} kopen voor €{1}? Je houdt €{2} over.',
      t(naam),
      prijs,
      this.kas.geld - prijs,
    );
    $('#shopinhoud').hidden = true;
    $('#shopvraag').hidden = false;
    $('#shopnee').focus();
  }
  koop() {
    const id = this.keuze;
    if (!id) return;
    const gelukt = id === 'puls' ? this.kas.koopPuls() : this.kas.koop(id);
    this.overzicht();
    if (gelukt) $('#shopbericht').textContent = t('{0} gekocht.', t(aanbod[id].naam));
    $('#shop .dicht').focus();
  }
}
