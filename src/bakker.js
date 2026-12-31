// De bakkerij aan de Dorpsweg, alleen rekenen: waar je loopt, deeg maken, vormen, bakken en klanten helpen. Weet niets van beeld,
// geluid of knoppen. De plek en de breedte komen van het pand; alles binnen, het werk en de klanten zijn verzonnen.

const n = Math.hypot(0.306, 0.952);
/** midden van de winkeldeur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -355.165, z: -4.235, u: [-0.306 / n, 0.952 / n] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

/** van dorp naar bakkerij: hoe ver naar binnen, en hoe ver naar rechts */
export function naarZaal(x, z) {
  const [a, b] = DEUR.u,
    dx = x - DEUR.x,
    dz = z - DEUR.z;
  return [dx * a + dz * b, -dx * b + dz * a];
}
export function naarDorp(l, r) {
  const [a, b] = DEUR.u;
  return [DEUR.x + l * a - r * b, DEUR.z + l * b + r * a];
}

export const ZAAL = { diep: 9, half: 2.5, hoog: 2.85, deur: 0.5, deurhoog: 2.55 };
/** de muur tussen winkel en bakkerij, met een doorgang */
export const WAND = { l: 4.42, dik: 0.14, gat: [1.15, 2.2], hoog: 2.15 };
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  etalage1: [0, 0.5, -2.5, -0.62],
  etalage2: [0, 0.5, 0.62, 2.5],
  toonbank: [2.3, 2.9, -2.5, 1.3],
  planken: [4.08, 4.42, -2.5, 0.95],
  kneder: [4.75, 5.55, -2.4, -1.6],
  zakken: [5.9, 7.0, -2.5, -2.0],
  oven: [7.9, 9, -2.35, -0.25],
  bank: [5.6, 8.0, 1.75, 2.5],
  rek: [8.32, 8.95, 0.1, 0.75],
  spoelbak: [8.4, 9, 1.45, 2.5],
};
/** brood, bolletjes en croissants: het midden van elke plank, naar rechts */
export const VAK = [-1.93, -0.78, 0.37];
export const PLAAT = 6, // zoveel op een bakplaat
  VOL = 18; // en zoveel op een plank
/** waar je wat doet: diepte, naar rechts, en van hoe ver */
export const PLEK = {
  kneder: [5.65, -1.25, 1],
  bank: [6.8, 1.4, 1.25],
  oven: [7.5, -1.3, 1.05],
  kassa: [3.35, 0.85, 0.75],
  vak: VAK.map((r) => [3.55, r, 0.75]),
};
/** zo lang kneedt de machine */
export const KNEED = 3.6;
const BAK = 16, // seconden tot het precies goed is
  BREED = 0.22,
  LOOP = 1.2,
  STA = [1.92, 0.55];

/** staat hier iets vast, in maten van de bakkerij */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  const { l: w, dik, gat } = WAND;
  if (l > w - b && l < w + dik + b && (r < gat[0] + 0.14 || r > gat[1] - 0.14)) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}
