// De productieslagerij van 1906 aan de Industrieweg 40: waar je loopt, en hoe je ossenworst of paté maakt, van koelcel tot pallet.
// Weet niets van beeld, geluid of knoppen. De buitenkant staat in bouw/slagerij.py; de inrichting is verzonnen.

const n = Math.hypot(0.36119, 0.93254);
/** midden van de voordeur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -1129.73, z: -428.022, u: [0.36119 / n, -0.93254 / n] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

/** van dorp naar slagerij: hoe ver naar binnen, en hoe ver naar rechts */
export function naarHal(x, z) {
  const [a, b] = DEUR.u,
    dx = x - DEUR.x,
    dz = z - DEUR.z;
  return [dx * a + dz * b, -dx * b + dz * a];
}
export function naarDorp(l, r) {
  const [a, b] = DEUR.u;
  return [DEUR.x + l * a - r * b, DEUR.z + l * b + r * a];
}

export const MAAT = { diep: 16, links: -3, rechts: 11, hoog: 3.4 };
/** de sluis: hier trek je een schone jas aan en was je je handen; in de achterwand zit een schuifdeur */
export const SLUIS = { diep: 3.2, rechts: 3, dik: 0.1, deur: [0.35, 1.85], deurhoog: 2.25 };
/** de koelcel, met een opening in de voorwand */
export const CEL = { van: 4.7, tot: 9.1, voor: 0.3, dik: 0.1, deur: [6.15, 7.65], deurhoog: 2.2 };
/** de grote deur naar het laadperron */
export const LAADDEUR = { van: 5.04, tot: 8.64, hoog: 3.05 };
/** alles waar je tegenaan loopt: [van l, tot l, van r, tot r] */
export const SPUL = {
  bankje: [0.55, 2.65, -3, -2.5],
  wasbak: [1.05, 2.35, 2.42, 3],
  zuil: [5.05, 5.4, 1.95, 2.45],
  rund: [4.8, 5.4, -2.95, -0.35],
  varken: [8.4, 9, -2.95, -0.35],
  tafel: [6.9, 11.1, 3.3, 4.9],
  rek1: [7.15, 8.35, 6.55, 7.35],
  rek2: [9.35, 10.55, 6.55, 7.35],
  molen: [9.55, 11.05, -2.95, -1.5],
  cutter: [12.4, 14.7, -2.95, -0.75],
  vuller: [14.15, 15.35, 2.35, 3.6],
  vultafel: [14.3, 15.2, 3.6, 6.7],
  kast: [12.9, 15.9, 9.5, 11],
  pak: [7.4, 11.2, 10.1, 11],
  pallet: [1.75, 2.95, 6.2, 7.5],
};
/** waar de bak op wielen staat als hij onder de molen, bij de cutter of naast de vuller hoort */
export const BAKPLEK = { molen: [10.3, -1.08], cutter: [12.05, -0.35], vuller: [13.75, 2.55] },
  BAK = 0.34;
/** waar je werkt: plek, en van hoe ver */
export const PLEK = {
  jas: [1.6, -2.05, 1.35],
  was: [1.7, 2, 1.25],
  scherm: [4.55, 2.2, 1.35],
  cel: [6.9, -1.4, 1.5],
  molen: [10.3, -0.2, 1.4],
  cutter: [13.5, 0.2, 1.7],
  vuller: [13.55, 4.4, 1.7],
  kast: [14.3, 8.7, 1.6],
  pak: [9.4, 9.35, 1.7],
  pallet: [3.7, 6.85, 1.6],
};

export const KRUIDEN = ['zout', 'peper', 'foelie', 'kruidnagel', 'tijm', 'nootmuskaat'];
/** de potten staan op een plank boven de cutter */
export const POT = { l0: 12.5, stap: 0.42, r: -2.8, y: 1.72 };
export const potL = (i) => POT.l0 + i * POT.stap;
/** loon = vast bedrag, en zoveel erbij per punt; vier punten is foutloos */
export const PRODUCTEN = [
  { id: 'ossenworst', vlees: 'rund', kruiden: ['zout', 'peper', 'foelie'], loon: [60, 20] },
  { id: 'pate', vlees: 'varken', kruiden: ['zout', 'tijm', 'nootmuskaat'], loon: [80, 25] },
];
/** het minste en het meeste dat je per keer verdient */
export const LOON = [PRODUCTEN[0].loon[0], PRODUCTEN[1].loon[0] + 4 * PRODUCTEN[1].loon[1]];
/** het groen op elke meter, als deel van de hele meter */
export const GROEN = {
  meng: [0.56, 0.76],
  worst: [0.68, 0.86],
  vorm: [0.74, 0.92],
  roken: [0.58, 0.76],
  garen: [0.62, 0.78],
};
const DUUR = { was: 2.4, maal: 4.6, meng: 8.5, leeg: 2.2, vul: 2.9, kast: 9.5, snij: 3.4, vacuum: 2.6, stort: 1.1 };
export const AANTAL = 3; // worsten of terrines per keer

