// Koeien voeren op het scherm: de mengwagen aanhangen, wat de knop nu doet, hoeveel erin zit en wat je moet doen. Laden,
// mengen en lossen doet mengwagen.js. Hangt van buitenaf aan balenklus.js: die verdeelt de toetsen tussen de machines.
import { haakAan } from './aanhaak.js';
import { Maaiklus } from './maaiklus.js';
import { Mengwagen } from './mengwagen.js';
import { knopzin } from './knopzin.js';
import { t } from './taal.js';
import { Voerbeeld } from './voerbeeld.js';
import { HEK, KUILEN, muur, SILO, STAL, uit } from './voerplek.js';
import { RECEPT, Voerwerk } from './voerwerk.js';
import { laadModel } from './voertuig.js';

const DICHTBIJ = 16, // meter tot de wagen om hem met B aan te hangen
  TERUG = 90; // zo ver weg gaat een losse wagen terug naar zijn plek
const HULP = {
  toetsen: [
    ['E', 'hap uit de kuil of lossen'],
    ['W S', 'gas en rem'],
    ['A D', 'sturen, ook achteruit'],
    ['C', 'andere camera'],
    ['B', 'mengwagen afkoppelen'],
    ['X', 'uitstappen'],
  ],
  tik: [
    ['Inladen', 'hap uit de kuil of lossen'],
    ['Afkoppelen', 'mengwagen afkoppelen'],
    ['Links slepen', 'gas, rem en sturen'],
  ],
  pad: [
    ['RB', 'hap uit de kuil of lossen'],
    ['RT LT', 'gas en rem'],
    ['Linker stick', 'sturen, ook achteruit'],
    ['Kruisje rechts', 'mengwagen afkoppelen'],
  ],
};
const ZIN = {
  stilstaan: ['Zet de trekker eerst stil.', 2000],
  inklappen: ['De mengwagen is nog bezig. Druk daarna nog een keer.', 3000],
  plek: ['Hier is geen plek voor de mengwagen. Rijd een stukje het erf op.', 4200],
  ver: ['Rijd met de achterkant de kuil in om te laden, of langs het voerhek om te lossen.', 4600],
  dichterbij: ['Nog iets verder achteruit, tot vlak voor de kuil.', 3000],
  vol: ['Er kan niets meer bij. Rijd langs het voerhek.', 3200],
  leeg: ['De wagen is leeg.', 1800],
  leegte: ['Er zit nog niets in. Rijd eerst achteruit naar een kuil.', 3600],
  weinig: ['Er kwam te weinig uit voor alle koeien. Laad nog wat bij.', 4200],
  honger: ['Het voer is op. De koeien lusten nog wel een ronde.', 3600],
  tik: ['Drie happen maïs, twee happen gras. Rijd achteruit naar een kuil en tik op Inladen.', 6500],
  pad: ['Drie happen maïs, twee happen gras. Rijd achteruit naar een kuil en druk op RB.', 6500],
  toets: ['Drie happen maïs, twee happen gras. Rijd achteruit naar een kuil en druk op E.', 6500],
};
const TEKEN =
  '<path d="M7 8c-2 0-4-1-4-3 2 0 3 .5 4 1.500M17 8c2 0 4-1 4-3-2 0-3 .5-4 1.500M7 7h10l-1 7c0 3-1 6-4 6s-4-3-4-6zM10 11h.01M14 11h.01M10.500 17h.01M13.500 17h.01"/>';

