// De supermarkt aan het Maertensplein, alleen rekenen: waar je loopt, wat waar staat, je lijstje, het wagentje, de kassa en de andere
// klanten. Weet niets van beeld, geluid of knoppen. De plek en de deur komen van het pand; de inrichting en de spullen zijn verzonnen.

const n = Math.hypot(0.94131, 0.33753);
/** midden van de schuifdeur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -562.053, z: 283.617, u: [0.94131 / n, 0.33753 / n] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

/** van dorp naar winkel: hoe ver naar binnen, en hoe ver naar rechts */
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

/** diep = tot de achtermuur, van en tot = de zijmuren naar rechts, deur = halve breedte van de deur */
export const ZAAL = { diep: 13, van: -5.4, tot: 19.5, hoog: 2.95, deur: 0.95, deurhoog: 2.1 };
/** vijf planken boven elkaar */
export const PLANKEN = [0.14, 0.51, 0.86, 1.2, 1.54];
const GANG = [5.4, 10.8]; // van en tot waar de stellingen in de winkel lopen
export const STELLING = { half: 0.46, midden: [1.6, 4.5, 7.4, 10.3], hoog: 1.9 };

/**
 * Wat er te koop is: vorm, breedte, hoogte en diepte in meters, en twee kleuren. Met een naam erbij kan het op je lijstje staan; een
 * ? is wat er verder nog in het schap staat.
 */
