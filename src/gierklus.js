// Mest uitrijden op het scherm: vullen bij de mestsilo, de bemester laten zakken op het perceel, hoe vol de tank is en hoeveel er
// al bemest is. Het werk zelf doen giertank.js en gierland.js. De rest gaat zoals bij het maaien, zie maaiklus.js.
import { opErf } from './erf.js';
import { Gierbeeld } from './gierbeeld.js';
import { Gierland, Vulpunt } from './gierland.js';
import { Giertank } from './giertank.js';
import { Maaiklus } from './maaiklus.js';
import { knopzin } from './knopzin.js';
import { t } from './taal.js';
import { laadModel } from './voertuig.js';

const $ = (s) => document.querySelector(s);

const HULP = {
  toetsen: [
    ['E', 'vullen of bemesten'],
    ['W S', 'gas en rem'],
    ['A D', 'sturen, ook achteruit'],
    ['C', 'andere camera'],
    ['B', 'giertank afkoppelen'],
    ['X', 'uitstappen'],
  ],
  tik: [
    ['Vullen', 'vullen of bemesten'],
    ['Afkoppelen', 'giertank afkoppelen'],
    ['Links slepen', 'gas, rem en sturen'],
  ],
  pad: [
    ['RB', 'vullen of bemesten'],
    ['RT LT', 'gas en rem'],
    ['Linker stick', 'sturen, ook achteruit'],
    ['Kruisje rechts', 'giertank afkoppelen'],
  ],
};
const ZIN = {
  stilstaan: ['Zet de trekker eerst stil.', 2000],
  geenplek: ['De bemester kan hier niet uitklappen. Rijd een stukje verder het gras op.', 3600],
  inklappen: ['De bemester klapt in. Druk daarna nog een keer.', 3000],
  slang: ['De zuigslang zit nog aan de tank. Wacht even.', 2600],
  leeg: ['De tank is leeg. Vul hem bij de mestsilo op de kaart.', 4200],
  op: ['De tank is leeg. Haal een nieuwe lading bij de mestsilo.', 4600],
  vol: ['De tank is vol. Rijd naar het bruine perceel op de kaart.', 4600],
  weg: ['Het vullen is gestopt. Blijf stilstaan bij de standpijp.', 3600],
  dichterbij: ['Rijd iets dichter naar de standpijp bij de mestsilo.', 3200],
  balk: ['De bemester moet eerst omhoog.', 2600],
  ver: ['Hier mag geen mest in de grond. Het perceel staat bruin op de kaart.', 3800],
  eind: ['Einde van het perceel: de bemester gaat omhoog. Keer om en laat hem weer zakken.', 5200],
  seizoen: ['Mest uitrijden mag alleen in de lente en de zomer. Kies een ander seizoen bij Instellingen.', 5600],
  nat: ['De grond is te nat om te bemesten. Wacht tot het droog is.', 4200],
  plek: ['Hier is geen plek voor de giertank. Rijd naar een recht stuk weg of het land in.', 4200],
  tik: ['Vul de tank bij de mestsilo, het bruine punt op de kaart. Sta stil en tik op Vullen.', 6500],
  pad: ['Vul de tank bij de mestsilo, het bruine punt op de kaart. Sta stil en druk op RB.', 6500],
  toets: ['Vul de tank bij de mestsilo, het bruine punt op de kaart. Sta stil en druk op E.', 6500],
  rijden: ['Er zit nog mest in de tank. Rijd naar het bruine perceel op de kaart.', 5200],
  af: ['Het hele perceel is bemest. Goed gewerkt!', 6500],
};
const TEKEN =
  '<rect x="2" y="6" width="14" height="8" rx="4"/><circle cx="7" cy="17.500" r="2.200"/><circle cx="12.500" cy="17.500" r="2.200"/><path d="M16 10h3v5M16.500 15h6M17.500 15v4M19.500 15v4M21.500 15v4"/>';
const BRUIN = '#7a4a1e';

