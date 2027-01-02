// Werken met de trekker op het scherm: knoppen, toetsen, uitleg, de teller en de stippen op de kaart. Balen halen zelf doet
// balen.js, maaien, harken, persen, kiepen en bemesten doen maaiklus.js, harkklus.js, persklus.js, kipklus.js en gierklus.js,
// tillen en stapelen met de voorlader laadklus.js.
import { Balen } from './balen.js';
import { Balenploeg } from './balenploeg.js';
import { Hooiploeg } from './hooiploeg.js';
import { Erfklus } from './erfklus.js';
import { Gierklus } from './gierklus.js';
import { Harkklus } from './harkklus.js';
import { Kipklus } from './kipklus.js';
import { Maisklus } from './maisklus.js';
import { Laadklus } from './laadklus.js';
import { Maaiklus } from './maaiklus.js';
import { Persklus } from './persklus.js';
import { Raapklus } from './raapklus.js';
import { knopzin, opKnop } from './knopzin.js';
import { t } from './taal.js';
import { LOSPLEK } from './baalopslag.js';
import { Baalplekken, blokkenVast, loon, PLEKKEN } from './baalplek.js';
import { Baalplekbeeld } from './baalplekbeeld.js';

const $ = (s) => document.querySelector(s);

/** uitleg onderin, zelfde vorm als HULP in app.js */
export const HULP = {
  toetsen: [
    ['E', 'baal laden met de kraan'],
    ['Q', 'kiepen en lossen'],
    ['W S', 'gas en rem'],
    ['A D', 'sturen, ook achteruit'],
    ['C', 'andere camera'],
    ['B', 'wagen afkoppelen'],
    ['X', 'uitstappen'],
  ],
  tik: [
    ['Inladen', 'baal laden'],
    ['Kiepen', 'kiepen en lossen'],
    ['Afkoppelen', 'balenwagen afkoppelen'],
    ['Links slepen', 'gas, rem en sturen'],
  ],
  pad: [
    ['RB', 'baal laden met de kraan'],
    ['LB', 'kiepen en lossen'],
    ['RT LT', 'gas en rem'],
    ['Linker stick', 'sturen, ook achteruit'],
    ['Kruisje rechts', 'wagen afkoppelen'],
  ],
};
const BALENHULP = Object.fromEntries(Object.entries(HULP).map(([k, l]) => [k, [...l]]));
/** app.js toont altijd HULP; welke regels daarin staan hangt af van wat er achter de trekker zit */
const kiesHulp = (B) => {
  for (const k in HULP) HULP[k].splice(0, HULP[k].length, ...B[k]);
};
// wat balen.js te melden heeft; de tweede is hoe lang het blijft staan
const ZIN = {
  geenkar: ['Koppel eerst de balenwagen aan.', 2600],
  stilstaan: ['Zet de trekker eerst stil.', 2000],
  ver: ['Hier ligt geen baal binnen bereik. Zet de kraan er vlakbij, links of rechts.', 4200],
  op: ['Verder ligt hier niets. Rijd naar de volgende baal.', 3200],
  vol: ['Wagen vol! Volg het groene schuuricoon en rijd door de grote open deur de schuur in.', 7500],
  schuurvol: ['De opslag in de schuur is vol. Deze lading past er niet meer bij.', 4200],
  stopt: ['De kraan stopt na deze baal.', 2000],
  weggereden: ['Blijf staan tot de kraan de baal vastheeft.', 3000],
  kraan: ['De kraan is nog bezig.', 2000],
  kiept: ['Wacht tot de vloer weer plat ligt.', 2000],
  leeg: ['Er liggen geen balen op de wagen.', 2200],
  geenplek: ['Achter de wagen is geen plek. Rijd een stukje naar voren.', 3600],
  vastgelopen: ['Niet alles paste erachter. Rijd een stukje naar voren en kiep nog een keer.', 4200],
};