/** hoe het eruit komt: 0 = verbrand, 1 = bleek, 2 = te donker, 3 = goudbruin */
export const sterren = (g) => (g < 0.8 ? 1 : g < 1.45 ? 3 : g < 1.9 ? 2 : 0);
/** wat een klant wil: van elke soort hoeveel */
export function lijst(nr) {
  const e = (q) => {
      const s = Math.sin((nr + 1) * 12.9898 + q * 78.233) * 43758.5453;
      return s - Math.floor(s);
    },
    uit = [0, 0, 0];
  for (let i = 0, m = 1 + Math.floor(e(1) * 3) + (nr > 3 ? 1 : 0); i < m; i++) uit[Math.floor(e(i + 2) * 3)]++;
  return uit;
}
const rond = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Bakker {
  constructor() {
    this.binnen = false;
    this.vast = (x, z) => vastIn(...naarZaal(x, z));
    this.voorraad = [5, 4, 3];
    this.gaar = [1, 1, 1]; // hoe bruin het is wat er op elke plank ligt
    this.keer = 0; // hoeveel klanten je hebt geholpen
    this.hand = null; // { wat: deeg, plaat of vers, soort, g }
    this.kneder = null; // { soort, t }
    this.bank = null; // { soort, n }
    this.oven = null; // { soort, t }
    this.geenKlant();
  }
  geenKlant(wacht = 4) {
    this.klant = null;
    this.straks = wacht;
  }
  stop() {
    this.binnen = false;
    this.geenKlant();
  }
  /** wat er nog in de tas moet, per soort */
  get nog() {
    const k = this.klant;
    return k?.fase === 'wacht' ? k.lijst.map((q, i) => q - k.tas[i]) : null;
  }
  /** wat je nu het beste kunt bakken */
  get maak() {
    const nog = this.nog,
      tekort = this.voorraad.map((v, i) => v - (nog?.[i] || 0));
    return tekort.indexOf(Math.min(...tekort));
  }
  get g() {
    return this.oven ? this.oven.t / BAK : 0;
  }
  /** alles wat nu kan, met de plek erbij */
  *mogelijk() {
    const { hand, kneder, bank, oven, nog, voorraad } = this;
    if (!hand && !kneder && !bank) yield ['kneed', PLEK.kneder];
    if (!hand && kneder?.t >= KNEED) yield ['deeg', PLEK.kneder];
    if (hand?.wat === 'deeg') yield ['leg', PLEK.bank];
    if (bank && !hand) yield [bank.n < PLAAT ? 'vorm' : 'plaat', PLEK.bank];
    if (hand?.wat === 'plaat' && !oven) yield ['erin', PLEK.oven];
    if (!hand && oven?.t > 2) yield ['eruit', PLEK.oven];
    if (hand?.wat === 'vers') yield ['plank', PLEK.vak[hand.soort]];
    if (nog && !hand) {
      for (let i = 0; i < 3; i++) if (nog[i] > 0 && voorraad[i]) yield ['pak', PLEK.vak[i], i];
      if (!nog.some((q) => q > 0)) yield ['reken', PLEK.kassa];
    }
  }
  /** wat de knop doet, of niets: [wat, soort] */
  kan(x, z) {
    if (!this.binnen) return null;
    const [l, r] = naarZaal(x, z);
    let best = null,
      ver = 9;
    for (const [wat, [a, b, d], soort] of this.mogelijk()) {
      const q = Math.hypot(l - a, r - b);
      if (q < d && q < ver) [best, ver] = [[wat, soort], q];
    }
    return best;
  }
  /** geeft [wat, soort of sterren] of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, i] = w,
      { bank, oven, hand, klant } = this;
    if (wat === 'kneed') this.kneder = { soort: this.maak, t: 0 };
    else if (wat === 'deeg') {
      this.hand = { wat, soort: this.kneder.soort };
      this.kneder = null;
    } else if (wat === 'leg') {
      this.bank = { soort: hand.soort, n: 0 };
      this.hand = null;
    } else if (wat === 'vorm') bank.n++;
    else if (wat === 'plaat') {
      this.hand = { wat, soort: bank.soort };
      this.bank = null;
    } else if (wat === 'erin') {
      this.oven = { soort: hand.soort, t: 0 };
      this.hand = null;
    } else if (wat === 'eruit') {
      const s = sterren(this.g);
      this.hand = s ? { wat: 'vers', soort: oven.soort, g: this.g } : null;
      this.oven = null;
      return [wat, s];
    } else if (wat === 'plank') {
      const { soort: q, g } = hand,
        v = this.voorraad[q];
      this.gaar[q] = (this.gaar[q] * v + g * PLAAT) / (v + PLAAT);
      this.voorraad[q] = Math.min(VOL, v + PLAAT);
      this.hand = null;
      return [wat, sterren(g)];
    } else if (wat === 'pak') {
      this.voorraad[i]--;
      klant.tas[i]++;
    } else if (wat === 'reken') {
      klant.fase = 'weg';
      klant.weg = [
        [1.2, 0],
        [-1.4, 0],
      ];
      this.keer++;
      return [wat, klant.lijst.reduce((s, q) => s + q, 0), klant.t < 45];
    }
    return [wat, i ?? this.hand?.soort ?? this.kneder?.soort ?? this.bank?.soort];
  }
  /** loopt langs de punten; geeft true als hij er is */
  loop(p, punten, dt, eind) {
    const doel = punten[0];
    if (!doel) {
      p.loopt = Math.max(0, p.loopt - dt * 4);
      this.draai(p, dt, eind);
      return !p.loopt;
    }
    const dl = doel[0] - p.l,
      dr = doel[1] - p.r,
      ver = Math.hypot(dl, dr),
      s = Math.min(ver, LOOP * dt);
    if (ver < 0.03) punten.shift();
    else {
      p.l += (dl / ver) * s;
      p.r += (dr / ver) * s;
      p.stap += s * 4.4;
      this.draai(p, dt, Math.atan2(dr, dl));
    }
    p.loopt = Math.min(1, p.loopt + dt * 4);
    return false;
  }
  draai(p, dt, h) {
    const om = rond(h - p.h);
    p.h = rond(p.h + Math.max(-3.4 * dt, Math.min(3.4 * dt, om)));
  }
  /**
   * Een beeld verder. s = { x, z, vx, vz }. Geeft wat er gebeurde: 'in', 'uit', 'deeg' als het geknede deeg klaar is, 'bel' als er een
   * klant binnenkomt, 'vraag' als hij voor de toonbank staat, 'ping' als het brood goudbruin is en 'rook' als het verbrandt.
   */
  tik(dt, s) {
    const [l, r] = naarZaal(s.x, s.z),
      vaart = s.vx * DEUR.u[0] + s.vz * DEUR.u[1],
      uit = [],
      langs = (o, grens) => {
        const was = o.t;
        o.t += dt;
        return was < grens && o.t >= grens;
      };
    if (!this.binnen) return l > -0.95 && l < 0.6 && Math.abs(r) < 0.7 && vaart > 0.2 ? ['in'] : uit;
    if (l < 0.5 && Math.abs(r) < 0.7 && vaart < -0.2) return ['uit'];
    if (this.kneder && langs(this.kneder, KNEED)) uit.push('deeg');
    if (this.oven) {
      const was = this.oven.t;
      if (langs(this.oven, BAK)) uit.push('ping');
      if (was < BAK * 1.9 && this.oven.t >= BAK * 1.9) uit.push('rook');
    }
    const k = this.klant;
    if (!k) {
      if ((this.straks -= dt) < 0) {
        this.klant = {
          nr: this.keer,
          fase: 'komt',
          l: -1.3,
          r: 0,
          h: 0,
          stap: 0,
          loopt: 1,
          t: 0,
          lijst: lijst(this.keer),
          tas: [0, 0, 0],
          pad: [[1.1, 0], STA],
        };
        uit.push('bel');
      }
    } else if (k.fase === 'komt') {
      if (this.loop(k, k.pad, dt, 0)) {
        k.fase = 'wacht';
        uit.push('vraag');
      }
    } else if (k.fase === 'wacht') {
      k.t += dt;
      // hij kijkt mee waar jij loopt
      this.draai(k, dt, Math.max(-0.7, Math.min(0.7, Math.atan2(r - k.r, Math.max(0.8, l - k.l)))));
    } else {
      this.loop(k, k.weg, dt, Math.PI);
      if (!k.weg.length) this.geenKlant(5);
    }
    return uit;
  }
  /** waar je nu heen moet: [zin, plek, soort, stap] */
  get taak() {
    const { hand, bank, kneder, oven, nog, voorraad, g } = this,
      wat = hand?.wat;
    if (wat === 'deeg') return ['leg', PLEK.bank, hand.soort];
    if (wat === 'plaat') return [oven ? 'bezet' : 'erin', PLEK.oven, hand.soort];
    if (wat === 'vers') return ['plank', PLEK.vak[hand.soort], hand.soort];
    if (oven && g > 0.95) return ['eruit', PLEK.oven, oven.soort];
    if (nog) {
      if (!nog.some((q) => q > 0)) return ['reken', PLEK.kassa];
      const i = nog.findIndex((q, j) => q > 0 && voorraad[j]);
      if (i >= 0) return ['pak', PLEK.vak[i], i];
    }
    if (bank) return [bank.n < PLAAT ? 'vorm' : 'plaat', PLEK.bank, bank.soort, [bank.n, PLAAT]];
    if (kneder) return [kneder.t < KNEED ? 'kneedt' : 'deeg', PLEK.kneder, kneder.soort];
    if (oven) return ['bakt', null, oven.soort, [Math.min(100, Math.round(g * 100)), 100]];
    return ['kneed', PLEK.kneder, this.maak];
  }
  plek(s) {
    return naarZaal(s.x, s.z);
  }
  /** plek en kijkrichting vlak achter of voor de deur */
  bijDeur(binnen) {
    const [x, z] = naarDorp(binnen ? 0.95 : -1.7, 0);
    return { x, z, kijk: binnen ? KIJK : KIJK + Math.PI };
  }
  dichtbij(x, z) {
    const [l, r] = naarZaal(x, z);
    return !this.binnen && l < 0.6 && Math.hypot(l, r) < 8;
  }
}