export class Gierklus extends Maaiklus {
  constructor(app) {
    super(app, {
      model: 'giertank',
      Soort: Giertank,
      vak: 'm_giervak',
      zin: ZIN,
      hulp: HULP,
      teken: TEKEN,
      knop: 'Vullen of bemesten',
      eenheid: '% vol',
      kleur: BRUIN,
    });
    this.missie = document.createElement('small');
    this.missie.className = 'baalmissie';
    this.vak.append(this.missie);
  }
  async laad() {
    const { M } = this,
      m = await laadModel(M.L, 'giertank');
    this.land = new Gierland();
    this.V = new Vulpunt();
    this.W = new Giertank(M, m, m, this.land, {
      zeg: (wat) => this.zeg(wat),
      sleuf: (...a) => this.beeld?.sleuf(...a),
    });
    if (M.sc) this.beeld = new Gierbeeld(M, m, this.V, this.land);
    M.leven.push(this.W, this.V);
    if (this.beeld) M.leven.push(this.beeld);
    this.klaar = true;
  }
  zeg(wat) {
    // hangt er nog een halve lading achter, dan hoef je niet eerst te vullen
    super.zeg(this.W.vol > 0.05 && ['tik', 'pad', 'toets'].includes(wat) ? 'rijden' : wat);
  }
  /** geeft of hij los is */
  los(v) {
    if (this.V.vult || this.V.aan > 0) {
      this.V.vult = false;
      this.zeg('slang');
      return false;
    }
    return super.los(v);
  }
  /** staat hij bij de standpijp en kan er nog iets bij? */
  get kanVullen() {
    const { W, V } = this;
    return !W.wil && !W.laag && W.vol < 1 && V.haalt(W);
  }
  /** bij de standpijp vullen, op het perceel de bemester laten zakken of optillen */
  werk() {
    const { W, V } = this;
    W.inklap = false;
    if (V.vult) V.vult = false;
    else if (this.kanVullen) {
      const nee = V.waarom(W);
      if (nee) return this.zeg(nee);
      V.begin(W);
    } else {
      const nee = !W.wil && W.waarom();
      if (nee) return this.zeg(nee !== 'seizoen' && nee !== 'nat' && opErf(W.x, W.z, 6) ? this.opHetErf : nee);
      W.wil = !W.wil;
    }
    this.toon(true);
  }
  get opHetErf() {
    return this.W.vol < 1 ? 'dichterbij' : 'vol';
  }
  /** voor de grote knop: ingedrukt zolang de tank vult of bemest */
  get bezig() {
    return this.W.wil || this.V.vult;
  }
  meet() {
    const { W, V, land } = this,
      { vol } = W;
    this.teller.textContent = vol === 1 || !vol ? vol * 100 : Math.min(99, Math.max(1, Math.round(vol * 100)));
    const [zin, kan] = this.stap;
    this.missie.textContent = t('Bemest: {0}% · {1}', land.klaar ? 100 : Math.floor(land.deel * 100), zin);
    if (W.trekker) $('#d_laad').classList.toggle('kan', !!kan && !V.vult);
  }
  get kort() {
    return this.V?.vult || (this.W && this.kanVullen) ? 'Vullen' : 'Bemesten';
  }
  /** voor het missiekaartje: dezelfde zin, maar met de pijl erbij als je nog moet rijden */
  kaartje() {
    const { W, V, M, land } = this,
      [zin] = this.stap;
    if (V.vult || W.wil || this.kanVullen || land.nietNu(M.jaar, M.nat)) return { zin };
    if (!W.vol) return { zin: t('Rijd naar de mestsilo om te vullen.'), naar: { x: V.x, z: V.z }, dichtbij: true };
    if (!W.waarom()) return { zin };
    return { zin: t('Rijd naar het bruine perceel op de kaart.'), naar: { x: land.x, z: land.z } };
  }
  /** wat je nu moet doen, en of de grote knop daarbij hoort */
  get stap() {
    const { W, V, M, land } = this,
      rijdt = Math.abs(W.v) > 0.3;
    if (V.vult) return [V.aan < 1 ? t('Slang aankoppelen…') : t('Tank vullen…')];
    if (W.wil) {
      if (W.laag < 1) return [t('De bemester zakt…')];
      return [W.stroomt ? t('Mest gaat de grond in') : t('Rijd rustig vooruit')];
    }
    if (this.kanVullen) return rijdt ? [t('Zet de trekker stil')] : [knopzin(this, 'Vullen'), true];
    const nee = land.nietNu(M.jaar, M.nat);
    if (nee) return [nee === 'nat' ? t('Wacht tot het droog is') : t('Wacht op de lente of de zomer')];
    if (!W.vol) return [t('Mestsilo: {0} m · volg de kaart', Math.round(V.naaste(W).ver))];
    if (!W.waarom()) return [knopzin(this, 'Bemesten'), true];
    return [t('Perceel: {0} m · volg de kaart', Math.round(land.ver(W.x, W.z)))];
  }
  verder(dt) {
    const { V, land } = this,
      nieuws = V.tik(dt);
    if (nieuws) {
      this.zeg(nieuws);
      this.wacht = 0;
    }
    if (land.klaar && !this.af) this.zeg('af');
    this.af = land.klaar;
    if (land.verder(dt)) this.beeld?.leeg();
    this.beeld?.tik();
  }
  get klank() {
    const { W, V } = this,
      k = this.klaar ? Math.max(W.werkt, V.vult ? (V.stroomt ? 0.6 : 0.25) : 0) : 0;
    return k ? { x: W.x, z: W.z, k } : null;
  }
  teDoen({ gras }) {
    return !gras;
  }
  /** het perceel op de minikaart, bruin waar nog niets is gebeurd, en waar je heen moet */
  mini(x, punt) {
    super.mini(x, punt);
    const { W, V } = this;
    if (W.vol > 0 && !V.vult && !this.kanVullen) return;
    const p = punt(V.x, V.z),
      m = x.canvas.width / 2,
      ver = Math.max(Math.abs(p[0] - m), Math.abs(p[1] - m)) / Math.max(1, m - 18),
      [a, b] = ver > 1 ? [m + (p[0] - m) / ver, m + (p[1] - m) / ver] : p;
    x.beginPath();
    x.arc(a, b, 9, 0, Math.PI * 2);
    x.fillStyle = BRUIN;
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.fill();
    x.stroke();
  }
}
