// Samen drones onderscheppen. Bij wie de missie begon, die rekent uit hoe de drones vliegen en vertelt dat een paar keer per tel. Wie
// schiet, bepaalt zelf of het raak is, en vertelt welke drones hij neerhaalde. Zo voelt mikken bij iedereen hetzelfde, ook op een
// trage lijn. Gaat de eerste weg, dan neemt iemand die vliegt het over.
import { GOLVEN, PLEKKEN, WAPENS } from './drones.js';
import { KLEUREN } from './samen.js';
import { t } from './taal.js';

const SNEL = 0.2, // tellen tussen twee berichten
  STIL = 5, // zo lang niets gehoord: dan neemt een ander het over
  NA = 6, // zo lang blijft het nog staan als het klaar is
  VERS = 1.6, // zo lang vertel je over een raket
  ALLE = GOLVEN.reduce((n, g) => n + g.drones, 0),
  SOORT = Object.keys(WAPENS),
  GRENS = 20000,
  rond = (n) => Math.round(n * 100) / 100,
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  klem = (v, a, b) => Math.max(a, Math.min(b, v));

/** wat jij de anderen vertelt */
export const eigenDrones = (W) => ({
  spel: W.spel,
  baas: !W.gast,
  nr: PLEKKEN.indexOf(W.plek),
  golf: W.golf,
  tijd: rond(W.tijd),
  klaar: !!W.klaar,
  neer: [...(W.gast ? W.mijn : W.af)],
  d: W.gast
    ? []
    : W.drones.map((d) => [d.i, d.x, d.y, d.z, d.kijk, d.rol, d.neig, d.draai || 0, d.vx, d.vy, d.vz].map(rond)),
  r: W.raketten
    .filter((q) => !q.vreemd && q.doel && q.t < VERS)
    .map((q) => [q.n, SOORT.indexOf(q.soort), q.doel.i, q.x, q.y, q.z, q.vx, q.vy, q.vz, q.t].map(rond)),
});

/** alles wat van een ander komt eerst nakijken; geeft een schoon bericht of niets */
export function keurDrones(w) {
  const heel = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
  if (!w || typeof w !== 'object' || !heel(w.spel, 1, 1e9)) return null;
  if (!heel(w.nr, 0, PLEKKEN.length - 1) || !heel(w.golf, 0, GOLVEN.length - 1)) return null;
  const rij = (L, lang, max, goed) =>
      Array.isArray(L)
        ? L.slice(0, max).filter((r) => Array.isArray(r) && r.length === lang && r.every(Number.isFinite) && goed(r))
        : [],
    plek = (r, i) => r.slice(i, i + 3).every((n) => Math.abs(n) < GRENS),
    nummer = (n) => heel(n, 0, ALLE - 1);
  return {
    spel: w.spel,
    baas: w.baas === true,
    nr: w.nr,
    golf: w.golf,
    tijd: Number.isFinite(w.tijd) ? klem(w.tijd, 0, 600) : 0,
    klaar: w.klaar === true,
    stop: w.stop === true,
    neer: Array.isArray(w.neer) ? w.neer.slice(0, ALLE).filter(nummer) : [],
    d: rij(
      w.d,
      11,
      8,
      (r) => nummer(r[0]) && plek(r, 1) && Math.abs(r[7]) < 4 && r.slice(8).every((n) => Math.abs(n) < 300),
    ),
    r: rij(
      w.r,
      10,
      6,
      (r) =>
        heel(r[1], 0, 1) && nummer(r[2]) && plek(r, 3) && r.slice(6, 9).every((n) => Math.abs(n) < 1500) && r[9] >= 0,
    ),
  };
}

/** zet de drones zoals de baas ze ziet; kleine verschillen schuiven vanzelf bij */
export function zetDrones(W, b) {
  W.tijd = b.tijd;
  const oud = new Map(W.drones.map((d) => [d.i, d]));
  W.drones = b.d
    .filter(([i]) => !W.af.has(i))
    .map(([i, x, y, z, kijk, rol, neig, draai, vx, vy, vz]) => {
      const was = oud.get(i),
        d = was || { i, x, y, z, kijk, leven: 5, fase: i, fout: [0, 0, 0] };
      Object.assign(d, { kijk: d.kijk + hoekje(kijk - d.kijk) * 0.5, rol, neig, draai, vx, vy, vz });
      const fout = [x - d.x, y - d.y, z - d.z];
      if (Math.hypot(...fout) > 150) Object.assign(d, { x, y, z, fout: [0, 0, 0] });
      else d.fout = fout;
      return d;
    });
  if (W.doel && !W.drones.includes(W.doel)) W.doel = null;
}

