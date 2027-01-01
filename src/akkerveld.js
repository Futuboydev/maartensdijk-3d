// Een veld waar je kunt ploegen, eggen en zaaien: de akker zelf, samen spelen erop, wie er meedeed en hoe het eruitziet. Er zijn er
// nu twee: je eigen akker, en het maïsland als de hakselaar het leeg heeft. De knoppen staan in akkerklus.js.
import { Akker, GROEIT } from './akker.js';
import { Akkerbeeld } from './akkerbeeld.js';
import { uitPerceel, MAIS, PERCEEL } from './maisplek.js';
import { Aandeel, Samenakker } from './samenakker.js';
import { t } from './taal.js';

const [mx, mz] = uitPerceel(MAIS.p + MAIS.breed / 2, MAIS.q + MAIS.lang / 2);
/** het stuk van het maïsland waar de maïs staat, op dezelfde manier als AKKER in akker.js */
export const MAISAKKER = { x: mx, noord: -mz, graden: PERCEEL.graden, breed: MAIS.breed, lang: MAIS.lang };

/** hoe lang het nog duurt */
export const groeit = (akker) => t('De maïs groeit, nog {0} min', Math.ceil(((1 - akker.hoog) * GROEIT) / 60));

export class Veld {
  /** naam = zo heet het in de opslag; klus = de akkerklus; nr = het nummer over de lijn */
  constructor(klus, nr, naam, maat) {
    Object.assign(this, { klus, nr, naam });
    this.akker = new Akker(maat);
    this.aandeel = new Aandeel((i) => klus.tuigen?.[i].gemaaid ?? 0);
    this.L = new Samenakker(this.akker, {
      gewerkt: (id, soort) => {
        this.aandeel.hielp(soort);
        klus.BK?.hooi?.W.werkte(id, soort, performance.now());
      },
      // in de kamer van een ander hoor je van hem dat er iets klaar is
      sein: (wat, stap) => (wat === 'vul' ? klus.rondAf(stap, this) : klus.geoogst(stap, this)),
    });
    this.keek = false; // stond je bij de rijpe maïs?
    this.was = this.akker.stap;
  }
  /** kun je er nu op werken? Op je eigen akker altijd */
  get open() {
    return true;
  }
  lees() {
    const { akker } = this;
    if (!akker.lees(this.klus.bewaar.lees(this.naam, null), Date.now())) akker.nieuw();
    akker.nieuws = false;
    this.was = akker.stap;
  }
  schrijf() {
    // de akker van een ander bewaren we niet
    if (!this.akker.nieuws || this.akker.gast) return;
    this.akker.nieuws = false;
    this.klus.bewaar.zet(this.naam, this.akker.schrijf(Date.now()));
  }
  maakBeeld(M, van) {
    this.beeld = new Akkerbeeld(M, this.akker, van);
    M.leven.push(this.beeld);
  }
  /** een kamer in of uit */
  kamer(id, nu) {
    const { akker, L } = this,
      gast = akker.gast;
    L.eind();
    // terug naar je eigen veld; dat groeide gewoon door
    if (gast) this.lees();
    if (id !== null) {
      this.schrijf();
      L.begin(id, nu);
    }
    this.aandeel.opnieuw();
    this.keek = false;
    this.was = akker.stap;
  }
  /** zoveel meter van de rand */
  ver(x, z) {
    const { akker } = this,
      [p, q] = akker.naar(x, z);
    return Math.hypot(Math.max(0, -p, p - akker.breed), Math.max(0, -q, q - akker.lang));
  }
  tik(dt) {
    this.akker.groei(dt);
    this.beeld?.tik();
  }
}

/** een akker van een andere boer, zie velden.js */
export class Buurveld extends Veld {
  constructor(klus, maat) {
    super(klus, maat.nr, 'akker_' + maat.id, maat);
    Object.assign(this, { maat, id: maat.id });
    this.lees();
  }
  lees() {
    const { akker, maat } = this;
    if (!akker.lees(this.klus.bewaar.lees(this.naam, null), Date.now()))
      maat.begin === 'rijp' ? akker.rijpNu() : akker.nieuw();
    akker.nieuws = false;
    this.was = akker.stap;
  }
  /** geeft 'geoogst' als de maïs eraf is; de laatste planten haalt de boer zelf weg */
  tik(dt) {
    super.tik(dt);
    const { akker } = this;
    if (akker.gast || !akker.binnen) return null;
    akker.nieuw();
    akker.opWerk?.('leeg', 2);
    return 'geoogst';
  }
}

/** het maïsland: zolang er maïs staat is dat van de hakselaar (maiswerk.js); is het leeg, dan is het een akker zoals de andere */
export class Maisland extends Veld {
  constructor(klus, nr, mais) {
    super(klus, nr, 'maisland', MAISAKKER);
    this.mais = mais;
    this.lees();
  }
  get open() {
    return this.mais.veld.over === 0;
  }
  /** wat er nu moet gebeuren, voor wie op de hakselaar of de kipper zit */
  get zin() {
    const { stap } = this.akker;
    if (stap > 2) return groeit(this.akker);
    return [
      t('Het maïsland is leeg: haal de ploeg bij je eigen akker'),
      t('Het maïsland is geploegd: haal de rotorkopeg'),
      t('Het zaaibed is klaar: haal de zaaimachine'),
    ][stap];
  }
  lees() {
    const { mais, akker } = this,
      d = this.klus.bewaar.lees(this.naam, null);
    if (!mais) return;
    akker.nieuw();
    if (d && akker.lees(d.akker, Date.now())) mais.maakLeeg();
    else {
      mais.nieuw();
      if (typeof d?.vak === 'string') mais.half(d.vak);
    }
    this.stond = mais.veld.over;
    this.leeg = this.open;
    akker.nieuws = false;
    this.was = akker.stap;
  }
  schrijf() {
    const { akker, mais } = this,
      { veld } = mais;
    if (akker.gast || (!akker.nieuws && veld.over === this.stond)) return;
    akker.nieuws = false;
    this.stond = veld.over;
    this.klus.bewaar.zet(this.naam, this.open ? { akker: akker.schrijf(Date.now()) } : { vak: veld.tekst()[1] });
  }
  /** geeft 'leeg' als het net leeg is, en 'rijp' als er net weer maïs staat */
  tik(dt) {
    const { akker, mais } = this,
      { open } = this;
    if (open && !this.leeg && !akker.gast) {
      akker.nieuw();
      akker.opWerk?.('leeg', 1);
    }
    const net = open && !this.leeg ? 'leeg' : !open && this.leeg ? 'rijp' : null;
    this.leeg = open;
    if (this.beeld) this.beeld.uit = !open;
    if (!open) return net;
    super.tik(dt);
    if (akker.stap < 4 || akker.gast) return net;
    // rijp: de hakselaar kan er weer in
    mais.nieuw();
    this.leeg = false;
    this.stond = -1;
    if (this.beeld) this.beeld.uit = true;
    return 'rijp';
  }
}
