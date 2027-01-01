// Ploegen, eggen en zaaien op het scherm: welk werktuig je nodig hebt, wat de knop doet, hoe ver je bent, en de maïs die
// daarna groeit. Het rekenen staat in akker.js, de machines in ploegtuig.js.
import { haakAan } from './aanhaak.js';
import { Akker, STAPPEN } from './akker.js';
import { Akkerbeeld } from './akkerbeeld.js';
import { parkeer } from './akkerplek.js';
import { Maaiklus } from './maaiklus.js';
import { Ploegtuig } from './ploegtuig.js';
import { t } from './taal.js';
import { Aandeel, Samenakker } from './samenakker.js';
import { laadModel } from './voertuig.js';

const DICHTBIJ = 9, // meter tot een werktuig om het met B aan te hangen
  TERUG = 90, // zo ver weg gaat een los werktuig terug naar zijn plek
  BEWAAR = 6, // seconden
  BEURT = 1 / 20, // zo vaak gaat er iets over de lijn
  DICHT = 70, // staat er een ander zo dicht bij de rijpe maïs, dan wacht de loonwerker
  OOGST = 300; // zo ver ben je weg als de loonwerker de rijpe maïs hakselt
const HULP = {
  toetsen: [
    ['E', 'werktuig laten zakken of optillen'],
    ['W S', 'gas en rem'],
    ['A D', 'sturen'],
    ['C', 'andere camera'],
    ['B', 'werktuig afkoppelen'],
    ['X', 'uitstappen'],
  ],
  tik: [
    ['Ploeg', 'werktuig laten zakken of optillen'],
    ['Wagen', 'werktuig afkoppelen'],
    ['Links slepen', 'gas, rem en sturen'],
  ],
  pad: [
    ['RB', 'werktuig laten zakken of optillen'],
    ['RT LT', 'gas en rem'],
    ['Linker stick', 'sturen'],
    ['Kruisje rechts', 'werktuig afkoppelen'],
  ],
};
const ZIN = {
  stilstaan: ['Zet de trekker eerst stil.', 2000],
  plek: ['Hier is geen plek voor het werktuig. Rijd een stukje het land op.', 4200],
  ver: ['Rijd naar de akker en laat het werktuig daar zakken.', 3600],
  tik: ['Rijd de akker op en tik op de ploeg om het werktuig te laten zakken. Til het op bij het keren.', 6500],
  pad: ['Rijd de akker op en druk op RB om het werktuig te laten zakken. Til het op bij het keren.', 6500],
  toets: ['Rijd de akker op en druk op E om het werktuig te laten zakken. Til het op bij het keren.', 6500],
  ploeg: ['Voor deze stap heb je de ploeg nodig.', 3600],
  kopeg: ['Voor deze stap heb je de rotorkopeg nodig.', 3600],
  zaaier: ['Voor deze stap heb je de zaaimachine nodig.', 3600],
  groeit: ['De maïs groeit al. Hier hoef je nu niets te doen.', 3600],
  ploegen: ['De akker is geploegd. Haal nu de rotorkopeg voor een fijn zaaibed.', 6500],
  eggen: ['Het zaaibed ligt klaar. Haal nu de zaaimachine.', 6500],
  zaaien: ['De maïs zit in de grond. Kom over een paar minuten kijken hoe hij groeit.', 7000],
  samen: ['Dit is de akker van wie de kamer maakte. Die van jou blijft bewaard.', 6000],
  rijp: [
    'De maïs op je akker is rijp. Haal hem er zelf af met de hakselaar, of rijd weg: dan doet de loonwerker het.',
    8000,
  ],
  zelf: ['Je hebt je eigen maïs gehakseld. De akker kan weer geploegd worden.', 7000],
  oogst: ['De loonwerker heeft je maïs gehakseld. De akker kan weer geploegd worden.', 7000],
};
export const NODIG = ['ploeg', 'kopeg', 'zaaier'];
const TEKEN =
  '<path d="M3 6h13M16 6l3 3M6 6v5c0 3 2 4 5 5M12 6v4c0 3 2 4 5 5M3 20c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0"/>';

