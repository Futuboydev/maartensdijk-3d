// Het oude raadhuis van binnen: waar je loopt, en een bruiloft die jij leidt: de ambtsketen, de bel, het ja-woord, de ringen, de hamer
// en de akte. Weet niets van beeld, geluid of knoppen. De buitenmaten komen van het gebouw; de zaal en de mensen zijn verzonnen.

const n = Math.hypot(0.91746, 0.39785);
/** midden van de voordeur aan de Tolakkerweg, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -1331.6, z: -75.78, u: [0.91746 / n, 0.39785 / n] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

/** van dorp naar zaal: hoe ver naar binnen, en hoe ver naar rechts */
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

export const ZAAL = { diep: 13, half: 4.2, hoog: 5.35, deur: 0.62, deurhoog: 2.35 };
/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  tafel: [9.9, 10.75, -1.55, 1.55],
  haard: [5.9, 8.1, -4.2, -3.72],
  kast: [12.45, 13, 2.1, 3.7],
  zetel: [12.15, 12.85, -0.4, 0.4],
};
/** stoelen: vier rijen, met een pad in het midden */
export const RIJEN = [3.1, 4.25, 5.4, 6.55],
  PLEK = [1.12, 1.76, 2.4],
  STOELEN = RIJEN.flatMap((l, i) => [-1, 1].flatMap((k) => PLEK.map((r, j) => ({ l, r: k * r, i, j, k }))));
const BLOK = [2.8, 6.82, 0.82, 2.7];
/** op welke stoelen iemand zit */
export const GASTEN = STOELEN.map((_, i) => i).filter((i) => ![1, 5, 8, 9, 14, 23, 11, 18].includes(i));

/** waar je wat doet, en van hoe ver */
export const KETEN = [12.5, 2.9, 1.5],
  KOORD = [12.86, -2.5, 1.5],
  TAFEL = [11.25, 0, 1.25];
/** hier kan een verloren ring naartoe rollen */
export const RINGPLEK = [
  [8.5, 2.9],
  [2.1, -2.6],
  [8.7, -3.4],
  [7.5, 0.35],
  [1.7, 3.3],
];

const BREED = 0.25;
/** staat hier iets vast, in maten van de zaal */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > ZAAL.deur - 0.12) return true;
  if (Math.abs(r) > ZAAL.half - b || l > ZAAL.diep - b) return true;
  const [c, d, e, f] = BLOK;
  if (l > c - b && l < d + b && Math.abs(r) > e - b + 0.05 && Math.abs(r) < f + b) return true;
  return Object.values(MEUBELS).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}

const LOOP = 1.15, // meter per seconde
  STA = 9.48, // zo ver staat het bruidspaar, vlak voor de tafel
  NAAST = 0.42;
