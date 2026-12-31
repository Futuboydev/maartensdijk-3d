// De mengwagen achter de trekker: een snijbord dat een hap uit de kuil snijdt, een staande vijzel die mengt, en twee deuren
// waar het voer uit komt. Koppelen gaat zoals bij de maaier. Wat er in zit en waar het ligt weet voerwerk.js.
import { naar } from './erf.js';
import { rondom } from './kar.js';
import { groep, Maaier } from './maaier.js';
import { inStappen } from './stappen.js';
import { Voertuig } from './voertuig.js';
import { HEK, KUILEN, SILO } from './voerplek.js';
import { MEEST } from './voerwerk.js';

const NR = 19, // er is geen eigen bewegingsnummer meer vrij, zie AGENTS.md
  RUST = 0.42, // zo schuin hangt het snijbord in rust, in radialen
  ACHTER = -2.15, // zo ver steekt het dan uit
  LOSTOP = 2, // m/s tijdens het lossen; met een volle wagen haalt hij de helft
  HAPT = 5.4, // seconden per hap
  // tijd, hoek van het snijbord: omhoog, door de kuil omlaag, over de rand leegschudden en terug
  BAAN = [
    [0, RUST],
    [1.4, 2.3],
    [2.9, 0.95],
    [4.3, 3.35],
    [5.4, RUST],
  ],
  SNIJDT = 2.9,
  VALT = 4.1,
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  naarToe = (v, doel, stap) => v + klem(doel - v, -stap, stap),
  zacht = (t) => t * t * (3 - 2 * t);

export function hoekOp(t) {
  const i = Math.max(
      1,
      BAAN.findIndex((q) => q[0] >= t),
    ),
    [t0, a] = BAAN[i - 1],
    [t1, b] = BAAN[i];
  return a + (b - a) * zacht(klem((t - t0) / (t1 - t0), 0, 1));
}

