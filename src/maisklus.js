// De maïsmissie op het scherm. Aankoppelen en kiepen gaan net als bij de gewone kipper. Je kunt wisselen tussen de trekker met de
// kipper en de hakselaar; de andere machine rijdt dan een personeelslid van het spel.
import { Hakselaar } from './hakselaar.js';
import { stip } from './maaiklus.js';
import { Kipklus, HULP } from './kipklus.js';
import { Bijrijder } from './bijrijder.js';
import { Hakselteam } from './hakselteam.js';
import { Maiskipper } from './maiskipper.js';
import { Maiswerk } from './maiswerk.js';
import { Maisbeeld } from './maisbeeld.js';
import { Kuilbeeld } from './kuilbeeld.js';
import { Kuilplaat, wand } from './kuilplaat.js';
import { GRASKUIL, KUIL, LAADPLEK } from './maisplek.js';
import { Oogster } from './oogster.js';
import { laadModel } from './voertuig.js';
import { knopzin } from './knopzin.js';
import { CHAUFFEUR, MISSIES } from './progressie.js';
import { t } from './taal.js';

const BIJ = 9, // zo dicht bij de hakselaar kun je instappen
  WISSEL = '<path d="M4 8h13l-3.500-3.500M20 16H7l3.500 3.500"/>',
  BUIS = '<path d="M4 20h9v-5H4zM8 15V9c0-4 9-5 12-1"/><path d="M20 12v7M17.5 16.500l2.500 2.500 2.500-2.500"/>',
  BEK = '<path d="M3 17h18M5 17l2-6M12 17v-7M19 17l-2-6"/><path d="M8 6h8l2 4H6z"/>';
/** uitleg onderin, met wisselen erbij */
const uitleg = (knop, wissel, los, zelf) => ({
  toetsen: [['E', knop], ['Q', wissel], ...HULP.toetsen.slice(1, 4), ...los.map((w) => ['B', w]), HULP.toetsen.at(-1)],
  tik: [
    [zelf ? 'Bek' : 'Kiepen', knop],
    [zelf ? 'Trekker' : 'Hakselen', wissel],
    [zelf ? 'Buis' : 'Afkoppelen', los[0]],
    HULP.tik.at(-1),
  ],
  pad: [['RB', knop], ['LB', wissel], ...HULP.pad.slice(1, 3), ...(zelf ? [['Kruisje rechts', los[0]]] : [])],
});
const TREKKER = {
    hulp: uitleg('kiepen of laten zakken', 'zelf in de hakselaar', ['kipper afkoppelen']),
    knop: 'Kiepen of laten zakken',
    kort: 'Kiepen',
    wissel: 'Zelf in de hakselaar',
    wisselkort: 'Hakselen',
    kar: null,
  },
  HAKSELAAR = {
    hulp: uitleg('bek omlaag of omhoog', 'terug naar de trekker', ['buis omlaag of omhoog'], true),
    knop: 'Bek omlaag of omhoog',
    kort: 'Bek',
    wissel: 'Terug naar de trekker',
    wisselkort: 'Trekker',
    kar: 'Buis omlaag of omhoog',
    karteken: BUIS,
    teken: BEK,
  };

