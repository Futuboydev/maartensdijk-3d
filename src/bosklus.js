// Branden blussen met de Chinook, in het bos en in het dorp: de missie, de waterzak bedienen, de meter, de stippen op de kaart en de beloning. Het vuur
// rekent bosbrand.js uit, de zak waterzak.js, en hoe het eruitziet staat in bosbeeld.js.
import { opAkker } from './akker.js';
import { Bosbeeld } from './bosbeeld.js';
import { Bosbrand } from './bosbrand.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';
import { VULHOOG, Waterzak } from './waterzak.js';

const HAAK = 0.55, // zo hoog zit de haak onder de romp, boven de wielen
  BIJ_VUUR = 42, // meter: hier kun je lozen
  BIJ_PLAS = 55,
  GENOEG = 0.35, // met minder water kun je beter eerst vullen
  LAAG = 60, // boven deze hoogte verwaait er te veel
  OUD = 1500,
  HIELP = 0.5, // zoveel vuur moet jouw water weghalen voor een beloning als een ander meehielp
  HOOG = 55; // zo hoog begin je
const getal = (n) => n.toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'nl-NL');
const $ = (q) => document.querySelector(q);

export class Bosklus {
  /**
   * op = { R, melding, tik = bediening met je duim, pad() = met een controller, bezig() = race, ringen of rondvlucht,
   * dorp() = Blusklus, want de zak werkt ook in het dorp, eigen() = heb je een Chinook, mag() = hetzelfde maar dan gaat anders de winkel open, stapIn() = erin, loon(sterren) = wat je verdient, terug(euro) = een boete terug, missie(id) = kaartje in beeld }
   */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    const water = (x, z) => M.bodem(x, z) === 9 && !opAkker(x, z);
    // het vuur blijft in het bos: nooit bij een huis, over een weg of op het water
    const bos = (x, z) => {
      const soort = (M.buiten?.stof(x, z) ?? 0) >> 4;
      return (
        !!M.dak &&
        (soort === 11 || soort === 12) &&
        M.opLand(x, z) &&
        !M.dakhoogte(x, z) &&
        ![1, 9].includes(M.bodem(x, z))
      );
    };
    this.W = new Bosbrand(Math.random, { land: (x, z) => M.opLand(x, z), water, bos });
    this.Z = new Waterzak({
      water,
      grond: (x, z) => M.dakhoogte(x, z),
      kroon: (x, z) => M.hoogte(x, z),
    });
    this.klok = 0;
    this.gezegd = {};
    const vak = (this.vak = $('#m_zakvak'));
    [this.streep, this.tal] = [vak.querySelector('i'), vak.querySelector('b')];
    $('#d_zak').onclick = () => this.los();
    $('#zakhaak').onclick = () => this.koppel();
  }
  /** de Chinook, als jij erin zit */
  get v() {
    const { v } = this.op.R;
    return v?.soort === 'chinook' ? v : null;
  }
  /** hangt er nu een zak aan jouw Chinook */
  get aan() {
    return !!this.v && !!(this.W.plek || this.dorp) && !this.op.bezig();
  }
  /** de brand in het dorp, als die er is; zie blus.js */
  get dorp() {
    const W = this.op.dorp?.()?.W;
    return W?.brandt ? W : null;
  }
  maakBeeld() {
    this.beeld ||= new Bosbeeld(this.M, this.W, this.Z, (x, z) => this.M.hoogte(x, z));
  }
  brand(nr) {
    this.gedeeld = false; // er blust een ander mee, zie samenbos.js
    this.boete = null; // wat je betaalde omdat je deze brand zelf veroorzaakte, zie verdwaald.js
    const { W, op, S } = this,
      { v } = this;
    this.maakBeeld();
    this.M.laadDak?.()?.catch((e) => console.error(e));
    W.steekAan(v || S, nr);
    this.beeld.zet();
    this.gezegd = {};
    return W.plek;
  }
  weg() {
    this.W.rust();
    this.beeld?.zet();
  }
  /** een missie: er breekt brand uit, en je hangt in de Chinook met uitzicht op de rook en het water */
  async begin() {
    const { W, S, G, op } = this;
    if (op.R.wacht || op.bezig() || !op.mag()) return;
    // het bos in het zuiden komt anders pas binnen als je er al vlakbij bent
    const land = this.M.bilt?.laad();
    if (!this.v) {
      if (op.R.v && !op.uitVoertuig()) return;
      if (!(await op.stapIn())) return;
    }
    await land;
    const { v } = this;
    if (!v) return;
    if (!W.brandt) {
      this.brand();
      this.Z.rust();
    }
    if (v.staat) {
      // boven het bos naast de plas, met de neus naar het water
      const { plek } = W,
        plas = W.plas(),
        d = Math.hypot(plas.x - plek.x, plas.z - plek.z) || 1,
        x = plas.x + ((plas.x - plek.x) / d) * 130,
        z = plas.z + ((plas.z - plek.z) / d) * 130,
        [X, Z] = this.M.opLand(x, z, 40) ? [x, z] : [plek.x, plek.z];
      v.motor = true;
      v.inLucht({ x: X, y: HOOG, z: Z, kijk: Math.atan2(X - plas.x, Z - plas.z), vaart: 0 });
      S.zet(X, Z, v.kijk);
      op.R.R.begin(v);
      op.klaargezet();
    }
    G.brandweer?.('alarm');
    op.melding(t('Bosbrand! Vul de waterzak in een plas en gooi hem leeg boven het vuur.'), 7000);
  }
  koppel() {
    if (!this.v || this.op.bezig()) return false;
    const { Z, op } = this;
    if (Z.los || (!this.aan && !this.hand)) {
      Z.koppel();
      this.hand = true;
      this.maakBeeld();
      op.melding(t('Waterzak vast. Stijg op om hem te laten zakken.'), 2600);
    } else if (Z.ontkoppel()) {
      this.hand = false;
      op.melding(t('Waterzak los. Je kunt zonder zak verder vliegen.'), 3000);
    } else op.melding(t('Stijg eerst op tot de waterzak uithangt.'), 2500);
    return true;
  }
  /** de klep open of dicht; geeft of dat hier iets betekent */
  los() {
    const { Z, G, op } = this;
    if (!this.aan && !this.hand) return false;
    if (Z.los) {
      op.melding(t('Koppel de waterzak weer aan om verder te blussen.'), 2600);
      return true;
    }
    if (Z.klep()) G.brandweer?.(Z.open ? 'open' : 'dicht');
    else op.melding(t('De waterzak is leeg. Vul hem in een plas.'), 2600);
    return true;
  }
  /** de toets B: in de Chinook zonder brand begint de missie */
  toets(code) {
    if (code === 'KeyN') return this.koppel();
    if (code !== 'KeyB' || !this.v || this.op.bezig()) return false;
    if (this.aan || (this.hand && this.Z.hangt)) return this.los();
    this.op.missie('bosbrand');
    this.begin().catch((e) => console.error(e));
    return true;
  }
  get knop() {
    return this.op.tik ? t('Tik op de druppel') : this.op.pad() ? t('Druk op RB') : t('Druk op B');
  }
  /** voor het kaartje in beeld */
  stap() {
    const { W, v } = this;
    if (!this.op.eigen()) return { zin: t('Je hebt een eigen Chinook nodig. Die koop je in de shop.') };
    if (!W.plek) return { zin: t('Kies de missie opnieuw voor een nieuwe brand.') };
    const stap = [W.vuur.length - W.branden, W.vuur.length];
    if (W.klaar) return { zin: t('De brand is uit!'), stap };
    if (!v) return { zin: t(this.op.tik ? 'Stap in de Chinook.' : 'Stap in de Chinook met K.'), stap };
    return this.ronde(W.plek, stap);
  }
  /** hetzelfde voor een brand in het dorp; niets als je niet in de Chinook zit */
  dorpstap() {
    const { v, dorp } = this;
    if (!v || !dorp) return null;
    return this.ronde(dorp.naaste(v.x, v.z), [dorp.vuur.length - dorp.branden, dorp.vuur.length]);
  }
  /** water halen en lossen boven dit vuur */
  ronde({ x, z }, stap) {
    const { W, Z, v } = this,
      vuur = { x, z },
      ver = Math.hypot(x - v.x, z - v.z),
      procent = Math.round(Z.vol * 100),
      hoogte = Math.max(0, Math.round(v.pos.y));
    if (Z.los) return { zin: t('Koppel de waterzak weer aan om verder te blussen.'), stap };
    if (Z.nat && Z.vol < 0.995 && !Z.open) {
      if (Z.smal) return { zin: t('Dit water is te smal. Zoek een bredere plas of sloot.'), stap };
      if (Z.snel) return { zin: t('Te snel. Hang stil boven het water.'), stap };
      if (Z.vult) return { zin: t('Blijf hangen: {0}% vol.', procent), stap };
      return { zin: t('Zak nog iets: de zak moet onder water.'), stap };
    }
    if (Z.vol > GENOEG || (Z.vol > 0 && ver < BIJ_VUUR)) {
      if (ver > BIJ_VUUR) return { zin: t('Vlieg naar de rook. Je hebt {0}% water.', procent), naar: vuur, stap };
      if (v.pos.y > LAAG) return { zin: t('Zak naar 40 meter, anders verwaait het water.'), naar: vuur, stap };
      return { zin: Z.open ? t('Het water valt!') : t('{0} om het water te lossen.', this.knop), naar: vuur, stap };
    }
    const naar = W.plas(v, vuur);
    if (Math.hypot(naar.x - v.x, naar.z - v.z) > BIJ_PLAS)
      return { zin: t('Vlieg naar het water: de blauwe stip op de kaart.'), naar, stap };
    return {
      zin:
        hoogte > VULHOOG
          ? t('Hang boven het water en zak tot {0} meter. Je zit op {1}.', Math.floor(VULHOOG) - 1, hoogte)
          : t('Schuif naar het midden van het water.'),
      naar,
      stap,
    };
  }
  tik(dt) {
    const { W, Z, G, op, M, v, aan, dorp } = this;
    const knop = $('#zakhaak');
    knop.hidden = !v || op.bezig();
    if (!knop.hidden) {
      const tekst = (op.tik ? '' : 'N · ') + (Z.los || (!aan && !this.hand) ? t('Zak vast') : t('Zak los'));
      if (knop.textContent !== tekst) knop.textContent = tekst;
    }
    if (!v) this.hand = false;
    const mee = (aan && (W.brandt || !!dorp)) || (!!v && this.hand && !op.bezig());
    if (aan || mee) this.maakBeeld();
    const { beeld } = this;
    v?.zak(mee && !Z.los ? Z.uit : 0, Z.los ? 0 : Z.vol);
    if (!dorp) this.gezegd.dorp = false;
    else if (aan && !W.brandt)
      this.eens('dorp', t('Het dorp staat in brand! Vul de waterzak: de blauwe stip op de kaart.'), 6000);
    this.meter((aan || mee) && !Z.los);
    if (!W.plek && !aan && !mee && !Z.uit && !Z.water.length) return beeld?.wolken.length && beeld.tik(dt);
    if (v) {
      for (const e of Z.tik(dt, this.haak(v), v.staat ? 0 : v.boven, mee)) this.gebeurt(e);
      const laag = v.boven < 24 && M.bodem(v.x, v.z) === 9 && !opAkker(v.x, v.z);
      if (laag && Math.random() < dt * 14) beeld.nevel(v.x, v.z, v.boven);
    } else {
      // zonder jou erin gaat de zak naar binnen; wat al viel, valt door
      if (Z.uit) Z.uit = 0;
      const er = [];
      Z.valt(dt, er);
      for (const e of er) this.gebeurt(e);
    }
    for (const [wat, n] of W.tik(dt)) {
      if (wat === 'klaar') this.klaar(n);
      else if (wat === 'groter') this.groter(n);
      else if (wat === 'over') this.eens('over', t('Het vuur slaat weer over. Maak ook de randen nat.'), 4200);
    }
    beeld.tik(dt);
    this.geluid(dt);
    const w = v || this.S,
      ver = W.ver(w.x, w.z);
    if (W.plek && ((W.klaar && ver > 700) || (!W.klaar && W.tijd > OUD && ver > 900))) this.weg();
  }
  haak(v) {
    const p = v.pos.clone().set(0, HAAK, 0).applyQuaternion(v.q).add(v.g.position);
    return [p.x, p.y, p.z];
  }
  gebeurt([wat, x, z, liter]) {
    const { W, Z, G, op, beeld } = this;
    if (wat === 'neer') {
      const bos = W.plek ? W.nat(x, z, liter) : 0,
        n = bos || this.dorp?.natte(x, z, liter);
      if (n && Math.random() < 0.6) beeld.stoom(x, z, bos ? 0 : this.M.dakhoogte(x, z));
      else if (Math.random() < 0.25) beeld.plons(x, z, 0.3);
      if (n && Math.random() < 0.15) G.brandweer?.('sis');
    } else if (wat === 'plons') {
      beeld.plons(Z.p[0], Z.p[2], 2);
      G.brandweer?.('straal');
    } else if (wat === 'vol') {
      G.brandweer?.('raam');
      op.melding(t('De zak is vol. Op naar de brand!'), 2600);
    } else if (wat === 'leeg') {
      G.brandweer?.('dicht');
    }
  }
  /** een tip hoor je per brand maar een keer */
  eens(wat, tekst, ms) {
    if (this.gezegd[wat]) return;
    this.gezegd[wat] = true;
    this.op.melding(tekst, ms);
  }
  /** het vuur heeft er een stuk bos bij */
  groter(n) {
    const { W, G, v, S } = this,
      w = v || S;
    if (W.ver(w.x, w.z) > 3000) return;
    if (n === 1) this.eens('groter', t('De bosbrand breidt zich uit! Gooi snel water op het vuur.'), 5000);
    else if (W.maat > 1.6)
      this.eens('groot', t('De bosbrand is nu veel groter. Elke lading water houdt hem tegen.'), 5000);
    else return;
    G.brandweer?.('alarm');
  }
  geluid(dt) {
    const { W, Z, G, v } = this;
    this.klok += dt;
    if (this.klok < 0.2) return;
    this.klok = 0;
    if (Z.open || Z.vult) G.brandweer?.('straal');
    const w = v || this.S;
    if (W.branden && W.ver(w.x, w.z) < 70 && Math.random() < 0.5) G.brandweer?.('knetter');
  }
  klaar(sterren) {
    const { W, G, op } = this;
    G.brandweer?.('klaar');
    const eigen = this.boete !== null,
      // in een kamer kan een ander hem hebben geblust, dan verdien jij niets
      hielp = !(W.gast || this.gedeeld) || W.vuur.reduce((s, f) => s + f.weg, 0) > HIELP,
      geld = !hielp ? 0 : eigen ? op.terug(this.boete) : op.loon(sterren),
      zin = '★'.repeat(sterren) + '☆'.repeat(3 - sterren) + ' ' + t('De bosbrand is uit!');
    this.boete = null;
    op.melding(
      geld ? zin + ' ' + t(eigen ? 'Je krijgt je boete van {0} terug.' : 'Je verdient {0}.', bedrag(geld)) : zin,
      7000,
    );
  }
  /** de watermeter naast de snelheid, en de knop op je telefoon */
  meter(aan) {
    const { Z, vak } = this,
      knop = $('#d_zak');
    if (vak.hidden === aan) vak.hidden = !aan;
    if (knop.hidden === aan) knop.hidden = !aan;
    if (!aan) return;
    const n = Math.round(Z.vol * 100);
    if (n !== this.was || Z.liter !== this.liter) {
      [this.was, this.liter] = [n, Z.liter];
      this.streep.style.setProperty('--vol', n / 100);
      this.tal.textContent = n + '%';
      vak.querySelector('small').textContent = t('{0} liter', getal(Z.liter));
    }
    vak.classList.toggle('vult', Z.vult);
    knop.classList.toggle('kan', Z.vol > 0 && !Z.open);
    knop.classList.toggle('in', Z.open);
  }
  /** stippen op de grote kaart: [x, noord, soort] */
  stippen() {
    const { W, v, dorp } = this,
      uit = [],
      p = W.brandt ? W.plas(v || undefined) : dorp && v ? W.plas(v, dorp.plek) : null;
    if (p) uit.push([p.x, -p.z, 'water']);
    for (const q of [W.brandt && W.plek, dorp?.plek]) if (q) uit.push([q.x, -q.z, 'vuur']);
    return uit;
  }
  /** en op de minikaart; wat buiten beeld ligt, staat op de rand */
  mini(c, punt) {
    for (const [x, y, soort] of this.stippen()) {
      const [a, b] = punt(x, -y),
        k = Math.max(1, Math.hypot(a - 168, b - 168) / 150);
      c.beginPath();
      c.arc(168 + (a - 168) / k, 168 + (b - 168) / k, 12, 0, 7);
      c.fillStyle = soort === 'vuur' ? '#e4351b' : '#1f8fe0';
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.fill();
      c.stroke();
    }
  }
}
