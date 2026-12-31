// Schade bij samen spelen: wat jij omver rijdt en de deuken in jouw voertuig gaan naar de anderen, en andersom. Ieder vertelt elke
// tel wat hij zelf kapot heeft gemaakt, met hoe lang geleden. Een gemist bericht of iemand die later binnenkomt maakt dus niets uit.
import { SOORTEN } from './samen.js';

const HART = 1, // tellen tussen twee berichten
  SNEL = 0.15, // na een klap meteen, maar niet elk beeld
  LEEG = 4, // zo vaak nog zeggen dat alles weer heel is
  MEEST = 40, // palen, en van de rest veel minder
  GATEN = 6,
  BLIK = 8,
  DEUKEN = 6,
  GRENS = 40000,
  ZIEN = 250, // verder weg geen rook van een ander
  WRAK = 5, // zo lang is een total loss nieuws
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  rond = (n) => Math.round(n * 100) / 100;

/** wat jij de anderen vertelt; S = Schade, blik = jouw deuken in geparkeerde auto's, v = waar je in zit, wrak = { x, y, z, t } */
export function eigenSchade(S, blik, v, wrak) {
  const mijn = (L) => L.filter((q) => (q.om || q).van === undefined);
  return {
    v: v && SOORTEN.includes(v.soort) ? [SOORTEN.indexOf(v.soort), rond(v.schade || 0)] : null,
    d: v ? (v.deuken || []).map((d) => d.map(rond)) : [],
    om: mijn(S.stuk)
      .slice(-MEEST)
      .map(({ i, om }) => [i[0], i[1], om.dx, om.dz, om.vaart, om.t].map(rond)),
    hek: mijn(S.gaten).map((g) => [g.x, g.z, g.dx, g.dz, g.vaart, g.t].map(rond)),
    blik: blik.map((b) => b.map(rond)),
    wrak: wrak && wrak.t < WRAK ? [wrak.x, wrak.y, wrak.z, wrak.t].map(rond) : null,
  };
}
const leeg = (b) => !b.v?.[1] && !b.d.length && !b.om.length && !b.hek.length && !b.blik.length && !b.wrak;

/** alles wat van een ander komt eerst nakijken; geeft een schoon bericht of niets */
export function keurSchade(w) {
  if (!w || typeof w !== 'object') return null;
  const getallen = (r, n) => Array.isArray(r) && r.length === n && r.every((q) => Number.isFinite(q)),
    plek = (r) => Math.abs(r[0]) < GRENS && Math.abs(r[1]) < GRENS,
    rij = (L, n, max, goed, maak) =>
      Array.isArray(L)
        ? L.slice(0, max)
            .filter((r) => getallen(r, n) && goed(r))
            .map(maak)
        : [],
    // de kant waar het heen valt is altijd precies een lang
    val = ([x, z, dx, dz, vaart, t]) => {
      const l = Math.hypot(dx, dz) || 1;
      return [x, z, dx / l, l === 1 && !dx && !dz ? 1 : dz / l, klem(vaart, 0, 60), klem(t, 0, 1e6)];
    };
  return {
    v: getallen(w.v, 2) && SOORTEN[w.v[0]] ? [w.v[0], klem(w.v[1], 0, 1)] : null,
    d: rij(
      w.d,
      4,
      DEUKEN,
      (r) => r.every((q) => Math.abs(q) < 12),
      ([a, y, b, diep]) => [a, y, b, klem(diep, 0, 0.24)],
    ),
    om: rij(w.om, 6, MEEST, plek, val),
    hek: rij(w.hek, 6, GATEN, plek, val),
    blik: rij(
      w.blik,
      4,
      BLIK,
      (r) => plek([r[0], r[2]]) && Math.abs(r[1]) < 50,
      ([x, y, z, diep]) => [x, y, z, klem(diep, 0, 0.2)],
    ),
    wrak:
      getallen(w.wrak, 4) && plek([w.wrak[0], w.wrak[2]]) && w.wrak[3] >= 0 && w.wrak[3] < WRAK && w.wrak[1] < 9000
        ? [...w.wrak]
        : null,
  };
}

export class Samenschade {
  /** SM = Samenspel, SD = Schadebeeld, lees() = het voertuig waar je in zit */
  constructor(SM, SD, lees) {
    Object.assign(this, { SM, SD, lees });
    this.van = new Map(); // nummer -> laatste bericht
    this.wrakken = new Map();
    this.T = 0;
    this.stil = LEEG;
  }
  stuur() {
    const { SD } = this,
      b = eigenSchade(SD.S, SD.blik, this.lees(), SD.wrak && { ...SD.wrak.plek, t: SD.wrak.oud });
    this.T = 0;
    SD.nieuw = false;
    if (leeg(b) && ++this.stil > LEEG) return;
    if (!leeg(b)) this.stil = 0;
    this.SM.lijn.stuurSchade(b);
  }
  hoor(id, b) {
    const { SD } = this;
    this.van.set(id, b);
    SD.S.vanAnder(id, b);
    SD.blikVan(id, b.blik);
    // een total loss: bij de ander verdwijnt het voertuig in een wolk
    const w = b.wrak,
      was = this.wrakken.get(id);
    if (w && !(was && Math.hypot(was[0] - w[0], was[2] - w[2]) < 1)) SD.wolkBij(w[0], w[1], w[2]);
    this.wrakken.set(id, w);
  }
  eraf(id) {
    this.van.delete(id);
    this.wrakken.delete(id);
    // zijn voertuig wordt bewaard voor de volgende met dit nummer, en die begint heel
    this.kaal(this.gast(id));
  }
  leeg() {
    for (const id of [...this.van.keys()]) this.eraf(id);
    this.stil = LEEG;
  }
  gast(id) {
    return this.SM.gasten.G.get(id) || this.SM.gasten.oud.get(id);
  }
  kaal(g) {
    for (const v of Object.values(g?.vormen || {}))
      if (v?.deuken?.length) {
        v.deuken = [];
        this.SD.deuk(v);
      }
  }
  /** elk beeld: jouw schade de lijn op, en de deuken en rook van de anderen; x en z = waar jij bent */
  tik(dt, x, z) {
    if (!this.SM.aan) return void (this.van.size && this.leeg());
    this.T += dt;
    if (this.T > HART || (this.SD.nieuw && this.T > SNEL)) this.stuur();
    for (const [id, b] of this.van) {
      const g = this.SM.gasten.G.get(id),
        v = g?.v;
      if (!v?.U?.uDeuk || !v.voet) continue;
      const zijn = b.v && SOORTEN[b.v[0]] === g.soort,
        deuken = zijn ? b.d : [];
      if (v.deuken !== deuken && (v.deuken?.length || deuken.length)) {
        v.deuken = deuken;
        this.SD.deukBij(v);
      }
      if (zijn && v.g.visible && Math.hypot(g.x - x, g.z - z) < ZIEN) this.SD.rook(dt, v, b.v[1], g);
    }
  }
}
