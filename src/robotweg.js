// De weg voor een robot: de kortste weg over de straten, rechts houden, om geparkeerde auto's heen en op tijd remmen voor een
// bocht. Het laatste stuk naar een deur zoekt hij te voet zelf. Weet niets van beeld.
import { Lijn } from './weg.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  STAP = 2, // meters tussen twee punten van een route
  FIJN = 0.2, // meters tussen twee plekken naast elkaar
  BREED = 7, // zo ver kijkt hij opzij
  LANGS = [-0.8, -0.4, 0, 0.4, 0.8],
  ZICHTZIJDEN = [-1, 0, 1],
  VOETRUIMTE = [
    [0, 0],
    [0.3, 0],
    [-0.3, 0],
    [0, 0.3],
    [0, -0.3],
  ],
  CEL = 0.5; // vakje voor het laatste stuk te voet

/**
 * Hoe een robot ergens heen gaat. half = halve breedte met speling, naast(h) = meters rechts van het midden op een weg die h
 * meter half breed is, hard = kruissnelheid (m/s), greep en rem in m/s2, trek = hoe vlot hij optrekt, lang en breed = maat
 */
export const GANG = {
  loop: { half: 0.4, naast: (h) => h + 1.1, hard: 1.75, greep: 4, rem: 3, trek: 2, lang: 0.4, breed: 0.6 },
  fiets: {
    half: 0.45,
    naast: (h) => Math.max(0.5, h - 0.75),
    hard: 5.8,
    greep: 2.6,
    rem: 2.5,
    trek: 1,
    lang: 1.8,
    breed: 0.7,
  },
  motorfiets: {
    half: 0.55,
    naast: (h) => klem(h - 1.4, 0.6, 1.6),
    hard: 14,
    greep: 3.4,
    rem: 4,
    trek: 2.2,
    lang: 2.2,
    breed: 0.9,
  },
  auto: {
    half: 1.05,
    naast: (h) => klem(h - 1.3, 0.3, 1.5),
    hard: 13.5,
    greep: 3.4,
    rem: 3.5,
    trek: 2,
    lang: 4.5,
    breed: 1.95,
  },
  vrachtwagen: {
    half: 1.3,
    naast: (h) => klem(h - 1.5, 0.2, 1.5),
    hard: 11,
    greep: 2.4,
    rem: 2.6,
    trek: 1.2,
    lang: 7,
    breed: 2.4,
  },
  trekker: {
    half: 1.25,
    naast: (h) => klem(h - 1.4, 0.2, 1.5),
    hard: 7.5,
    greep: 2.4,
    rem: 2.6,
    trek: 1,
    lang: 4.3,
    breed: 2.2,
  },
};

