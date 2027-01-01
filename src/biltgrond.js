// De onregelmatige grens, botsingen en ondergrond van De Bilt en Bilthoven.
// Zie bouw/bilt.py. x is oost, z is zuid. Alleen de hoek van elk vak gebruikt het noorden.
export const WATER = 16,
  GRAS = 48,
  BOS = 50,
  STAM = 52,
  HUIS = 64,
  // een oneven getal vanaf hier: daar staat iets waar je tegenaan loopt, zoals een lantaarn of een auto
  ASFALT = 160,
  GRIJS = 180, // grijze klinkers
  KLINKER = 200,
  PAD = 220, // zand of grind
  STOEP = 240;
export const MAAT = 2048;
// de nummers van WEG in bouw/wegsoort.py
const STOF = { [KLINKER]: 2, [GRIJS]: 3, [STOEP]: 4, [PAD]: 6 };
export const PLAATSEN = [
  { naam: 'De Bilt · Hessenweg', x: -267, y: -5400, k: 23 },
  { naam: 'Bilthoven · Julianalaan', x: 1526, y: -3216, k: 112 },
];

export class BiltGrond {
  constructor(vakken, bestanden) {
    this.vakken = vakken.map(([x, y, u, v, w, h, n, extra], i) => {
      const grond = new Uint8Array(bestanden[i], 0, w * h);
      return { x, y, n, extra, grond, w, h, links: x + u, boven: v - y, bomen: bestanden[i].slice(w * h) };
    });
    this.rand = [
      Math.min(...this.vakken.map((q) => q.links)),
      -Math.max(...this.vakken.map((q) => q.boven + q.h)),
      Math.max(...this.vakken.map((q) => q.links + q.w)),
      -Math.min(...this.vakken.map((q) => q.boven)),
    ];
    this.perVak = new Map(this.vakken.map((q) => [q.x - q.y * 16, q]));
  }
  cel(x, z) {
    const q = this.perVak.get((Math.floor(x / MAAT) + 16 * Math.floor(z / MAAT)) * MAAT);
    if (!q) return 0;
    const i = Math.floor(x) - q.links,
      j = Math.floor(z) - q.boven;
    return i < 0 || j < 0 || i >= q.w || j >= q.h ? 0 : q.grond[j * q.w + i];
  }
  heeft(x, z) {
    return this.cel(x, z) !== 0;
  }
  vast(x, z) {
    const n = this.cel(x, z);
    return !n || n === WATER || n === STAM || (n >= HUIS && (n < ASFALT || (n & 1) === 1));
  }
  soort(x, z) {
    const n = this.cel(x, z);
    // De soorten van de bestaande Vlakte in buiten.js.
    return n === WATER ? 2 : n >= ASFALT ? 1 : n >= HUIS ? 3 : 0;
  }
  hoogte(x, z) {
    const n = this.cel(x, z);
    return n >= HUIS && n < ASFALT ? n - HUIS : 0;
  }
  stof(x, z) {
    const n = this.cel(x, z) & ~1;
    return n === BOS ? 11 << 4 : STOF[n] || 0;
  }
  // Alleen bij landen buiten de wereld. Zoek binnen de gebogen grens,
  // eerst grof, dan op de meter. De aanroeper vergelijkt ook de andere dorpen.
  klem(x, z, ruim) {
    let beste = null,
      d = Infinity;
    const zoek = (x0, z0, b, h, s) => {
      for (let j = z0; j < z0 + h; j += s)
        for (let i = x0; i < x0 + b; i += s) {
          const e = (i - x) ** 2 + (j - z) ** 2;
          if (
            e < d &&
            this.heeft(i, j) &&
            this.heeft(i + ruim, j) &&
            this.heeft(i - ruim, j) &&
            this.heeft(i, j + ruim) &&
            this.heeft(i, j - ruim)
          ) {
            d = e;
            beste = [i, j];
          }
        }
    };
    for (const q of this.vakken) zoek(q.links, q.boven, q.w, q.h, 48);
    if (beste) zoek(beste[0] - 64, beste[1] - 64, 129, 129, 1);
    return beste;
  }
}
