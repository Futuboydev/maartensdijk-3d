// Wat er bij een missie hoort: je naar het begin brengen, en zeggen wat je nu moet doen en waarheen. Het venster en het kaartje
// in beeld staan in missies.js.
import { LOSPLEK } from './baalopslag.js';
import { NODIG } from './akkerklus.js';
import { start } from './akkerplek.js';
import { START as ERF, MACHINES } from './erf.js';
import { FABRIEK, ingangen } from './ingangen.js';
import { DEUR as BAKKER } from './bakker.js';
import { DEUR as BLOEMIST } from './bloemist.js';
import { DEUR as BIBLIOTHEEK } from './bibliotheek.js';
import { DEUR as TANKSTATION } from './tankstation.js';
import { DEUR as FIETSENMAKER } from './fietsenmaker.js';
import { DEUR as DIERENARTS } from './dierenarts.js';
import { DEUR as IJSSALON } from './ijssalon.js';
import { DEUR as PANNENKOEK } from './pannenkoek.js';
import { DEUR as DROGIST } from './drogist.js';
import { DEUR as KLEDINGWINKEL } from './kledingwinkel.js';
import { DEUR as EETHUIS } from './eethuis.js';
import { DEUR as SLAGERSWINKEL } from './slagerswinkel.js';
import { DEUR as BOEKWINKEL } from './boekwinkel.js';
import { DEUR as KAPPER } from './kapper.js';
import { DEUR as SNACKBAR } from './snackbar.js';
import { DEUR as SUPERMARKT } from './supermarkt.js';
import { DEUR as MELKSTAL } from './stal.js';
import { bij as bijIglo, DRAAI, KAR } from './kalfjes.js';
import { START as BIJ_DE_WEI } from './kudde.js';
import { DEUR as SCHUUR } from './schuur.js';
import { DEUR as WAGENBOUW } from './wagenbouw.js';
import { DEUR } from './slagerij.js';
import { DEUR as DORPSKERK } from './kerk.js';
import { knopzin } from './knopzin.js';
import { t } from './taal.js';
import { inrit, zoekVeld } from './velden.js';
import { STAL, VOERPLEK } from './voerplek.js';

// missies die meteen een klus van een andere boer aannemen
const BUUR = {
  buurmais: ['hakselaar'],
  buurgras: ['maaier', 'hark', 'pers'],
  buurakker: ['ploeg', 'kopeg', 'zaaier'],
};
const plaats = ({ x, y }) => ({ x, z: -y }),
  FABRIEKSDEUR = plaats(FABRIEK),
  OP_HET_ERF = { x: ERF[0], z: ERF[1] },
  RUIM = 6; // meters naast het weiland tellen nog mee