/** alle straten waar een robot over kan, als net met knopen */
export class Robotwegen {
  /** wegen uit weg.js, vast(x, z) = staat er iets */
  constructor(wegen, vast) {
    this.vast = vast;
    // de wegen in het dorp en die erbuiten hebben elk hun eigen nummers: waar ze elkaar raken is het dezelfde knoop
    const knoop = ([x, z]) => Math.round(x * 5) + ',' + Math.round(z * 5);
    this.W = wegen
      .filter((w) => (w.s === 0 || w.s === 3) && w.richting !== 2)
      .map((w) => {
        const L = [0];
        for (let i = 1; i < w.P.length; i++)
          L.push(L[i - 1] + Math.hypot(w.P[i][0] - w.P[i - 1][0], w.P[i][1] - w.P[i - 1][1]));
        return { ...w, a: knoop(w.P[0]), e: knoop(w.P.at(-1)), L, lang: L.at(-1) };
      })
      .filter((w) => w.lang > 0.5);
    this.K = new Map();
    for (const w of this.W)
      for (const [k, naar] of [
        [w.a, w.e],
        [w.e, w.a],
      ]) {
        this.K.has(k) || this.K.set(k, []);
        this.K.get(k).push([naar, w, k === w.e]);
      }
    // alleen het net dat aan elkaar vastzit: een los weggetje kom je niet meer af
    let groot = new Set();
    const gehad = new Set();
    for (const k of this.K.keys()) {
      if (gehad.has(k)) continue;
      const deel = new Set([k]),
        rij = [k];
      while (rij.length)
        for (const [n] of this.K.get(rij.pop()))
          if (!deel.has(n)) {
            deel.add(n);
            rij.push(n);
          }
      for (const n of deel) gehad.add(n);
      if (deel.size > groot.size) groot = deel;
    }
    this.W = this.W.filter((w) => groot.has(w.a));
  }
  /** de dichtstbijzijnde plek op een straat: { w, s, d, x, z } */
  bij(x, z) {
    let b = { d: 1e9 };
    for (const w of this.W)
      for (let i = 1; i < w.P.length; i++) {
        const [ax, az] = w.P[i - 1],
          [bx, bz] = w.P[i],
          ux = bx - ax,
          uz = bz - az,
          l2 = ux * ux + uz * uz || 1,
          t = klem(((x - ax) * ux + (z - az) * uz) / l2, 0, 1),
          px = ax + ux * t,
          pz = az + uz * t,
          d = Math.hypot(x - px, z - pz);
        if (d < b.d) b = { w, s: w.L[i - 1] + Math.sqrt(l2) * t, d, x: px, z: pz };
      }
    return b;
  }
  /** een stuk van een straat, van s tot e meter; andersom kan ook */
  stuk(w, s, e) {
    const op = (m) => {
        let laag = 1,
          hoog = w.L.length - 1;
        while (laag < hoog) {
          const midden = laag + Math.floor((hoog - laag) / 2);
          if (w.L[midden] < m) laag = midden + 1;
          else hoog = midden;
        }
        const i = laag;
        const t = klem((m - w.L[i - 1]) / (w.L[i] - w.L[i - 1] || 1), 0, 1);
        const a = w.P[i - 1],
          b = w.P[i];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      },
      van = Math.min(s, e),
      tot = Math.max(s, e),
      P = [op(van), ...w.P.filter((_, i) => w.L[i] > van + 0.1 && w.L[i] < tot - 0.1), op(tot)].map(([x, z]) => [
        x,
        z,
        0,
        w.h,
      ]);
    return s > e ? P.reverse() : P;
  }
  /** de kortste weg van a naar b, allebei uit bij(), als punten [x, z, 0, halve breedte]; null als het niet kan */
  zoek(a, b) {
    if (a.w === b.w) return this.stuk(a.w, a.s, b.s);
    const D = new Map(),
      open = [],
      zet = (k, d, via) => {
        if (D.has(k) && D.get(k).d <= d) return;
        D.set(k, { d, via });
        open.push(k);
      },
      naar = (k) => (k === b.w.a ? b.s : k === b.w.e ? b.w.lang - b.s : Infinity);
    zet(a.w.a, a.s, null);
    zet(a.w.e, a.w.lang - a.s, null);
    let eind = null,
      beste = Infinity;
    while (open.length) {
      let i = 0,
        kleinste = D.get(open[0]).d;
      for (let j = 1; j < open.length; j++) {
        const afstand = D.get(open[j]).d;
        if (afstand < kleinste) {
          i = j;
          kleinste = afstand;
        }
      }
      const k = open[i],
        d = kleinste;
      open.splice(i, 1);
      if (d >= beste) break;
      if (d + naar(k) < beste) {
        beste = d + naar(k);
        eind = k;
      }
      for (const [n, w, om] of this.K.get(k)) zet(n, d + w.lang, { van: k, w, om });
    }
    if (eind === null) return null;
    const delen = [this.stuk(b.w, eind === b.w.a ? 0 : b.w.lang, b.s)];
    let k = eind;
    for (let q = D.get(k); q.via; q = D.get(k)) {
      const { van, w, om } = q.via;
      delen.push(this.stuk(w, om ? w.lang : 0, om ? 0 : w.lang));
      k = van;
    }
    delen.push(this.stuk(a.w, a.s, k === a.w.a ? 0 : a.w.lang));
    delen.reverse();
    return delen.flat().filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 0.3);
  }
  /** een route van de ene plek naar de andere; met = een GANG. null als het niet kan of als je er al bent */
  route(van, tot, met) {
    const P = this.zoek(this.bij(van.x, van.z), this.bij(tot.x, tot.z));
    if (!P || P.length < 2) return null;
    const lang = P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
    return lang < 6 ? null : new Route(P, met, this.vast);
  }
}

