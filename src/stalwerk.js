// Het werk bij de koeien in de groene schuur: mest scheppen en vers stro strooien, en de koeien water, hooi en een borstelbeurt
// geven. Alleen rekenen, in maten van de schuur (zie schuur.js): l = naar binnen, r = naar rechts.

/** waar mest ligt, en waar vers stro moet komen */
export const MEST = [
  [2.4, -6.2],
  [5.2, -5.8],
  [7.5, -5],
  [10, -5.6],
  [12.3, -4.9],
  [14.8, -6.2],
  [16.9, -5.5],
];
export const STROOI = [3, 5.7, 8.4, 11.1, 13.8, 16.5].map((l) => [l, -6]);
/** hier pak je stro, en hier vul je de drinkbak */
export const BAAL = [23.1, -1.5],
  BAK = [9.8, -6.3];
const ARMVOL = 3, // op zoveel plekken strooi je met een arm vol
  SCHEP = 0.55, // seconden
  BORSTEL = 2.2,
  VOL = 4;
/** binnen zoveel seconden krijg je drie sterren, of twee */
export const VLUG = { uitmesten: [80, 130], koeien: [70, 120] };

export class Stalwerk {
  constructor(koeien) {
    this.koeien = koeien;
    this.klaar = { uitmesten: true, koeien: true };
    this.eerst = null; // de opdracht die je koos
    this.begin();
  }
  /** wat klaar is begint opnieuw, een half karwei blijft staan */
  begin() {
    this.bezig = null; // { wat, i, t } terwijl je schept, borstelt of de bak vult
    if (this.klaar.uitmesten) {
      this.mest = MEST.map(() => 1);
      this.stro = STROOI.map(() => 0);
      this.arm = 0; // hoeveel stro je nog vasthoudt
    }
    if (this.klaar.koeien) {
      this.water = 0.15;
      this.gevoerd = false;
      for (const [i, k] of this.koeien.entries()) k.vies = 0.75 + ((i * 7) % 5) * 0.06;
    }
    this.tijd = {
      ...this.tijd,
      ...(this.klaar.uitmesten && { uitmesten: 0 }),
      ...(this.klaar.koeien && { koeien: 0 }),
    };
    this.klaar = { uitmesten: false, koeien: false };
  }
  get mestOver() {
    return this.mest.filter((m) => m === 1).length;
  }
  /** hoever je bent: [gedaan, alles] */
  stand(id) {
    if (id === 'uitmesten')
      return [MEST.length - this.mestOver + this.stro.filter(Boolean).length, MEST.length + STROOI.length];
    return [
      this.koeien.filter((k) => !k.vies).length + (this.water >= 1) + (this.gevoerd ? 1 : 0),
      this.koeien.length + 2,
    ];
  }
  /** de dichtstbijzijnde plek van een lijst binnen ver meter: [nummer, afstand] */
  dichtst(L, mag, l, r, ver) {
    let uit = [-1, ver];
    L.forEach(([a, b], i) => {
      const d = Math.hypot(a - l, b - r);
      if (mag(i) && d < uit[1]) uit = [i, d];
    });
    return uit;
  }
  /** wat je hier kunt doen: [wat, nummer] of niets; achter = je staat bij de koeien in het stro */
  kan(l, r, achter) {
    if (this.bezig) return null;
    const mest = () => this.kanMesten(l, r, achter),
      zorg = () => (achter ? this.kanZorgen(l, r) : null);
    // wat bij de gekozen opdracht hoort gaat voor
    return this.eerst === 'koeien' ? zorg() || mest() : mest() || zorg();
  }
  kanMesten(l, r, achter) {
    if (!achter) {
      const pak = !this.klaar.uitmesten && !this.mestOver && !this.arm && this.stro.some((s) => !s);
      return pak && Math.hypot(l - BAAL[0], r - BAAL[1]) < 1.7 ? ['pak', 0] : null;
    }
    const [m] = this.dichtst(MEST, (i) => this.mest[i] === 1, l, r, 1.5);
    if (m >= 0) return ['schep', m];
    const [s] = this.arm ? this.dichtst(STROOI, (i) => !this.stro[i], l, r, 1.5) : [-1];
    return s >= 0 ? ['strooi', s] : null;
  }
  kanZorgen(l, r) {
    if (this.water < 1 && Math.hypot(l - BAK[0], r - BAK[1]) < 1.1) return ['water', 0];
    const [k] = this.dichtst(
      this.koeien.map((k) => [k.l, -4.9]),
      (i) => this.koeien[i].vies > 0,
      l,
      r,
      2.6,
    );
    return k >= 0 ? ['borstel', k] : null;
  }
  doe(l, r, achter) {
    const w = this.kan(l, r, achter);
    if (!w) return null;
    const [wat, i] = w;
    if (wat === 'pak') this.arm = ARMVOL;
    else if (wat === 'strooi') {
      this.arm--;
      this.stro[i] = 0.01;
    } else this.bezig = { wat, i, t: 0, l, r };
    return wat;
  }
  /** welke van de twee opdrachten hoort bij deze handeling */
  static hoort = (wat) => (['schep', 'pak', 'strooi'].includes(wat) ? 'uitmesten' : 'koeien');
  /** wat je vasthoudt */
  hand(achter) {
    if (this.bezig?.wat === 'borstel') return 'borstel';
    if (this.arm) return 'stro';
    return achter && this.mestOver + (this.bezig?.wat === 'schep') ? 'vork' : null;
  }
  /** een beeld verder; geeft ['mestweg'], ['schoon', koe], ['vol'] of [opdracht, sterren] als die klaar is */
  tik(dt, l, r) {
    const uit = [],
      B = this.bezig;
    for (const id in this.tijd) if (!this.klaar[id] && this.stand(id)[0]) this.tijd[id] += dt;
    this.stro = this.stro.map((s) => (s ? Math.min(1, s + dt / 0.5) : 0));
    if (B) {
      B.t += dt;
      if (B.wat === 'schep') {
        this.mest[B.i] = Math.max(0, 0.99 - B.t / SCHEP);
        if (B.t >= SCHEP) {
          this.bezig = null;
          uit.push(['mestweg']);
        }
      } else if (Math.hypot(l - B.l, r - B.r) > 1.4)
        this.bezig = null; // weggelopen
      else if (B.wat === 'borstel') {
        const k = this.koeien[B.i];
        k.vies = Math.max(0, k.vies - dt / BORSTEL);
        if (!k.vies) {
          this.bezig = null;
          uit.push(['schoon', B.i]);
        }
      } else if ((this.water = Math.min(1, this.water + dt / VOL)) === 1) {
        this.bezig = null;
        uit.push(['vol']);
      }
    }
    for (const id in this.klaar) {
      const [n, alles] = this.stand(id);
      if (this.klaar[id] || n < alles || this.bezig) continue;
      this.klaar[id] = true;
      uit.push([id, 3 - VLUG[id].filter((s) => this.tijd[id] > s).length]);
    }
    return uit;
  }
  /** wat er nu moet gebeuren voor het kaartje van de missie: [zin, plek] */
  taak(id, l, r) {
    if (this.klaar[id]) return ['klaar', null];
    if (id === 'uitmesten') {
      if (this.mestOver || this.bezig?.wat === 'schep')
        return ['schep', MEST[this.dichtst(MEST, (i) => this.mest[i] === 1, l, r, 99)[0]]];
      return this.arm ? ['strooi', STROOI[this.dichtst(STROOI, (i) => !this.stro[i], l, r, 99)[0]]] : ['pak', BAAL];
    }
    if (!this.gevoerd) return ['voer', [9, -1.6]];
    if (this.water < 1) return [this.bezig ? 'loopt' : 'water', BAK];
    const k = this.koeien[this.bezig?.i ?? 0],
      L = this.koeien.map((k) => [k.l + 1.1, -5.3]);
    return [
      'borstel',
      this.bezig ? [k.l + 1.1, -5.3] : L[this.dichtst(L, (i) => this.koeien[i].vies > 0, l, r, 99)[0]],
    ];
  }
}
