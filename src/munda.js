// Munda: panden kopen, verhuren en verbouwen, beleggen (beursscherm.js) en lenen (bankscherm.js). Eerst alle panden met een foto,
// dan een pand groot. Alleen het kasboek (progressie.js) beslist of iets kan; hoe het er in het dorp uitziet staat in pandbeeld.js.
// De foto's maakt bouw/pandfoto.mjs.
import { sluitknop } from './dorpsvenster.js';
import { LOOPTIJD } from './bank.js';
import { Bankscherm } from './bankscherm.js';
import { Beursscherm } from './beursscherm.js';
import { keuzes, plekBij, VERBOUW } from './pand.js';
import { VASTGOED } from './progressie.js';
import { t, bijTaal, huidig } from './taal.js';

const maak = (tag, ouder, klas, tekst) => {
    const el = document.createElement(tag);
    if (klas) el.className = klas;
    if (tekst != null) el.textContent = tekst;
    ouder?.append(el);
    return el;
  },
  foto = (id, ouder) => {
    const f = maak('img', ouder);
    Object.assign(f, { src: `beeld/pand_${id}.webp`, alt: '', width: 640, height: 360, loading: 'lazy' });
    return f;
  },
  WERK = {
    gevel: () => [t('Gevel schilderen'), t('Een nieuwe kleur op alle muren.')],
    kozijn: () => [t('Kozijnen verven'), t('Ramen, luiken en dakranden.')],
    dak: (id) =>
      keuzes(id).dak.includes('sedum')
        ? [t('Groen dak'), t('Planten op het platte dak.')]
        : [t('Nieuw dak'), t('Andere dakpannen.')],
    zon: () => [t('Zonnepanelen'), t('Levert elke dag iets op.')],
    tuin: () => [t('Planten en lampen'), t('Bakken met bloemen, en licht aan de gevel.')],
  },
  KLEUR = {
    gevel: { wit: '#e9e7e1', zand: '#d8bf93', salie: '#9fb092', blauw: '#8fa9c4' },
    kozijn: { zwart: '#26282b', groen: '#1f5a40', blauw: '#274d8c', wit: '#f3f3f0' },
    dak: { antraciet: '#3d4146', oranje: '#c4683b', bruin: '#6b4a3a', sedum: '#7f9a4a' },
  },
  NAAM = {
    wit: () => t('wit'),
    zand: () => t('zand'),
    salie: () => t('grijsgroen'),
    blauw: () => t('blauw'),
    zwart: () => t('zwart'),
    groen: () => t('groen'),
    antraciet: () => t('antraciet'),
    oranje: () => t('oranje'),
    bruin: () => t('bruin'),
    sedum: () => t('groen'),
  };

