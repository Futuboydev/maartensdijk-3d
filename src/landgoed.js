// Landhuis Eyckenstein van binnen: waar je loopt, de trap naar de galerij, en een speurtocht van een brief naar een schat. Weet niets
// van beeld, geluid of knoppen. De voordeur, de ramen en de hoogtes zijn die van bouw/eyckenstein.py; alles binnen is verzonnen.

const C = 0.9563,
  Q = 0.2924,
  lang = Math.hypot(C, Q);
/** midden van de voordeur, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = {
  x: 908.77 + C * 2.9 + Q * -7.45,
  z: -(231.33 - Q * 2.9 + C * -7.45),
  u: [Q / lang, -C / lang],
};
/** de vloer van de hal ligt gelijk met het bordes */
export const VLOER = 0.42;
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

/** van dorp naar huis: hoe ver naar binnen, en hoe ver naar rechts */
export function naarHuis(x, z) {
  const [a, b] = DEUR.u,
    dx = x - DEUR.x,
    dz = z - DEUR.z;
  return [dx * a + dz * b, -dx * b + dz * a];
}
export function naarDorp(l, r) {
  const [a, b] = DEUR.u;
  return [DEUR.x + l * a - r * b, DEUR.z + l * b + r * a];
}

/** de hal: diepte, halve breedte, hoogte, de verdieping, en het gat waar je van de galerij door naar beneden kijkt */
export const HAL = { diep: 12.4, half: 3.4, hoog: 6.9, op: 3.6, vide: [1.6, 10.8, 1.9] };
export const TRAP = { van: 5, tot: HAL.vide[1], half: 0.95 };
/** de salon links en de bibliotheek rechts: van en tot in de breedte (gespiegeld), diepte en hoogte */
export const KAMER = { van: 3.6, tot: 10.1, diep: 7.6, hoog: 3.45 };
/** de dubbele deuren tussen de hal en de kamers: van en tot in de diepte, en hoogte */
export const DOORGANG = [3, 4.4, 2.45];
export const GEHEIM = { l: [7.8, 10.6], r: [6.2, 9.4], hoog: 2.6, deur: [7.3, 8.3] };

/** meubels waar je tegenaan loopt: van en tot in de diepte, van en tot naar rechts */
export const MEUBELS = {
  // salon
  vleugel: [4.95, 6.95, -5.8, -4.3],
  bank: [2.75, 4.85, -7.35, -6.5],
  stoel1: [1.35, 2.15, -8.95, -8.15],
  stoel2: [5.45, 6.25, -8.95, -8.15],
  tafeltje: [3.3, 4.3, -8.7, -8.15],
  haard: [2.75, 4.85, -10.1, -9.6],
  // bibliotheek
  bureau: [3.15, 4, 6.4, 8.2],
  zetel: [4.35, 4.95, 7, 7.6],
  wereldbol: [1.1, 1.75, 4.45, 5.1],
  leesstoel: [1, 1.8, 8.5, 9.3],
  kastlang: [0.3, 7.25, 9.72, 10.1],
  kastlinks: [7.22, 7.6, 3.6, GEHEIM.deur[0]],
  kastrechts: [7.22, 7.6, GEHEIM.deur[1], 10.1],
  // hal
  tafel1: [6.4, 7.9, -3.4, -3],
  tafel2: [6.4, 7.9, 3, 3.4],
  // geheime kamer
  kist: [9.7, 10.25, 7.3, 8.3],
  plank: [8.2, 9.6, 9.1, 9.4],
};
/** waar je wat doet: [diep, rechts, van hoe ver, boven] */
export const PLEK = {
  brief: [2.6, 7.3, 1.1, false],
  klok: [11.6, 0, 1.2, true],
  boek: [6.6, (GEHEIM.deur[0] + GEHEIM.deur[1]) / 2, 1, false],
  kist: [9.2, 7.8, 0.9, false],
  vleugel: [4.35, -5.05, 0.95, false],
  haard: [3.8, -9.2, 0.75, false],
};
export const OPEN = 2.6; // zo lang doet de kast erover, in seconden

const in_ = (l, r, [a, b, c, d], m = 0) => l > a - m && l < b + m && r > c - m && r < d + m,
  RAND = 0.08;
/** hoe hoog de trap hier is, of niets naast de trap */
export const trap = (l, r) =>
  l > TRAP.van && l < TRAP.tot && Math.abs(r) < TRAP.half
    ? ((l - TRAP.van) / (TRAP.tot - TRAP.van)) * HAL.op
    : undefined;