/** een lijn over de weg met per twee meter waar hij rijdt (o, meters rechts van het midden) en hoe hard het daar kan (v) */
export class Route {
  constructor(P, met, vast) {
    Object.assign(this, { met, vast });
    this.lijn = new Lijn(P, STAP, met.half > 0.5 ? 9 : 5);
    this.lang = this.lijn.lang;
    this.n = this.lijn.Q.length;
    this.d = this.lijn.d;
    this.vol = new Uint8Array(2 * Math.round(BREED / FIJN) + 1);
    this.rand = []; // per punt de vrije ruimte rond de plek waar hij wil rijden
    this.klaar = false;
  }
  /** rekent een stukje verder; klaar = de hele route staat vast */
  reken(meest = 60) {
    while (!this.klaar && meest-- > 0) {
      if (this.rand.length < this.n) this.rand.push(this.ruimte(this.rand.length));
      else this.maak();
    }
    return this.klaar;
  }
  ruimte(i) {
    const { met, vast } = this,
      u = this.lijn.op(i * this.d, 0, {}),
      doel = met.naast(u.b),
      // wie rijdt blijft op de weg, wie loopt mag er ook naast
      van = met.half < 0.42 ? -u.b - 2.2 : -u.b + met.half * 0.8,
      tot = met.half < 0.42 ? u.b + 2.8 : u.b - met.half * 0.8,
      n = Math.round(BREED / FIJN),
      vol = this.vol;
    vol.fill(0);
    for (let k = -n; k <= n; k++) {
      const o = k * FIJN;
      if (o < van - met.half || o > tot + met.half) continue;
      for (const l of LANGS)
        if (vast(u.x - u.dz * o + u.dx * l, u.z + u.dx * o + u.dz * l)) {
          vol[k + n] = 1;
          break;
        }
    }
    const half = Math.ceil(met.half / FIJN),
      vrij = (o) => {
        const m = Math.round(o / FIJN) + n;
        for (let k = m - half; k <= m + half; k++) if (vol[k]) return false;
        return true;
      };
    // de vrije plek die het dichtst ligt bij waar hij wil rijden
    let o = null;
    for (let e = 0; e < 2 * BREED && o === null; e += FIJN)
      for (const q of [doel - e, doel + e]) if (o === null && q >= van - 0.01 && q <= tot + 0.01 && vrij(q)) o = q;
    if (o === null) return { doel, links: doel, rechts: doel, dicht: true, b: u.b };
    let links = o,
      rechts = o;
    while (links - FIJN >= van && vrij(links - FIJN)) links -= FIJN;
    while (rechts + FIJN <= tot && vrij(rechts + FIJN)) rechts += FIJN;
    return { doel: klem(doel, links, rechts), links, rechts, dicht: false, b: u.b };
  }
  maak() {
    const { rand, n, met, d } = this,
      ver = met.half > 0.5 ? 7 : 2,
      bij = (i) => rand[klem(i, 0, n - 1)],
      // om een geparkeerde auto heen begint hij op tijd met uitwijken
      krap = rand.map((q, i) => {
        let l = q.links,
          r = q.rechts;
        for (let j = 1; j <= ver; j++)
          for (const p of [bij(i - j), bij(i + j)]) {
            if (p.dicht) continue;
            const ruim = Math.max(0, j - 2) * 0.12;
            if (Math.max(l, p.links - ruim) <= Math.min(r, p.rechts + ruim)) {
              l = Math.max(l, p.links - ruim);
              r = Math.min(r, p.rechts + ruim);
            }
          }
        return [l, r];
      });
    let O = rand.map((q, i) => klem(q.doel, ...krap[i]));
    let volgende = new Array(n);
    for (let keer = 0; keer < 40; keer++) {
      for (let i = 0; i < n; i++) {
        const buren = (O[Math.max(0, i - 1)] + O[Math.min(n - 1, i + 1)]) / 2;
        volgende[i] = klem(O[i] * 0.25 + buren * 0.68 + rand[i].doel * 0.07, krap[i][0], krap[i][1]);
      }
      const vorige = O;
      O = volgende;
      volgende = vorige;
    }
    const punten = O.map((o, i) => this.lijn.op(i * d, o, {}));
    const plek = (i) => punten[klem(i, 0, n - 1)],
      V = O.map((_, i) => {
        const a = plek(i - 2),
          b = plek(i),
          c = plek(i + 2),
          kruis = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x),
          t = Math.hypot(b.x - a.x, b.z - a.z) * Math.hypot(c.x - b.x, c.z - b.z) * Math.hypot(c.x - a.x, c.z - a.z),
          krom = Math.abs((2 * kruis) / (t || 1));
        return Math.min(met.hard, Math.max(1.2, Math.sqrt(met.greep / Math.max(krom, 1e-4))));
      });
    V[n - 1] = 0.6;
    for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * met.rem * 0.6 * d));
    Object.assign(this, { O, V, klaar: true });
  }
  /** plek op s meter, met erbij = zoveel meter extra naar rechts; ook de snelheid daar */
  op(s, erbij = 0, uit = {}) {
    const f = klem(s / this.d, 0, this.n - 1.001),
      i = Math.floor(f),
      t = f - i,
      o = this.O[i] + (this.O[i + 1] - this.O[i]) * t,
      schuin = (this.O[i + 1] - this.O[i]) / this.d;
    this.lijn.op(s, o + erbij, uit);
    uit.o = o + erbij;
    uit.v = this.V[i] + (this.V[i + 1] - this.V[i]) * t;
    // de neus wijst waar hij heen gaat, ook als hij opzij schuift
    uit.kijk = Math.atan2(-(uit.dx - uit.dz * schuin), -(uit.dz + uit.dx * schuin));
    return uit;
  }
  /** waar hoort dit punt langs de route, van s min terug tot s plus vooruit: [meters, meters naar rechts van het midden, ernaast] */
  bij(x, z, s = 0, terug = 12, vooruit = 60) {
    const { Q } = this.lijn;
    let beste = null;
    for (
      let i = Math.max(0, Math.floor((s - terug) / this.d));
      i < Math.min(Q.length - 1, Math.ceil((s + vooruit) / this.d));
      i++
    ) {
      const [ax, az] = Q[i],
        [bx, bz] = Q[i + 1],
        ux = bx - ax,
        uz = bz - az,
        l = Math.hypot(ux, uz) || 1,
        t = klem(((x - ax) * ux + (z - az) * uz) / (l * l), 0, 1),
        e = Math.hypot(x - ax - ux * t, z - az - uz * t);
      if (!beste || e < beste[2]) beste = [(i + t) * this.d, ((z - az) * ux - (x - ax) * uz) / l, e];
    }
    return beste;
  }
}

