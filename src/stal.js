// De melkstal: waar je loopt, welke koe waar staat, en wat er met haar gebeurt: schoonmaken, melken en weer weg. Weet niets van
// beeld, geluid of knoppen. De buitenmaten komen van het gebouw in het dorp; de inrichting is verzonnen.

const n = Math.hypot(0.43375, 0.90103);
/** midden van de grote deuren in de kopgevel, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -16.24, z: -109.345, u: [-0.43375 / n, 0.90103 / n] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

/** van dorp naar stal: hoe ver naar binnen, en hoe ver naar rechts */
export function naarStal(x, z) {
  const [a, b] = DEUR.u,
    dx = x - DEUR.x,
    dz = z - DEUR.z;
  return [dx * a + dz * b, -dx * b + dz * a];
}
export function naarDorp(l, r) {
  const [a, b] = DEUR.u;
  return [DEUR.x + l * a - r * b, DEUR.z + l * b + r * a];
}

/** de nok zit links van het midden en de goten zijn niet even hoog, net als buiten */
export const MAAT = { diep: 25, half: 7.05, links: 3.7, rechts: 2.75, nok: 6, nokr: -1.35, deur: 1.95, deurhoog: 3.3 };
/** de put waar je in loopt; de koeien staan aan beide kanten hoger */
export const PUT = { van: 3.9, tot: 14.4, half: 1.25, hoog: 0.85 };
/** acht plekken: vier per kant, geteld vanaf de deur. l is waar het uier hangt */
export const PLEKKEN = 4,
  EERSTE = 6.2,
  STAP = 2,
  UIER = 1.8;
export const plekL = (i) => EERSTE + i * STAP;
/** zo schuin staan ze, met de kop naar buiten en naar de uitgang */
const SCHUIN = 0.87;
export const SPUL = {
  tank: [0.35, 2.45, -6.5, -3.1],
  kast: [3.5, 3.9, -2.45, -1.6],
  wasbak: [0.1, 0.75, 3.1, 5],
  bussen: [2.7, 3.6, 4.6, 6.8],
};
/** waar je wat doet, en van hoe ver */
export const TAP = [2.75, -3.1, 2.2],
  KAST = [3.4, -2, 1.5];

const BREED = 0.27;
/** staat hier iets vast, in maten van de stal */
export function vastIn(l, r) {
  const b = BREED;
  if (l < b && Math.abs(r) > MAAT.deur - b) return true;
  if (Math.abs(r) > MAAT.half - b || l > PUT.tot - b) return true;
  if (l > PUT.van - b && Math.abs(r) > PUT.half - b) return true;
  return Object.values(SPUL).some(([a, c, d, e]) => l > a - b && l < c + b && r > d - b && r < e + b);
}

/** binnen zoveel seconden krijg je drie sterren, of twee */
export const VLUG = [170, 250];
const LOOP = 1.55, // zo hard loopt een koe, in meter per seconde
  DRAAI = 2.6,
  PAD = 2.75, // de looproute op de verhoging
  RONDE = 2, // groepen per kant
  STROOM = 1.35; // liter per seconde
export const KOEIEN = RONDE * 2 * PLEKKEN;
const rond = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** waar en hoe een koe op haar plek staat */
export function stand(kant, i) {
  const h = kant > 0 ? Math.PI - SCHUIN : SCHUIN - Math.PI;
  return { l: plekL(i) + 0.51 * Math.cos(h), r: kant * UIER + 0.51 * Math.sin(h), h };
}