/** bij welke stap hoort een fase: voor de teller in beeld */
const STAPPEN = [
  ['jas', 'was', 'wast'],
  ['kies'],
  ['krat'],
  ['molen', 'maalt', 'bak'],
  ['stort', 'kruid', 'start', 'mengt', 'leegt', 'bak2'],
  ['vuller', 'vul', 'vult', 'rek'],
  ['hang', 'rookt'],
  ['snij', 'snijdt', 'sluit', 'zuigt'],
  ['doos', 'zet'],
];
export const STAPTAL = STAPPEN.length;
/** waar je heen moet in een fase */
const WAAR = {
  jas: 'jas',
  was: 'was',
  wast: 'was',
  kies: 'scherm',
  krat: 'cel',
  molen: 'molen',
  maalt: 'molen',
  bak: 'molen',
  stort: 'cutter',
  kruid: 'cutter',
  start: 'cutter',
  mengt: 'cutter',
  leegt: 'cutter',
  bak2: 'cutter',
  vuller: 'vuller',
  vul: 'vuller',
  vult: 'vuller',
  rek: 'vuller',
  hang: 'kast',
  rookt: 'kast',
  snij: 'pak',
  snijdt: 'pak',
  sluit: 'pak',
  zuigt: 'pak',
  doos: 'pak',
  zet: 'pallet',
};
/** wat je in je handen hebt of voor je uit duwt */
const DRAAGT = { molen: 'krat', stort: 'bak', vuller: 'bak', hang: 'rek', snij: 'rek', zet: 'doos' };

const BREED = 0.27,
  in_ = ([a, b, c, d], l, r, m) => l > a - m && l < b + m && r > c - m && r < d + m;