export const WAAR = {
  brood: ['bol', 0.13, 0.13, 0.27, [0.5, 0.25, 0.08], [0.36, 0.15, 0.04]],
  bolletjes: ['zak', 0.24, 0.14, 0.24, [0.66, 0.42, 0.18], [0.78, 0.72, 0.6]],
  krentenbrood: ['bol', 0.13, 0.12, 0.24, [0.27, 0.11, 0.045], [0.2, 0.07, 0.03]],
  appels: ['bol', 0.088, 0.082, 0.088, [0.52, 0.03, 0.025], [0.42, 0.33, 0.04]],
  bananen: ['lang', 0.21, 0.06, 0.07, [0.78, 0.52, 0.035], [0.66, 0.47, 0.05]],
  sinaasappels: ['bol', 0.092, 0.088, 0.092, [0.78, 0.25, 0.012], [0.72, 0.21, 0.01]],
  tomaten: ['bol', 0.08, 0.068, 0.08, [0.6, 0.04, 0.018], [0.52, 0.028, 0.014]],
  aardappels: ['bol', 0.1, 0.066, 0.078, [0.46, 0.31, 0.13], [0.38, 0.25, 0.11]],
  wortels: ['lang', 0.24, 0.042, 0.045, [0.76, 0.24, 0.02], [0.68, 0.19, 0.016]],
  komkommers: ['lang', 0.33, 0.052, 0.055, [0.035, 0.145, 0.026], [0.05, 0.19, 0.03]],
  "paprika's": ['bol', 0.092, 0.1, 0.092, [0.07, 0.29, 0.03], [0.66, 0.36, 0.015]],
  kaas: ['punt', 0.22, 0.1, 0.18, [0.8, 0.5, 0.11], [0.52, 0.2, 0.03]],
  ham: ['doos', 0.17, 0.03, 0.22, [0.66, 0.27, 0.25], [0.75, 0.73, 0.7]],
  eieren: ['doos', 0.26, 0.075, 0.12, [0.42, 0.4, 0.36], [0.62, 0.36, 0.2]],
  melk: ['pak', 0.085, 0.24, 0.085, [0.76, 0.78, 0.8], [0.03, 0.13, 0.5]],
  karnemelk: ['pak', 0.085, 0.24, 0.085, [0.76, 0.78, 0.8], [0.03, 0.34, 0.12]],
  yoghurt: ['pak', 0.085, 0.22, 0.085, [0.74, 0.76, 0.78], [0.55, 0.03, 0.12]],
  vla: ['pak', 0.085, 0.22, 0.085, [0.78, 0.58, 0.13], [0.35, 0.12, 0.03]],
  boter: ['doos', 0.13, 0.065, 0.1, [0.78, 0.62, 0.16], [0.05, 0.2, 0.48]],
  soepvlees: ['doos', 0.2, 0.06, 0.15, [0.42, 0.035, 0.035], [0.08, 0.08, 0.08]],
  kip: ['doos', 0.2, 0.06, 0.15, [0.72, 0.45, 0.35], [0.75, 0.55, 0.05]],
  vis: ['doos', 0.2, 0.05, 0.15, [0.7, 0.3, 0.19], [0.05, 0.2, 0.4]],
  hagelslag: ['doos', 0.11, 0.2, 0.06, [0.07, 0.24, 0.55], [0.13, 0.045, 0.02]],
  pindakaas: ['pot', 0.085, 0.13, 0.085, [0.46, 0.24, 0.07], [0.05, 0.32, 0.1]],
  jam: ['pot', 0.075, 0.12, 0.075, [0.36, 0.012, 0.03], [0.75, 0.73, 0.68]],
  koffie: ['doos', 0.085, 0.17, 0.06, [0.42, 0.02, 0.02], [0.66, 0.46, 0.16]],
  thee: ['doos', 0.12, 0.08, 0.07, [0.72, 0.6, 0.1], [0.04, 0.25, 0.1]],
  koekjes: ['doos', 0.2, 0.07, 0.07, [0.6, 0.3, 0.07], [0.5, 0.03, 0.05]],
  pasta: ['zak', 0.13, 0.22, 0.07, [0.76, 0.5, 0.15], [0.04, 0.12, 0.42]],
  rijst: ['doos', 0.12, 0.19, 0.06, [0.78, 0.76, 0.7], [0.72, 0.28, 0.02]],
  tomatensaus: ['pot', 0.08, 0.16, 0.08, [0.52, 0.045, 0.015], [0.72, 0.7, 0.62]],
  soep: ['blik', 0.085, 0.115, 0.085, [0.55, 0.05, 0.03], [0.78, 0.74, 0.62]],
  bruinebonen: ['blik', 0.085, 0.115, 0.085, [0.05, 0.22, 0.12], [0.32, 0.12, 0.05]],
  chips: ['zak', 0.2, 0.28, 0.1, [0.72, 0.05, 0.04], [0.78, 0.6, 0.06]],
  nootjes: ['blik', 0.08, 0.13, 0.08, [0.05, 0.13, 0.4], [0.62, 0.4, 0.13]],
  drop: ['zak', 0.13, 0.18, 0.05, [0.03, 0.03, 0.035], [0.78, 0.65, 0.05]],
  chocola: ['doos', 0.09, 0.17, 0.018, [0.11, 0.04, 0.02], [0.68, 0.46, 0.15]],
  limonade: ['fles', 0.085, 0.29, 0.085, [0.62, 0.11, 0.015], [0.76, 0.5, 0.03]],
  water: ['fles', 0.085, 0.3, 0.085, [0.42, 0.62, 0.7], [0.04, 0.24, 0.55]],
  sap: ['doos', 0.085, 0.21, 0.065, [0.76, 0.36, 0.02], [0.06, 0.32, 0.07]],
  'wc-papier': ['rol', 0.26, 0.24, 0.24, [0.76, 0.77, 0.79], [0.2, 0.42, 0.62]],
  afwasmiddel: ['fles', 0.085, 0.27, 0.065, [0.06, 0.42, 0.14], [0.76, 0.76, 0.72]],
  shampoo: ['fles', 0.07, 0.21, 0.05, [0.36, 0.1, 0.42], [0.76, 0.74, 0.76]],
  tandpasta: ['doos', 0.2, 0.045, 0.05, [0.76, 0.77, 0.78], [0.62, 0.03, 0.04]],
  kattenvoer: ['blik', 0.09, 0.08, 0.09, [0.36, 0.1, 0.42], [0.76, 0.6, 0.2]],
  "pizza's": ['doos', 0.28, 0.04, 0.28, [0.05, 0.26, 0.11], [0.72, 0.12, 0.04]],
  ijs: ['doos', 0.2, 0.11, 0.14, [0.72, 0.4, 0.48], [0.78, 0.74, 0.62]],
  doperwten: ['doos', 0.2, 0.05, 0.15, [0.09, 0.4, 0.06], [0.76, 0.76, 0.7]],
  vissticks: ['doos', 0.22, 0.05, 0.15, [0.04, 0.17, 0.5], [0.76, 0.48, 0.07]],
  '?doos': ['doos', 0.13, 0.21, 0.07, [0.6, 0.52, 0.4], [0.1, 0.2, 0.4]],
  '?pot': ['pot', 0.08, 0.13, 0.08, [0.5, 0.4, 0.12], [0.7, 0.7, 0.62]],
  '?blik': ['blik', 0.085, 0.115, 0.085, [0.62, 0.52, 0.12], [0.06, 0.2, 0.1]],
  '?fles': ['fles', 0.08, 0.27, 0.08, [0.13, 0.32, 0.6], [0.76, 0.74, 0.7]],
  '?zak': ['zak', 0.15, 0.22, 0.07, [0.1, 0.36, 0.2], [0.76, 0.7, 0.5]],
};
const S = (vak, r, kant, P) => ({ vak, as: 'l', van: GANG[0], tot: GANG[1], plek: r + kant * STELLING.half, kant, P });
/**
 * Alle schappen. as = de richting waarin het schap loopt, plek = waar de voorkant zit, kant = naar welke kant hij kijkt. P staat van
 * laag naar hoog in die richting; elk vak is even breed.
 */
