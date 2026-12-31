// De wagenbouw in Groenekan van binnen: waar je loopt, de wagen die klaar moet, de kraan, de bouten, het water en de verf. Weet niets
// van beeld, geluid of knoppen. De hal staat op zijn echte plek; de deur, de inrichting en het werk zijn verzonnen.
import { OPBOUW, LAK } from './bakwagen.js';

const n = Math.hypot(0.9504, 0.3109);
/** midden van de open roldeur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -2139.69, z: 2162.59, u: [0.9504 / n, 0.3109 / n] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);
/** van dorp naar hal: hoe ver naar binnen, en hoe ver naar rechts */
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

export const MAAT = { diep: 16.4, links: -11.5, rechts: 14.6, hoog: 7.2, deur: 2.1, deurhoog: 4.3 };
/** het midden van de wagen; hij staat met zijn neus naar de deur, dus zijn neus wijst naar min l */
export const WAGEN = { l: 7.6, r: 0 };
/** de bokken waar een losse opbouw op staat, naar rechts vanaf de deur */
export const BOK = { laadbak: 5.2, kipper: 8.7, kast: 12.2 };
/** de bak loopt op het model van 1,42 voor tot 4,06 achter het midden */
const BAK = [WAGEN.l - 1.42, WAGEN.l + 4.06];
/** waar je dingen pakt */
export const PLEK = {
  werk: { l: 2.2, r: -4.6 }, // het bureautje met de opdrachten
  water: { l: 14.9, r: -3.4 },
  verf: { l: 14.9, r: -7.6 },
};
/** wat er vast staat: [van, tot] naar binnen, [van, tot] naar rechts */
export const SPUL = {
  bureau: [1.5, 2.9, -6.6, -5.5],
  bank: [5.2, 11.2, -11.5, -10.6],
  haspel: [15.7, 16.4, -4.1, -2.7],
  verfkast: [15.6, 16.4, -9, -6.2],
  banden: [12.6, 14.4, -11.5, -10.2],
  ketel: [15.3, 16.4, 0.8, 2.6],
};
const BREED = 0.27;
export function vastIn(l, r, los = { kast: true, kipper: true, laadbak: true }) {
  const { diep, links, rechts, deur } = MAAT,
    b = BREED,
    in_ = (a, c, d, e) => l > a - b && l < c + b && r > d - b && r < e + b;
  if (l < b && Math.abs(r) > deur - b) return true;
  if (l > diep - b || r < links + b || r > rechts - b) return true;
  if (Object.values(SPUL).some((q) => in_(...q))) return true;
  if (in_(WAGEN.l - 3.4, WAGEN.l + 4.1, -1.2, 1.2)) return true;
  // zonder opbouw staan er alleen twee bokken
  return OPBOUW.some((o) =>
    los[o]
      ? in_(...BAK, BOK[o] - 1.22, BOK[o] + 1.22)
      : [BAK[0] + 0.8, BAK[1] - 0.8].some((q) => in_(q - 0.12, q + 0.12, BOK[o] - 0.9, BOK[o] + 0.9)),
  );
}

// ---- het vuil en de verf: vakjes over de wagen heen ----
const LANG = 8,
  HOOG = 2;
/** midden van elk vakje op het model: x naar rechts, y omhoog, z naar achteren */
export const VAKJES = [];
for (const s of [-1, 1])
  for (let h = 0; h < HOOG; h++)
    for (let i = 0; i < LANG; i++) VAKJES.push([s * 0.9, 1.05 + h * 1.35, -2.85 + i * 0.93]);
const CABINE = -1.55, // tot hier loopt de cabine
  SCHOON = 0.06,
  { min, max, abs, sin, cos, hypot, exp } = Math;

export const BOUTEN = [
  [-0.52, 3.4],
  [-0.52, -0.9],
  [0.52, -0.9],
  [0.52, 3.4],
];
const HANG = 2.25, // zo hoog tilt de kraan
  BOVEN = 0.5, // en zo hoog hangt hij boven het chassis
  ZWAAI = [0.62, 1.75], // uitslag in meters, en hoe vlug
  RAAK = 0.24,
  KLEUREN = Object.keys(LAK),
  SOORT = ['ombouw', 'nieuw', 'wassen'];

