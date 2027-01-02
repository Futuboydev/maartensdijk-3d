// Samen een bosbrand blussen. Wie de brand bijhoudt en hoe jouw water bij de anderen telt gaat zoals in samenblus.js. Hier komt de
// waterzak bij: je vertelt hoe vol hij is en of de klep open staat, en bij de anderen slingert hij onder jouw Chinook.
import { PLEKKEN } from './bosbrand.js';
import { Zakbeeld } from './bosbeeld.js';
import { KLEUREN } from './samen.js';
import { eigenVuur, keurVuur, Samenblus } from './samenblus.js';
import { t } from './taal.js';
import { Waterzak } from './waterzak.js';

const MEEST = 30, // haarden
  OVERSLAAN = 25, // zover van het midden
  TE_OUD = 1400,
  NATUIT = 2, // uit de lucht valt het water in een keer: even wachten tot de ander het ook weet
  DICHTBIJ = 150,
  VERS = 4, // zo lang zonder bericht blijft de zak van een ander hangen
  rond = (n) => Math.round(n * 1000) / 1000;

/** een bericht nakijken: dat van samenblus.js, met zak = [uitgerold, vol, open] of niets */
export function keurBos(w) {
  const zak =
    Array.isArray(w?.zak) && w.zak.length === 3 && w.zak.every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
      ? w.zak
      : null;
  const val =
    zak &&
    Array.isArray(w.val) &&
    w.val.length === 6 &&
    w.val.every((n, i) => Number.isFinite(n) && Math.abs(n) < (i < 3 ? 50000 : 500))
      ? w.val
      : null;
  if (w?.nr === -1) return { nr: -1, zak, val };
  const b = keurVuur(w, PLEKKEN, MEEST, ([x, z], nr) => Math.hypot(x - PLEKKEN[nr].x, z - PLEKKEN[nr].z) < OVERSLAAN);
  return b && { ...b, straal: null, zak, ...(val && { val }) };
}

export class Samenbos extends Samenblus {
  /** SM = Samenspel, BL = Bosklus */
  constructor(SM, BL) {
    super(SM, BL);
    Object.assign(this, { plekken: PLEKKEN, oud: TE_OUD, natuit: NATUIT });
    this.zakken = new Map(); // nummer -> { Z, beeld, t, mee }
    this.los = []; // beelden van wie weg is, voor de volgende
  }
  get bezet() {
    const { BL } = this,
      { x, z } = BL.v || BL.S;
    return BL.W.brandt && (BL.aan || BL.W.ver(x, z) < DICHTBIJ);
  }
  get kan() {
    return true;
  }
  get spuit() {
    const { Z } = this.BL;
    return Z.open || Z.vult;
  }
  hoor(id, b) {
    const { BL } = this,
      { plek } = BL.W;
    this.zak(id, b.zak, b.val);
    if (b.nr === -1) return;
    super.hoor(id, b);
    if (BL.W.plek && BL.W.plek !== plek && BL.W.gast && BL.op.eigen())
      BL.op.melding(t('Bosbrand! {0} blust al. Help mee met je Chinook.', t(KLEUREN[this.bron][0])), 6000);
  }
  /** de zak van een ander; hij beweegt hier zelf mee met de Chinook die je al ziet */
  zak(id, stand, val) {
    let q = this.zakken.get(id);
    if (!stand) return q && this.zakWeg(id);
    if (!q) {
      this.BL.maakBeeld();
      q = { Z: new Waterzak(this.BL.Z.land), t: 0, uit: 0 };
      q.Z.uit = stand[0];
      this.zakken.set(id, q);
    }
    if (val) {
      Object.assign(q.Z, { los: true, p: val.slice(0, 3), v: val.slice(3), open: false });
    } else if (q.Z.los) q.Z.koppel();
    const [uit, vol, open] = stand;
    Object.assign(q, { t: 0, mee: uit >= q.uit, uit });
    q.Z.uit = uit;
    q.Z.vol = vol;
    q.Z.open = open > 0.5 && vol > 0;
  }
  zakWeg(id) {
    const q = this.zakken.get(id);
    this.zakken.delete(id);
    if (!q.beeld) return;
    q.beeld.V.toon(false);
    this.los.push(q.beeld);
  }
  eraf(id) {
    super.eraf(id);
    if (this.zakken.has(id)) this.zakWeg(id);
  }
  leeg() {
    super.leeg();
    for (const id of [...this.zakken.keys()]) this.zakWeg(id);
    if (this.BL.beeld) this.BL.beeld.anderen = [];
  }
  tik(dt) {
    super.tik(dt);
    this.slinger(dt);
    // de klep ging open of dicht, of de zak is net binnen: dat moet meteen
    const { Z } = this.BL,
      nu = [Z.hangt, Z.open, Z.los, !!Z.uit].join(' ');
    this.zaktijd = (this.zaktijd || 0) + dt;
    if (this.SM.aan && (nu !== this.stand || (Z.uit && this.zaktijd > 0.4)) && (Z.uit || this.zichtbaar)) {
      this.stuur(true);
      this.zaktijd = 0;
    }
    this.zichtbaar = !!Z.uit;
    this.stand = nu;
  }
  stuur(ook) {
    const { BL, SM } = this,
      { W, Z } = BL;
    if (!ook && !Z.hangt && W.gast && (W.klaar || !W.vuur.some((f) => f.weg))) return;
    SM.lijn.stuurBos({
      ...(W.plek ? eigenVuur(W, null, PLEKKEN) : { nr: -1 }),
      zak: Z.hangt || (Z.los && Z.uit) ? [rond(Z.uit), rond(Z.vol), Z.open ? 1 : 0] : null,
      ...(Z.los && Z.uit && { val: [...Z.p, ...Z.v].map(rond) }),
    });
  }
  /** alle zakken van de anderen een beeld verder */
  slinger(dt) {
    const { BL, SM, zakken } = this,
      { beeld, W } = BL;
    for (const [id, q] of zakken) {
      const g = SM.gasten?.G.get(id),
        v = g?.soort === 'chinook' ? g.v : null;
      if (!v || (q.t += dt) > VERS) {
        this.zakWeg(id);
        continue;
      }
      for (const [wat, x, z] of q.Z.tik(dt, BL.haak(v), q.mee ? 99 : 0)) {
        if (wat === 'plons') beeld?.plons(x ?? q.Z.p[0], z ?? q.Z.p[2], 2);
        else if (wat !== 'neer' || !beeld) continue;
        else if (W.ver(x, z) < OVERSLAAN && Math.random() < 0.5) beeld.stoom(x, z);
        else if (Math.random() < 0.25) beeld.plons(x, z, 0.3);
      }
      if (!beeld) continue;
      if (!q.beeld) {
        q.beeld = this.los.pop() || new Zakbeeld(BL.M, q.Z);
        q.beeld.Z = q.Z;
      }
      q.beeld.zet();
    }
    if (beeld) beeld.anderen = [...zakken.values()].map((q) => q.Z);
  }
}