export const SCHAPPEN = [
  {
    vak: 'Brood',
    as: 'l',
    van: 1.2,
    tot: 5.4,
    plek: -4.85,
    kant: 1,
    P: ['krentenbrood', 'brood', 'bolletjes', 'brood'],
  },
  {
    vak: 'Kaas en vlees',
    as: 'l',
    van: 5.9,
    tot: 11.5,
    plek: -4.8,
    kant: 1,
    koel: 1,
    P: ['ham', 'kaas', 'vis', 'kip', 'soepvlees'],
  },
  {
    vak: 'Zuivel',
    as: 'r',
    van: -4.2,
    tot: 7.2,
    plek: 12.4,
    kant: -1,
    koel: 1,
    P: ['eieren', 'boter', 'karnemelk', 'melk', 'yoghurt', 'melk', 'vla', 'yoghurt', 'boter', 'eieren'],
  },
  {
    vak: 'Frisdrank',
    as: 'r',
    van: 7.7,
    tot: 19,
    plek: 12.4,
    kant: -1,
    P: ['sap', '?fles', 'limonade', 'sap', 'water', '?fles', 'limonade', 'water', '?fles', 'sap'],
  },
  S('Ontbijt', 1.6, -1, ['?doos', 'hagelslag', '?pot', 'pindakaas', 'jam', '?doos']),
  S('Koffie en thee', 1.6, 1, ['koffie', '?doos', 'thee', '?blik', 'koekjes', 'koffie']),
  S('Pasta en rijst', 4.5, -1, ['?zak', 'pasta', '?doos', 'rijst', '?pot', 'pasta']),
  S('Soep en saus', 4.5, 1, ['tomatensaus', '?blik', 'soep', 'bruinebonen', '?pot', '?fles']),
  S('Chips en nootjes', 7.4, -1, ['chips', '?zak', 'nootjes', '?blik', 'chips', '?zak']),
  S('Snoep', 7.4, 1, ['?zak', 'drop', '?doos', 'chocola', '?doos', '?zak']),
  S('Huishouden', 10.3, -1, ['?fles', 'wc-papier', '?doos', 'afwasmiddel', '?fles', 'kattenvoer']),
  S('Verzorging', 10.3, 1, ['shampoo', '?fles', 'tandpasta', '?pot', '?doos', '?fles']),
];
/** open bakken waar je van twee kanten bij kunt: links (lage r) en rechts */
export const BAKKEN = [
  {
    vak: 'Groente en fruit',
    van: 3.6,
    tot: 7,
    l: -2.95,
    r: -1.5,
    P: [
      ['aardappels', 'wortels'],
      ['appels', 'bananen'],
    ],
  },
  {
    vak: 'Groente en fruit',
    van: 7.7,
    tot: 11,
    l: -2.95,
    r: -1.5,
    P: [
      ['komkommers', "paprika's"],
      ['tomaten', 'sinaasappels'],
    ],
  },
  {
    vak: 'Diepvries',
    van: 5.4,
    tot: 10.8,
    l: 12.6,
    r: 14.2,
    vries: 1,
    P: [
      ["pizza's", 'doperwten', 'vissticks'],
      ['ijs', 'vissticks', "pizza's"],
    ],
  },
  {
    vak: 'Diepvries',
    van: 5.4,
    tot: 10.8,
    l: 15.9,
    r: 17.5,
    vries: 1,
    P: [
      ['doperwten', 'ijs', "pizza's"],
      ['vissticks', 'doperwten', 'ijs'],
    ],
  },
];
/** de kassa's: r = midden van de band; je loopt er rechts langs */
export const KASSAS = [8, 10.7, 13.4];
export const BAND = { van: 1.7, tot: 4, half: 0.3, scan: 2.65, hoog: 0.86 };
/** de rij wagentjes: van en tot naar rechts */
export const RIJ = { l: 2.15, van: 2.1, tot: 5.3 };

