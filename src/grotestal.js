// De grote stal waar je met trekker en wagen doorheen rijdt: waar je rijdt en loopt, waar je tegenaan stoot, hoe hoog het dak is
// en wanneer de schuifdeuren opengaan. Weet niets van beeld, dat doet grotestalbeeld.js. De maten komen uit bouw/grotestal.py.
const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  MUUR = 0.35, // zo dik telt een muur voor de camera
  LUCHT = 0.45, // zo ver blijft de camera onder het dak
  ERF = 1.8, // zo ver eromheen telt de grove hoogtekaart van alle daken niet, want die loopt over de muren heen
  OPENT = 30, // op zoveel meter van een poort gaan de deuren open, eerder als je hard rijdt
  DUUR = 2.4; // zoveel tellen doen ze erover

/** midden van de zuidpoort en de richting recht naar binnen (X en Z van three.js), voor ingangen.js */
export const DEUR = { x: -341.07, z: -113.4, u: [0.299, -0.9543] };

export class Grotestal {
  /** m = grotestal.json */
  constructor(m) {
    this.m = m;
    const [ox, oy] = m.hoek,
      [lx, ly] = m.langs;
    // s = van west naar oost, l = van zuid naar noord; de assen in beeld, dus z = min noord
    Object.assign(this, { ox, oz: -oy, sx: ly, sz: lx, lx, lz: -ly });
    [this.s0, this.s1, this.l0, this.l1] = m.maat;
    this.midden = this.uit((this.s0 + this.s1) / 2, (this.l0 + this.l1) / 2);
    const [a, b] = m.poort;
    /** midden van de twee poorten: zuid en noord */
    this.poorten = [this.l0, this.l1].map((l) => this.uit((a + b) / 2, l));
    this.stand = 0; // 0 dicht, 1 open
    this.wil = 0;
  }
  /** plek in de stal naar de wereld */
  uit(s, l) {
    return [this.ox + this.sx * s + this.lx * l, this.oz + this.sz * s + this.lz * l];
  }
  /** en terug */
  in(x, z) {
    const dx = x - this.ox,
      dz = z - this.oz;
    return [dx * this.sx + dz * this.sz, dx * this.lx + dz * this.lz];
  }
  /** sta je binnen? ruim = zoveel meter van de muur */
  binnen(x, z, ruim = 0) {
    const [s, l] = this.in(x, z);
    return s > this.s0 + ruim && s < this.s1 - ruim && l > this.l0 + ruim && l < this.l1 - ruim;
  }
  /** plek buiten naast de dichtstbijzijnde muur, voor wie op het dak staat; anders de plek zelf */
  naast(x, z) {
    const { s0, s1, l0, l1 } = this,
      [s, l] = this.in(x, z),
      R = 1.5;
    if (!this.binnen(x, z, -R)) return [x, z];
    const [[, a, b]] = [
      [s - s0, s0 - R, l],
      [s1 - s, s1 + R, l],
      [l - l0, s, l0 - R],
      [l1 - l, s, l1 + R],
    ].sort((p, q) => p[0] - q[0]);
    return this.uit(a, b);
  }
  /** binnenkant van het dak, van west naar oost */
  nok(s) {
    const { dak } = this.m;
    let i = 0;
    while (i < dak.length - 2 && s >= dak[i + 1][0]) i++;
    const [a, h] = dak[i],
      [b, k] = dak[i + 1];
    return b > a ? h + ((k - h) * (s - a)) / (b - a) : k;
  }
  // ---- voor de camera ----
  /** hoogte van een muur of dak waar de camera niet in mag, 0 als hij hier vrij is; niets als dit niet de stal is */
  dak(x, z, y) {
    const [s, l] = this.in(x, z);
    const naast = Math.max(this.s0 - s, s - this.s1, this.l0 - l, l - this.l1);
    if (naast > MUUR) return naast < ERF ? 0 : undefined;
    const top = this.nok(klem(s, this.s0, this.s1)),
      [a, b, h] = this.m.poort;
    if (s < this.s0 + MUUR || s > this.s1 - MUUR) return top;
    if (l < this.l0 + MUUR || l > this.l1 - MUUR) return s > a + 0.2 && s < b - 0.2 && y < h - 0.2 ? 0 : top;
    return y > top - LUCHT ? top : 0;
  }
  /** hoogte van de balk als er een poort tussen jou en de camera (cx, cz) zit, of op minder dan ver meter; anders niets */
  balk(x, z, cx, cz, ver) {
    const [a, b, h] = this.m.poort,
      [s, l] = this.in(x, z),
      [, cl] = this.in(cx, cz);
    if (s > a && s < b)
      for (const p of [this.l0, this.l1]) if (Math.abs(l - p) < ver || (cl - p) * Math.sign(l - p) < 2 * MUUR) return h;
  }
  /** zo hoog mag de camera hier hooguit hangen: onder het dak, en in een poort onder de balk. Niets als hij buiten is */
  plafond(x, z) {
    const [s, l] = this.in(x, z),
      [a, b, h] = this.m.poort;
    if (s < this.s0 || s > this.s1 || l < this.l0 - MUUR || l > this.l1 + MUUR) return undefined;
    if (l < this.l0 + MUUR || l > this.l1 - MUUR) return s > a && s < b ? h - 0.3 : undefined;
    return this.nok(s) - LUCHT;
  }
  // ---- botsen ----
  /** maakt in het terrein de vloer vrij waar je kunt rijden en lopen, en legt er beton neer */
  maakOpen(terrein) {
    const { m, s0, s1, l0, l1 } = this,
      { bots, grond, I, KW } = terrein,
      [x0, y0, w, , r] = I.h,
      [a, b] = m.poort,
      breed = Math.ceil(w / 8);
    this.vakjes(x0, y0, r, (i, j, s, l) => {
      const baan = s > a + 0.1 && s < b - 0.1 && l > l0 - 0.5 && l < l1 + 0.5;
      if (!baan && (s < s0 - 0.05 || s > s1 + 0.05 || l < l0 - 0.05 || l > l1 + 0.05)) return;
      const muur = s < s0 + 0.25 || s > s1 - 0.25 || l < l0 + 0.25 || l > l1 - 0.25,
        vast = !baan && (muur || m.vast.some(([p, q, c, d]) => s > p && s < q && l > c && l < d)),
        k = j * breed + (i >> 3),
        bit = 1 << (i & 7);
      bots[k] = vast ? bots[k] | bit : bots[k] & ~bit;
    });
    this.vakjes(I.rand[0], I.rand[1], 0.5, (i, j, s, l) => {
      if (s > s0 && s < s1 && l > l0 && l < l1) grond[j * KW + i] = 1;
    });
  }
  /** alle vakjes van een kaart die op de stal liggen, met hun plek erin; r = maat van een vakje */
  vakjes(x0, y0, r, doe) {
    const H = [this.s0, this.s1].flatMap((s) => [this.l0 - 1, this.l1 + 1].map((l) => this.uit(s, l))),
      grens = (k, f) => Math.floor(f(...H.map((p) => (k ? -p[1] - y0 : p[0] - x0))) / r);
    for (let j = grens(1, Math.min); j <= grens(1, Math.max); j++)
      for (let i = grens(0, Math.min); i <= grens(0, Math.max); i++)
        doe(i, j, ...this.in(x0 + (i + 0.5) * r, -(y0 + (j + 0.5) * r)));
  }
  /** moet deze plek vrij zijn van bomen en struiken, zodat je bij de poort kunt? */
  kaal(x, z) {
    const [s, l] = this.in(x, z);
    return this.m.kaal.some(([p, q, c, d]) => s > p && s < q && l > c && l < d);
  }
  /** een stam uit de botsingskaart halen */
  stamWeg(x, z, { bots, I }) {
    const [x0, y0, w, , r] = I.h,
      n = Math.ceil(0.7 / r),
      i = Math.floor((x - x0) / r),
      j = Math.floor((-z - y0) / r);
    for (let a = -n; a <= n; a++)
      for (let b = -n; b <= n; b++) bots[(j + b) * Math.ceil(w / 8) + ((i + a) >> 3)] &= ~(1 << ((i + a) & 7));
  }
  // ---- schuifdeuren ----
  /** wie = [{ x, z, snelheid }, ...] van wie er in de buurt is, versperd = staat er iets in de poort? geeft of ze bewegen */
  tik(dt, wie, versperd = () => false) {
    const dichtbij = wie.some(
      ({ x, z, snelheid = 0 }) =>
        this.binnen(x, z) ||
        this.poorten.some(([a, b]) => Math.hypot(x - a, z - b) < OPENT + Math.min(25, snelheid * 1.6)),
    );
    if (dichtbij) this.wil = 1;
    else if (this.wil && !this.inPoort(versperd)) this.wil = 0;
    const was = this.stand;
    this.stand = klem(was + (this.wil ? dt : -dt) / DUUR, 0, 1);
    return was !== this.stand;
  }
  /** ligt er iets tussen de deuren, bijvoorbeeld een baal? */
  inPoort(versperd) {
    const [a, b] = this.m.poort;
    for (const l of [this.l0, this.l1])
      for (let s = a + 0.2; s < b; s += 0.4)
        for (const d of [-0.4, 0, 0.4]) if (versperd(...this.uit(s, l + d))) return true;
    return false;
  }
  /** hoe ver een blad opzij staat, met een rustig begin en eind */
  get open() {
    return this.stand * this.stand * (3 - 2 * this.stand);
  }
  /** staat hier een deur in de weg? */
  raak(x, z) {
    if (this.stand > 0.98 || Math.abs(x - this.midden[0]) + Math.abs(z - this.midden[1]) > 60) return null;
    const [a, b] = this.m.poort,
      [s, l] = this.in(x, z),
      m = (a + b) / 2;
    if (s < a || s > b || Math.min(Math.abs(l - this.l0), Math.abs(l - this.l1)) > 0.3) return null;
    return Math.abs(s - m) > this.open * this.m.blad ? this : null;
  }
}