export class Akkerklus extends Maaiklus {
  /** app zoals in balenklus.js, met verdien(sterren) = zoveel geld kwam erbij, en binnen() = nu niet te zien */
  constructor(app) {
    super(app, {
      model: 'ploeg',
      vak: 'm_akkervak',
      zin: ZIN,
      hulp: HULP,
      teken: TEKEN,
      knop: 'Laten zakken of optillen',
      eenheid: '% klaar',
    });
    this.missie = document.createElement('small');
    this.missie.className = 'baalmissie';
    this.missie.setAttribute('aria-live', 'polite');
    this.vak.append(this.missie);
    this.akker = this.land = new Akker();
    this.akker.lees(this.bewaar.lees('akker', null), Date.now());
    this.akker.nieuws = false;
    this.teller2 = 0;
    this.T = 0;
    this.aandeel = new Aandeel((i) => this.tuigen?.[i].gemaaid ?? 0);
    this.L = new Samenakker(this.akker, {
      gewerkt: (id, soort) => {
        this.aandeel.hielp(soort);
        this.BK?.hooi?.W.werkte(id, soort, performance.now());
      },
      // in de kamer van een ander hoor je van hem dat er iets klaar is
      sein: (wat, stap) => (wat === 'vul' ? this.rondAf(stap) : this.geoogst(stap)),
    });
    this.keek = false; // stond je bij de rijpe maïs?
  }
  async laad() {
    const { M, akker } = this,
      modellen = await Promise.all(NODIG.map((n) => laadModel(M.L, n)));
    this.tuigen = NODIG.map((n, i) => new Ploegtuig(M, modellen[i], n, akker, { zeg: (wat) => this.zeg(wat) }));
    this.W = this.tuigen[0];
    if (M.sc) {
      this.beeld = new Akkerbeeld(M, akker);
      M.leven.push(this.beeld);
    }
    this.tuigen.forEach((w, i) => {
      M.leven.push(w);
      w.ver = 300;
      w.toon(true);
      this.thuis(w, i);
    });
    this.was = akker.stap;
    this.klaar = true;
  }
  /** elk beeld: zodra de andere machines er zijn komen deze erbij */
  bij(BK) {
    if (this.haalt || !BK.EK.klaar) return;
    this.BK = BK;
    this.haalt = this.laad().then(
      () => {
        haakAan(BK, this, () => t('Het werktuig staat los.'));
        // en de hakselaar mag hier ook maaien
        const { mais } = BK.GK || {};
        if (!mais) return;
        mais.eigen = this.akker;
        mais.oogst = (m2) => this.aandeel.hakselt(m2);
      },
      (e) => console.warn('ploegen en zaaien niet geladen', e),
    );
  }
  dichtbij(v) {
    if (!this.klaar) return false;
    const [x, z] = v.haak(),
      ver = (w) => Math.hypot(x - w.x, z - w.z),
      w = this.tuigen.reduce((a, b) => (ver(b) < ver(a) ? b : a));
    if (ver(w) > DICHTBIJ) return false;
    this.W = w;
    return true;
  }
  /** op een rij aan de noordkant van de akker, met de kop naar het pad */
  thuis(w, i = this.tuigen.indexOf(w)) {
    w.verzet(parkeer(this.akker, i));
    w.gerold = 0;
    w.sprong = true;
    w.plaats();
  }
  los(v) {
    const { W } = this;
    if (v.snelheid > 0.6) this.zeg('stilstaan');
    else {
      W.wil = false;
      W.laag = 0;
      W.koppel(null);
      v.zetKar(null);
      W.plaats();
      return true;
    }
    return false;
  }
  bijLand(v) {
    const [p, q] = this.akker.naar(v.x, v.z),
      { breed, lang } = this.akker;
    return p > -10 && q > -14 && p < breed + 10 && q < lang + 14;
  }
  /** laten zakken of optillen */
  werk() {
    const { W, akker } = this;
    if (!W.wil) {
      if (!this.bijLand(W.trekker)) return this.zeg('ver');
      const { stap } = akker;
      if (stap > 2) return this.zeg(stap > 3 ? 'rijp' : 'groeit');
      if (NODIG[stap] !== W.soort) return this.zeg(NODIG[stap]);
    }
    W.wil = !W.wil;
    this.toon(true);
    if (akker.gast && !this.verteld) {
      this.verteld = true;
      this.zeg('samen');
    }
  }
  /** hoe ver is de stap waar je mee bezig bent */
  get ver() {
    const { stap } = this.akker;
    return stap > 2 ? this.akker.hoog : this.akker.deel(stap + 1);
  }
  get zin() {
    const { W, akker } = this,
      { stap } = akker;
    if (stap === 4) return t('De maïs is rijp: haal de hakselaar');
    if (stap === 3) return t('De maïs groeit');
    if (NODIG[stap] !== W.soort)
      return [
        t('Eerst ploegen: haal de ploeg'),
        t('Nu eggen: haal de rotorkopeg'),
        t('Nu zaaien: haal de zaaimachine'),
      ][stap];
    if (!this.bijLand(W.trekker)) return t('Rijd naar de akker');
    if (!W.wil) return t('Laat het werktuig zakken');
    return [t('Ploegen, baan naast baan'), t('Zaaibed maken'), t('Maïs zaaien')][stap];
  }
  meet() {
    this.teller.textContent = Math.floor(this.ver * 100);
    const { zin } = this;
    if (this.missie.textContent !== zin) this.missie.textContent = zin;
  }
  beweeg(dt) {
    if (!this.klaar) return;
    for (const w of this.tuigen) if (w !== this.W) w.tik(dt);
    super.beweeg(dt);
  }
  /** stap klaar: wie meedeed krijgt er geld voor */
  rondAf(stap) {
    this.W.wil = false;
    this.beloon(STAPPEN[stap], this.aandeel.stap(stap, this.akker.gast) ? 3 : 0);
  }
  /** zelf = 1: een speler deed het, en niet de loonwerker */
  geoogst(zelf) {
    this.beloon(zelf ? 'zelf' : 'oogst', this.aandeel.oogst(this.akker.gast) ? 3 : 0);
  }
  /** de akker is leeg: weer stoppels */
  maakLeeg(zelf) {
    this.keek = false;
    this.akker.nieuw();
    this.akker.opWerk?.('leeg', zelf + 1);
    this.geoogst(zelf);
  }
  /** een werktuig voor een andere speler, zie hooiploeg.js */
  maakGast(soort) {
    const { model } = this.tuigen.find((w) => w.soort === soort);
    return new Ploegtuig(this.M, model, soort, this.akker, {});
  }
  /** elk beeld, als er samen gespeeld kan worden: in een kamer is er een akker, die van de maker */
  samen(dt, SM) {
    if (!this.klaar) return;
    this.SM = SM;
    const nu = performance.now();
    this.bijKamer(nu);
    if (!this.L.aan) return;
    this.L.nu = nu;
    if ((this.T += dt) < BEURT) return;
    this.T %= BEURT;
    this.stuur();
  }
  bijKamer(nu) {
    const { SM, L, akker } = this,
      code = SM.aan ? SM.code + SM.id : null;
    if (code === this.code) return;
    this.code = code;
    const gast = akker.gast;
    L.eind();
    // terug naar je eigen akker; die groeide gewoon door
    if (gast) {
      if (!akker.lees(this.bewaar.lees('akker', null), Date.now())) akker.nieuw();
      akker.nieuws = false;
    }
    if (code) {
      this.schrijf();
      L.begin(SM.id, nu);
    }
    this.aandeel.opnieuw();
    this.verteld = this.keek = false;
    for (const w of this.tuigen) w.wil = false;
    this.was = akker.stap;
  }
  hoor(id, d) {
    if (!this.klaar || !this.SM) return;
    const nu = performance.now();
    this.bijKamer(nu);
    this.L.hoor(id, d, nu);
  }
  eraf(id) {
    this.L.weg(id);
  }
  stuur() {
    const b = this.L.bericht(performance.now(), null);
    if (b) this.SM.lijn.stuurAkker(b);
  }
  /** staat de hakselaar op de akker? */
  get hakselt() {
    return !!this.BK?.GK?.mais?.opEigen;
  }
  /** staat er een andere speler bij de akker? */
  get bezoek() {
    if (!this.L.aan) return false;
    const { akker } = this;
    return [...this.SM.gasten.G.values()].some((g) => Math.hypot(g.x - akker.x, g.z - akker.z) < DICHT);
  }
  beloon(wat, sterren) {
    const geld = (sterren && this.verdien?.(sterren)) || 0,
      [zin, ms] = ZIN[wat];
    this.melding(t(zin) + (geld ? ` +€${geld}` : ''), ms);
  }
  verder(dt) {
    const { akker } = this,
      v = this.R.v || this.S;
    akker.groei(dt);
    // in de kamer van een ander rondt hij het af
    const af = akker.gast ? null : akker.rond();
    if (af) this.rondAf(STAPPEN.indexOf(af));
    if (!akker.gast && akker.binnen) this.maakLeeg(1);
    const { stap } = akker,
      [x, z] = [v.x ?? 0, v.z ?? 0],
      ver = Math.hypot(x - akker.x, z - akker.z);
    if (STAPPEN[stap] === 'rijp') {
      if (this.was !== stap) this.zeg('rijp');
      if (ver < 70) this.keek = true;
      if (this.keek && ver > OOGST && !akker.gast && !this.bezoek && !this.hakselt) {
        this.maakLeeg(0);
      }
    }
    this.was = akker.stap;
    this.beeld?.tik();
    if ((this.teller2 += dt) > BEWAAR) {
      this.teller2 = 0;
      this.schrijf();
      this.tuigen.forEach((w, i) => {
        const p = parkeer(akker, i);
        if (!w.trekker && Math.hypot(x - w.x, z - w.z) > TERUG && Math.hypot(w.x - p.x, w.z - p.z) > 1)
          this.thuis(w, i);
      });
    }
  }
  schrijf() {
    // de akker van een ander bewaren we niet
    if (!this.akker.nieuws || this.akker.gast) return;
    this.akker.nieuws = false;
    this.bewaar.zet('akker', this.akker.schrijf(Date.now()));
  }
  get klank() {
    const { W } = this;
    return this.klaar && W.toeren > 0 ? { x: W.x, z: W.z, k: W.werkt } : null;
  }
  /** op de kaart: de akker, en een stip op het werktuig dat je nodig hebt */
  mini(x, punt) {
    const { akker, W } = this,
      { breed, lang, stap } = akker;
    if (!W.trekker) return;
    x.beginPath();
    for (const [p, q] of [
      [0, 0],
      [breed, 0],
      [breed, lang],
      [0, lang],
    ])
      x.lineTo(...punt(...akker.uit(p, q)));
    x.closePath();
    x.fillStyle = stap > 2 ? '#4f8f2c' : '#7a5230';
    x.strokeStyle = '#fff';
    x.lineWidth = 2;
    x.fill();
    x.stroke();
    const w = this.tuigen[stap];
    if (!w || w === W) return;
    x.beginPath();
    x.arc(...punt(w.x, w.z), 8, 0, Math.PI * 2);
    x.fillStyle = '#ff7a3c';
    x.fill();
    x.stroke();
  }
}
