// Wie er met je meehakselt. Er zijn twee trekkers en twee wagens: de VGM-kipper en de opraapwagen. Rijd jij de hakselaar, dan rijden
// er personeelsleden op allebei en laden ze om de beurt. Rijd je zelf een wagen, dan kies je of je iemand inhuurt voor de tweede
// trekker. Die laadt als jij onderweg bent; jij krijgt zijn vrachten betaald en hij krijgt loon, zie ingehuurd() in progressie.js. Het rijden zelf doet bijrijder.js.
import { Bijrijder } from './bijrijder.js';
import { maakToestel } from './rit.js';

const NR = 19, // er is geen eigen bewegingsnummer meer vrij, zie AGENTS.md
  DICHTBIJ = 30, // zo dicht bij de hakselaar ben jij aan de beurt met je eigen wagen
  ZICHT = 350, // rijd je verder weg, dan stopt de tweede trekker ook
  WEG = 60, // en is hij niet meer nodig, dan gaat hij weg als je niet in de buurt bent
  GEDULD = 40, // of na zoveel seconden
  OPNIEUW = 3;

export class Hakselteam {
  /** GK = Maisklus; maak(vorm) geeft een tweede trekker */
  constructor(GK, maak = (vorm) => maakToestel(GK.M, 'trekker', NR, vorm)) {
    Object.assign(this, { GK, maak });
    this.tweede = null; // de tweede trekker
    this.maat = null; // wie daarop zit, als hij meedoet
    this.huur = false; // wil je een chauffeur inhuren als je zelf een wagen rijdt?
    this.beurt = null; // welk personeelslid er nu laadt
    this.bezig = false;
    this.wacht = this.over = 0;
  }
  /** de trekker van jezelf */
  get eigen() {
    return this.GK.R.vloot.trekker || null;
  }
  /** in een kamer rijden de anderen de andere wagens */
  get alleen() {
    return !this.GK.samenwerk?.X;
  }
  /** roept iemand op; gaat het nu niet, dan straks nog een keer */
  async roep(wat) {
    if (this.bezig || this.wacht > 0) return;
    this.bezig = true;
    this.wacht = OPNIEUW;
    try {
      await this[wat]();
    } catch (e) {
      console.warn('trekker voor het hakselen niet geladen', e);
      this.wacht = 20;
    } finally {
      this.bezig = false;
    }
  }
  /** jouw eigen trekker met een wagen erachter, naast de hakselaar; hangt er iets anders aan, dan blijft dat staan */
  async haalEigen() {
    const { GK } = this,
      t = await GK.R.haal('trekker');
    if (!GK.zelf || GK.mais.mijn) return;
    if (GK.W.tweede) this.weg();
    GK.losVan?.(t);
    const stond = t.g.visible;
    if (this.span(t, GK.W, GK.hulpje)) return;
    t.toon(stond);
    t.motor = false;
  }
  /** de tweede trekker, met de wagen die nog vrij is */
  async haalTweede() {
    const { GK } = this,
      { M, R } = GK;
    if (!this.tweede) {
      const v = await this.maak(this.eigen?.vorm === 'klein' ? 'groot' : 'klein');
      v.toon(false);
      M.voeg(v);
      R.vloot.tweede = this.tweede = v;
    }
    const W = [GK.mais.raap, GK.W].find((w) => w && !w.trekker);
    if (!W || this.maat || !this.wil) return;
    const maat = new Bijrijder(M, W, GK.H, GK.mais);
    maat.achter = true;
    W.tweede = true;
    if (this.span(this.tweede, W, maat)) this.maat = maat;
    else {
      W.tweede = false;
      this.tweede.motor = false;
      this.tweede.toon(false);
    }
  }
  /** wagen erachter en neerzetten; geeft of daar plek voor was */
  span(t, W, hulp) {
    W.wil = false;
    W.koppel(t);
    t.toon(true);
    t.motor = true;
    t.hang(W, false);
    hulp.W = W;
    hulp.stop();
    if (hulp.zetNeer()) return true;
    W.koppel(null);
    t.zetKar(null);
    this.GK.zetTerug?.(W);
    return false;
  }
  /** de tweede trekker gaat weg en zijn wagen staat weer op het erf */
  weg() {
    const { maat, tweede } = this;
    if (!maat) return;
    const { W } = maat;
    maat.stop();
    W.wil = false;
    W.koppel(null);
    W.tweede = false;
    tweede.zetKar(null);
    tweede.motor = false;
    tweede.toon(false);
    this.maat = this.beurt = null;
    this.over = 0;
    this.GK.zetTerug?.(W);
  }
  /** is er werk voor een tweede trekker? */
  get wil() {
    const { GK } = this,
      { mais } = GK;
    if (GK.zelf)
      return (
        this.alleen && !!mais.raap && !!mais.mijn && GK.hulpje.opLand() && (!mais.klaar || mais.gras || mais.opEigen)
      );
    return this.huur && this.kan;
  }
  /** rijd je zelf een wagen bij de hakselaar, en kun je er dus iemand bij huren? */
  get kan() {
    const { GK } = this,
      { mais, H, R } = GK,
      mijn = mais.mijn;
    if (GK.zelf || !this.alleen || !mais.raap || !mijn) return false;
    return (
      R.v === mijn.trekker && !mais.gras && !mais.opEigen && !mais.klaar && Math.hypot(R.v.x - H.x, R.v.z - H.z) < ZICHT
    );
  }
  /** voor wie deze wagen nu rijdt: 'jou', je ingehuurde chauffeur ('huur') of niemand */
  reken(W) {
    if (!W.tweede || this.GK.zelf) W.voor = 'jou';
    else if (this.huur) W.voor = 'huur';
    // stuur je hem weg met een volle wagen, dan is die vracht nog van jullie
    else if (W.voor !== 'huur' || !W.vol) W.voor = 'niemand';
  }
  tik(dt) {
    const { GK } = this,
      { mais, hulpje, zelf } = GK;
    for (const W of [GK.W, mais.raap]) if (W) this.reken(W);
    // het werk is op, dus hij is klaar
    if (this.huur && mais.klaar) this.huur = false;
    this.wacht -= dt;
    if (zelf) {
      hulpje.W = mais.wagen;
      if (!mais.mijn && hulpje.opLand()) this.roep('haalEigen');
    }
    const { wil } = this;
    if (wil && !this.maat) this.roep('haalTweede');
    if (this.maat) this.ruimOp(dt, wil);
    const { maat } = this,
      ploeg = [zelf && mais.mijn && hulpje, maat].filter(Boolean);
    for (const h of ploeg) {
      const { W } = h;
      // maïs en gras gaan niet door elkaar, en van een lege akker gaat ook een halve vracht mee
      if (h.wat === 'mee' && W.vol > 0.02 && (W.inhoud !== mais.soort || (mais.klaar && !mais.gras && !mais.opEigen)))
        W.volGeladen = true;
    }
    this.verdeel(ploeg);
    for (const h of ploeg) if (h !== maat || wil || h.wat !== 'mee' || h.W.volGeladen) h.tik(dt);
  }
  /** om de beurt: wie naast de hakselaar rijdt laadt tot hij vol is, de ander wacht erachter */
  verdeel(ploeg) {
    const { GK, maat } = this,
      { mais } = GK,
      kan = ploeg.filter((h) => h.wat === 'mee' && !h.W.volGeladen);
    if (!kan.includes(this.beurt)) this.beurt = kan[0] || null;
    // kom jij er zelf aan met een lege wagen, dan gaat die voor, behalve als er al geladen wordt
    const { mijn } = mais,
      jij = !GK.zelf && mijn && !mijn.volGeladen && mijn.vol < 1 && mais.ver(mijn) < DICHTBIJ,
      laadt = maat && mais.bak === maat.W && mais.stroom;
    for (const h of ploeg) h.achter = h !== this.beurt || (!!jij && !laadt);
  }
  ruimOp(dt, wil) {
    const { tweede, GK, maat } = this,
      { S } = GK,
      druk = wil || maat.wat !== 'mee' || maat.W.volGeladen;
    if (!this.alleen) return this.weg();
    this.over = druk ? 0 : this.over + dt;
    if (druk) return (tweede.motor = true);
    if (this.over === dt) maat.stop();
    tweede.motor = false;
    if (this.over > GEDULD || (S && Math.hypot(S.x - tweede.x, S.z - tweede.z) > WEG)) this.weg();
  }
}