export class Slagerij {
  constructor() {
    this.binnen = false;
    this.vast = (x, z) => this.vastIn(...naarHal(x, z));
    this.best = [0, 0]; // meeste punten per product
    this.klaar = 0; // zoveel dozen staan er vandaag op de pallet
    this.schoon = false;
    this.open = 0; // schuifdeur van de sluis, 0 = dicht
    this.perron = 0; // de grote deur
    this.zaad = 7;
    this.opnieuw();
  }
  kans() {
    this.zaad = (this.zaad * 16807) % 2147483647;
    return this.zaad / 2147483647;
  }
  /** een nieuw product; de jas blijft aan tot je weer buiten staat */
  opnieuw() {
    this.fase = this.schoon ? 'kies' : 'jas';
    this.t = 0; // tijd in deze fase
    this.p = null; // nummer in PRODUCTEN
    this.meter = 0; // waar de wijzer staat, 0 tot 1
    this.in = []; // kruiden die er al in zitten
    this.mis = 0; // verkeerde kruiden
    this.punten = { kruid: 0, meng: 0, vul: 0, kast: 0 };
    this.maten = []; // lengte of vulling van wat er al ligt, 0 tot 1
    this.gaar = 0; // hoe ver gerookt of gegaard
    this.bakPlek = [...BAKPLEK.molen];
    this.bakVol = 0;
    this.komVol = 0;
    this.trechter = 0; // in de vuller
  }
  get product() {
    return PRODUCTEN[this.p];
  }
  get draagt() {
    return DRAAGT[this.fase] || null;
  }
  get stap() {
    return STAPPEN.findIndex((s) => s.includes(this.fase)) + 1;
  }
  /** de plek waar je nu heen moet, in maten van de hal */
  get doel() {
    if (this.fase !== 'krat') return PLEK[WAAR[this.fase]];
    const [a, b, c, d] = SPUL[this.product.vlees];
    return [(a + b) / 2, (c + d) / 2, 0];
  }
  /** staat hier iets vast, in maten van de hal */
  vastIn(l, r) {
    const b = BREED,
      { diep, links, rechts } = MAAT,
      muur = SLUIS.diep + SLUIS.dik;
    if (l < b && Math.abs(r) > 0.95 - b) return true;
    if (l > diep - b || r < links + b || r > rechts - b) return true;
    // de wanden van de sluis, met de schuifdeur
    if (l < muur + b && r > SLUIS.rechts - b && r < SLUIS.rechts + SLUIS.dik + b) return true;
    if (l > SLUIS.diep - b && l < muur + b && r < SLUIS.rechts + SLUIS.dik) {
      const [c, d] = SLUIS.deur;
      if (r < c + b || r > d - b || this.open < 0.7) return true;
    }
    // de wanden van de koelcel
    const [c, d] = CEL.deur;
    if (r < CEL.voor + b) {
      if (
        Math.abs(l - CEL.van - CEL.dik / 2) < CEL.dik / 2 + b ||
        Math.abs(l - CEL.tot + CEL.dik / 2) < CEL.dik / 2 + b
      )
        return true;
      if (l > CEL.van && l < CEL.tot && r > CEL.voor - CEL.dik - b && (l < c + b || l > d - b)) return true;
    }
    if (Object.values(SPUL).some((s) => in_(s, l, r, b))) return true;
    return this.bakVast && this.draagt !== 'bak' && this.inBak(l, r);
  }
  inBak(l, r) {
    const [bl, br] = this.bakPlek;
    return Math.abs(l - bl) < BAK + BREED && Math.abs(r - br) < BAK + BREED;
  }
  /** hoe recht je naar een punt kijkt, 1 = precies */
  recht(s, dl, dr) {
    const [a, b] = DEUR.u,
      x = -Math.sin(s.kijk),
      z = -Math.cos(s.kijk);
    return (dl * (x * a + z * b) + dr * (-x * b + z * a)) / (Math.hypot(dl, dr) || 1);
  }
  /** de keuze waar je het rechtst naar kijkt: P = [[l, r], ...] */
  kijktNaar(s, l, r, P, minstens) {
    let best = -1,
      punt = minstens;
    P.forEach(([a, b], i) => {
      const q = this.recht(s, a - l, b - r);
      if (q > punt) [best, punt] = [i, q];
    });
    return best;
  }
  /**
   * Wat de knop doet, of niets. s = { x, z, kijk }. Geeft [wat, keuze]: 'jas', 'was', 'kies' (product), 'krat' (vlees), 'molen', 'bak',
   * 'stort', 'kruid' (soort), 'start', 'stop', 'vuller', 'vul', 'knip', 'rek', 'hang', 'haal', 'snij', 'sluit', 'doos' of 'zet'
   */
  kan(s) {
    if (!this.binnen) return null;
    const [l, r] = naarHal(s.x, s.z),
      { fase } = this,
      bij = (naam) => Math.hypot(l - PLEK[naam][0], r - PLEK[naam][1]) < PLEK[naam][2];
    if (fase === 'krat') {
      if (r > CEL.voor || l < CEL.van || l > CEL.tot) return null;
      const V = ['rund', 'varken'],
        i = this.kijktNaar(
          s,
          l,
          r,
          V.map((v) => [(SPUL[v][0] + SPUL[v][1]) / 2, Math.max(SPUL[v][2] + 0.3, Math.min(SPUL[v][3] - 0.3, r))]),
          0.45,
        );
      return i < 0 ? null : ['krat', V[i]];
    }
    if (!bij(WAAR[fase])) return null;
    switch (fase) {
      case 'kies': {
        // links op het scherm de worst, rechts de paté
        const [a, b, c, d] = SPUL.zuil,
          i = this.kijktNaar(
            s,
            l,
            r,
            [c, d].map((q) => [(a + b) / 2, q]),
            0.3,
          );
        return i < 0 ? null : ['kies', i];
      }
      case 'kruid': {
        const over = KRUIDEN.filter((k) => !this.in.includes(k)),
          i = this.kijktNaar(
            s,
            l,
            r,
            over.map((k) => [potL(KRUIDEN.indexOf(k)), POT.r]),
            0.5,
          );
        return i < 0 ? null : ['kruid', over[i]];
      }
      case 'mengt':
        return ['stop'];
      case 'bak2':
        return ['bak'];
      case 'vult':
        return ['knip'];
      case 'rookt':
        return ['haal'];
      case 'wast':
      case 'maalt':
      case 'leegt':
      case 'snijdt':
      case 'zuigt':
        return null;
    }
    return [fase];
  }
  naar(fase) {
    this.fase = fase;
    this.t = 0;
  }
  /** punten voor een wijzer: in het groen 1, er vlak naast een half */
  goed(w, [a, b]) {
    return w >= a && w <= b ? 1 : w >= a - 0.12 && w <= b + 0.12 ? 0.5 : 0;
  }
  /** doe wat de knop zegt; geeft [wat, ...], of niets als er niets te doen was */
  doe(s) {
    const [wat, keuze] = this.kan(s) || [];
    switch (wat) {
      case undefined:
        return null;
      case 'jas':
        this.naar('was');
        break;
      case 'was':
        this.naar('wast');
        break;
      case 'kies':
        this.p = keuze;
        this.naar('krat');
        break;
      case 'krat':
        if (keuze !== this.product.vlees) return ['verkeerd', keuze];
        this.naar('molen');
        break;
      case 'molen':
        this.naar('maalt');
        break;
      case 'bak':
        this.naar(this.fase === 'bak' ? 'stort' : 'vuller');
        break;
      case 'stort':
        this.bakPlek = [...BAKPLEK.cutter];
        this.naar('kruid');
        break;
      case 'kruid':
        if (!this.product.kruiden.includes(keuze)) {
          this.mis++;
          return ['fout', keuze];
        }
        this.in.push(keuze);
        [this.bakVol, this.komVol] = [0, 1];
        if (this.in.length === this.product.kruiden.length) {
          this.punten.kruid = Math.max(0, 1 - this.mis / 2);
          this.naar('start');
        }
        return ['kruid', keuze];
      case 'start':
        this.meter = 0;
        this.naar('mengt');
        break;
      case 'stop':
        return ['stop', this.stopMengen()];
      case 'vuller':
        this.bakPlek = [...BAKPLEK.vuller];
        this.naar('vul');
        break;
      case 'vul':
        this.meter = 0;
        this.naar('vult');
        break;
      case 'knip':
        return ['knip', this.knip()];
      case 'rek':
        this.naar('hang');
        break;
      case 'hang':
        this.meter = 0;
        this.naar('rookt');
        break;
      case 'haal':
        return ['haal', this.haal()];
      case 'snij':
        this.naar('snijdt');
        break;
      case 'sluit':
        this.naar('zuigt');
        break;
      case 'doos':
        this.naar('zet');
        break;
      case 'zet':
        return this.zet();
    }
    return [wat, keuze];
  }
  stopMengen() {
    const g = (this.punten.meng = this.goed(this.meter, GROEN.meng));
    this.naar('leegt');
    return g;
  }
  /** het groene vak van de meter die nu loopt */
  get groen() {
    return this.fase === 'mengt' ? GROEN.meng : this.fase === 'vult' ? this.vulgroen : this.kastgroen;
  }
  get vulgroen() {
    return this.p ? GROEN.vorm : GROEN.worst;
  }
  get kastgroen() {
    return this.p ? GROEN.garen : GROEN.roken;
  }
  knip() {
    const g = this.goed(this.meter, this.vulgroen);
    this.maten.push(this.meter);
    this.punten.vul += g / AANTAL;
    this.naar(this.maten.length < AANTAL ? 'vul' : 'rek');
    return g;
  }
  haal() {
    this.gaar = this.meter;
    const g = (this.punten.kast = this.goed(this.meter, this.kastgroen));
    this.naar('snij');
    return g;
  }
  zet() {
    const p = Object.values(this.punten).reduce((a, b) => a + b, 0),
      tal = Math.round(p * 4) / 4, // op een kwart punt
      [vast, per] = this.product.loon,
      record = tal > this.best[this.p],
      uit = ['zet', this.p, tal, vast + Math.round((tal * per) / 5) * 5, record];
    if (record) this.best[this.p] = tal;
    this.klaar++;
    this.opnieuw();
    return uit;
  }
  /** een beeld verder. s = { x, z, vx, vz }. Geeft wat er vanzelf gebeurde: 'in', 'uit', 'schoon', 'gemalen', ['telaat', soort], ... */
  tik(dt, s) {
    const [l, r] = naarHal(s.x, s.z),
      vaart = s.vx * DEUR.u[0] + s.vz * DEUR.u[1],
      uit = [];
    if (!this.binnen) return l > -1 && l < 0.6 && Math.abs(r) < 0.95 && vaart > 0.2 ? ['in'] : uit;
    if (l < 0.55 && Math.abs(r) < 1.1 && vaart < -0.2) return ['uit'];
    const naar = (v, doel, tempo) => v + Math.max(-tempo * dt, Math.min(tempo * dt, doel - v));
    this.open = naar(this.open, this.schoon ? 1 : 0, 1.4);
    // het perron gaat open als je met een doos komt, en blijft even open
    if (this.fase === 'zet') this.wacht = 6;
    else this.wacht = Math.max(0, (this.wacht || 0) - dt);
    this.perron = naar(this.perron, this.wacht > 0 ? 1 : 0, 0.45);
    // sta je nog in de bak die je net neerzette, dan houdt hij je niet vast
    this.bakVast = !this.inBak(l, r);
    this.t += dt;
    const { t } = this;
    switch (this.fase) {
      case 'wast':
        if (t < DUUR.was) break;
        this.schoon = true;
        this.naar('kies');
        uit.push('schoon');
        break;
      case 'maalt':
        this.bakVol = Math.min(1, Math.max(0, (t - 0.9) / (DUUR.maal - 0.9)));
        if (t < DUUR.maal) break;
        this.naar('bak');
        uit.push('gemalen');
        break;
      case 'mengt':
        this.meter = Math.min(1, t / DUUR.meng);
        if (this.meter >= 1) uit.push(['telaat', 'meng', this.stopMengen()]);
        break;
      case 'leegt':
        this.bakVol = Math.min(1, t / DUUR.leeg);
        this.komVol = 1 - this.bakVol;
        if (t < DUUR.leeg) break;
        this.naar('bak2');
        uit.push('gemengd');
        break;
      case 'kruid':
        this.stort(t);
        break;
      case 'vul':
        if (!this.maten.length) {
          this.bakVol = Math.max(0, 1 - t / DUUR.stort);
          this.trechter = 1 - this.bakVol;
        }
        break;
      case 'vult':
        this.bakVol = 0;
        this.meter = Math.min(1, t / DUUR.vul);
        this.trechter = Math.max(0.1, 1 - (this.maten.length + this.meter) / (AANTAL + 0.3));
        if (this.meter >= 1) uit.push(['telaat', 'vul', this.knip()]);
        break;
      case 'rookt':
        // de eerste seconde gaat de deur dicht
        this.meter = Math.min(1, Math.max(0, t - 1) / DUUR.kast);
        this.gaar = this.meter;
        if (this.meter >= 1) uit.push(['telaat', 'kast', this.haal()]);
        break;
      case 'snijdt':
        if (t < DUUR.snij) break;
        this.naar('sluit');
        uit.push('gesneden');
        break;
      case 'zuigt':
        if (t < DUUR.vacuum) break;
        this.naar('doos');
        uit.push('verpakt');
    }
    return uit;
  }
  /** het vlees glijdt uit de bak in de kom */
  stort(t) {
    if (this.in.length) return;
    this.bakVol = Math.max(0, 1 - t / DUUR.stort);
    this.komVol = 1 - this.bakVol;
  }
  /** hoe ver een fase is, 0 tot 1; voor het beeld */
  deel(fase) {
    const d = { wast: 'was', maalt: 'maal', leegt: 'leeg', snijdt: 'snij', zuigt: 'vacuum' }[fase];
    return this.fase === fase && d ? Math.min(1, this.t / DUUR[d]) : 0;
  }
  /** plek en kijkrichting vlak achter of voor de deur */
  bijDeur(binnen) {
    const [x, z] = naarDorp(binnen ? 0.95 : -1.9, 0);
    return { x, z, kijk: binnen ? KIJK : KIJK + Math.PI };
  }
  dichtbij(x, z) {
    const [l, r] = naarHal(x, z);
    return !this.binnen && l < 0.6 && Math.hypot(l, r) < 9;
  }
}

/** wat er op de stoep staat: [midden langs de gevel, naar buiten, halve breedte, halve diepte]; zie bouw/slagerij.py */
const STOEP = [
  [-1.55, 0.55, 0.4, 0.4],
  [1.55, 0.55, 0.4, 0.4],
  [4.08, 0.83, 0.12, 0.12],
  [9.6, 0.83, 0.12, 0.12],
  [11.2, 0.84, 0.62, 0.42],
  [12.8, 0.84, 0.62, 0.42],
  [17.95, 1.04, 1.1, 0.4],
  [27.72, 0.54, 1.2, 0.24],
];
/** loop je buiten ergens tegenaan */
export function stoepVast(x, z, hoog = 0) {
  if (Math.abs(x - DEUR.x) > 34 || Math.abs(z - DEUR.z) > 34 || hoog > 1.1) return false;
  const [l, r] = naarHal(x, z);
  return l < 0 && l > -2 && STOEP.some(([m, v, b, d]) => Math.abs(r - m) < b && Math.abs(-l - v) < d);
}