export class Balenklus {
  /**
   * app = { M, R, G, tik, melding(tekst, ms), hulp(soort), pad() }: het dorp, de voertuigen, het geluid, of je een
   * aanraakscherm hebt, en hoe je iets op het scherm zet
   */
  constructor(app) {
    Object.assign(this, app);
    this.B = new Balen(this.M, {
      zeg: (...a) => this.zeg(...a),
      geluid: (wat, k, x, z) => this.G[wat](k, x, z),
    });
    this.BP = new Baalplekken(this.B);
    this.MK = new Maaiklus(app);
    this.HK = new Harkklus(app);
    this.PK = new Persklus({ ...app, B: this.B });
    this.KK = new Kipklus(app);
    this.GK = new Maisklus(app);
    Object.assign(this.GK, {
      losVan: (v) => this.maakVrij(v),
      zetTerug: (W) => this.EK.klaar && this.EK.E.zet(W.soort, W),
      anders: () => {
        this.toon();
        if (this.GK.zelf) this.hulp('balen');
      },
    });
    this.TK = new Gierklus(app);
    this.VK = new Laadklus({ ...app, B: this.B });
    this.RK = new Raapklus({ ...app, GK: this.GK });
    this.klussen = [this.MK, this.HK, this.PK, this.KK];
    this.EK = new Erfklus(app, this); // kiezen op het erf
    this.lijn = null; // { SM, verstopt, melding } voor samen spelen, zie balenploeg.js
    this.ploeg = null;
    this.volgende = null; // wat B hierna aankoppelt, een naam uit MACHINES in erf.js
    this.klaar = false;
    this.verteld = false; // de uitleg bij de eerste keer
    this.missie = document.createElement('small');
    this.missie.className = 'baalmissie';
    this.missie.setAttribute('aria-live', 'polite');
    $('#m_baalvak').append(this.missie);
    for (const [id, doe] of [
      ['#d_kar', () => this.wagen()],
      ['#d_laad', () => this.laden()],
      ['#d_los', () => this.lossen()],
    ]) {
      $(id).addEventListener('pointerdown', doe);
      $(id).addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }
  async laad() {
    await this.B.laad();
    blokkenVast(this.M.terrein);
    new Baalplekbeeld(this.M);
    this.klaar = true;
    this.toon();
  }
  /** de trekker waar je in zit, of niets */
  get trekker() {
    const v = this.R.v;
    // op de hakselaar rijdt je collega de trekker; de knoppen blijven die van de maïsklus
    if (this.GK.zelf) return this.GK.mais.mijn?.trekker || v;
    return this.klaar && v?.soort === 'trekker' ? v : null;
  }
  /** hangt er iets achter? */
  get hangt() {
    return this.metWagen || !!this.werktuig;
  }
  get metWagen() {
    const v = this.trekker;
    return !!v && this.B.trekker === v;
  }
  /** zijn de werktuigen voor het weiland er? */
  get allemaal() {
    return this.klussen.every((k) => k.klaar);
  }
  get metMaaier() {
    return this.MK.hangt(this.trekker);
  }
  get metHark() {
    return this.HK.hangt(this.trekker);
  }
  get metPers() {
    return this.PK.hangt(this.trekker);
  }
  /** de klus van de maaier, de hark, de pers of de kipper, als die erachter hangt */
  get werktuig() {
    if (this.GK.zelf) return this.GK;
    return this.klussen.find((k) => k.hangt(this.trekker)) || null;
  }
  /** wat je bij het weiland het eerst nodig hebt */
  get eerst() {
    const { MK, HK, PK } = this;
    if (!MK.bijLand(this.trekker)) return 'balen';
    MK.meet();
    if (MK.deel <= 0.9) return 'maaier';
    HK.meet();
    PK.meet();
    return HK.deel > 0.9 && PK.rij > 40 ? 'pers' : this.M.weiland.tel().hooi > 5000 ? 'hark' : 'balen';
  }
  // ---- wat de knoppen doen; ze geven terug of ze iets te doen hadden ----
  /** aankoppelen of afkoppelen; bij het weiland eerst de maaier, de hark of de pers, en na het afkoppelen de volgende */
  wagen(alleenLos) {
    const v = this.trekker,
      { MK, HK, PK, werktuig } = this;
    if (!v) return false;
    if (werktuig) {
      if (!werktuig.los(v)) return true;
      if (werktuig === MK) this.losgemaakt(t('De maaier staat los. Nog een keer koppelt de hark aan.'), 'hark');
      else if (werktuig === HK) this.losgemaakt(t('De hark staat los. Nog een keer koppelt de balenpers aan.'), 'pers');
      else if (werktuig === this.GK)
        this.losgemaakt(t('De VGM-kipper staat los. Nog een keer koppelt hij aan.'), 'gelekipper');
      else if (werktuig === this.TK)
        this.losgemaakt(t('De giertank staat los. Nog een keer koppelt hij aan.'), 'giertank');
      else if (werktuig === this.VK)
        this.losgemaakt(t('De voorlader staat los. Nog een keer koppelt hij aan.'), 'voorlader');
      else if (werktuig === this.RK)
        this.losgemaakt(t('De opraapwagen staat los. Nog een keer koppelt hij aan.'), 'opraapwagen');
      else if (werktuig === this.KK)
        this.losgemaakt(t('De kipper staat los. Nog een keer koppelt de maaier aan.'), 'maaier');
      else this.losgemaakt(t('De balenpers staat los. Nog een keer koppelt de balenwagen aan.'), 'balen');
      return true;
    }
    if (alleenLos && !this.metWagen) return false;
    return this.hangAan(this.metWagen || !this.allemaal ? 'balen' : (this.volgende ?? this.eerst));
  }
  /** een machine achter de trekker, met een naam uit MACHINES in erf.js */
  hangAan(wat) {
    const v = this.trekker,
      { MK, HK, PK, KK, GK, TK, VK, RK } = this;
    if (wat === 'balen') return this.balenwagen();
    if (v.snelheid > 1.5) return this.zeg('stilstaan') || true;
    const klus = {
      maaier: MK,
      hark: HK,
      pers: PK,
      kipper: KK,
      gelekipper: GK,
      giertank: TK,
      voorlader: VK,
      opraapwagen: RK,
    }[wat];
    if (!klus?.klaar) return false;
    if (klus.koppel(v)) {
      // Laat de meter en het missiekaartje direct zien wat er achter de trekker hangt.
      klus.meet();
      this.volgende = null;
      this.toon();
      this.hulp('balen');
    }
    return true;
  }
  losgemaakt(zin, volgende) {
    this.volgende = volgende;
    this.melding(zin, 2800);
    this.toon();
    this.hulp('trekker');
  }
  balenwagen() {
    const v = this.trekker,
      { B, R } = this;
    if (!v) return false;
    const w = B.wagen;
    if (this.metWagen) {
      if (!w.rustig || B.bezig) this.zeg(w.kiep || w.wilKiep ? 'kiept' : 'kraan');
      else if (v.snelheid > 0.6) this.zeg('stilstaan');
      else {
        B.koppel(null);
        v.zetKar(null);
        if (this.allemaal) this.losgemaakt(t('De balenwagen staat los. Nog een keer koppelt de kipper aan.'), 'kipper');
        else this.losgemaakt(t('De balenwagen staat los.'), null);
      }
      return true;
    }
    if (v.snelheid > 1.5) return this.zeg('stilstaan') || true;
    const staat = w.zichtbaar;
    B.koppel(v);
    if (!v.hang(w, staat)) {
      // hier past hij er niet achter: samen naar het dichtstbijzijnde rechte stuk weg
      const p = R.wegplek(v.x, v.z, v.kijk, v, v.h);
      if (!p) {
        B.koppel(null);
        v.zetKar(null);
        w.toon(staat);
        this.melding(t('Hier is geen plek voor de wagen. Rijd naar een recht stuk weg of het land in.'), 4200);
        return true;
      }
      v.neerzetten(...p);
    }
    R.R.begin(v);
    this.M.belVers = true;
    this.volgende = null;
    this.toon();
    this.hulp('balen');
    this.melding(
      t(
        this.tik
          ? 'De balen zijn de gele stippen op de kaart. Zet de wagen naast een baal en tik op Inladen.'
          : this.pad()
            ? 'De balen zijn de gele stippen op de kaart. Zet de wagen naast een baal en druk op RB.'
            : 'De balen zijn de gele stippen op de kaart. Zet de wagen naast een baal en druk op E.',
      ),
      6500,
    );
    return true;
  }
  /** alles eraf, voor als je iets anders gaat doen */
  los() {
    if (!this.hangt || this.GK.zelf) return;
    const v = this.trekker;
    (this.werktuig?.W || this.B).koppel(null);
    v.zetKar(null);
    this.toon();
  }
  /** wat er aan deze trekker hangt blijft los staan */
  maakVrij(v) {
    for (const k of this.klussen) if (k.W?.trekker === v) k.W.koppel(null);
    if (this.B.trekker === v) this.B.koppel(null);
    v.zetKar(null);
  }
  laden() {
    if (!this.trekker) return false;
    if (this.werktuig) this.werktuig.werk();
    else this.B.laden();
    return true;
  }
  lossen() {
    if (this.GK.klaar && [this.GK, this.RK].includes(this.werktuig)) return this.GK.wissel();
    const { werktuig } = this;
    if (!this.trekker || (werktuig && !werktuig.leg)) return false;
    if (werktuig) werktuig.leg();
    else this.B.lossen();
    return true;
  }
  /** toets ingedrukt; geeft of die hier iets betekent */
  toets(code) {
    if (code === 'KeyE' && this.GK.dichtbij) return this.GK.wissel();
    if (code === 'KeyB') return this.wagen();
    if (this.EK.toets(code)) return true;
    if (!this.hangt) return false;
    if (code === 'KeyE') return this.laden();
    if (code === 'KeyQ') return this.lossen();
    if (code === 'KeyN') return this.GK.huurIn();
    return false;
  }
  zeg(wat, n, over) {
    if (wat === 'geladen' || wat === 'kiepen') return;
    if (wat === 'gelost') {
      // op het erf van een boerderij: betaal() zegt zo wat het opbrengt
      if (this.BP.bij(this.B.wagen).ver < 12) return;
      return this.melding(t('{0} balen buiten gelost. Alleen lossen in of vlak voor de groene schuur telt.', n), 5500);
    }
    if (wat === 'binnen') {
      if (over) return this.melding(t('In de schuur: {0} afgeleverd, nog {1} in het land.', n, over), 4200);
      const { x, z } = this.B.wagen;
      if (this.G.c && this.G.aan) this.G.koe(x, z);
      return this.melding(t('Alle balen zijn binnen. Goed gewerkt!'), 6000);
    }
    const [zin, ms] = ZIN[wat];
    this.melding(t(zin), ms);
  }
  /** wat je bij de boerderijen hebt ingeleverd; kas = je geld uit progressie.js, of niets in de sandbox */
  betaal(kas) {
    for (const [i, n] of this.BP.verdiend.splice(0)) {
      const { id, naam } = PLEKKEN[i],
        eerste = kas && !kas.voltooid('boer_' + id),
        geld = kas?.beloon(n * loon(i), 'boer_' + id),
        wat = n === 1 ? t('1 baal afgeleverd bij {0}.', t(naam)) : t('{0} balen afgeleverd bij {1}.', n, t(naam));
      this.melding(
        !geld
          ? wat
          : wat +
              ' ' +
              (eerste
                ? t('Je verdient €{0}, met een extraatje voor de eerste keer.', geld)
                : t('Je verdient €{0}.', geld)),
        5500,
      );
    }
  }
  /** je bent net in de trekker gestapt */
  ingestapt() {
    this.toon();
    if (this.GK.zelf) {
      this.melding(
        t('Jij rijdt de hakselaar. Rijd naar de maïs op de kaart, dan komen je collega’s met de wagens.'),
        5500,
      );
      return this.hulp('balen');
    }
    if (!this.trekker) return;
    if (this.hangt) {
      if ([this.GK, this.RK].includes(this.werktuig) && !this.gewisseld) {
        this.gewisseld = true;
        this.melding(t('Zelf hakselen?') + ' ' + knopzin(this, 'Hakselen', ['Q', 'LB']), 5000);
      }
      return this.hulp('balen');
    }
    if (this.verteld) return;
    this.verteld = true;
    this.melding(
      t(
        this.tik
          ? 'Balen halen? Tik op Koppelen om de balenwagen aan te hangen.'
          : this.pad()
            ? 'Balen halen? Koppel met kruisje rechts de balenwagen aan.'
            : 'Balen halen? Druk op B om de balenwagen aan te koppelen.',
      ),
      5200,
    );
  }
  /** knoppen en teller laten zien of weghalen */
  toon() {
    const v = this.trekker,
      { hangt, metWagen, werktuig } = this,
      wat = werktuig?.wat,
      knop = $('#d_laad');
    $('#d_kar').hidden = !v;
    // op de hakselaar laat deze knop de uitwerppijp zakken
    const kar = $('#d_kar');
    this.karTeken ||= [kar.firstElementChild.innerHTML, kar.dataset.nlarialabel || kar.getAttribute('aria-label')];
    kar.firstElementChild.innerHTML = wat?.kar ? wat.karteken : this.karTeken[0];
    kar.dataset.nlarialabel = wat?.kar || this.karTeken[1];
    kar.setAttribute('aria-label', t(kar.dataset.nlarialabel));
    kar.setAttribute('aria-pressed', wat?.kar ? this.GK.O.buis : hangt);
    knop.hidden = !hangt;
    $('#m_baalvak').hidden = !metWagen;
    this.wisselknop(metWagen, werktuig?.wissels && werktuig);
    $('#m_kan').hidden = true;
    knop.classList.remove('kan', 'in');
    // dezelfde grote knop doet het werk van wat er achter hangt
    this.teken ||= knop.firstElementChild.innerHTML;
    knop.firstElementChild.innerHTML = wat ? wat.teken : this.teken;
    knop.dataset.nlarialabel = wat?.knop || 'Baal laden';
    knop.setAttribute('aria-label', t(knop.dataset.nlarialabel));
    const hulp = wat?.hulp || BALENHULP;
    kiesHulp(hulp);
    for (const k of this.klussen) if (k.klaar) k.toon(k === werktuig);
    document.body.classList.toggle('boert', !!v);
    document.body.classList.toggle('balen', hangt);
    this.stand = '';
    this.opKnoppen();
    // een andere machine, dus ook andere uitleg
    if (hangt && hulp !== this.uitleg) this.hulp('balen');
    this.uitleg = hangt ? hulp : null;
  }
  /** wat elke knop nu doet staat eronder */
  opKnoppen() {
    const { werktuig, hangt } = this,
      wat = werktuig?.wat;
    opKnop($('#d_kar'), wat?.kar ? 'Buis' : hangt ? 'Afkoppelen' : 'Koppelen');
    opKnop($('#d_laad'), werktuig ? werktuig.kort : 'Inladen');
    opKnop($('#d_los'), (werktuig?.wissels && wat.wisselkort) || 'Kiepen');
  }
  /** de tweede knop: de balenwagen lossen, bij de maïs van machine wisselen, of een baal neerleggen met de voorlader */
  wisselknop(metWagen, klus) {
    const knop = $('#d_los'),
      teken = knop.firstElementChild;
    this.lostTeken ||= [teken.innerHTML, knop.dataset.nlarialabel || knop.getAttribute('aria-label')];
    knop.hidden = !metWagen && !klus;
    teken.innerHTML = klus ? klus.wissels : this.lostTeken[0];
    knop.dataset.nlarialabel = klus ? klus.wat.wissel : this.lostTeken[1];
    knop.setAttribute('aria-label', t(knop.dataset.nlarialabel));
    if (klus) knop.classList.remove('in', 'kan');
  }
  /** je bent nu op dit hooiland: daar werken alle machines */
  naarLand(land) {
    for (const k of [...this.klussen, this.GK, this.RK]) if (k?.klaar) k.naarLand?.(land);
  }
  /** elk beeld, nadat de trekker heeft gereden */
  beweeg(dt) {
    if (!this.klaar) return;
    const { B } = this;
    B.tik(dt);
    this.BP.tik(dt);
    if (this.lijn?.SM.aan) this.ploeg ||= new Balenploeg(this, this.lijn.SM, this.lijn);
    this.ploeg?.tik(dt);
    // het weiland komt later dan de balen; zonder maaier kun je nog wel balen halen
    if (!this.maaiT && this.M.weiland)
      this.maaiT = Promise.all([
        ...this.klussen.map((k) => k.laad()),
        this.GK.laad().catch((e) => console.warn('maïsmissie niet geladen', e)),
        this.TK.laad().catch((e) => console.warn('giertank niet geladen', e)),
        this.VK.laad().catch((e) => console.warn('voorlader niet geladen', e)),
        this.RK.laad().catch((e) => console.warn('opraapwagen niet geladen', e)),
      ]).then(
        () => {
          for (const k of [this.GK, this.TK, this.VK, this.RK]) if (k.klaar) this.klussen.push(k);
          B.werktuigen = this.klussen.map((k) => k.W);
          if (this.GK.klaar) B.werktuigen.push(this.GK.H);
          if (this.GK.klaar && this.RK.klaar) this.GK.neemRaap(this.RK.W);
          this.EK.begin();
        },
        (e) => console.warn('maaier, hark, pers of kipper niet geladen', e),
      );
    for (const k of this.klussen) k.beweeg(dt);
    if (this.ploeg && this.allemaal) this.hooi ||= new Hooiploeg(this, this.lijn.SM, this.lijn);
    this.hooi?.tik(dt);
    this.EK.tik(dt);
    if (this.tik && this.trekker) this.opKnoppen();
    if (!this.metWagen) return;
    const afstand = Math.round(Math.hypot(B.wagen.x - LOSPLEK.x, B.wagen.z - LOSPLEK.z) / 5) * 5;
    const boer = this.BP.bij(B.wagen);
    const stap = B.aantal
      ? B.losKlaar || boer.goed
        ? knopzin(this, 'Kiepen', ['Q', 'LB'])
        : afstand < 25
          ? t('Rijd de schuur in')
          : boer.ver < 45 && boer.ver < afstand
            ? t('Rijd hier achteruit het beton op')
            : t('Groene schuur: {0} m', afstand)
      : t('Laad balen (gele stippen)');
    const bericht = t('Binnen: {0}/8 · {1}', Math.min(B.binnen, 8), stap);
    if (this.missie.textContent !== bericht) this.missie.textContent = bericht;
    const kan = B.bereik && !B.laadt && !B.wagen.wilKiep ? 1 : 0,
      los = !!B.aantal && !B.wagen.wilKiep && (B.losKlaar || boer.goed),
      nu = `${B.aantal} ${kan} ${B.laadt} ${B.wagen.wilKiep} ${los}`;
    if (nu === this.stand) return;
    this.stand = nu;
    $('#m_baal').textContent = B.aantal;
    $('#d_laad').classList.toggle('kan', !!kan);
    $('#d_laad').classList.toggle('in', B.laadt);
    $('#d_los').classList.toggle('in', B.wagen.wilKiep);
    $('#d_los').classList.toggle('kan', los);
    $('#m_kan').hidden = !kan || this.tik;
    $('#m_kan kbd').textContent = this.pad() ? 'RB' : 'E';
  }
  /** voor geluid.js: hoe hard werkt de hydrauliek, en waar */
  get klank() {
    const w = this.klaar && this.B.wagen;
    for (const { klank } of this.klussen) if (klank) return klank;
    return w && w.werkt ? { x: w.x, z: w.z, k: w.werkt } : null;
  }
  // ---- kaart ----
  /** stippen op de minikaart; x = canvas, punt(x, z) geeft waar dat is, maat = breedte van het vlak */
  mini(x, punt, maat) {
    if (!this.trekker) return;
    if (this.werktuig && this.werktuig !== this.VK) return this.werktuig.mini(x, punt);
    const { B } = this,
      stip = (p, r, kleur) => {
        x.beginPath();
        x.arc(...p, r, 0, 7);
        x.fillStyle = kleur;
        x.fill();
        x.lineWidth = 2.5;
        x.strokeStyle = '#5b4300';
        x.stroke();
      };
    for (const b of B.L) {
      if (b.waar !== 'ligt' || b.laag || B.thuis(b) || b.geleverd) continue;
      const p = punt(b.p.x, b.p.z);
      if (p[0] > -8 && p[1] > -8 && p[0] < maat + 8 && p[1] < maat + 8) stip(p, 6, '#ffc93c');
    }
    // de schuur en de boerderijen; met een lading staat de schuur ook aan de rand van het kaartje als hij verder weg is
    const m = maat / 2,
      huis = (plek, kleur, ook) => {
        const p = punt(plek.x, plek.z),
          ver = Math.max(Math.abs(p[0] - m), Math.abs(p[1] - m)) / (m - 20);
        if (ver > 1 && !ook) return;
        x.save();
        x.translate(...(ver > 1 ? [m + (p[0] - m) / ver, m + (p[1] - m) / ver] : p));
        x.beginPath();
        x.moveTo(-13, 12);
        x.lineTo(-13, -3);
        x.lineTo(0, -14);
        x.lineTo(13, -3);
        x.lineTo(13, 12);
        x.closePath();
        x.fillStyle = kleur;
        x.strokeStyle = '#fff';
        x.lineWidth = 4;
        x.stroke();
        x.fill();
        x.restore();
      };
    const over = B.aantal || this.VK.W?.baal,
      { i: naast } = this.BP.dichtst(this.trekker.x, this.trekker.z);
    for (const [i, p] of PLEKKEN.entries()) huis(p, '#b5651d', over && naast === i);
    huis(LOSPLEK, '#1f7a3f', !!B.aantal);
  }
  /** plekken voor de grote kaart: [x, noord] van alle balen op de grond */
  stippen() {
    return this.klaar
      ? this.B.L.filter((b) => b.waar === 'ligt' && !b.laag && !this.B.thuis(b) && !b.geleverd).map((b) => [
          b.p.x,
          -b.p.z,
        ])
      : [];
  }
}