export class Wagenbouw {
  /** eerst() = de opbouw die je nog mist, of niets: die komt dan als eerste langs */
  constructor(kans = Math.random, eerst = () => null) {
    this.kans = kans;
    this.eerst = eerst;
    this.binnen = false;
    this.beurt = 0;
    this.vast = (x, z) => vastIn(...naarHal(x, z), this.los);
    this.kraan = { r: 2.6, y: HANG, last: null, werk: [] };
    this.nieuw();
  }
  kies(rij, niet) {
    const r = rij.filter((q) => q !== niet);
    return r[min(r.length - 1, Math.floor(this.kans() * r.length))];
  }
  /** er staat een andere wagen klaar */
  nieuw() {
    const soort = SOORT[this.beurt++ % SOORT.length],
      wil = (soort !== 'wassen' && this.eerst()) || this.kies(OPBOUW, this.wil),
      kleur = this.kies(KLEUREN.slice(1), this.kleur);
    Object.assign(this, {
      soort,
      wil,
      kleur,
      van: soort === 'nieuw' ? 'wit' : this.kies(KLEUREN, kleur),
      opbouw: soort === 'nieuw' ? null : soort === 'wassen' ? wil : this.kies(OPBOUW, wil),
      vuil: VAKJES.map(() => (soort === 'nieuw' ? 0 : 0.75 + 0.25 * this.kans())),
      verf: VAKJES.map(() => 0),
      bouten: BOUTEN.map(() => (soort === 'nieuw' ? 0 : 1)), // 1 = vast
      fase: 'wacht',
      hand: null, // wat je vasthoudt: water of verf
      aan: false,
      tijd: 0,
      mis: 0,
      zwaai: 0,
      sterren: 0,
    });
    this.eigen = this.opbouw; // die heeft de kleur van de wagen al
    this.kraan.last = null;
    this.kraan.werk = [];
  }
  /** welke opbouwen op hun bok staan */
  get los() {
    return Object.fromEntries(OPBOUW.map((o) => [o, o !== this.opbouw && o !== this.kraan.last]));
  }
  /** de eerstvolgende stap van deze opdracht */
  volgende() {
    const { soort } = this,
      alles = soort === 'nieuw' ? [] : ['wassen'];
    if (soort === 'ombouw') alles.push('los', 'af');
    if (soort !== 'wassen') alles.push('kies', 'mik', 'vast', 'verf');
    alles.push('klaar');
    this.fase = alles[alles.indexOf(this.fase) + 1] || 'klaar';
    if (this.fase === 'klaar') {
      this.sterren = max(1, 3 - (this.mis > 0) - (this.tijd > this.ruim));
      return ['klaar', this.sterren];
    }
    return ['stap', this.fase];
  }
  /** hoeveel regels op het bord al gedaan zijn */
  get stapNr() {
    const { fase, soort } = this,
      na = (...rij) => rij.includes(fase);
    if (soort === 'wassen') return 0;
    return (soort === 'ombouw' ? (na('wassen') ? 0 : na('los', 'af') ? 1 : 2) : 0) + (na('verf') ? 1 : 0);
  }
  /** binnen zoveel seconden is het vlot gedaan */
  get ruim() {
    return { ombouw: 190, nieuw: 130, wassen: 70 }[this.soort];
  }
  /** waar je nu heen moet: [l, r] in de hal */
  get doel() {
    const { fase } = this;
    if (fase === 'wacht') return [PLEK.werk.l, PLEK.werk.r];
    if (fase === 'wassen' || fase === 'verf') {
      const p = PLEK[fase === 'wassen' ? 'water' : 'verf'];
      return this.hand ? [WAGEN.l, -2.2] : [p.l, p.r];
    }
    if (fase === 'kies') return [BAK[0] - 0.7, BOK[this.wil]];
    if (fase === 'los' || fase === 'vast') {
      const i = this.bouten.findIndex((q) => q === (fase === 'los' ? 1 : 0));
      return i < 0 ? null : [WAGEN.l + BOUTEN[i][1], this.kantVan(i) * 1.6];
    }
    return null;
  }
  /** de wagen staat met zijn neus naar min l: rechts op het model is links als je binnenkomt */
  kantVan(i) {
    return BOUTEN[i][0] < 0 ? 1 : -1;
  }
  bout(l, r) {
    const wil = this.fase === 'los' ? 1 : 0;
    return this.bouten.findIndex(
      (q, i) =>
        q === wil && r * this.kantVan(i) > 0 && hypot(l - WAGEN.l - BOUTEN[i][1], r - this.kantVan(i) * 1.5) < 1.25,
    );
  }
  /** wat de knop doet op deze plek */
  kan(x, z) {
    if (!this.binnen) return null;
    const [l, r] = naarHal(x, z),
      bij = (p) => hypot(l - p.l, r - p.r) < 1.5,
      { fase } = this;
    if (fase === 'wacht') return bij(PLEK.werk) ? 'begin' : null;
    if (fase === 'wassen' || fase === 'verf') {
      const wat = fase === 'wassen' ? 'water' : 'verf';
      if (this.hand !== wat) return bij(PLEK[wat]) ? wat : null;
      return this.aan ? 'uit' : 'aan';
    }
    if (this.kraan.werk.length) return null;
    if (fase === 'los' || fase === 'vast') return this.bout(l, r) < 0 ? null : fase;
    if (fase === 'af') return 'af';
    if (fase === 'kies') {
      const o = this.bijBok(l, r);
      return o ? 'pak' : null;
    }
    if (fase === 'mik') return 'zak';
    return fase === 'klaar' ? 'rijd' : null;
  }
  /** bij welke losse opbouw je staat */
  bijBok(l, r) {
    if (l < BAK[0] - 2.2 || l > BAK[1] + 2.2) return null;
    return OPBOUW.find((o) => this.los[o] && abs(r - BOK[o]) < 1.75) || null;
  }
  doe(x, z) {
    const wat = this.kan(x, z),
      [l, r] = naarHal(x, z),
      { kraan: k } = this;
    if (wat === 'begin') return [wat, this.volgende()];
    if (wat === 'water' || wat === 'verf') this.hand = wat;
    else if (wat === 'aan' || wat === 'uit') this.aan = wat === 'aan';
    else if (wat === 'los' || wat === 'vast') {
      this.bouten[this.bout(l, r)] = wat === 'los' ? 0 : 1;
      if (this.bouten.every((q) => q === (wat === 'los' ? 0 : 1))) return [wat, this.volgende()];
    } else if (wat === 'af') {
      const o = this.opbouw;
      k.werk = [
        ['rijd', 0],
        ['zak', 0],
        ['pak', o],
        ['zak', HANG],
        ['rijd', BOK[o]],
        ['zak', 0],
        ['laat'],
        ['zak', HANG],
      ];
    } else if (wat === 'pak') {
      const o = this.bijBok(l, r);
      if (o !== this.wil) return ['fout', o];
      k.werk = [
        ['rijd', BOK[o]],
        ['zak', 0],
        ['pak', o],
        ['zak', HANG],
        ['rijd', 0],
        ['zak', BOVEN],
      ];
    } else if (wat === 'zak') {
      if (abs(k.r) > RAAK) {
        this.mis++;
        return ['mis'];
      }
      k.werk = [['recht'], ['zak', 0], ['laat'], ['zak', HANG]];
    }
    return wat ? [wat] : null;
  }
  /**
   * Waar de straal de wagen raakt, op het model; s = { l, r, y, d: [l, y, r] } het oog en de kijkrichting in de hal.
   * Geeft [x, y, z, afstand] of niets.
   */
  raak(s) {
    const top = this.opbouw === 'kast' ? 3.42 : this.opbouw === 'kipper' ? 2 : 1.6,
      // op het model: x = -r, z = l
      o = [-(s.r - WAGEN.r), s.y, s.l - WAGEN.l],
      d = [-s.d[2], s.d[1], s.d[0]];
    let best = null;
    for (const [lo, hi] of [
      [
        [-1.13, 0.45, -3.3],
        [1.13, 2.75, CABINE],
      ],
      [
        [-1.22, this.opbouw ? 0.6 : 0.7, CABINE],
        [1.22, this.opbouw ? top : 0.95, 4.06],
      ],
    ]) {
      let a = 0,
        b = 99;
      for (let i = 0; i < 3; i++) {
        const v = d[i] || 1e-9,
          p = (lo[i] - o[i]) / v,
          q = (hi[i] - o[i]) / v;
        a = max(a, min(p, q));
        b = min(b, max(p, q));
      }
      if (a < b && a < 12 && (!best || a < best[3])) best = [...o.map((q, i) => q + d[i] * a), a];
    }
    return best;
  }
  /** welke vakjes meetellen: bij de verf alleen wat de kleur van de cabine heeft */
  telt(i) {
    if (this.fase === 'verf') return VAKJES[i][2] < CABINE + 0.3 || this.opbouw === 'kipper';
    // boven een kaal chassis of een lage bak zit niets
    return VAKJES[i][1] < 1.5 || VAKJES[i][2] < CABINE + 0.3 || this.opbouw === 'kast' || this.opbouw === 'kipper';
  }
  /** hoeveel er nog moet, 1 = alles */
  get rest() {
    const rij = VAKJES.map((_, i) => i).filter((i) => this.telt(i));
    return rij.reduce((som, i) => som + (this.fase === 'verf' ? 1 - this.verf[i] : this.vuil[i]), 0) / rij.length;
  }
  spuit(dt, s) {
    this.punt = this.raak(s);
    if (!this.punt) return null;
    const [x, y, z] = this.punt,
      lijst = this.fase === 'verf' ? this.verf : this.vuil,
      doel = this.fase === 'verf' ? 1 : 0;
    VAKJES.forEach(([a, b, c], i) => {
      const d = hypot((x - a) * 0.8, (y - b) * 0.75, z - c),
        k = exp(-d * d * 1.1) * (this.fase === 'verf' ? 0.9 : 2.8) * dt;
      lijst[i] += max(-k, min(k, doel - lijst[i]));
    });
    if (this.rest > SCHOON) return null;
    // de laatste restjes gaan vanzelf mee
    for (const i of lijst.keys()) lijst[i] = doel;
    this.hand = null;
    this.aan = false;
    this.punt = null;
    return this.volgende();
  }
  /** de kraan een stukje verder */
  hijs(dt) {
    const { kraan: k } = this,
      [wat, a] = k.werk[0] || [];
    if (!wat) {
      if (this.fase === 'mik') {
        this.zwaai += dt;
        k.r = ZWAAI[0] * sin(this.zwaai * ZWAAI[1]) * (1 - 0.25 * cos(this.zwaai * 0.7));
      }
      return null;
    }
    const naar = (nu, doel, v) => nu + max(-v * dt, min(v * dt, doel - nu)),
      klaar = () => k.werk.shift();
    if (wat === 'rijd' || wat === 'recht') {
      k.r = naar(k.r, a || 0, wat === 'rijd' ? 3.4 : 0.6);
      if (k.r === (a || 0)) klaar();
    } else if (wat === 'zak') {
      k.y = naar(k.y, a, 1.5);
      if (k.y === a) klaar();
    } else if (wat === 'pak') {
      k.last = a;
      if (this.opbouw === a) this.opbouw = null;
      klaar();
      return ['haak'];
    } else if (wat === 'laat') {
      if (this.fase === 'mik') this.opbouw = k.last;
      k.last = null;
      klaar();
      return ['neer'];
    }
    if (k.werk.length) return null;
    this.zwaai = 0;
    return ['klaarkraan', this.volgende()];
  }
  /**
   * Een beeld verder. s = { x, z, vx, vz, y, kijk, hoogte }. Geeft wat er gebeurde: 'in', 'uit', ['stap', fase], ['klaar',
   * sterren], ['haak'] of ['neer'].
   */
  tik(dt, s) {
    const [l, r] = naarHal(s.x, s.z),
      vaart = s.vx * DEUR.u[0] + s.vz * DEUR.u[1];
    if (!this.binnen) return l > -1 && l < 0.6 && abs(r) < MAAT.deur && vaart > 0.2 ? ['in'] : [];
    if (l < 0.5 && vaart < -0.2) return ['uit'];
    if (this.fase !== 'wacht' && this.fase !== 'klaar') this.tijd += dt;
    const uit = [],
      k = this.hijs(dt);
    if (k) uit.push(k[1] ? k[1] : k);
    if (k?.[0] === 'klaarkraan') uit.unshift(['stil']);
    this.punt = null;
    if (this.aan && this.hand) {
      const h = cos(s.hoogte),
        [a, b] = DEUR.u,
        dx = -sin(s.kijk) * h,
        dz = -cos(s.kijk) * h,
        w = this.spuit(dt, { l, r, y: s.y, d: [dx * a + dz * b, sin(s.hoogte), -dx * b + dz * a] });
      if (w) uit.push(w);
    }
    return uit;
  }
  stop() {
    this.binnen = false;
    this.aan = false;
    this.hand = null;
  }
  /** plek en kijkrichting vlak achter of voor de deur */
  bijDeur(binnen) {
    const [x, z] = naarDorp(binnen ? 1.3 : -2.4, binnen ? -2.2 + 0.9 : 0);
    return { x, z, kijk: binnen ? KIJK + 0.5 : KIJK + Math.PI };
  }
  dichtbij(x, z) {
    const [l, r] = naarHal(x, z);
    return !this.binnen && l < 0.6 && hypot(l, r) < 14;
  }
}
