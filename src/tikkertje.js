// Alleen de maker telt de tijd en beslist wie iemand aantikt. De anderen sturen uitsluitend hun eigen plek en aanmelding.
import { PLEK } from './samen.js';
const DUUR = 30,
  RONDES = 3;
export class Tikkertje {
  constructor(ids) {
    this.score = new Map(ids.map((id) => [id, 0]));
    this.ronde = 0;
    this.volgende();
  }
  volgende() {
    this.ronde++;
    this.over = DUUR;
    this.tikker = [...this.score.keys()][(this.ronde - 1) % this.score.size];
    this.vrij = 2;
    this.los = false;
    this.vorige = null;
  }
  tik(dt, plekken) {
    if (this.klaar) return;
    for (const id of this.score.keys()) if (!plekken.has(id)) this.score.delete(id);
    if (this.score.size < 2) {
      this.klaar = true;
      return;
    }
    if (!this.score.has(this.tikker)) {
      this.tikker = this.score.keys().next().value;
      this.vrij = 2;
    }
    const a = this.tikker,
      p = plekken.get(a);
    this.score.set(a, this.score.get(a) + Math.min(this.over, dt));
    this.over -= dt;
    this.vrij -= dt;
    if (this.over <= 0) {
      if (this.ronde === RONDES) {
        this.klaar = true;
        this.over = 0;
      } else this.volgende();
      return;
    }
    for (const id of this.score.keys()) {
      if (id === a) continue;
      const q = plekken.get(id),
        d = Math.hypot(p.x - q.x, p.z - q.z, (p.y || 0) - (q.y || 0));
      if (this.vorige === id && d > 2) this.los = true;
      if (d > 1.6 || this.vrij > 0 || (id === this.vorige && !this.los)) continue;
      this.vorige = a;
      this.tikker = id;
      this.vrij = 1.6;
      this.los = false;
      break;
    }
  }
  get stand() {
    return {
      ronde: this.ronde,
      over: Math.ceil(this.over),
      tikker: this.klaar ? -1 : this.tikker,
      score: [...this.score].map(([id, s]) => [id, Math.round(s * 10)]).sort((a, b) => a[1] - b[1]),
    };
  }
}
export function keurTik(s) {
  const heel = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  if (
    !s ||
    !heel(s.ronde, RONDES) ||
    !s.ronde ||
    !heel(s.over, DUUR) ||
    !Array.isArray(s.score) ||
    s.score.length > PLEK
  )
    return null;
  const score = [],
    ids = new Set();
  for (const rij of s.score) {
    if (!Array.isArray(rij) || !heel(rij[0], PLEK - 1) || ids.has(rij[0]) || !heel(rij[1], DUUR * RONDES * 10))
      return null;
    score.push([rij[0], rij[1]]);
    ids.add(rij[0]);
  }
  if (s.tikker !== -1 && !ids.has(s.tikker)) return null;
  return { ronde: s.ronde, over: s.over, tikker: s.tikker, score };
}

// Robots rennen achter de dichtstbijzijnde speler aan en wijken uit voor gebouwen.
export function* meespeel(r, spel, plekken, plek) {
  r.zet(plek.x, plek.z);
  r.moet = false;
  while (!spel.klaar && spel.score.has(r.id)) {
    const dt = yield,
      wie = spel.tikker,
      jaag = wie === r.id;
    const doel = jaag
      ? [...spel.score.keys()]
          .filter((id) => id !== r.id)
          .map((id) => plekken.get(id))
          .filter(Boolean)
          .sort((p, q) => r.ver(p) - r.ver(q))[0]
      : plekken.get(wie);
    if (!doel) continue;
    const hoek = Math.atan2(r.x - doel.x, r.z - doel.z) + (jaag ? 0 : Math.PI);
    r.v = jaag ? 4.8 : r.ver(doel) < 10 ? 2.8 : 0;
    for (const bocht of [0, 0.8, -0.8, 1.57, -1.57]) {
      const h = hoek + bocht,
        x = r.x - Math.sin(h) * r.v * dt,
        z = r.z - Math.cos(h) * r.v * dt;
      if (r.W.vast(x, z)) continue;
      r.x = x;
      r.z = z;
      r.draai(h, dt);
      break;
    }
  }
}