/** hoe lang iets duurt, in seconden */
export const DUUR = { ja: 2.6, ringen: 4.2, valt: 2.8, hamer: 3.4, akte: 3.2 };
const rond = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Raadhuis {
  constructor() {
    this.binnen = false;
    this.vast = (x, z) => vastIn(...naarZaal(x, z));
    this.keer = 0; // hoeveel paren je getrouwd hebt
    this.begin();
  }
  begin() {
    this.keten = false;
    this.fase = 'leeg'; // leeg, komt, ja, ja2, ringen, hamer, akte, weg
    this.bezig = null; // wat er nu gebeurt: ja, ja2, ringen, valt, hamer, akte
    this.t = 0;
    this.sla = 9; // seconden sinds de laatste klap met de hamer
    this.ring = null;
    this.zoek = false;
    this.gevallen = false;
    this.paar = [-1, 1].map((k) => ({ k, l: -1.6, r: k * NAAST, h: 0, loopt: 0, stap: 0, er: false }));
  }
  /** welk paar er aan de beurt is; elk paar ziet er anders uit */
  get nummer() {
    return this.keer - (this.fase === 'weg' ? 1 : 0);
  }
  /** wat de knop doet, of niets */
  kan(s) {
    if (!this.binnen) return null;
    const [l, r] = naarZaal(s.x, s.z),
      bij = ([a, b, d]) => Math.hypot(l - a, r - b) < d;
    if (this.zoek) return Math.hypot(l - this.ring.l, r - this.ring.r) < 1.1 ? 'raap' : null;
    if (this.bezig) return null;
    if (!this.keten) return bij(KETEN) ? 'keten' : null;
    if (this.fase === 'leeg' && bij(KOORD)) return 'bel';
    if (l < MEUBELS.tafel[1] || !bij(TAFEL)) return null;
    if (this.fase === 'leeg') return 'stil';
    return ['ja', 'ja2', 'ringen', 'hamer', 'akte'].includes(this.fase) ? this.fase : null;
  }
  doe(s) {
    let wat = this.kan(s);
    if (wat === 'keten') this.keten = true;
    else if (wat === 'bel') {
      this.fase = 'komt';
      this.paar.forEach((p) => Object.assign(p, { l: -1.6, r: p.k * NAAST, h: 0, er: true }));
    } else if (wat === 'raap') {
      this.zoek = false;
      this.ring = null;
    } else if (wat === 'stil') {
      if (this.sla < 0.7) return null;
      this.sla = 0;
    } else if (wat) {
      // bij elk tweede paar valt er een ring op de grond
      if (wat === 'ringen' && this.keer % 2 && !this.gevallen) {
        this.gevallen = true;
        const [l, r] = RINGPLEK[(this.keer >> 1) % RINGPLEK.length];
        this.ring = { l: STA, r: 0, h: 1.05, van: [STA, 0], naar: [l, r], rol: 0 };
        wat = 'valt';
      }
      if (wat === 'hamer') this.sla = 0;
      this.bezig = wat;
      this.t = 0;
    }
    return wat;
  }
  /** loopt naar een plek; geeft true als hij er is */
  loop(p, dt, l, r, eind) {
    const dl = l - p.l,
      dr = r - p.r,
      ver = Math.hypot(dl, dr),
      s = Math.min(ver, LOOP * dt),
      er = ver < 0.01;
    if (!er) {
      p.l += (dl / ver) * s;
      p.r += (dr / ver) * s;
      p.stap += s * 4.4;
    }
    p.loopt = Math.max(0, Math.min(1, p.loopt + dt * (er ? -4 : 4)));
    this.draai(p, dt, er ? eind : Math.atan2(dr, dl));
    return er;
  }
  draai(p, dt, h) {
    const om = rond(h - p.h);
    p.h = rond(p.h + Math.max(-2.8 * dt, Math.min(2.8 * dt, om)));
  }
  /**
   * Een beeld verder. s = { x, z, vx, vz }. Geeft een lijst met wat er gebeurde: 'in', 'uit', 'staan' als het paar voor de tafel staat,
   * 'zoek' als de ring stil ligt, 'zegja', 'getrouwd', 'weg', en wat er klaar is als ['klaar', wat].
   */
  tik(dt, s) {
    const [l, r] = naarZaal(s.x, s.z),
      vaart = s.vx * DEUR.u[0] + s.vz * DEUR.u[1],
      uit = [];
    if (!this.binnen) return l > -0.95 && l < 0.6 && Math.abs(r) < 0.75 && vaart > 0.2 ? ['in'] : uit;
    if (l < 0.5 && Math.abs(r) < 0.8 && vaart < -0.2) return ['uit'];
    const was = this.t;
    this.t += dt;
    this.sla += dt;
    const paar = this.paar;
    if (this.fase === 'komt') {
      if (paar.map((p) => this.loop(p, dt, STA, p.k * NAAST, 0)).every(Boolean) && !paar[0].loopt) {
        this.fase = 'ja';
        uit.push('staan');
      }
    } else if (this.fase === 'weg') {
      const er = paar.map((p) => this.loop(p, dt, -1.7, p.k * NAAST, Math.PI));
      if (er.every(Boolean)) {
        for (const p of paar) p.er = false;
        this.fase = 'leeg';
        this.gevallen = false;
        uit.push('weg');
      }
    } else if (this.fase !== 'leeg') {
      // naar elkaar toe bij het ja-woord en de ringen, naar de zaal als ze getrouwd zijn
      const samen = ['ja', 'ja2', 'ringen'].includes(this.bezig) || (this.bezig === 'hamer' && this.t < 1.2);
      for (const p of paar) {
        p.loopt = Math.max(0, p.loopt - dt * 4);
        const naarzaal = this.bezig === 'hamer' ? Math.PI * 0.8 : 0;
        this.draai(p, dt, samen ? -p.k * 1.25 : -p.k * naarzaal);
      }
    }
    if (this.bezig === 'valt') this.rol(this.t);
    const D = DUUR[this.bezig === 'ja2' ? 'ja' : this.bezig];
    if (!D) return uit;
    if (this.bezig.startsWith('ja') && was < 1.3 && this.t >= 1.3) uit.push('zegja');
    if (this.t < D) return uit;
    const wat = this.bezig;
    this.bezig = null;
    if (wat === 'valt') {
      this.zoek = true;
      uit.push('zoek');
      return uit;
    }
    this.fase = { ja: 'ja2', ja2: 'ringen', ringen: 'hamer', hamer: 'akte', akte: 'weg' }[wat];
    if (wat === 'akte') this.keer++;
    uit.push(['klaar', wat]);
    return uit;
  }
  /** de ring stuitert van de tafelrand en rolt weg */
  rol(t) {
    const q = this.ring,
      k = Math.max(0, Math.min(1, (t - 0.5) / (DUUR.valt - 0.6))),
      e = 1 - (1 - k) ** 2;
    q.l = q.van[0] + (q.naar[0] - q.van[0]) * e;
    q.r = q.van[1] + (q.naar[1] - q.van[1]) * e;
    q.h = t < 0.5 ? 1.05 - 4.1 * t * t : 0.012 + 0.22 * Math.abs(Math.cos(t * 7)) * Math.exp(-(t - 0.5) * 3);
    q.rol = e * 40;
  }
  plek(s) {
    return naarZaal(s.x, s.z);
  }
  /** plek en kijkrichting vlak achter of voor de deur */
  bijDeur(binnen) {
    const [x, z] = naarDorp(binnen ? 1.2 : -1.8, 0);
    return { x, z, kijk: binnen ? KIJK : KIJK + Math.PI };
  }
  dichtbij(x, z) {
    const [l, r] = naarZaal(x, z);
    return !this.binnen && l < 0.6 && Math.hypot(l, r) < 9;
  }
}