/** alles waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  ...Object.fromEntries(
    STELLING.midden.map((r, i) => ['stelling' + i, [...GANG, r - STELLING.half, r + STELLING.half]]),
  ),
  ...Object.fromEntries(BAKKEN.map((b, i) => ['bak' + i, [b.van, b.tot, b.l, b.r]])),
  ...Object.fromEntries(KASSAS.map((r, i) => ['kassa' + i, [BAND.van, BAND.tot, r - 1.15, r + BAND.half]])),
  brood: [1.2, 5.4, ZAAL.van, -4.85],
  kaas: [5.9, 11.5, ZAAL.van, -4.8],
  achter: [12.4, ZAAL.diep, ZAAL.van, ZAAL.tot],
  wagens: [RIJ.l - 0.3, RIJ.l + 0.3, RIJ.van, RIJ.tot],
};
const BREED = 0.24;
const raakt = (l, r, b) => {
  if (l < b && Math.abs(r) > ZAAL.deur - 0.1) return true;
  if (r < ZAAL.van + b || r > ZAAL.tot - b || l > ZAAL.diep - b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
};
/** staat hier iets vast, in maten van de winkel */
export const vastIn = (l, r) => raakt(l, r, BREED);

/** per ding op het lijstje: alle plekken waar het staat: [diepte, naar rechts, afdeling] */
export const PLEKKEN = {};
const plek = (id, l, r, vak) => id[0] !== '?' && (PLEKKEN[id] ||= []).push([l, r, vak]);
for (const { vak, as, van, tot, plek: p, kant, P } of SCHAPPEN)
  P.forEach((id, i) => {
    const s = van + ((tot - van) * (i + 0.5)) / P.length,
      q = p + kant * 0.6;
    plek(id, as === 'l' ? s : q, as === 'l' ? q : s, vak);
  });
for (const { vak, van, tot, l, r, P } of BAKKEN)
  P.forEach((rij, j) =>
    rij.forEach((id, i) => plek(id, van + ((tot - van) * (i + 0.5)) / rij.length, j ? r + 0.55 : l - 0.55, vak)),
  );
export const TE_KOOP = Object.keys(PLEKKEN);
export const PLEK = {
  wagen: [RIJ.l + 0.85, RIJ.van + 0.4, 1.2],
  band: [3.35, KASSAS[0] + 0.85, 1.15],
  betaal: [2.2, KASSAS[0] + 0.85, 1],
};
export const STUKS = 6, // zoveel op een lijstje
  VLUG = 120; // seconden
const REIK = 1.05,
  PIEP = 0.75, // zo lang duurt een ding bij de kassa
  LOOP = 0.95;