export class Stal {
  constructor() {
    this.binnen = false;
    this.vast = (x, z) => vastIn(...naarStal(x, z));
    this.best = 0; // snelste ronde, 0 = nog geen
    this.zaad = 11;
    this.begin();
  }
  kans() {
    this.zaad = (this.zaad * 16807) % 2147483647;
    return this.zaad / 2147483647;
  }
  /** iedereen weer op haar plek: de eerste groep staat klaar, de tweede wacht erachter */
  begin() {
    this.fase = 'rust'; // rust, bezig, klaar
    this.tijd = 0;
    this.liter = 0;
    this.slok = 0;
    this.koeien = [];
    for (let g = 0; g < RONDE; g++)
      for (const kant of [-1, 1])
        for (let i = 0; i < PLEKKEN; i++) {
          const s = g ? { l: 16.4 + i * 2.15, r: kant * PAD, h: Math.PI } : stand(kant, i);
          this.koeien.push({
            ...s,
            kant,
            i,
            groep: g,
            staat: g ? 'wacht' : 'vies',
            melk: 0,
            geeft: 11 + Math.round(this.kans() * 50) / 10,
            // een op de vijf trapt het melkstel er een keer af
            trap: 0,
            weg: [],
            wacht: 0,
            loopt: 0,
          });
        }
    // in elke groep van acht trappen er twee, elke ronde een ander
    for (let g = 0; g < RONDE; g++) {
      const G = this.koeien.filter((k) => k.groep === g),
        a = Math.floor(this.kans() * 8),
        b = (a + 1 + Math.floor(this.kans() * 7)) % 8;
      G[a].trap = G[b].trap = 0.35 + this.kans() * 0.3;
    }
  }
  /** de koe die nu op een plek staat, of onderweg is naar die plek */
  op(kant, i) {
    return this.koeien.find((k) => k.kant === kant && k.i === i && !['wacht', 'gaat', 'weg'].includes(k.staat));
  }
  get klaar() {
    return this.koeien.filter((k) => ['klaar', 'gaat', 'weg'].includes(k.staat)).length;
  }
  /** de koe waar je bij kunt en naar kijkt, als er iets te doen is */
  bijKoe(l, r, kijk) {
    if (l < PUT.van - 0.6) return null;
    const [a, b] = DEUR.u,
      x = -Math.sin(kijk),
      z = -Math.cos(kijk),
      vl = x * a + z * b,
      vr = -x * b + z * a;
    let best = null,
      punt = 0.25;
    for (const k of this.koeien) {
      if (k.staat !== 'vies' && k.staat !== 'schoon') continue;
      const dl = plekL(k.i) - l,
        dr = k.kant * UIER - r,
        ver = Math.hypot(dl, dr),
        recht = (dl * vl + dr * vr) / ver;
      if (ver < 2.9 && recht > punt) [best, punt] = [k, recht];
    }
    return best;
  }
  /** wat er nu moet gebeuren, voor het kaartje van de missie: [wat, koe die het dichtst bij staat] */
  taak(l) {
    if (this.fase === 'klaar') return ['klaar', null];
    const [k] = this.koeien
      .filter((k) => k.staat === 'vies' || k.staat === 'schoon')
      .sort((a, b) => Math.abs(plekL(a.i) - l) - Math.abs(plekL(b.i) - l));
    return k ? [k.staat === 'vies' ? 'was' : 'melk', k] : ['wacht', null];
  }
  /** wat de knop doet: was, melk, tap, opnieuw of niets */
  kan(s) {
    if (!this.binnen) return null;
    const [l, r] = naarStal(s.x, s.z),
      k = this.bijKoe(l, r, s.kijk);
    if (k) return k.staat === 'vies' ? 'was' : 'melk';
    // sta je bij allebei, dan telt wat het dichtste bij is
    const tap = Math.hypot(l - TAP[0], r - TAP[1]),
      kast = Math.hypot(l - KAST[0], r - KAST[1]);
    if (this.liter >= 1 && !this.slok && tap < TAP[2] && (tap < kast || r < -2.8)) return 'tap';
    return this.fase === 'klaar' && kast < KAST[2] ? 'opnieuw' : null;
  }
  doe(s) {
    const wat = this.kan(s);
    if (wat === 'was' || wat === 'melk') {
      if (this.fase === 'rust') this.fase = 'bezig';
      this.bijKoe(...naarStal(s.x, s.z), s.kijk).staat = wat === 'was' ? 'schoon' : 'melkt';
    } else if (wat === 'tap') this.slok = 4;
    else if (wat === 'opnieuw') this.begin();
    return wat;
  }
  /** loop langs de punten die nog komen; geeft true als ze er is en goed staat */
  stap(k, dt, eind) {
    if ((k.wacht -= dt) > 0) return false;
    let doel = eind;
    if (k.weg.length) {
      const [l, r] = k.weg[0],
        dl = l - k.l,
        dr = r - k.r,
        ver = Math.hypot(dl, dr),
        s = Math.min(ver, LOOP * dt);
      doel = Math.atan2(dr, dl);
      if (ver > 1e-6) {
        k.l += (dl / ver) * s;
        k.r += (dr / ver) * s;
      }
      k.loopt = Math.min(1, k.loopt + dt * 4);
      if (ver - s < 0.02) k.weg.shift();
    } else k.loopt = Math.max(0, k.loopt - dt * 3);
    const om = rond(doel - k.h);
    k.h = rond(k.h + Math.max(-DRAAI * dt, Math.min(DRAAI * dt, om)));
    return !k.weg.length && Math.abs(om) < 0.02;
  }
  /**
   * Een beeld verder. s = { x, z, vx, vz }. Geeft een lijst met wat er gebeurde: 'in', 'uit', 'hek' als een kant vertrekt, ['trap', koe],
   * ['leeg', koe] als ze klaar is met melken, en ['klaar', tijd, liter, record].
   */
  tik(dt, s) {
    const [l, r] = naarStal(s.x, s.z),
      vaart = s.vx * DEUR.u[0] + s.vz * DEUR.u[1],
      uit = [];
    if (!this.binnen) return l > -1 && l < 0.6 && Math.abs(r) < 1.7 && vaart > 0.2 ? ['in'] : uit;
    if (l < 0.55 && vaart < -0.2) return ['uit'];
    if (this.fase === 'bezig') this.tijd += dt;
    this.slok = Math.max(0, this.slok - dt);
    for (const k of this.koeien) {
      if (k.staat === 'melkt') {
        const bij = Math.min(STROOM * dt, k.geeft - k.melk);
        k.melk += bij;
        this.liter += bij;
        if (k.trap && k.melk > k.trap * k.geeft) {
          k.trap = 0;
          k.staat = 'schoon';
          uit.push(['trap', k]);
        } else if (k.melk >= k.geeft - 1e-6) {
          k.staat = 'klaar';
          uit.push(['leeg', k]);
        }
      } else if (k.staat === 'komt') {
        const s = stand(k.kant, k.i);
        if (this.stap(k, dt, s.h)) {
          Object.assign(k, s, { staat: 'vies', loopt: 0 });
        }
      } else if (k.staat === 'gaat' && this.stap(k, dt, k.h)) k.staat = 'weg';
    }
    for (const kant of [-1, 1]) this.wissel(kant, uit);
    if (this.fase === 'bezig' && this.koeien.every((k) => k.staat === 'weg')) {
      const tijd = Math.round(this.tijd * 10) / 10,
        record = !this.best || tijd < this.best;
      if (record) this.best = tijd;
      this.fase = 'klaar';
      uit.push(['klaar', tijd, Math.round(this.liter), record]);
    }
    return uit;
  }
  /** is een hele kant klaar, dan lopen die vier weg en komen de volgende vier */
  wissel(kant, uit) {
    const K = this.koeien.filter((k) => k.kant === kant),
      vol = K.filter((k) => k.staat === 'klaar');
    if (vol.length < PLEKKEN) return;
    uit.push('hek');
    for (const k of vol) {
      k.staat = 'gaat';
      k.wacht = 0.5 + k.i * 1.1;
      k.weg = [...(k.i ? [[plekL(k.i) - 1.2, kant * PAD]] : []), [5.3, kant * PAD], [4.6, kant * 4], [4.6, kant * 9.2]];
    }
    for (const k of K.filter((k) => k.staat === 'wacht')) {
      const s = stand(kant, k.i);
      k.staat = 'komt';
      k.wacht = 2.2 + k.i * 0.75;
      k.weg = [
        [plekL(k.i) + 0.9, kant * PAD],
        [s.l, s.r],
      ];
    }
  }
  /** plek en kijkrichting vlak achter of voor de deur */
  bijDeur(binnen) {
    const [x, z] = naarDorp(binnen ? 1.4 : -2.2, 0);
    return { x, z, kijk: binnen ? KIJK : KIJK + Math.PI };
  }
  dichtbij(x, z) {
    const [l, r] = naarStal(x, z);
    return !this.binnen && l < 0.6 && Math.hypot(l, r) < 10;
  }
}