/** staat hier iets vast voor wie op hoogte h staat, in maten van het huis; open = is de boekenkast open */
export function vastIn(l, r, h, open) {
  const t = trap(l, r),
    b = RAND;
  if (t !== undefined && Math.abs(t - h) < 0.5) return false;
  const hal = l < HAL.diep - b && Math.abs(r) < HAL.half - b;
  if (h > HAL.op - 0.35) {
    const [a, c, w] = HAL.vide;
    return !(hal && l > b) || (l > a - b && l < c - b && Math.abs(r) < w + b);
  }
  if (h > 0.35 || t !== undefined) return true;
  if (Object.values(MEUBELS).some((m) => in_(l, r, m))) return true;
  if (l < b) return Math.abs(r) > 0.62;
  if (hal) return false;
  const k = Math.abs(r);
  // door de deuren naar de kamers
  if (l > DOORGANG[0] + b && l < DOORGANG[1] - b && k < KAMER.van + b * 2) return false;
  if (in_(l, k, [0, KAMER.diep, KAMER.van, KAMER.tot], -b)) return false;
  if (!open) return true;
  const [c, d] = GEHEIM.deur;
  return !(in_(l, r, [...GEHEIM.l, ...GEHEIM.r], -b) || in_(l, r, [KAMER.diep - 0.5, GEHEIM.l[0] + 0.2, c + b, d - b]));
}

export class Landgoed {
  constructor() {
    this.schat = false; // al eens gevonden: dan zijn de munten al van jou
    this.vast = (x, z) => vastIn(...naarHuis(x, z), this.h, this.open > 0.7);
    this.begin();
  }
  begin() {
    this.binnen = false;
    this.h = 0;
    this.gelezen = this.gaat = this.sleutel = this.kast = this.kist = false;
    this.open = 0; // hoe ver de boekenkast open staat, 0 tot 1
    this.deksel = 0;
    this.pook = 9; // seconden sinds je het vuur oppookte
    this.klok = 0; // hoelang de klok loopt
  }
  /** hoe ver je bent: 0 = nog niets, 1 = brief gelezen, 2 = sleutel, 3 = kast open, 4 = schat */
  get stap() {
    return this.kist ? 4 : this.kast ? 3 : this.sleutel ? 2 : this.gelezen ? 1 : 0;
  }
  /** wat de knop doet, of niets */
  kan(x, z) {
    if (!this.binnen) return null;
    const [l, r] = naarHuis(x, z),
      boven = this.h > HAL.op - 0.4;
    for (const [wat, [a, b, ver, op]] of Object.entries(PLEK)) {
      if (op !== boven || Math.hypot(l - a, r - b) > ver || (!op && this.h > 0.3)) continue;
      // niet door de muur heen
      if (wat === 'kist' && l < GEHEIM.l[0]) continue;
      if ((wat === 'klok' && this.sleutel) || (wat === 'boek' && this.kast) || (wat === 'kist' && this.kist)) continue;
      return wat;
    }
    return null;
  }
  /** geeft wat er gebeurt: brief, klok, dicht (zonder sleutel), boek, kist, vleugel of haard */
  doe(x, z) {
    const wat = this.kan(x, z);
    if (wat === 'brief') this.gelezen = true;
    else if (wat === 'klok') {
      this.gaat = this.sleutel = true;
      this.klok = 0;
    } else if (wat === 'boek') {
      if (!this.sleutel) return 'dicht';
      this.kast = true;
    } else if (wat === 'kist') this.kist = true;
    else if (wat === 'haard') this.pook = 0;
    return wat;
  }
  /** een beeld verder; s = { x, z, vx, vz }. Geeft wat er gebeurde: 'in', 'uit', 'slag' als de klok slaat, 'kast' als die open is */
  tik(dt, s) {
    const [l, r] = naarHuis(s.x, s.z),
      vaart = s.vx * DEUR.u[0] + s.vz * DEUR.u[1],
      uit = [];
    if (!this.binnen) return l > -0.95 && l < 0.6 && Math.abs(r) < 0.75 && vaart > 0.2 ? ['in'] : uit;
    if (l < 0.5 && Math.abs(r) < 0.8 && this.h < 0.3 && vaart < -0.2) return ['uit'];
    const t = trap(l, r);
    if (t !== undefined && Math.abs(t - this.h) < 0.8) this.h = t;
    else this.h = this.h > HAL.op / 2 ? HAL.op : 0;
    this.pook += dt;
    if (this.gaat) {
      const was = this.klok;
      this.klok += dt;
      // drie slagen, vlak nadat je hem hebt opgewonden
      for (const k of [1.2, 2.6, 4]) if (was < k && this.klok >= k) uit.push('slag');
    }
    if (this.kast && this.open < 1) {
      this.open = Math.min(1, this.open + dt / OPEN);
      if (this.open === 1) uit.push('kast');
    }
    if (this.kist) this.deksel = Math.min(1, this.deksel + dt / 1.4);
    return uit;
  }
  /** achter de vleugel, als je speelt */
  opStoel() {
    const [x, z] = naarDorp(4.3, -5.05);
    return { x, z, y: VLOER + 1.32, kijk: KIJK, hoogte: -0.3 };
  }
  /** plek en kijkrichting vlak achter of voor de deur */
  bijDeur(binnen) {
    const [x, z] = naarDorp(binnen ? 1.2 : -1.8, 0);
    return { x, z, kijk: binnen ? KIJK : KIJK + Math.PI };
  }
  dichtbij(x, z) {
    const [l, r] = naarHuis(x, z);
    return !this.binnen && l < 0.6 && Math.hypot(l, r) < 14;
  }
}
