// Station Bilthoven: een perron tussen de twee sporen, met een lang donker dak op palen, banken, lampen en borden.
// Plek, lengte en dak zijn afgelezen van de luchtfoto (Actueel_orthoHR, Beeldmateriaal Nederland, CC BY 4.0).
// In het echt kom je er door een tunnel. Hier is het land vlak, dus loop je bij de overweg een helling op.
import * as T from 'three';
import { bord, HOOG, LOOP, prent, RAND, vastMat, vloerMat } from './perron.js';
import { Vorm } from './vorm.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  WEG = [1242, 3180], // hier kruist de Soestdijkseweg Noord
  BEGIN = 22, // zo ver daarvandaan is het perron op hoogte
  EIND = [1407, 3111],
  DAK = [
    [1294, 3159],
    [1387, 3119],
  ],
  DAKHOOGTE = 3.5, // boven het perron
  STOPBORD = 2.15, // zo ver naast het spoor hangt het
  STAP = 4;

export class Eilandperron {
  /** lijnen = [naar het westen, naar het oosten]; het perron ligt voor allebei links */
  constructor(M, [a, b]) {
    Object.assign(this, { M, a, b, naam: 'Bilthoven', g: new T.Group() });
    const langs = ([x, z]) => b.bij(x, z)[0],
      naarA = (s) => {
        const u = b.op(s, 0, {});
        return a.bij(u.x, u.z)[0];
      };
    this.s0 = langs(WEG) + BEGIN;
    this.s1 = langs(EIND);
    this.dak = DAK.map(langs);
    // het westelijke spoor loopt de andere kant op
    const m = b.op((this.s0 + this.s1) / 2, 0, {}),
      deel = { kant: -1, x: m.x, z: m.z, r: (this.s1 - this.s0) / 2 };
    this.L = [
      { ...deel, b: 0, l: a, s0: naarA(this.s1), s1: naarA(this.s0), hok: naarA(this.dak[1]) + 22 },
      { ...deel, b: 1, l: b, s0: this.s0, s1: this.s1, hok: this.dak[0] + 22 },
    ];
    this.L[0].uit = naarA(this.s0 - LOOP + 1);
    this.L[1].uit = this.s0 - LOOP + 1;
    this.g.add(this.vloer(), new T.Mesh(this.spullen().klaar(), vastMat(M)));
    const mat = prent(M, bord(this.naam, 1024, 192, 130)),
      { s0, s1 } = this;
    for (const s of [s0 + 14, this.dak[0] + 10, (this.dak[0] + this.dak[1]) / 2, this.dak[1] - 10, s1 - 8])
      for (const kant of [-1, 1]) {
        const u = this.plek(s, kant * 0.06),
          p = new T.Mesh(new T.PlaneGeometry(3, 0.56), mat);
        p.position.set(u.x, HOOG + 2.75, u.z);
        // naar het spoor aan die kant
        p.rotation.y = Math.atan2(kant * u.kx, kant * u.kz);
        this.g.add(p);
      }
    // het stopbord voor een trein met vier bakken, aan allebei de kanten
    const stop = prent(M, bord('4', 128, 128, 104));
    for (const p of this.L) {
      const u = p.l.op(this.doel(p, 4) + 1.6, -STOPBORD, {}),
        m = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), stop);
      m.position.set(u.x, HOOG + 2.75, u.z);
      m.rotation.y = Math.atan2(-u.dx, -u.dz);
      this.g.add(m);
    }
  }
  /** hier hoort de neus van een trein met n bakken te stoppen: midden langs het perron */
  doel(p, n, bak = 25) {
    return (p.s0 + p.s1 + n * bak) / 2;
  }
  /** plek op s meter langs het oostelijke spoor, o meter uit het midden naar het andere spoor toe; half = halve breedte */
  plek(s, o = 0) {
    const { a, b } = this,
      u = b.op(s, -RAND, {}),
      v = a.op(a.bij(u.x, u.z)[0], -RAND, {}),
      half = Math.hypot(v.x - u.x, v.z - u.z) / 2,
      kx = (v.x - u.x) / half / 2,
      kz = (v.z - u.z) / half / 2;
    return { x: (u.x + v.x) / 2 + kx * o, z: (u.z + v.z) / 2 + kz * o, dx: u.dx, dz: u.dz, kx, kz, half };
  }
  hoog(s) {
    return HOOG * klem((s - this.s0 + LOOP) / LOOP, 0, 1);
  }
  vloer() {
    const P = [],
      N = [],
      Q = [],
      I = [],
      van = this.s0 - LOOP,
      n = Math.ceil((this.s1 - van) / STAP),
      // onder het dak is het donkerder, met een scherpe rand
      S = [...Array.from({ length: n + 1 }, (_, i) => van + ((this.s1 - van) * i) / n), this.s0]
        .concat(this.dak.flatMap((s) => [s - 0.4, s + 0.4]))
        .sort((p, q) => p - q);
    S.forEach((s, i) => {
      const u = this.plek(s),
        y = 0.02 + this.hoog(s),
        dak = s > this.dak[0] && s < this.dak[1] ? 2 : 1;
      // [opzij, hoogte, normaal opzij, meters van het spoor]
      for (const [o, h, no, q] of [
        [-u.half, 0, -1, RAND],
        [-u.half, y, -1, RAND],
        [-u.half, y, 0, RAND],
        [0, y, 0, RAND + u.half],
        [u.half, y, 0, RAND],
        [u.half, y, 1, RAND],
        [u.half, 0, 1, RAND],
      ]) {
        P.push(u.x + u.kx * o, h, u.z + u.kz * o);
        N.push(u.kx * no, no ? 0 : 1, u.kz * no);
        Q.push(q, s, no ? 0 : dak);
      }
      if (i)
        for (const j of [0, 2, 3, 5]) {
          const k = i * 7 + j;
          I.push(k - 7, k, k - 6, k - 6, k, k + 1);
        }
    });
    // de kopse kant aan het eind
    const k = P.length / 3,
      u = this.plek(this.s1);
    for (const [o, y] of [
      [-u.half, 0],
      [u.half, 0],
      [u.half, HOOG],
      [-u.half, HOOG],
    ]) {
      P.push(u.x + u.kx * o, y, u.z + u.kz * o);
      N.push(u.dx, 0, u.dz);
      Q.push(RAND, this.s1, 0);
    }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('a_n', new T.BufferAttribute(new Float32Array(N), 3));
    g.setAttribute('a_q', new T.BufferAttribute(new Float32Array(Q), 3));
    g.setIndex(I);
    return new T.Mesh(g, vloerMat(this.M));
  }
  /** dak, palen, lampen, banken en bakken; soorten uit VAST_F */
  spullen() {
    const V = new Vorm(),
      { s0, s1 } = this,
      [d0, d1] = this.dak,
      doos = (s, o, y0, y1, hs, ho, k) => {
        const u = this.plek(s, o);
        V.blok(
          [u.x, HOOG + (y0 + y1) / 2, u.z],
          [u.dx * hs, 0, u.dz * hs],
          [0, (y1 - y0) / 2, 0],
          [u.kx * ho, 0, u.kz * ho],
          k,
        );
      },
      n = Math.round((d1 - d0) / 7.75),
      vak = (d1 - d0) / n;
    this.palen = [];
    const paal = (s, o, y, r, k) => {
      doos(s, o, 0, y, r, r, k);
      this.palen.push({ ...this.plek(s, o), r: r + 0.18 });
    };
    for (let i = 0; i < n; i++) {
      const s = d0 + (i + 0.5) * vak,
        b = this.plek(s).half - 0.25;
      // zwart dak met een lichte onderkant en een balk erlangs
      doos(s, 0, DAKHOOGTE, DAKHOOGTE + 0.42, vak / 2 + 0.02, b, 5);
      doos(s, 0, DAKHOOGTE - 0.05, DAKHOOGTE, vak / 2, b - 0.25, 3);
      for (const o of [-1.9, 1.9]) {
        paal(s, o, DAKHOOGTE, 0.11, 0);
        doos(s, o, DAKHOOGTE - 0.32, DAKHOOGTE - 0.05, vak / 2, 0.09, 0);
      }
      doos(s, 0, DAKHOOGTE - 0.3, DAKHOOGTE - 0.05, 0.07, b - 0.4, 0);
    }
    const midden = (d0 + d1) / 2,
      bank = (s) => {
        doos(s, 0, 0.42, 0.48, 1.4, 0.42, 1);
        for (const q of [-1.1, 1.1]) doos(s + q, 0, 0, 0.42, 0.04, 0.32, 5);
        doos(s, 0, 0.48, 0.92, 1.4, 0.03, 1);
      };
    for (const s of [d0 + 22, midden - 14, midden + 14, d1 - 22, s0 + 24]) bank(s);
    for (const s of [d0 + 26, d1 - 26]) doos(s, 0, 0, 0.95, 0.24, 0.24, 5);
    // lampen buiten het dak, met naar elk spoor een arm
    for (const s of [s0 + 4, s0 + 20, d0 - 6, d1 + 8, s1 - 3]) {
      if (s > d0 - 3 && s < d1 + 3) continue;
      paal(s, 0, 4.6, 0.06, 0);
      doos(s, 0, 4.56, 4.66, 0.1, 1.5, 0);
    }
    // de palen onder de borden buiten het dak
    for (const s of [s0 + 14, s1 - 8]) for (const q of [-1.2, 1.2]) paal(s + q, 0, 3.05, 0.035, 0);
    for (const s of [d0 + 10, midden, d1 - 10])
      for (const q of [-1.2, 1.2]) doos(s + q, 0, 3, DAKHOOGTE, 0.02, 0.02, 0);
    // hek aan de kopse kant
    const h = this.plek(s1).half;
    for (const y of [0.55, 1.08]) doos(s1 - 0.1, 0, y - 0.02, y + 0.02, 0.02, h - 0.1, 0);
    for (let i = 0; i <= 6; i++) doos(s1 - 0.1, (h - 0.1) * (i / 3 - 1), 0, 1.1, 0.025, 0.025, 0);
    return V;
  }
  /** plek op het perron: [het deel bij het dichtstbijzijnde spoor, afstand, opzij], of null; ruim = meters eromheen */
  op(x, z, ruim = 0, voor = ruim) {
    const [A, B] = this.L;
    if (Math.hypot(x - B.x, z - B.z) > B.r + LOOP + 12) return null;
    const [s, o] = this.b.bij(x, z);
    if (s < this.s0 - LOOP - voor || s > this.s1 + ruim || -o < RAND - ruim) return null;
    const [t, q] = this.a.bij(x, z);
    if (-q < RAND - ruim) return null;
    return o > q ? [B, s, -o] : [A, t, -q];
  }
  hoogte(x, z) {
    return this.op(x, z) ? this.hoog(this.b.bij(x, z)[0]) : 0;
  }
  /** de randen en de palen: je valt er niet af, en je klimt er alleen via de helling op */
  raak(x, z) {
    const q = this.op(x, z, 0.2);
    if (!q) return null;
    const s = this.b.bij(x, z)[0];
    if (this.hoog(s) < 0.3) return null;
    if (q[2] < RAND + 0.2 || s > this.s1 - 0.3) return this;
    return this.palen.some((p) => Math.hypot(x - p.x, z - p.z) < p.r) ? this : null;
  }
  bij(oog) {
    this.g.visible = Math.hypot(this.L[0].x - oog.x, this.L[0].z - oog.z) < 900;
  }
}