export class Missiewerk {
  /**
   * app = { M, R, S, BK, PR, tik, melding, waas, stapIn(soort), bezit(soort) = heb je dat voertuig, anders de shop, rijd(soort), dorp(), vrij(), afstappen(), stopTocht(), race(),
   * ringen(), trein(), munda(), VK, AK, loonwerk() = het venster met klussen, LK() = de klus zelf, BL() = branden blussen, ZK() = bosbranden, DK() = drones, BZ() = pakjes bezorgen, TX() = taxiritten, RV() = rondvluchten, KD() = de kerkdienst, wagenbouw(), bakker(), supermarkt() }, tik = bediening met je duim
   */
  constructor(app) {
    this.app = app;
  }
  /** zet je neer waar een missie begint */
  async begin(id, veld) {
    const { app } = this,
      dorp = app.dorp();
    if (BUUR[id]) return app.LK()?.kies(BUUR[id]);
    if (!(await this.klaargezet(id))) return;
    if (veld || id === 'hakselaar') return this.naarVeld(id, veld);
    if (MACHINES.includes(id)) return this.naarErf(id);
    if (['race', 'ringen', 'trein'].includes(id)) return app[id]();
    if (id === 'loonwerk') return app.loonwerk();
    if (id === 'voeren') return this.naarWerk(app.VK, app.VK.W, VOERPLEK);
    if (id === 'akker' || NODIG.includes(id)) {
      const { AK } = app,
        i = id === 'akker' ? Math.max(0, NODIG.indexOf(NODIG[AK.werkveld.akker.stap])) : NODIG.indexOf(id);
      return this.naarWerk(AK, AK.tuigen?.[i], start(AK.akker));
    }
    if (id === 'huur') return app.munda();
    if (id === 'brand') return app.BL()?.begin();
    if (id === 'bosbrand') return app.ZK()?.begin();
    if (id === 'drones') return app.DK()?.begin();
    if (id === 'vierklank') return app.bezit('fiets') && app.krant()?.begin();
    if (id === 'bezorger') return app.BZ()?.begin();
    if (id === 'rondvlucht') return app.bezit('heli') && app.RV()?.begin();
    if (id === 'taxi') return app.bezit('auto') && app.TX()?.begin();
    if (id === 'melken') return dorp?.naar(ingangen().find((q) => q.plek === MELKSTAL));
    if (id === 'ophalen' || id === 'kalfjes') {
      const p = id === 'ophalen' ? BIJ_DE_WEI : { ...bijIglo(KAR, 0, 3.5), kijk: DRAAI - 0.3 };
      app.koeienerf()?.begin(id);
      return dorp?.naar({ x: p.x, y: -p.z, k: (-p.kijk * 180) / Math.PI });
    }
    if (id === 'uitmesten' || id === 'koeien') return dorp?.naar(ingangen().find((q) => q.plek === SCHUUR));
    if (id === 'wagen') return dorp?.naar(ingangen().find((q) => q.plek === WAGENBOUW));
    if (id === 'bakker') return dorp?.naar(ingangen().find((q) => q.plek === BAKKER));
    if (id === 'bloemist') return dorp?.naar(ingangen().find((q) => q.plek === BLOEMIST));
    if (id === 'bibliotheek') return dorp?.naar(ingangen().find((q) => q.plek === BIBLIOTHEEK));
    if (id === 'tankstation') return dorp?.naar(ingangen().find((q) => q.plek === TANKSTATION));
    if (id === 'fietsenmaker') return dorp?.naar(ingangen().find((q) => q.plek === FIETSENMAKER));
    if (id === 'dierenarts') return dorp?.naar(ingangen().find((q) => q.plek === DIERENARTS));
    if (id === 'ijssalon') return dorp?.naar(ingangen().find((q) => q.plek === IJSSALON));
    if (id === 'pannenkoek') return dorp?.naar(ingangen().find((q) => q.plek === PANNENKOEK));
    if (id === 'drogist') return dorp?.naar(ingangen().find((q) => q.plek === DROGIST));
    if (id === 'kledingwinkel') return dorp?.naar(ingangen().find((q) => q.plek === KLEDINGWINKEL));
    if (id === 'eethuis') return dorp?.naar(ingangen().find((q) => q.plek === EETHUIS));
    if (id === 'slagerswinkel') return dorp?.naar(ingangen().find((q) => q.plek === SLAGERSWINKEL));
    if (id === 'boekwinkel') return dorp?.naar(ingangen().find((q) => q.plek === BOEKWINKEL));
    if (id === 'kapper') return dorp?.naar(ingangen().find((q) => q.plek === KAPPER));
    if (id === 'snackbar') return dorp?.naar(ingangen().find((q) => q.plek === SNACKBAR));
    if (id === 'boodschappen') return dorp?.naar(ingangen().find((q) => q.plek === SUPERMARKT));
    if (id === 'kerk') return dorp?.naar(ingangen().find((q) => q.plek === DORPSKERK));
    if (id === 'werk') return dorp?.naar(FABRIEK);
    if (id !== 'vracht' || !dorp || dorp.rit) return;
    dorp.naar(FABRIEK);
    if (!dorp.PR.vracht) return setTimeout(() => dorp.loket(), 700);
    // eerst staan, dan instappen
    await new Promise((klaar) => setTimeout(klaar, 700));
    if (!dorp.past(app.R.v)) await app.rijd('vrachtwagen', 'kast');
    if (dorp.past(app.R.v)) dorp.loket();
  }
  /** staat deze machine al op het erf? Het laden gaat door terwijl je rondloopt */
  staatKlaar(id) {
    const { VK, AK, BK } = this.app,
      { EK } = BK;
    if (id === 'voeren') return !!(VK.klaar && VK.W);
    if (id === 'akker' || NODIG.includes(id)) return !!(AK.klaar && AK.tuigen);
    if (id === 'hakselaar' || MACHINES.includes(id))
      return !!(EK.klaar && EK.machine(id === 'hakselaar' ? 'gelekipper' : id));
    return true;
  }
  /** wachten tot de machine er is, zodat je de missie niet nog een keer hoeft te kiezen */
  async klaargezet(id) {
    if (this.staatKlaar(id)) return true;
    const { volgt } = this.app,
      was = volgt?.();
    this.wacht = id;
    for (let i = 0; i < 240 && this.wacht === id && volgt?.() === was && !this.staatKlaar(id); i++)
      await new Promise((klaar) => setTimeout(klaar, 250));
    const door = this.wacht === id && volgt?.() === was && this.staatKlaar(id);
    if (this.wacht === id) this.wacht = null;
    return door;
  }
  /** in de trekker, vanaf waar je ook bent. Geeft of dat gelukt is; er = staat de machine al klaar? */
  async inTrekker(er) {
    const { R, S, melding, stapIn, bezit, vrij, afstappen, stopTocht } = this.app;
    if (!vrij() || !bezit('trekker')) return false;
    if (!er) {
      melding(t('De machines worden nog klaargezet. Probeer het zo nog een keer.'), 3200);
      return false;
    }
    stopTocht();
    if (R.v && R.v.soort !== 'trekker') R.klaar();
    afstappen();
    if (R.v) return true;
    S.zet(...ERF);
    return stapIn('trekker');
  }
  /** met de trekker naar een werktuig met een eigen plek, en het erachter */
  async naarWerk(klus, W, plek) {
    const { M, R, BK, waas } = this.app;
    if (!(await this.inTrekker(klus.klaar && W))) return;
    const { v } = R;
    if (W.trekker === v) return;
    const had = BK.EK.machines.find((m) => BK.EK.machine(m).trekker === v);
    if (had) BK.EK.los(v);
    else BK.los();
    v.v = 0;
    v.neerzetten(plek.x, plek.z, plek.kijk);
    klus.W = W;
    klus.koppel(v);
    BK.toon();
    R.R.begin(v);
    waas();
    M.belVers = true;
  }
  /** met de trekker op het erf, en deze machine erachter */
  /** naar het veld van een andere boer, met de goede machine; zonder veld begin je op de boerderij */
  async naarVeld(id, veld) {
    const { R, AK, BK, M } = this.app,
      maat = veld && zoekVeld(veld);
    if (NODIG.includes(id)) return this.naarWerk(AK, AK.tuigen?.[NODIG.indexOf(id)], inrit(maat));
    if (id !== 'hakselaar') {
      if (!(await this.naarErf(id))) return;
      const { x, z, kijk } = inrit(maat);
      R.v.neerzetten(x, z, kijk);
    } else {
      // zelf in de hakselaar, en je collega neemt de kipper
      const { GK } = BK;
      if (!GK?.zelf && !(await this.naarErf('gelekipper'))) return;
      if (!GK.zelf) GK.wissel();
      if (!GK.zelf || !maat) return;
      const { x, z, kijk } = inrit(maat, 2.6);
      GK.O.v = 0;
      GK.O.neerzetten(x, z, kijk);
    }
    R.R.begin(R.v);
    M.belVers = true;
  }
  async naarErf(machine) {
    const { M, R, BK, waas } = this.app,
      { EK } = BK;
    if (!(await this.inTrekker(EK.klaar && EK.machine(machine)))) return;
    const { v } = R,
      had = EK.machines.find((m) => EK.machine(m).trekker === v);
    if (had === machine) return true;
    if (had) EK.los(v);
    else BK.los();
    v.v = 0;
    v.neerzetten(...ERF);
    EK.verteld = true; // je hebt al gekozen
    EK.kies(machine);
    R.R.begin(v);
    waas();
    M.belVers = true;
    return true;
  }
  /** wat je nu moet doen: { zin, naar }, met naar = { x, z } als je ergens heen moet */
  stap(id, veld) {
    const { R, PR, tik } = this.app,
      { rit } = this.app.dorp() || {};
    switch (id) {
      case 'lopen': {
        const nog = Math.ceil(100 - PR.stand.lopen);
        if (nog > 0 && this.app.R.v) return null; // in een voertuig valt er niets te lopen
        return {
          zin:
            nog > 0
              ? t(tik ? 'Sleep links over het scherm. Nog {0} meter.' : 'Loop met W A S D. Nog {0} meter.', nog)
              : t('Klaar! Kies je volgende missie.'),
        };
      }
      case 'race':
        return { zin: t('Kies een parcours en kom als eerste over de streep.') };
      case 'ringen':
        return { zin: t('Kies een level en vlieg door de ringen.') };
      case 'trein':
        return { zin: t('Kies een rit en vertrek op tijd.') };
      case 'loonwerk':
      case 'buurmais':
      case 'buurgras':
      case 'buurakker':
        return this.app.LK()?.stap();
      case 'brand':
        return this.app.BL()?.stap();
      case 'rondvlucht':
        return this.app.RV()?.stap();
      case 'taxi':
        return this.app.TX()?.stap();
      case 'vierklank':
        return this.app.krant()?.stap();
      case 'bezorger':
        return this.app.BZ()?.stap();
      case 'bosbrand':
        return this.app.ZK()?.stap();
      case 'drones':
        return this.app.DK()?.stap();
      case 'kerk':
        return this.app.KD()?.stap();
      case 'melken':
        return this.app.melkstal()?.stap();
      case 'ophalen':
      case 'kalfjes':
        return this.app.koeienerf()?.stap(id);
      case 'uitmesten':
      case 'koeien':
        return this.app.schuur()?.stap(id);
      case 'wagen':
        return this.app.wagenbouw()?.stap();
      case 'bakker':
        return this.app.bakker()?.stap();
      case 'bloemist':
        return this.app.bloemist()?.stap();
      case 'bibliotheek':
        return this.app.bibliotheek()?.stap();
      case 'tankstation':
        return this.app.tankstation()?.stap();
      case 'fietsenmaker':
        return this.app.fietsenmaker()?.stap();
      case 'dierenarts':
        return this.app.dierenarts()?.stap();
      case 'ijssalon':
        return this.app.ijssalon()?.stap();
      case 'pannenkoek':
        return this.app.pannenkoek()?.stap();
      case 'drogist':
        return this.app.drogist()?.stap();
      case 'kledingwinkel':
        return this.app.kledingwinkel()?.stap();
      case 'eethuis':
        return this.app.eethuis()?.stap();
      case 'slagerswinkel':
        return this.app.slagerswinkel()?.stap();
      case 'boekwinkel':
        return this.app.boekwinkel()?.stap();
      case 'kapper':
        return this.app.kapper()?.stap();
      case 'snackbar':
        return this.app.snackbar()?.stap();
      case 'boodschappen':
        return this.app.supermarkt()?.stap();
      case 'huur':
        return { zin: t('Open Munda en koop een pand.') };
      case 'werk':
        return { zin: t('Loop bij nummer 40 door de glazen deur naar binnen.'), naar: { x: DEUR.x, z: DEUR.z } };
      case 'vracht':
        if (rit) return { zin: t('Breng de lading naar {0}.', rit.doel.naam), naar: plaats(rit.doel) };
        return {
          zin: t(
            this.app.dorp()?.past(R.v) ? 'Rijd naar 1906 en laad de vrachtwagen.' : 'Stap bij 1906 in je vrachtwagen.',
          ),
          naar: FABRIEKSDEUR,
        };
    }
    return this.boeren(id, veld);
  }
  /** de volgende stap van het werk met de trekker */
  boeren(id, veld) {
    const { M, BK } = this.app,
      { EK, trekker: v, B } = BK,
      { VK, AK } = this.app;
    if (this.wacht === id) return { zin: t('De machines worden klaargezet. Een ogenblik.') };
    if (id === 'voeren')
      return v && VK.hangt(v) ? VK.kaartje() : { zin: t('Haal de mengwagen op het erf.'), naar: STAL };
    if (id === 'akker' || NODIG.includes(id)) {
      const { tuigen } = AK,
        werkveld = (veld && AK.velden.find((v) => v.id === veld)) || AK.werkveld,
        { akker } = werkveld,
        nodig = tuigen?.[akker.stap];
      if (v && AK.hangt(v) && (!nodig || AK.W === nodig))
        return { zin: AK.zin, naar: AK.veld === werkveld && AK.bijLand(v) ? undefined : { x: akker.x, z: akker.z } };
      if (akker.stap > 2) return { zin: AK.zin };
      return { zin: t('Haal het werktuig bij de akker.'), naar: nodig };
    }
    if (id === 'hakselaar') {
      const { GK } = BK,
        akker = veld && AK.velden.find((q) => q.id === veld)?.akker;
      if (!GK?.zelf) return { zin: t('Haal de kipper op het erf en stap dan zelf in de hakselaar.'), naar: OP_HET_ERF };
      const ver = akker && AK.oogstveld?.id !== veld;
      return { zin: ver ? t('Rijd naar de maïs op de kaart') : GK.missie.textContent, naar: ver ? akker : undefined };
    }
    if (!EK.klaar || !v || EK.machine(id)?.trekker !== v)
      return { zin: t('Haal de machine op het erf.'), naar: OP_HET_ERF };
    if (id === 'giertank') return BK.TK.kaartje();
    if (id === 'gelekipper') return BK.GK.kaartje();
    if (id === 'opraapwagen') return BK.RK.stap();
    if (id === 'balen') {
      if (B.aantal) return { zin: t('Rijd met de balen de groene schuur in en los ze daar.'), naar: LOSPLEK };
      const ver = (p) => Math.hypot(p.x - v.x, p.z - v.z),
        [naar] = B.L.filter((b) => b.waar === 'ligt' && !b.laag && !B.thuis(b))
          .map((b) => b.p)
          .sort((a, b) => ver(a) - ver(b));
      if (!naar) return { zin: t('Er liggen geen balen meer. Pers eerst nieuwe met de balenpers.') };
      return { zin: t('Rijd naast een baal.') + ' ' + knopzin(this.app, 'Inladen'), naar };
    }
    const land = veld ? M.weilanden.zoek(veld) : M.weiland,
      [dwars, langs] = land.naar(v.x, v.z),
      erop = dwars > -RUIM && langs > -RUIM && dwars < land.breed + RUIM && langs < land.lang + RUIM,
      naar = { x: land.x, z: land.z };
    if (id === 'kipper') {
      if (BK.KK.W.vol < 0.02) return { zin: t('De bak is leeg. Kies hem opnieuw op het erf.'), naar: OP_HET_ERF };
      return erop
        ? { zin: t('Sta stil.') + ' ' + knopzin(this.app, 'Kiepen') }
        : { zin: t('Rijd met de volle bak naar het weiland.'), naar };
    }
    const klus = { maaier: BK.MK, hark: BK.HK, pers: BK.PK }[id],
      { leeg } = klus;
    if (leeg) return { zin: leeg };
    if (!erop) return { zin: t('Rijd naar het groene weiland op de kaart.'), naar };
    const werkt = klus.W.wil;
    if (id === 'maaier')
      return {
        zin: werkt ? t('Maai het hoge gras') : knopzin(this.app, 'Maaien'),
      };
    if (id === 'hark')
      return {
        zin: werkt ? t('Rijd over het gemaaide gras') : knopzin(this.app, 'Harken'),
      };
    return {
      zin: werkt ? t('Rijd over de rijen hooi') : knopzin(this.app, 'Persen'),
    };
  }
} /** missies die binnen beginnen, met hoe je daar naar binnen gaat als dat anders is dan door een gewone deur */
const DOOR = {
  bibliotheek: 'Loop door de rechter glazen deur naar binnen.',
  tankstation: 'Loop door de glazen deur naar binnen.',
  wagen: 'Loop door de open roldeur naar binnen.',
  melken: 'Loop door de grote groene deuren de melkstal in.',
  uitmesten: 'Loop door de grote open deur de schuur in.',
  koeien: 'Loop door de grote open deur de schuur in.',
};
for (const id of (
  'boodschappen bakker bloemist fietsenmaker dierenarts ijssalon pannenkoek drogist kledingwinkel eethuis slagerswinkel ' +
  'boekwinkel kapper snackbar'
).split(' '))
  DOOR[id] = 'Loop door de deur naar binnen.';
/** is het gebouw nog aan het laden, dan wacht je even; sta je al voor de deur, dan zegt het kaartje niet meer waar je heen moet maar hoe je binnenkomt */
export function bijDeur(id, stap, { x, z }, rijdt) {
  if (DOOR[id] && !stap) return { zin: t('De deur gaat zo open. Een ogenblik.') };
  if (!DOOR[id] || !stap?.naar || Math.hypot(stap.naar.x - x, stap.naar.z - z) > 12) return stap;
  return { ...stap, zin: t(rijdt ? 'Stap uit en loop naar de deur.' : DOOR[id]), dichtbij: true };
}