export class Voerklus extends Maaiklus {
  /** app zoals in balenklus.js, met verdien(sterren) = zoveel geld kwam erbij */
  constructor(app) {
    super(app, {
      model: 'mengwagen',
      vak: 'm_voervak',
      zin: ZIN,
      hulp: HULP,
      teken: TEKEN,
      knop: 'Laden of lossen',
      eenheid: 'kg',
    });
    this.missie = document.createElement('small');
    this.missie.className = 'baalmissie';
    this.missie.setAttribute('aria-live', 'polite');
    this.vak.append(this.missie);
    this.voer = new Voerwerk();
    this.rondes = 0; // zo vaak gevoerd, sinds je binnenkwam
  }
  async laad() {
    const { M } = this,
      m = await laadModel(M.L, 'mengwagen');
    this.land = this.voer;
    this.W = new Mengwagen(M, m, this.voer, { zeg: (wat) => this.hoor(wat) });
    if (M.sc) this.beeld = new Voerbeeld(M, this.voer, this.W);
    M.leven.push(this.W);
    if (this.beeld) M.leven.push(this.beeld);
    this.thuis();
    // muren en het hek houden je tegen, net als een echt gebouw
    const oud = M.muurBij;
    M.muurBij = (x, z, h) => muur(x, z, h, this.voer.weg) || !!oud?.(x, z, h);
    this.klaar = true;
  }
  /** elk beeld: zodra de andere machines er zijn komt deze erbij */
  bij(BK) {
    if (this.haalt || !BK.EK.klaar) return;
    this.haalt = this.laad().then(
      () => haakAan(BK, this, () => t('De mengwagen staat los.')),
      (e) => console.warn('koeien voeren niet geladen', e),
    );
  }
  dichtbij(v) {
    return this.klaar && Math.hypot(v.x - this.W.x, v.z - this.W.z) < DICHTBIJ;
  }
  thuis() {
    const { W } = this;
    W.toon(true);
    W.verzet(STAL);
    W.gerold = 0;
    W.sprong = true;
    W.ver = 300;
    W.plaats();
  }
  koppel(v) {
    this.W.ver = 0;
    return super.koppel(v);
  }
  los(v) {
    const { W } = this;
    if (v.snelheid > 0.6) this.zeg('stilstaan');
    else if (W.hapt || W.wil) {
      W.wil = false;
      this.zeg('inklappen');
    } else {
      W.koppel(null);
      v.zetKar(null);
      return true;
    }
    return false;
  }
  /** de grote knop: bij een kuil een hap, langs het hek lossen */
  werk() {
    const { W, voer: w } = this,
      v = W.trekker;
    if (W.hapt) return;
    if (W.wil) W.wil = false;
    else {
      const k = W.voorKuil();
      if (k) {
        if (v.snelheid > 0.4) return this.zeg('stilstaan');
        if (!w.past()) return this.zeg('vol');
        if (k[1] > 1.1) return this.zeg('dichterbij');
        W.hap(k[0]);
      } else if (W.inGang) {
        if (!w.inhoud) return this.zeg('leegte');
        W.wil = true;
      } else return this.zeg('ver');
    }
    this.toon(true);
  }
  hoor(wat) {
    if (wat === 'hap') return this.meet();
    if (wat !== 'leeg') return this.zeg(wat);
    const { voer: w } = this,
      gelegd = w.gelegd,
      uitslag = w.klaar();
    if (!uitslag) return this.zeg(gelegd ? 'weinig' : 'leeg');
    this.rondes++;
    const [sterren, klopt, gemengd, verdeeld] = uitslag,
      geld = this.verdien?.(sterren) || 0,
      tip = !klopt
        ? t('Neem drie happen maïs op twee happen gras.')
        : !gemengd
          ? t('Laat de vijzel langer draaien voor je lost.')
          : !verdeeld
            ? t('Rijd langs het hele hek, dan krijgt elke koe wat.')
            : t('Precies goed: elke koe eet.');
    if (this.G.c && this.G.aan) this.G.koe(...uit((HEK.a0 + HEK.a1) / 2, HEK.b + 1));
    this.melding(`${'★'.repeat(sterren)}${'☆'.repeat(3 - sterren)} ${tip}${geld ? ` +€${geld}` : ''}`, 6500);
  }
  /** wat er nu te doen is, in een zin */
  get stap() {
    const { W, voer: w } = this,
      k = W.voorKuil();
    if (W.hapt) return t('Het snijbord pakt een hap…');
    if (W.wil) return W.stroom ? t('Lossen, rijd rustig door') : t('Rijd langs het voerhek');
    const nog = ['mais', 'gras'].map((s) => Math.max(0, Math.round((RECEPT[s] - w.kg[s]) / 200)));
    if (k && nog[k[0]] && w.past())
      return k[1] > 1.1 ? t('Nog {0} m achteruit', Math.ceil(k[1])) : knopzin(this, 'Inladen');
    if (w.goed) return t('Rijd langs het voerhek');
    if (nog[0]) return t('Maïskuil: nog {0} happen', nog[0]);
    if (nog[1]) return t('Graskuil: nog {0} happen', nog[1]);
    if (!w.gemengd) return t('Mengen: {0}%', Math.floor(w.mix * 100));
    return W.inGang ? knopzin(this, 'Lossen') : t('Rijd langs het voerhek');
  }
  meet() {
    this.teller.textContent = Math.round(this.voer.inhoud);
    const { stap } = this;
    if (this.missie.textContent !== stap) this.missie.textContent = stap;
  }
  verder(dt) {
    const { W, voer: w } = this;
    if (w.tik(dt) && W.trekker) this.zeg('honger');
    this.beeld?.tik(dt);
    if (W.trekker) return;
    const v = this.R.v || this.S;
    // een losse wagen die je ergens laat staan is er de volgende keer weer
    if (Math.hypot(v.x - W.x, v.z - W.z) > TERUG) {
      w.vul();
      if (Math.hypot(W.x - STAL.x, W.z - STAL.z) > 1) this.thuis();
    }
  }
  get kort() {
    return this.W?.trekker && (this.W.wil || (this.W.inGang && !this.W.voorKuil())) ? 'Lossen' : 'Inladen';
  }
  /** waar je nu heen moet, en of dat de maïskuil (0), de graskuil (1) of het voerhek (-1) is */
  get doel() {
    const w = this.voer,
      k = w.goed || w.genoeg ? -1 : w.kg.mais < RECEPT.mais ? 0 : 1;
    return [k, k < 0 ? uit((HEK.a0 + HEK.a1) / 2, HEK.b - 2) : uit(SILO.a0, (KUILEN[k].b0 + KUILEN[k].b1) / 2)];
  }
  /** voor het missiekaartje: dezelfde zin, maar met de pijl erbij als je nog moet rijden */
  kaartje() {
    const { W, stap: zin } = this,
      [k, [x, z]] = this.doel;
    if (W.hapt || W.wil || W.inGang || W.voorKuil()) return { zin };
    return { zin: k < 0 ? zin : t('Rijd achteruit de kuil in.') + ' ' + zin, naar: { x, z }, dichtbij: true };
  }
  /** op de kaart: waar je nu heen moet */
  mini(x, punt) {
    const { W } = this,
      [k, doel] = this.doel,
      p = punt(...doel),
      m = x.canvas.width / 2,
      ver = Math.max(Math.abs(p[0] - m), Math.abs(p[1] - m)) / Math.max(1, m - 18),
      [a, b] = ver > 1 ? [m + (p[0] - m) / ver, m + (p[1] - m) / ver] : p;
    if (!W.trekker) return;
    x.beginPath();
    x.arc(a, b, 9, 0, Math.PI * 2);
    x.fillStyle = k === 0 ? '#ffc93c' : k === 1 ? '#6fae3a' : '#ff7a3c';
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.fill();
    x.stroke();
  }
}