/**
 * Te voet van a naar b, om muren en heggen heen: de punten onderweg, of null als het niet kan. Voor korte stukken, zoals van
 * de stoep naar een deur; ver is het zoekgebied om de twee punten heen.
 */
export function pad(vast, a, b, ver = 14) {
  const x0 = Math.min(a.x, b.x) - ver,
    z0 = Math.min(a.z, b.z) - ver,
    w = Math.ceil((Math.max(a.x, b.x) + ver - x0) / CEL),
    h = Math.ceil((Math.max(a.z, b.z) + ver - z0) / CEL);
  if (w * h > 60000) return null;
  const kan = new Int8Array(w * h), // 0 = nog niet gekeken, 1 = vrij, -1 = dicht
    midden = (i) => ({ x: x0 + ((i % w) + 0.5) * CEL, z: z0 + (Math.floor(i / w) + 0.5) * CEL }),
    vrij = (i) => {
      if (!kan[i]) {
        const { x, z } = midden(i);
        kan[i] = VOETRUIMTE.some(([p, q]) => vast(x + p, z + q)) ? -1 : 1;
      }
      return kan[i] > 0;
    },
    cel = ({ x, z }) => {
      const i0 = klem(Math.floor((x - x0) / CEL), 0, w - 1),
        j0 = klem(Math.floor((z - z0) / CEL), 0, h - 1);
      // staat hij net tegen een muur aan, dan het dichtstbijzijnde vrije vakje
      for (let r = 0; r < 7; r++)
        for (let j = -r; j <= r; j++)
          for (let i = -r; i <= r; i++) {
            if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
            const p = i0 + i,
              q = j0 + j;
            if (p >= 0 && q >= 0 && p < w && q < h && vrij(q * w + p)) return q * w + p;
          }
      return -1;
    },
    van = cel(a),
    tot = cel(b);
  if (van < 0 || tot < 0) return null;
  const G = new Float32Array(w * h).fill(Infinity),
    uit = new Int32Array(w * h).fill(-1),
    af = new Uint8Array(w * h),
    schat = (i) => {
      const p = Math.abs((i % w) - (tot % w)),
        q = Math.abs(Math.floor(i / w) - Math.floor(tot / w));
      return Math.max(p, q) + 0.41 * Math.min(p, q);
    },
    // een hoop met de beste vooraan
    H = [],
    erin = (i, f) => {
      let k = H.push([f, i]) - 1;
      while (k && H[(k - 1) >> 1][0] > H[k][0]) {
        [H[k], H[(k - 1) >> 1]] = [H[(k - 1) >> 1], H[k]];
        k = (k - 1) >> 1;
      }
    },
    eruit = () => {
      const top = H[0],
        l = H.pop();
      if (H.length) {
        H[0] = l;
        for (let k = 0; ;) {
          let m = k;
          const links = 2 * k + 1,
            rechts = links + 1;
          if (links < H.length && H[links][0] < H[m][0]) m = links;
          if (rechts < H.length && H[rechts][0] < H[m][0]) m = rechts;
          if (m === k) break;
          [H[k], H[m]] = [H[m], H[k]];
          k = m;
        }
      }
      return top[1];
    };
  G[van] = 0;
  erin(van, schat(van));
  while (H.length) {
    const i = eruit();
    if (i === tot) break;
    if (af[i]) continue;
    af[i] = 1;
    const x = i % w,
      y = (i - x) / w;
    for (let q = -1; q <= 1; q++)
      for (let p = -1; p <= 1; p++) {
        if ((!p && !q) || x + p < 0 || y + q < 0 || x + p >= w || y + q >= h) continue;
        const n = i + q * w + p;
        if (af[n] || !vrij(n)) continue;
        // niet schuin langs een hoek
        if (p && q && (!vrij(i + p) || !vrij(i + q * w))) continue;
        const g = G[i] + (p && q ? 1.414 : 1);
        if (g >= G[n]) continue;
        G[n] = g;
        uit[n] = i;
        erin(n, g + schat(n));
      }
  }
  if (uit[tot] < 0 && tot !== van) return null;
  const R = [];
  for (let i = tot; i >= 0; i = uit[i]) R.push(midden(i));
  R.reverse();
  // bochten afsnijden waar je rechtdoor kunt
  const zicht = (p, q) => {
      const l = Math.hypot(q.x - p.x, q.z - p.z),
        nx = (-(q.z - p.z) / (l || 1)) * 0.3,
        nz = ((q.x - p.x) / (l || 1)) * 0.3;
      for (let s = 0; s <= l; s += 0.3)
        for (const k of ZICHTZIJDEN)
          if (vast(p.x + ((q.x - p.x) * s) / (l || 1) + nx * k, p.z + ((q.z - p.z) * s) / (l || 1) + nz * k))
            return false;
      return true;
    },
    S = [R[0]];
  for (let i = 0; i < R.length - 1;) {
    let j = R.length - 1;
    while (j > i + 1 && !zicht(R[i], R[j])) j--;
    S.push(R[j]);
    i = j;
  }
  return S;
}