export class Munda {
  /** op = { gekocht() = het saldo is anders, veranderd() = de panden zijn anders, naar(id) = breng me erheen } */
  constructor(kas, open, op) {
    Object.assign(this, { kas, open, op });
    this.anderen = {}; // welk pand van een andere speler is, zie eigenaar.js
    this.pand = null; // welk pand je groot ziet
    this.vraagt = null; // koop of verkoop, als je nog ja moet zeggen
    const v = (this.venster = maak('dialog'));
    v.id = 'munda';
    v.setAttribute('aria-labelledby', 'mundatitel');
    const kop = maak('header', v);
    this.terug = maak('button', kop, 'kaal terug');
    this.terug.onclick = () => (this.tab === 'beurs' ? this.beurs.terug() : this.sluitPand());
    this.titel = maak('h2', kop);
    this.titel.id = 'mundatitel';
    this.dicht = sluitknop(kop, () => v.close());
    // drie tabbladen: huizen, beleggen en de bank
    this.tabs = maak('div', v, 'tabs');
    this.tabs.setAttribute('role', 'group');
    this.tab = 'huis';
    this.tabknop = {};
    for (const naam of ['huis', 'beurs', 'bank']) {
      const k = (this.tabknop[naam] = maak('button', this.tabs));
      k.dataset.tab = naam;
      k.onclick = () => this.naarTab(naam);
    }
    const kas_ = maak('div', v, 'kas');
    this.saldo = maak('p', kas_);
    this.saldo.id = 'mundasaldo';
    this.innen = maak('button', kas_);
    this.innen.id = 'mundahuur';
    this.innen.onclick = () => this.inHuur();
    this.bericht = maak('p', v, 'bericht');
    this.bericht.setAttribute('role', 'status');
    this.lijst = maak('div', v);
    this.lijst.id = 'mundalijst';
    this.kaarten = {};
    for (const id of Object.keys(VASTGOED)) {
      const k = (this.kaarten[id] = maak('button', this.lijst, 'pandkaart'));
      k.dataset.vastgoed = id;
      foto(id, k);
      k.naam = maak('b', k);
      k.straat = maak('span', k);
      k.prijs = maak('strong', k);
      k.merk = maak('i', k);
      k.onclick = () => this.toonPand(id);
    }
    this.groot = maak('section', v);
    this.groot.id = 'mundapand';
    this.beurs = new Beursscherm(kas, v, {
      gekocht: () => {
        this.saldoBij();
        this.op.gekocht();
      },
      zeg: (zin) => (this.bericht.textContent = zin),
      titel: (naam) => {
        this.titel.textContent = naam || 'Munda';
        this.terug.hidden = !naam;
        this.tabs.hidden = !!naam;
      },
    });
    this.bank = new Bankscherm(kas, v, {
      gekocht: () => {
        this.saldoBij();
        this.op.gekocht();
      },
      zeg: (zin) => (this.bericht.textContent = zin),
    });
    this.uitleg = maak('p', v, 'uitleg');
    v.addEventListener('cancel', (e) => {
      if (this.tab === 'beurs' && this.beurs.terug()) return e.preventDefault();
      if (!this.pand) return;
      e.preventDefault();
      if (this.vraagt) this.annuleer();
      else this.sluitPand();
    });
    v.addEventListener('close', () => {
      this.pand = this.vraagt = null;
      this.beurs.weg();
      this.bank.weg();
    });
    bijTaal(() => this.ververs());
    document.body.append(v);
  }
  toon(id = null) {
    this.pand = id;
    this.vraagt = null;
    if (id) this.tab = 'huis';
    this.bericht.textContent = '';
    this.ververs();
    this.open(this.venster);
    if (this.tab !== 'huis') this[this.tab].toon();
    this.venster.scrollTop = 0;
  }
  /** wie = { pand: speler }; alleen opnieuw tekenen als er iets verandert */
  zetAnderen(wie) {
    this.anderen = wie;
    if (!this.venster.open || this.tab !== 'huis') return;
    const binnen = this.groot.contains(document.activeElement);
    if (this.vraagt && this.vraagt !== 'verkoop' && this.van(this.pand)) this.vraagt = null;
    this.ververs();
    if (binnen) this.groot.querySelector('.rij button:enabled')?.focus();
  }
  /** de andere speler van wie dit pand is; in Sandbox koop je alles */
  van(id) {
    return this.kas.sandbox || this.kas.bezitVastgoed(id) ? null : this.anderen[id];
  }
  /** Dezelfde eigenaars als op de koopkaarten en dezelfde voordeur als bij Naar dit pand. */
  kaartplekken(kleur) {
    return Object.keys(VASTGOED).map((id) => {
      const eigen = this.kas.bezitVastgoed(id),
        wie = this.van(id);
      return {
        ...plekBij(id),
        id,
        naam: this.naam(id),
        kleur: eigen ? kleur || '#087358' : wie?.kleur,
        status: eigen ? t('Van jou') : wie ? t('Van {0}', t(wie.naam)) : this.kas.sandbox ? t('Gratis') : t('Te koop'),
      };
    });
  }
  naarTab(naam) {
    this.tab = naam;
    this.pand = this.vraagt = null;
    this.bericht.textContent = '';
    this.beurs.weg();
    this.bank.weg();
    this.ververs();
    if (naam !== 'huis') this[naam].toon();
  }
  saldoBij() {
    const { kas } = this,
      ids = Object.keys(VASTGOED),
      mijn = ids.filter((id) => kas.bezitVastgoed(id)).length;
    this.saldo.textContent =
      this.tab === 'beurs'
        ? kas.sandbox
          ? t('Sandbox: aandelen zijn gratis en leveren niets op.')
          : t('Je hebt {0}.', this.geld(kas.geld))
        : this.tab === 'bank'
          ? kas.sandbox
            ? t('Sandbox: alles is gratis, zonder huur.')
            : t('Je hebt {0}.', this.geld(kas.geld))
          : kas.sandbox
            ? t('Sandbox: alles is gratis, zonder huur.')
            : t('Je hebt {0}. Van jou: {1} van {2} panden.', this.geld(kas.geld), mijn, ids.length);
  }
  geld(som) {
    return '€' + som.toLocaleString(huidig() === 'en' ? 'en-GB' : 'nl-NL');
  }
  naam(id) {
    return t(VASTGOED[id].naam);
  }
  ververs() {
    const { kas, pand } = this,
      ids = Object.keys(VASTGOED),
      mijn = ids.filter((id) => kas.bezitVastgoed(id)).length;
    this.titel.textContent = pand ? this.naam(pand) : 'Munda';
    this.terug.textContent = t('Terug');
    this.terug.hidden = !pand;
    this.dicht.setAttribute('aria-label', t('Sluiten'));
    this.tabs.hidden = !!pand;
    this.tabs.setAttribute('aria-label', t('Huizen, beleggen of bank'));
    this.tabknop.huis.textContent = t('Huizen');
    this.tabknop.beurs.textContent = t('Beleggen');
    this.tabknop.bank.textContent = t('Bank');
    for (const [naam, k] of Object.entries(this.tabknop)) k.setAttribute('aria-pressed', this.tab === naam);
    this.saldoBij();
    if (this.tab !== 'huis') {
      for (const el of [this.innen, this.lijst, this.groot, this.uitleg]) el.hidden = true;
      const scherm = this[this.tab];
      if (!scherm.el.hidden) scherm.ververs();
      return;
    }
    this.uitleg.hidden = false;
    const huur = kas.huurBeschikbaar();
    this.innen.hidden = kas.sandbox || !mijn;
    this.innen.disabled = !huur;
    this.innen.textContent = huur ? t('Huur innen: {0}', this.geld(huur)) : t('Huur van vandaag is binnen');
    this.lijst.hidden = !!pand;
    this.groot.hidden = !pand;
    this.uitleg.textContent = kas.sandbox
      ? t('Kopen en verhuren is een spel. De prijzen zijn verzonnen.')
      : t('Kopen en verhuren is een spel. De prijzen zijn verzonnen. Huur krijg je een keer per dag.');
    for (const id of ids) this.kaart(id);
    if (pand) this.tekenPand(pand);
  }
  kaart(id) {
    const k = this.kaarten[id],
      { prijs, buurt } = VASTGOED[id],
      { kas } = this,
      eigen = kas.bezitVastgoed(id),
      tekort = kas.sandbox ? 0 : Math.max(0, prijs - kas.geld);
    k.classList.toggle('eigen', eigen);
    k.naam.textContent = this.naam(id);
    k.straat.textContent = buurt;
    k.prijs.textContent = eigen
      ? kas.sandbox
        ? ''
        : t('{0} huur per dag', this.geld(kas.huurVan(id)))
      : kas.sandbox
        ? t('Gratis')
        : this.geld(prijs);
    const wie = this.van(id);
    k.merk.style.setProperty('--speler', wie?.kleur || '');
    k.merk.classList.toggle('ander', !!wie);
    k.merk.textContent = eigen
      ? t('Van jou')
      : wie
        ? t('Van {0}', t(wie.naam))
        : tekort
          ? t('Nog {0} nodig', this.geld(tekort))
          : t('Te koop');
  }
  toonPand(id) {
    this.pand = id;
    this.bericht.textContent = '';
    this.ververs();
    this.venster.scrollTop = 0;
    this.groot.querySelector('button')?.focus();
  }
  sluitPand() {
    const id = this.pand;
    this.pand = this.vraagt = null;
    this.bericht.textContent = '';
    this.ververs();
    this.kaarten[id]?.focus();
  }
  tekenPand(id) {
    const { kas, groot } = this,
      { prijs, buurt } = VASTGOED[id],
      eigen = kas.bezitVastgoed(id),
      wie = this.van(id),
      tekort = kas.sandbox ? 0 : Math.max(0, prijs - kas.geld);
    groot.replaceChildren();
    foto(id, groot);
    const feit = maak('dl', groot),
      regel = (naam, wat) => {
        const r = maak('div', feit);
        maak('dt', r, null, naam);
        maak('dd', r, null, wat);
      };
    regel(t('Adres'), t('{0}, Maartensdijk', buurt));
    if (!kas.sandbox) {
      regel(eigen ? t('Verkoop levert op') : t('Prijs'), this.geld(eigen ? kas.verkoopprijs(id) : prijs));
      regel(t('Huur per dag'), this.geld(kas.huurVan(id)));
    }
    const schuld = eigen && !kas.sandbox && kas.bank.hypotheek(id)?.rest;
    if (wie) regel(t('Eigenaar'), t(wie.naam));
    if (schuld) regel(t('Hypotheek'), this.geld(schuld));
    const rij = maak('div', groot, 'rij');
    if (this.vraagt === 'hypotheek') return this.tekenHypotheek(id, rij);
    if (this.vraagt) {
      const koop = this.vraagt === 'koop';
      maak(
        'p',
        rij,
        null,
        kas.sandbox
          ? this.naam(id)
          : koop
            ? t('Kopen voor {0}? Je houdt {1} over.', this.geld(prijs), this.geld(kas.geld - prijs))
            : schuld
              ? t(
                  'Verkopen voor {0}? Daar gaat {1} hypotheek van af. Wat je verbouwde is dan ook weg.',
                  this.geld(kas.verkoopprijs(id)),
                  this.geld(schuld),
                )
              : t('Verkopen voor {0}? Wat je verbouwde is dan ook weg.', this.geld(kas.verkoopprijs(id))),
      );
      const ja = maak('button', rij, null, koop ? t('Kopen') : t('Verkopen')),
        nee = maak('button', rij, 'kaal', t('Annuleren'));
      ja.onclick = () => this.doe();
      nee.onclick = () => this.annuleer();
      return;
    }
    const knop = maak('button', rij, eigen ? 'kaal' : null, eigen ? t('Verkopen') : t('Koop dit pand'));
    knop.dataset.doe = eigen ? 'verkoop' : 'koop';
    knop.disabled = !!wie || (!eigen && tekort > 0);
    knop.onclick = () => this.vraag(eigen ? 'verkoop' : 'koop');
    if (!eigen && !wie && kas.bank.magHypotheek) {
      const { inleg } = kas.bank.aanbod(prijs, LOOPTIJD.hypotheek[0]),
        k = maak('button', rij, 'kaal', t('Koop met hypotheek'));
      k.dataset.doe = 'hypotheek';
      k.disabled = kas.geld < inleg;
      if (k.disabled) k.title = t('Je legt zelf {0} in.', this.geld(inleg));
      k.onclick = () => this.vraag('hypotheek');
    }
    const naar = maak('button', rij, eigen ? null : 'kaal', t('Breng me erheen'));
    naar.dataset.doe = 'naar';
    naar.onclick = () => {
      this.venster.close();
      this.op.naar(id);
    };
    if (eigen) rij.append(knop);
    if (wie) maak('p', rij, null, t('Dit pand is van {0}. Verkoopt die het, dan kun jij het kopen.', t(wie.naam)));
    else if (tekort && !eigen) maak('p', rij, null, t('Je hebt nog {0} nodig.', this.geld(tekort)));
    if (eigen) this.tekenWerk(id);
    else if (!wie) maak('p', groot, null, t('Koop je dit pand, dan komt er een bord bij en kun je het verbouwen.'));
  }
  /** hoeveel leg je in, en wat kost het per speldag */
  tekenHypotheek(id, rij) {
    const { kas } = this,
      { prijs } = VASTGOED[id],
      L = LOOPTIJD.hypotheek.map((n) => kas.bank.aanbod(prijs, n));
    maak(
      'p',
      rij,
      null,
      t(
        'Je betaalt nu {0} en leent {1}. Let op: een speldag is een kwartier spelen, en huur krijg je maar een keer per echte dag. Hoe wil je het terugbetalen?',
        this.geld(L[0].inleg),
        this.geld(L[0].som),
      ),
    );
    for (const { n, per } of L) {
      const k = maak('button', rij, null, t('{0} speldagen, {1} per speldag', n, this.geld(per)));
      k.dataset.termijnen = n;
      k.onclick = () => this.doe(n);
    }
    maak('button', rij, 'kaal', t('Annuleren')).onclick = () => this.annuleer();
  }
  /** wat je aan een eigen pand kunt verbouwen */
  tekenWerk(id) {
    const { kas, groot } = this,
      nu = kas.staat.verbouwd[id] || {};
    maak('h3', groot, null, t('Verbouwen'));
    const lijst = maak('ul', groot, 'verbouw');
    for (const [wat, keus] of Object.entries(keuzes(id))) {
      const li = maak('li', lijst),
        tekst = maak('div', li),
        [naam, uitleg] = WERK[wat](id),
        prijs = kas.verbouwprijs(id, wat),
        extra = Math.ceil(VASTGOED[id].huur * VERBOUW[wat].huur);
      maak('b', tekst, null, naam);
      maak('span', tekst, null, uitleg);
      if (!kas.sandbox)
        maak(
          'span',
          tekst,
          'geld',
          nu[wat]
            ? t('Klaar, {0} extra huur per dag', this.geld(extra))
            : t('{0}, levert {1} extra huur per dag', this.geld(prijs), this.geld(extra)),
        );
      const knoppen = maak('div', li, 'kleuren');
      for (const k of keus) {
        const b = maak('button', knoppen);
        b.dataset.werk = wat + '-' + k;
        if (keus.length > 1) {
          b.className = 'kleur';
          b.style.setProperty('--kleur', KLEUR[wat][k]);
          b.title = NAAM[k]();
          b.setAttribute('aria-label', naam + ': ' + NAAM[k]());
          b.setAttribute('aria-pressed', nu[wat] === k);
          b.disabled = kas.geld < prijs && !kas.sandbox;
        } else {
          b.textContent = nu[wat] ? t('Klaar') : t('Doen');
          b.disabled = !!nu[wat] || (kas.geld < prijs && !kas.sandbox);
        }
        b.onclick = () => this.verbouw(id, wat, k);
      }
    }
    maak('p', groot, null, t('Na de eerste keer is een andere kleur gratis.'));
  }
  verbouw(id, wat, keus) {
    if (!this.kas.verbouw(id, wat, keus)) return;
    this.ververs();
    this.bericht.textContent = t('Klaar! Ga kijken in het dorp.');
    this.op.veranderd();
    this.op.gekocht();
    this.groot.querySelector(`[data-werk="${wat}-${keus}"]`)?.focus();
  }
  inHuur() {
    const som = this.kas.huurinkomsten();
    this.ververs();
    if (!som) return;
    this.bericht.textContent = t('Je ontvangt {0} huur.', this.geld(som));
    this.op.gekocht();
    this.dicht.focus();
  }
  vraag(wat) {
    this.vraagt = wat;
    this.bericht.textContent = '';
    this.ververs();
    this.groot.querySelector('.rij .kaal')?.focus();
  }
  annuleer() {
    this.vraagt = null;
    this.ververs();
    this.groot.querySelector('.rij button')?.focus();
  }
  doe(n) {
    const { pand: id, vraagt } = this,
      gelukt =
        !(vraagt !== 'verkoop' && this.van(id)) &&
        (vraagt === 'koop'
          ? this.kas.koopVastgoed(id)
          : vraagt === 'hypotheek'
            ? this.kas.koopMetHypotheek(id, n)
            : this.kas.verkoopVastgoed(id));
    this.vraagt = null;
    this.ververs();
    this.bericht.textContent = !gelukt
      ? t('Dat lukt niet. Heb je genoeg geld?')
      : vraagt !== 'verkoop'
        ? t('{0} is van jou!', this.naam(id))
        : t('{0} is verkocht.', this.naam(id));
    if (gelukt) {
      if (vraagt !== 'verkoop') this.op.kocht?.(id);
      this.op.veranderd();
      this.op.gekocht();
    }
    this.groot.querySelector('.rij button')?.focus();
  }
}