export class Mengwagen extends Maaier {
  /** model uit mengwagen.bin, met eigen wielen; land = het Voerwerk */
  constructor(M, model, werk, op) {
    super(M, model, model, werk, op);
  }
  maak(model) {
    this.soort = 'mengwagen';
    this.nr = NR;
    this.midden = [0, 0];
    this.half = [1.4, 1.15];
    this.hapt = null; // [welke kuil, hoe lang al]
    this.deur = [0, 0]; // links en rechts, 0 = dicht
    this.stroom = null; // [a, kant] zolang er voer uit komt
    this.vorm = [
      ...rondom([
        [-1.06, -1.35],
        [1.06, -1.35],
        [1.06, -ACHTER],
        [-1.06, -ACHTER],
      ]),
      [0, 0.8 - model.dissel],
    ];
  }
  bouw(model) {
    const { M } = this,
      { schild, wielen } = model,
      [, y, r] = wielen.kar,
      W = (this.W = new Voertuig(M, model, NR));
    M.voertuigen.add(W.g);
    this.sch.add(W.sch);
    W.U.uLak.value.set(0.02, 0.105, 0.2);
    W.U.uLak2.value.set(0.5, 0.5, 0.48);
    W.deel('mengwagen');
    this.vijzel = groep(W.g, 0, 0, 0);
    W.deel('vijzel', this.vijzel);
    this.vracht = groep(W.g, 0, 0, 0);
    W.deel('vracht', this.vracht);
    this.schuiven = [1, -1].map((s) => {
      const g = groep(W.g, 0, 0, 0);
      g.scale.x = s;
      W.deel('schuif', g);
      return g;
    });
    this.arm = groep(W.g, schild[0], 0, schild[1]);
    const terug = groep(this.arm, -schild[0], 0, -schild[1]);
    W.deel('schild', terug);
    this.blok = groep(terug, 0, 0, 0);
    W.deel('hap', this.blok);
    this.wielen = [1, -1].map((s) => {
      const g = groep(W.g, 0, y * s, r);
      if (s < 0) g.rotation.y = Math.PI;
      return { g, m: W.deel('karwiel', g), k: -s / r };
    });
  }
  get zij() {
    return 0;
  }
  get lang() {
    return this.model.dissel;
  }
  get messen() {
    return null;
  }
  get hooguit() {
    // tijdens het snijden staat hij op de rem
    return this.hapt ? 0.02 : this.wil ? LOSTOP : 0;
  }
  zetOpzij() {
    this.kar.omtrek = this.vorm;
  }
  /** voor welke kuil staat de achterkant? geeft [nummer, meters tot het voer], of niets */
  voorKuil() {
    const [a, b] = naar(...this.uit(ACHTER, 0)),
      [c] = naar(...this.uit(ACHTER - 1, 0)),
      k = KUILEN.findIndex((q) => b > q.b0 + 0.9 && b < q.b1 - 0.9);
    // de achterkant wijst de kuil in
    if (k < 0 || c - a < 0.9) return null;
    const d = SILO.a0 + 0.5 + this.land.weg[k] - a;
    return d > -0.4 && d < 6 ? [k, d] : null;
  }
  /** waar komt het voer terecht als de deur nu opengaat? [a, kant], of niets */
  bijHek() {
    for (const kant of [1, -1]) {
      const [a, b] = naar(...this.uit(this.model.los, kant * 1.15));
      if (b > HEK.b - 1.75 && b < HEK.b + 0.1 && a > HEK.a0 && a < HEK.a1) return [a, kant];
    }
    return null;
  }
  /** rijdt hij door de voergang, ook vlak voor of voorbij het hek? */
  get inGang() {
    const [a, b] = naar(this.x, this.z);
    return a > HEK.a0 - 17 && a < HEK.a1 + 17 && b > HEK.b - 6.5 && b < HEK.b;
  }
  hap(k) {
    this.hapt = [k, 0];
    this.gesneden = false;
  }
  beweeg(dt) {
    const w = this.land;
    this.werkt = 0;
    if (this.hapt) {
      const [k, was] = this.hapt,
        nu = (this.hapt[1] += dt);
      this.werkt = 0.9;
      if (was < SNIJDT && nu >= SNIJDT) this.gesneden = true;
      if (was < VALT && nu >= VALT) {
        this.gesneden = false;
        w.hap(k);
        this.op.zeg?.('hap');
      }
      if (nu >= HAPT) this.hapt = null;
    }
    const draait = w.inhoud > 0;
    this.toeren = naarToe(this.toeren, draait ? 1 : 0, dt / 1.6);
    this.draai = (this.draai + this.toeren * dt * 3.4) % (Math.PI * 2);
    if (draait) {
      w.roer(dt * this.toeren);
      this.werkt = Math.max(this.werkt, 0.45);
    }
    const plek = this.wil ? this.bijHek() : null;
    for (const [i, s] of [
      [0, 1],
      [1, -1],
    ])
      this.deur[i] = naarToe(this.deur[i], plek?.[1] === s ? 1 : 0, dt / 0.5);
    this.stroom = null;
    if (plek && this.deur[plek[1] > 0 ? 0 : 1] > 0.5) {
      if (w.los(plek[0], dt, this.v)) this.stroom = plek;
      if (!w.inhoud) {
        this.wil = false;
        this.op.zeg?.('leeg');
      }
    }
  }
  tik(dt) {
    if (!this.zichtbaar) return;
    const t = this.trekker;
    this.v = t ? t.v : 0;
    if (t?.motor) inStappen(dt, (h) => this.beweeg(h));
    else {
      this.werkt = 0;
      this.stroom = null;
      this.toeren = naarToe(this.toeren, 0, dt);
    }
    this.zwaar = 0.1 + (0.6 * this.land.inhoud) / MEEST;
    this.plaats();
  }
  plaats() {
    const { W, M, hapt } = this,
      [z0, z1, a0, , a1] = this.model.kuip,
      [hx, hz] = this.kar.oog(),
      y = M.ophoging?.(this.x, this.z, this.h) || 0,
      yh = M.ophoging?.(hx, hz, this.h) || 0,
      vol = this.land.inhoud / MEEST;
    this.vijzel.rotation.y = this.draai;
    this.schuiven.forEach((g, i) => (g.position.y = 0.5 * zacht(this.deur[i])));
    this.arm.rotation.x = -hoekOp(hapt ? hapt[1] : 0);
    this.blok.visible = this.gesneden === true;
    // de kuip is boven wijder, dus het voer ook
    this.vracht.visible = vol > 0.01;
    const k = 0.12 + 0.76 * Math.min(1, vol) ** 0.8,
      s = (a0 + (a1 - a0) * k - 0.04) / (a1 - 0.05);
    this.vracht.position.y = z0 + (z1 - z0) * k;
    this.vracht.scale.set(s, 1 + 0.5 * this.toeren * Math.sin(this.draai * 2) ** 2, s);
    this.vracht.rotation.y = 0.05 * this.toeren * Math.sin(this.draai);
    for (const w of this.wielen) w.m.rotation.x = (w.m.rotation.x + w.k * this.gerold) % (2 * Math.PI);
    this.gerold = 0;
    this.p.set(this.x, y, this.z);
    this.q.setFromEuler(this.e.set(Math.atan2(yh - y, this.kar.lang), this.kijk, 0));
    W.zet(this.p, this.q);
    this.vers = true;
    this.lampen();
  }
  get vlek() {
    return [this.x, this.M.ophoging?.(this.x, this.z, this.h) || 0, this.z, this.kijk, 1.1, 1.5, 0.65, 0.7];
  }
  raak(x, z, h, zelf) {
    if (!this.zichtbaar || Math.abs((h || 0) - this.h) > 2 || zelf === this || (zelf && zelf === this.trekker))
      return null;
    const dx = x - this.x,
      dz = z - this.z;
    if (dx * dx + dz * dz > 14) return null;
    const s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      v = -s * dx - c * dz,
      l = Math.abs(-c * dx + s * dz);
    return (v > ACHTER && v < 1.4 && l < 1.15) || (v > 0 && v < this.model.dissel && l < 0.35) ? this : null;
  }
  dingen() {
    return [];
  }
  hindernis() {
    if (!this.zichtbaar) return [];
    const [x, z] = this.uit(0.4, 0),
      v = this.v || 0;
    return [{ x, z, vx: -Math.sin(this.kijk) * v, vz: -Math.cos(this.kijk) * v, maat: [5.2, 2.3, 2.5] }];
  }
}
