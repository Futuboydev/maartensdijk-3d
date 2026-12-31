// De winkel leest alleen het kasboek. Instappen, lopen en de machines blijven bij het spel.
import { BAAL, MISSIES, VOERTUIGEN } from './progressie.js';
import { t, bijTaal } from './taal.js';
import { TREKKERNAMEN, trekkerVrij } from './trekkerkeuze.js';

const $ = (s) => document.querySelector(s);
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
  constructor(kas, open, melding) {
    this.kas = kas;
    this.open = open;
    this.melding = melding;
    this.venster = $('#shop');
    $('#shopknop').onclick = () => {
      $('#menu').close();
      this.toon();
    };
    $('#shopnee').onclick = () => this.overzicht(this.keuze);
    $('#shopja').onclick = () => this.koop();
    this.venster.addEventListener('cancel', (e) => {
      if (!this.keuze) return;
      e.preventDefault();
      this.overzicht(this.keuze);
    });
    this.venster.addEventListener('close', () => (this.keuze = null));
    this.knoppen = {};
    for (const id of Object.keys(VOERTUIGEN)) {
      const knop = document.createElement('button');
      knop.className = 'shopitem';
      knop.dataset.voertuig = id;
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
          VOERTUIGEN[soort].prijs - this.kas.geld,
          t(VOERTUIGEN[soort].naam),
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
        : t('Te voet verdien je genoeg voor je eerste fiets of trekker. Kijk bij Missies onder Begin hier.');
    $('#shopknop').textContent = t('Voertuigshop · €{0}', kas.geld);
    $('#shopgeld').textContent = t('Saldo: €{0}', kas.geld);
    for (const [id, v] of Object.entries(VOERTUIGEN)) {
      const knop = this.knoppen[id];
      knop.disabled = kas.eigen(id) || kas.geld < v.prijs;
      knop.classList.toggle('eigen', kas.eigen(id));
      knop.firstChild.textContent = t(v.naam);
      knop.lastChild.textContent = kas.sandbox ? 'Gratis beschikbaar' : kas.eigen(id) ? t('In bezit') : '€' + v.prijs;
      for (const toegang of document.querySelectorAll(['#b_' + id, '#k_' + id, ...(SPELLEN[id] || [])])) {
        toegang.classList.toggle('tekoop', !kas.mag(id));
        if (!kas.mag(id)) toegang.setAttribute('aria-haspopup', 'dialog');
        else toegang.removeAttribute('aria-haspopup');
      }
    }
    $('#shopmissies').replaceChildren(
      ...Object.entries(MISSIES).map(([id, { doel, loon }]) => {
        const regel = document.createElement('li'),
          tekst = document.createElement('span'),
          stand = document.createElement('b');
        const n = kas.stand[id],
          klaar = (id === 'lopen' || id === 'balen') && n >= doel;
        tekst.textContent = namen[id]();
        if (id === 'balen' || id === 'gelekipper') {
          const vorm = id === 'balen' ? 'akkerpro' : 'ultra',
            vrij = trekkerVrij(vorm, kas);
          tekst.textContent += ' · ' + t(vrij ? '{0} beschikbaar' : 'Beloning: {0}', t(TREKKERNAMEN[vorm]));
          if (id === 'gelekipper' && !trekkerVrij('akkerpro', kas))
            tekst.textContent += ' · ' + t('Voltooi ook de balenmissie');
        }
        stand.textContent =
          klaar || (id === 'gelekipper' && n >= doel)
            ? id === 'gelekipper'
              ? t('{0} vracht(en) geleverd', n)
              : t('Voltooid')
            : (n % doel) + '/' + doel + ' · +€' + loon;
        regel.append(tekst, stand);
        return regel;
      }),
    );
  }
  bevestig(id) {
    if (this.keuze || this.knoppen[id].disabled) return;
    this.keuze = id;
    const { prijs, naam } = VOERTUIGEN[id];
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
    const gelukt = this.kas.koop(id);
    this.overzicht();
    if (gelukt) $('#shopbericht').textContent = t('{0} gekocht.', t(VOERTUIGEN[id].naam));
    $('#shop .dicht').focus();
  }
}