export class Samendrones {
  /** SM = Samenspel, BL = Droneklus */
  constructor(SM, BL) {
    Object.assign(this, { SM, BL });
    this.bron = null; // wie de drones uitrekent, als jij het niet bent
    this.gehoord = this.T = this.na = 0;
    this.gehad = 0; // deze missie is hier al voorbij
    this.was = 0; // de missie die jij uitrekende
    this.gezien = new Map(); // nummer -> de laatste raket die je van hem zag
    // voor de rook: iemand anders die in een F-35 vliegt
    BL.ander = () => [...SM.gasten.G.values()].find((g) => g.soort === 'f35' && g.v?.sporen)?.v;
  }
  hoor(id, b) {
    const { BL, SM } = this,
      { W } = BL;
    if (W.aan && W.spel === b.spel) {
      for (const i of b.neer) {
        const d = W.doorAnder(i);
        if (d) BL.gebeurt(['ander', d]);
      }
      this.raketten(id, b.r);
    }
    if (!b.baas) return;
    if (b.stop) {
      if (W.gast && this.bron === id) this.over();
      return;
    }
    if (W.aan && !W.gast && !W.klaar) {
      // namen twee het tegelijk over, dan is het laagste nummer de baas; een andere missie gaat langs je heen
      if (W.spel !== b.spel || id > SM.id) return;
      this.volg(id);
    } else if (!W.gast || (this.bron !== id && this.gehoord > 1) || W.klaar) {
      if (b.klaar || b.spel === this.gehad || b.spel === W.spel || BL.op.bezig()) return;
      this.begin(id, b);
    } else if (this.bron !== id) return;
    this.gehoord = 0;
    if (b.golf > W.golf) {
      W.golf = b.golf;
      W.vul();
      if (BL.v) BL.gebeurt(['golf', b.golf]);
    }
    zetDrones(W, b);
    if (b.klaar && !W.klaar) {
      W.klaar = true;
      // wie alleen keek hoort er niets van
      if (W.mijn.size || BL.v) BL.klaar(W.sterren);
    }
  }
  /** een ander begon: bij jou vliegen ze nu ook */
  begin(id, b) {
    const { BL } = this,
      { W, op } = BL;
    W.rust();
    W.vul();
    BL.maakBeeld();
    Object.assign(W, { aan: true, spel: b.spel, plek: PLEKKEN[b.nr], golf: b.golf });
    for (const i of b.neer) W.doorAnder(i);
    BL.gezegd = {};
    op.verdwaald?.begin();
    this.na = 0;
    this.gezien.clear();
    this.volg(id);
    if (op.eigen())
      op.melding(t('Drones boven het dorp! {0} onderschept ze. Help mee met je F-35.', t(KLEUREN[id][0])), 6000);
  }
  volg(id) {
    this.BL.W.gast = true;
    this.bron = id;
    this.gehoord = 0;
    for (const d of this.BL.W.drones) d.fout ||= [0, 0, 0];
  }
  /** wie de drones uitrekende is weg: vlieg je zelf, dan ga jij verder, anders is het hier voorbij */
  over() {
    const { BL } = this,
      { W } = BL;
    this.bron = null;
    if (!BL.v || W.klaar) return this.stop();
    W.gast = false;
    for (const d of W.drones) {
      const r = Math.hypot(d.x - W.plek.x, d.z - W.plek.z);
      Object.assign(d, { r, hoog: d.y, kant: d.draai < 0 ? -1 : 1 });
    }
  }
  stop() {
    const { W } = this.BL;
    this.gehad = W.spel;
    this.BL.weg();
  }
  raketten(id, L) {
    const { W } = this.BL,
      was = this.gezien.get(id) || 0;
    for (const [n, soort, i, x, y, z, vx, vy, vz, oud] of L) {
      if (n <= was) continue;
      this.gezien.set(id, Math.max(n, this.gezien.get(id) || 0));
      const doel = W.drones.find((d) => d.i === i);
      if (doel) W.raketten.push({ vreemd: true, soort: SOORT[soort], doel, x, y, z, vx, vy, vz, t: oud });
    }
  }
  eraf(id) {
    this.gezien.delete(id);
    if (this.BL.W.gast && this.bron === id) this.over();
  }
  leeg() {
    if (this.BL.W.gast) this.over();
    this.gezien.clear();
    this.was = 0;
  }
  tik(dt) {
    const { BL, SM } = this,
      { W } = BL;
    // zelf de kamer uit
    if (!SM.aan) return void (W.gast && this.leeg());
    // je hield ermee op terwijl jij het uitrekende
    if (this.was && (!W.aan || W.spel !== this.was)) {
      SM.lijn.stuurDrones({ spel: this.was, baas: true, nr: 0, golf: 0, stop: true });
      this.gehad = this.was;
    }
    this.was = W.aan && !W.gast && !W.klaar ? W.spel : 0;
    if (!W.aan) return;
    if (W.gast) {
      if (W.klaar) {
        if ((this.na += dt) > NA) return this.stop();
      } else if ((this.gehoord += dt) > STIL) this.over();
    }
    this.T += dt;
    if (this.T < SNEL) return;
    this.T = 0;
    // wie alleen kijkt heeft niets te vertellen
    if (W.gast && !W.mijn.size && !W.raketten.some((q) => !q.vreemd)) return;
    SM.lijn.stuurDrones(eigenDrones(W));
  }
}