const toeval = (a, b) => {
  const s = Math.sin((a + 1) * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
/** een lijstje: zes verschillende dingen, nooit meer dan twee van een afdeling, zodat je de hele winkel ziet */
export function lijst(nr) {
  const uit = [],
    per = {};
  for (let i = 0; uit.length < STUKS; i++) {
    const id = TE_KOOP[Math.floor(toeval(nr, i) * TE_KOOP.length)],
      vak = PLEKKEN[id][0][2];
    if (uit.includes(id) || per[vak] === 2) continue;
    per[vak] = (per[vak] || 0) + 1;
    uit.push(id);
  }
  return uit;
}
const rond = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** de gangen waar klanten lopen, midden naar rechts; en de twee paden dwars daarop */
const GANGEN = [-0.2, 3.05, 5.95, 8.85, 11.65, 15.05, 18.5],
  DWARS = [4.72, 11.6];

export class Supermarkt {
  constructor(nr = Math.floor(Math.random() * 1000)) {
    this.binnen = false;
    this.nr = nr;
    this.keer = 0; // hoe vaak je hebt afgerekend
    this.wagen = null; // { lijst, in, t, l, r, h }
    this.kassa = null; // { t, n } terwijl alles over de band gaat
    this.klanten = Array.from({ length: 5 }, (_, i) => {
      const r = GANGEN[(i * 3 + 1) % GANGEN.length];
      return {
        nr: i,
        kar: i < 2,
        l: 6 + i * 0.9,
        r,
        h: 0,
        stap: 0,
        loopt: 0,
        wacht: 1 + i,
        pad: [],
        keer: 0,
        reikt: 0,
      };
    });
    this.vast = (x, z) => {
      const [l, r] = naarZaal(x, z);
      return vastIn(l, r) || this.klanten.some((k) => Math.hypot(k.l - l, k.r - r) < 0.42);
    };
  }
  stop() {
    this.binnen = false;
    this.wagen = this.kassa = null;
  }
  /** wat je nog moet zoeken */
  get nog() {
    const w = this.wagen;
    return w ? w.lijst.filter((id) => !w.in.includes(id)) : [];
  }
  *mogelijk() {
    const { wagen, kassa } = this;
    if (!wagen) yield ['wagen', PLEK.wagen];
    else if (kassa) {
      if (kassa.n >= STUKS) yield ['betaal', PLEK.betaal];
    } else if (!this.nog.length) yield ['band', PLEK.band];
    else for (const id of this.nog) for (const [l, r] of PLEKKEN[id]) yield ['pak', [l, r, REIK], id];
  }
  /** wat de knop doet, of niets: [wat, ding] */
  kan(x, z) {
    if (!this.binnen) return null;
    const [l, r] = naarZaal(x, z);
    let best = null,
      ver = 9;
    for (const [wat, [a, b, d], id] of this.mogelijk()) {
      const q = Math.hypot(l - a, r - b);
      if (q < d && q < ver) [best, ver] = [[wat, id], q];
    }
    return best;
  }
  /** geeft [wat, ding], bij betalen [wat, hoeveel, vlug], of niets */
  doe(x, z) {
    const w = this.kan(x, z);
    if (!w) return null;
    const [wat, id] = w;
    if (wat === 'wagen') {
      const [l, r] = naarZaal(x, z);
      this.wagen = { lijst: lijst(this.nr + this.keer), in: [], t: 0, l: l + 0.95, r, h: 0 };
    } else if (wat === 'pak') this.wagen.in.push(id);
    else if (wat === 'band') this.kassa = { t: 0, n: 0 };
    else {
      const vlug = this.wagen.t < VLUG;
      this.keer++;
      this.wagen = this.kassa = null;
      return [wat, STUKS, vlug];
    }
    return w;
  }
  /** het wagentje gaat voor je uit; staat daar iets, dan draait het opzij. h = waar je heen kijkt */
  duw(dt, l, r, h, loopt) {
    const w = this.wagen;
    w.doel ??= h;
    if (loopt) w.doel = h;
    let vrij = w.doel;
    for (const d of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.6, -2.6, Math.PI]) {
      const a = w.doel + d,
        [c, s] = [Math.cos(a), Math.sin(a)];
      if ([0.6, 0.95, 1.4].every((q) => !raakt(l + c * q, r + s * q, 0.2))) {
        vrij = a;
        break;
      }
    }
    w.h = rond(w.h + rond(vrij - w.h) * Math.min(1, dt * 7));
    w.l = l + Math.cos(w.h) * 0.95;
    w.r = r + Math.sin(w.h) * 0.95;
  }
  /** een klant loopt door de winkel, blijft af en toe staan en pakt iets */
  klant(k, dt, l, r) {
    k.reikt = Math.max(0, Math.min(1, k.reikt + (k.wacht > 0.6 && !k.pad.length ? dt : -dt * 2)));
    if (!k.pad.length) {
      k.loopt = Math.max(0, k.loopt - dt * 4);
      if ((k.wacht -= dt) > 0) return;
      k.keer++;
      const e = (q) => toeval(k.nr * 31 + k.keer, q),
        nu = GANGEN.reduce((a, b) => (Math.abs(b - k.r) < Math.abs(a - k.r) ? b : a)),
        naar = GANGEN[Math.floor(e(1) * GANGEN.length)],
        om = DWARS[Math.floor(e(2) * 2)],
        op = 6 + e(3) * 4.2,
        // rechts houden
        kant = (van, tot) => (tot > van ? 0.34 : -0.34);
      k.pad =
        naar === nu
          ? [[op, nu + kant(k.l, op)]]
          : [
              [om, nu + kant(k.l, om)],
              [om, naar + kant(om, op)],
              [op, naar + kant(om, op)],
            ];
      k.wacht = 2.5 + e(4) * 4;
      k.kijkt = kant(k.pad.at(-2)?.[0] ?? k.l, op) > 0 ? 1 : -1;
      return;
    }
    const [a, b] = k.pad[0],
      dl = a - k.l,
      dr = b - k.r,
      ver = Math.hypot(dl, dr),
      h = Math.atan2(dr, dl),
      om = rond(h - k.h);
    k.h = rond(k.h + Math.max(-3 * dt, Math.min(3 * dt, om)));
    // niet door jou of door een ander heen
    const ruim = k.kar ? 1.75 : 1,
      inWeg = (x, y, m) => {
        const [p, q] = [x - k.l, y - k.r],
          v = p * Math.cos(k.h) + q * Math.sin(k.h);
        return v > 0 && v < m && Math.abs(-p * Math.sin(k.h) + q * Math.cos(k.h)) < 0.55;
      };
    if (Math.abs(om) > 0.5 || inWeg(l, r, ruim) || this.klanten.some((q) => q.nr < k.nr && inWeg(q.l, q.r, ruim))) {
      k.loopt = Math.max(0, k.loopt - dt * 4);
      return;
    }
    const s = Math.min(ver, LOOP * dt);
    if (ver < 0.03) k.pad.shift();
    else {
      k.l += (dl / ver) * s;
      k.r += (dr / ver) * s;
      k.stap += s * 4.4;
    }
    k.loopt = Math.min(1, k.loopt + dt * 4);
  }
  /**
   * Een beeld verder. s = { x, z, vx, vz, kijk }. Geeft wat er gebeurde: 'in', 'uit', 'piep' per ding bij de kassa, 'klaar' als alles
   * erover is, en 'poort' als je wegloopt zonder te betalen.
   */
  tik(dt, s) {
    const [l, r] = naarZaal(s.x, s.z),
      [a, b] = DEUR.u,
      vaart = s.vx * a + s.vz * b,
      uit = [];
    if (!this.binnen) return l > -0.95 && l < 0.6 && Math.abs(r) < 1 && vaart > 0.2 ? ['in'] : uit;
    if (l < 0.5 && Math.abs(r) < 1 && vaart < -0.2) return this.wagen?.in.length ? ['poort', 'uit'] : ['uit'];
    const { wagen, kassa } = this;
    if (wagen) {
      if (!kassa) wagen.t += dt;
      const [x, z] = [-Math.sin(s.kijk || 0), -Math.cos(s.kijk || 0)];
      this.duw(dt, l, r, Math.atan2(-x * b + z * a, x * a + z * b), Math.hypot(s.vx, s.vz) > 0.2);
    }
    if (kassa && kassa.n < STUKS) {
      kassa.t += dt;
      while (kassa.n < STUKS && kassa.t > (kassa.n + 1) * PIEP + 0.6) {
        uit.push('piep');
        if (++kassa.n === STUKS) uit.push('klaar');
      }
    }
    for (const k of this.klanten) this.klant(k, dt, l, r);
    return uit;
  }
  /** waar je nu heen moet: [zin, plek, ding, stap]; bij zoeken het dichtstbijzijnde van je lijstje */
  taak(l, r) {
    const { wagen, kassa, nog } = this;
    if (!wagen) return ['wagen', PLEK.wagen];
    if (kassa) return kassa.n < STUKS ? ['scan', null, null, [kassa.n, STUKS]] : ['betaal', PLEK.betaal];
    if (!nog.length) return ['band', PLEK.band];
    const [, p, id] = nog
      .flatMap((id) => PLEKKEN[id].map((p) => [Math.hypot(p[0] - l, p[1] - r), p, id]))
      .reduce((a, b) => (b[0] < a[0] ? b : a));
    return ['pak', p, id, [wagen.in.length, STUKS]];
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
    return !this.binnen && l < 0.6 && Math.hypot(l, r) < 9;
  }
}