export class Maisklus extends Kipklus {
  constructor(app) {
    super(app, { model: 'gelekipper', Soort: Maiskipper, vak: 'm_maisvak' });
    Object.assign(this.wat.zin, {
      vullen: ['Vul de kipper eerst naast de maïshakselaar.', 3000],
      kuil: ['Los alleen op de kuilplaat bij het erf, in het vak met maïs.', 3800],
      leeg: ['Maïs afgeleverd! Haal een nieuwe vracht op.', 5000],
      tik: ['Rijd naar Maïsakker op de kaart. Rijd langzaam naast de hakselaar.', 6500],
      pad: ['Rijd naar Maïsakker op de kaart. Rijd langzaam naast de hakselaar.', 6500],
      toets: ['Rijd naar Maïsakker op de kaart. Rijd langzaam naast de hakselaar.', 6500],
    });
    Object.assign(TREKKER, { teken: this.wat.teken });
    Object.assign(this.wat, TREKKER);
    this.wissels = WISSEL; // het teken op de knop om te wisselen
    this.missie = document.createElement('small');
    this.missie.className = 'baalmissie';
    this.vak.append(this.missie);
    // de knop om iemand in te huren staat bij de wagen die jij rijdt, zie toonHuur
    const k = (this.huurknop = document.createElement('button'));
    k.id = 'd_huur';
    k.type = 'button';
    k.hidden = true;
    k.onclick = () => {
      this.huurIn();
      k.blur();
    };
    this.vak.append(k);
  }
  /** wel of geen chauffeur op de tweede trekker; geeft of er iets te kiezen was */
  huurIn() {
    const { team } = this;
    if (!team?.kan) return false;
    team.huur = !team.huur;
    team.wacht = 0;
    this.melding(
      !team.huur
        ? t('Je chauffeur stopt. Een volle wagen brengt hij nog weg.')
        : this.kas?.()
          ? t(
              'Je chauffeur komt eraan. Hij krijgt €{0} per vracht, jij houdt €{1} over.',
              CHAUFFEUR,
              MISSIES.gelekipper.loon - CHAUFFEUR,
            )
          : t('Je chauffeur komt eraan. In de sandbox kost hij niets.'),
      5000,
    );
    this.toonHuur();
    return true;
  }
  /** elke hele vracht van je chauffeur wordt meteen afgerekend */
  loon() {
    const n = Math.floor(this.W.ingehuurd + 1e-4) - (this.afgerekend || 0);
    if (n <= 0) return;
    this.afgerekend = (this.afgerekend || 0) + n;
    const over = this.kas?.()?.ingehuurd(n);
    if (over)
      this.melding(
        t(
          'Je chauffeur loste {0}. Hij krijgt €{1}, jij houdt €{2} over.',
          n === 1 ? t('1 vracht') : t('{0} vrachten', n),
          n * CHAUFFEUR,
          over,
        ),
        4500,
      );
  }
  toonHuur() {
    const { team, mais, huurknop: k } = this,
      kan = team.kan;
    if (k.hidden === kan) k.hidden = !kan;
    if (!kan) return;
    const vak = mais.mijn === this.W ? this.vak : this.raapvak;
    if (vak && k.parentNode !== vak) vak.append(k);
    const zin =
      (team.huur
        ? t('Chauffeur stoppen')
        : this.kas?.()
          ? t('Chauffeur: €{0} per vracht', CHAUFFEUR)
          : t('Chauffeur erbij')) + (this.tik ? '' : this.pad() ? ' (↑)' : ' (N)');
    if (k.textContent !== zin) k.textContent = zin;
    k.setAttribute('aria-pressed', team.huur);
  }
  async laad() {
    const { M } = this,
      land = M.weiland;
    const [m, trekker, hakselaar, mens] = await Promise.all(
      ['gelekipper', 'trekker', 'hakselaar', 'leven'].map((n) => laadModel(M.L, n)),
    );
    this.land = land;
    this.W = new Maiskipper(M, m, trekker, land, { zeg: (wat) => this.zeg(wat) });
    this.H = new Hakselaar(M, hakselaar);
    this.H.bestuurder(mens);
    this.mais = new Maiswerk(this.H, this.W);
    this.O = this.R.erbij(new Oogster(M, this.H));
    this.hulpje = new Bijrijder(M, this.W, this.H, this.mais);
    this.team = new Hakselteam(this);
    if (M.sc) this.beeld = new Maisbeeld(M, this.mais);
    const plaat = (M.kuilplaat = new Kuilplaat()),
      oud = M.muurBij;
    M.muurBij = (x, z, h) => wand(x, z, h) || !!oud?.(x, z, h);
    // alles wat over de kuil rijdt drukt hem aan
    plaat.wagens = () => new Set([this.R.v, this.R.v?.aan, this.W.trekker, this.W].filter((v) => v && !v.vliegt));
    if (M.sc) M.leven.push((this.kuil = new Kuilbeeld(M, plaat)));
    M.leven.push(this.W, this.H);
    if (this.beeld) M.leven.push(this.beeld);
    this.klaar = true;
  }
  naarLand(land) {
    this.land = this.W.land = this.mais.hooi = land;
  }
  /** ook in de opraapwagen kan maïs; wat hij lost telt mee als je eigen maïs */
  neemRaap(raap) {
    this.mais.raap = raap;
    raap.op.mais = (n, voor) => this.W.telMee(n, 'mais', voor);
  }
  /** rijd jij de hakselaar? */
  get zelf() {
    return !!this.O && this.R.v === this.O;
  }
  /** van de trekker in de hakselaar of terug; de ander rijdt meteen verder. Geeft of er iets te wisselen was */
  wissel() {
    const { R, O } = this,
      trekker = this.mais?.mijn?.trekker;
    if (!O || R.wacht || R.uit || (!this.zelf && R.v && R.v !== trekker)) return false;
    if (this.zelf && !trekker) {
      this.melding(t('Er is nu geen trekker met een wagen bij je. Uitstappen kan gewoon.'), 3000);
      return true;
    }
    // te voet: alleen voor wie een trekker heeft
    if (!R.v && this.mag?.('hakselaar') === false) return true;
    const bezet = !this.zelf && this.samenwerk?.bezet;
    if (bezet) {
      this.melding(t('{0} rijdt de hakselaar al.', bezet), 3000);
      return true;
    }
    R.stapOver(this.zelf ? trekker : O);
    this.overgestapt?.();
    this.bijStuur();
    this.melding(
      t(
        this.zelf
          ? 'Jij rijdt de hakselaar. Rijd de maïs in, je collega’s rijden om de beurt naast je.'
          : 'Jij rijdt de trekker. Je collega neemt de hakselaar over.',
      ),
      5500,
    );
    return true;
  }
  /** terug op je eigen trekker, omdat een ander de hakselaar al had */
  terug(zin) {
    const trekker = this.mais.mijn?.trekker;
    if (trekker) this.R.stapOver(trekker);
    else this.R.klaar();
    this.overgestapt?.();
    this.bijStuur();
    this.melding(zin, 3500);
  }
  /** zit er iemand anders achter het stuur dan net? */
  bijStuur() {
    const { zelf, mais, hulpje, R, wat } = this;
    if (zelf === !!mais.zelf) return;
    const W = (hulpje.W = mais.wagen);
    mais.neemOver(zelf ? this.O : null);
    hulpje.stop();
    if (zelf) {
      this.O.wil = true;
      // de opraper gaat omhoog, en was je aan het lossen, dan maakt je collega dat af
      if (W.zetLos) W.wil = false;
      if (W.wil || W.lost || W.kiep > 0) hulpje.wat = 'lost';
    } else if (W.trekker && R.v !== W.trekker) W.trekker.motor = false;
    Object.assign(wat, zelf ? HAKSELAAR : TREKKER);
    this.anders?.();
  }
  /** te voet bij de hakselaar: instappen kan altijd */
  get dichtbij() {
    const { R, S, H } = this;
    return !!this.klaar && !R.v && !R.wacht && Math.hypot(S.x - H.x, S.z - H.z) < BIJ;
  }
  los(v) {
    if (!this.zelf) return super.los(v);
    this.buis();
    return false;
  }
  /** de uitwerppijp omlaag of omhoog */
  buis() {
    const { O, mais } = this;
    O.buis = !O.buis;
    document.querySelector('#d_kar').setAttribute('aria-pressed', O.buis);
    this.melding(
      t(
        !O.buis
          ? 'De buis gaat omhoog.'
          : mais.naastJe
            ? 'De buis gaat omlaag zodra de kipper weg is.'
            : 'De buis gaat omlaag. Voor de kipper komt hij vanzelf weer omhoog.',
      ),
      2600,
    );
  }
  koppel(v) {
    if (this.W.tweede) this.team.weg();
    return super.koppel(v);
  }
  zeg(wat) {
    // wat de tweede trekker doet hoef je niet te horen
    if (!this.W?.tweede) super.zeg(wat);
  }
  werk() {
    if (!this.zelf) return super.werk();
    if (this.andereBek) return this.wisselBek();
    this.O.wil = !this.O.wil;
    this.toon(true);
  }
  /** hoort er op dit land een andere bek aan? Dan wissel je hem met dezelfde knop */
  get andereBek() {
    const { hoort, soort } = this.mais;
    return !!hoort && hoort !== soort;
  }
  wisselBek() {
    const { mais, O } = this;
    mais.zetBek(!mais.gras);
    O.wil = true;
    this.toon(true);
    this.melding(
      t(
        mais.gras
          ? 'De grasbek zit eraan. Rijd over de zwaden gemaaid gras.'
          : 'De maïsbek zit eraan. Je kunt weer maïs hakselen.',
      ),
      5500,
    );
  }
  toon(aan) {
    super.toon(aan);
    if (aan && this.zelf) document.querySelector('#d_laad').classList.toggle('in', this.O.wil);
  }
  verder(dt) {
    const { W } = this;
    this.bijStuur();
    // maïs en gras gaan niet door elkaar: wat er nog in zit mag er dan eerst uit
    if (W.vol && W.inhoud !== this.mais.soort) W.volGeladen = true;
    this.team.tik(dt);
    this.loon();
    this.toonHuur();
    this.mais.tik(dt);
    this.beeld?.tik(dt);
    this.M.kuilplaat.tik(dt);
    this.kuil?.tik();
    const bij = this.dichtbij;
    if (bij && !this.wasBij && !this.tik)
      this.melding(
        t(this.pad() ? 'Druk op RB om in de hakselaar te stappen.' : 'Druk op E om in de hakselaar te stappen.'),
        4000,
      );
    this.wasBij = bij;
  }
  meet() {
    super.meet();
    // je ziet hoe vol de wagen is die nu naast je rijdt
    if (this.zelf || this.mais.opzij) this.teller.textContent = Math.ceil(this.mais.bak.vol * 100);
    const { kamerOpslag } = this.W;
    this.missie.textContent =
      (this.zelf ? this.zegZelf() : this.zegKipper()) +
      (kamerOpslag == null ? '' : ' · ' + t('Samen gelost: {0} vrachten', kamerOpslag.toFixed(1)));
    if (this.zelf) document.querySelector('#d_laad').classList.toggle('in', this.O.wil);
  }
  /** wat je nu moet doen als je zelf hakselt */
  zegZelf() {
    const { mais, hulpje, O } = this;
    if (this.andereBek)
      return t(mais.gras ? 'Hier hoort de maïsbek.' : 'Hier hoort de grasbek.') + ' ' + knopzin(this, 'Bek');
    if (mais.gras) return this.zegGras();
    if (mais.opEigen && !mais.eigen.telling[3]) return t('Hier staat nu geen maïs.');
    if (mais.opEigen && mais.stroom)
      return t('Hakselen: {0}% van de akker klaar', Math.floor(mais.eigen.gehaald * 100));
    if (mais.klaar && !mais.opEigen) return mais.zinLeeg?.() || t('De akker is klaar');
    if (mais.stroom) return t('Hakselen: {0}% van de akker klaar', Math.floor(mais.veld.deel * 100));
    if (hulpje.wijk || this.team.beurt) {
      // er is een wagen die kan laden
    } else if (hulpje.wat === 'heen' || hulpje.wat === 'weg')
      return t('De kipper is vol. Je collega brengt de maïs naar de kuilplaat.');
    else if (hulpje.wat === 'lost') return t('Je collega lost de maïs op de kuilplaat.');
    else if (hulpje.wat === 'terug') return t('Je collega komt terug met de lege kipper.');
    if (!hulpje.opLand()) return t('Rijd naar de maïs op de kaart');
    if (!mais.mijn) return t('Je collega’s komen eraan met de trekkers');
    if (!O.wil) return t('De bek is omhoog.') + ' ' + knopzin(this, 'Bek');
    if (O.stop && !mais.naastJe) return t('Wacht even, de kipper komt naast je rijden');
    return t('Rijd recht de maïs in');
  }
  /** en met de grasbek */
  zegGras() {
    const { mais, hulpje, O } = this;
    if (mais.stroom) return t('Gras hakselen');
    if (!hulpje.opLand()) return t('Rijd naar het hooiland achter de maïs');
    if (!hulpje.wijk && !this.team.beurt && ['heen', 'lost', 'terug'].includes(hulpje.wat))
      return t('Je collega brengt de vracht weg en komt zo terug.');
    if (!O.wil) return t('De bek is omhoog.') + ' ' + knopzin(this, 'Bek');
    if (O.stop && !mais.naastJe) return t('Wacht even, de kipper komt naast je rijden');
    return t('Rijd over een zwad gemaaid gras');
  }
  /** waar deze vracht heen moet */
  get kuilplek() {
    return this.W.inhoud === 'gras' ? GRASKUIL : KUIL;
  }
  /** wijst de kaart naar de kuil? Met een halve bak pas als je die kant op rijdt, of als er niets meer te laden is */
  get naarKuil() {
    const { W, H, mais } = this,
      k = this.kuilplek;
    if (W.volGeladen || W.wil || W.kiep > 0) return true;
    return (
      W.vol > 0.02 &&
      !mais.stroom &&
      (mais.klaar || Math.hypot(W.x - k.x, W.z - k.z) < Math.hypot(W.x - H.x, W.z - H.z))
    );
  }
  /** waar staat er maïs als je met de hakselaar onderweg bent? Is je eigen akker rijp, dan daar */
  get naarMais() {
    const { eigen } = this.mais;
    return eigen?.stap === 4 ? eigen : LAADPLEK;
  }
  zegKipper() {
    const { W, H } = this,
      kuil = this.naarKuil,
      doel = kuil ? this.kuilplek : H,
      afstand = Math.round(Math.hypot(W.x - doel.x, W.z - doel.z));
    return W.wil || W.kiep > 0
      ? t('Maïs lossen…')
      : kuil
        ? W.bijKuil
          ? t('Sta stil.') + ' ' + knopzin(this, 'Kiepen')
          : afstand < 15
            ? t('Rijd over de kuil en stop met de kipper midden tussen de wanden')
            : t('Kuilplaat: {0} m · volg de kaart', afstand)
        : this.mais.opEigen && !this.mais.stroom && !this.samenwerk?.bezet
          ? t('De hakselaar staat op je akker. Stap er zelf in met Q.')
          : this.mais.gras && !this.mais.stroom && !this.samenwerk?.bezet
            ? t('De grasbek zit eraan. Stap zelf in de hakselaar met Q.')
            : this.mais.klaar
              ? this.mais.zinLeeg?.() || t('De akker is klaar')
              : this.mais.stroom
                ? t('Maïs laden – rijd rustig mee')
                : this.mais.inDeWeg
                  ? t('Je staat voor de hakselaar. Ga opzij.')
                  : afstand < 25
                    ? t(
                        this.mais.terug
                          ? 'De hakselaar rijdt terug naar zijn baan.'
                          : this.mais.keert
                            ? 'De hakselaar keert. Keer mee en ga er weer naast rijden.'
                            : 'Rijd naast de hakselaar, op het kale stuk, in dezelfde richting',
                      )
                    : t('Maïsakker: {0} m · volg de kaart', afstand);
  }
  /** voor het missiekaartje: dezelfde zin, maar met de pijl erbij als je nog moet rijden */
  kaartje() {
    const { W, H } = this,
      kuil = this.naarKuil,
      doel = kuil ? this.kuilplek : H,
      ver = Math.hypot(W.x - doel.x, W.z - doel.z);
    if (W.wil || W.kiep > 0 || W.bijKuil || this.mais.stroom || ver < (kuil ? 15 : 25))
      return { zin: this.zegKipper() };
    return {
      zin: t(kuil ? 'Rijd met de volle bak naar de kuilplaat.' : 'Rijd naar de hakselaar op de maïsakker.'),
      naar: { x: doel.x, z: doel.z },
    };
  }
  mini(x, punt) {
    const { W, H } = this,
      // zelf op de hakselaar zie je waar de kipper is, of de weg naar de maïs
      doel = this.zelf
        ? !this.hulpje.opLand() && !this.mais.gras
          ? this.naarMais
          : this.mais.mijn || H
        : this.naarKuil
          ? this.kuilplek
          : H;
    stip(x, punt(doel.x, doel.z));
  }
}
