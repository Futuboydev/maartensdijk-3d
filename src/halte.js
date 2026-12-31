// De stoptrein stopt bij station Hollandsche Rading: remmen, deuren open, mensen eruit en erin, en weer verder. Kent geen
// beeld: trein.js tekent de deuren, wandelbeeld.js de mensen.
import { HOOG, LOOP, RAND } from './perron.js';
import { reizigers } from './reizigers.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  BAK = 25,
  DEUREN = [5.7, -6.5], // meters uit het midden van een bak, zie de shader in trein.js
  REM = 0.62, // rustig remmen, m/s²
  OPEN = 26, // zo lang blijven de deuren minstens open
  LAATST = 48, // wie dan nog niet binnen is, neemt de volgende
  STAPPERS = 2, // zoveel mensen stappen er per perron uit
  UITGANG = 2.7; // zo ver van het spoor loop je naar de uitgang
/** ligt het perron rechts (1) of links (-1) van het spoor */
const kant = (p) => p.kant || 1,
  /** hier loop je de helling af, gerekend langs het spoor */
  uitgang = (p) => p.uit ?? p.s0 - LOOP + 1;
/** alleen de korte trein stopt hier, de lange rijdt door */
export const stopt = (t) => t.soort === 1;

export class Halte {
  /** P = Perron, top = zo hard mag een trein; ziet(x, z) = kan de speler deze plek nu zien? */
  constructor(P, top, ziet = () => false) {
    Object.assign(this, { P, top, ziet });
    this.reizigers = reizigers();
    this.mensen = P.L.map((p, b) => [...this.wachters(p, b), ...this.uitstappers(p, b)]);
  }
  wachters(p, b) {
    return [-3.2, 8, 9.1, 27, 44].map((q, i) => {
      const thuis = [p.hok + q, 3.3 + ((i * 0.37) % 0.8), [0.4, -0.9, 1.1, -0.3, 0.7][i]];
      return this.zet(p, { ...this.mens(b * 7 + i), thuis, fase: 'staat', s: thuis[0], o: thuis[1] }, 0);
    });
  }
  uitstappers(p, b) {
    return Array.from({ length: STAPPERS }, (_, i) =>
      this.zet(p, { ...this.mens(b * 7 + 5 + i), fase: 'weg', rust: 1e9, s: p.s0, o: UITGANG }, 0),
    );
  }
  mens(i) {
    return {
      nr: 60 + i,
      y: 0,
      kijk: 0,
      v: 0,
      loop: 0,
      om: 0,
      wijk: [0, 0],
      tas: i % 2 === 0,
      gang: 1.35 + ((i * 7) % 5) * 0.06,
    };
  }
  /** groepjes zoals in wandelaars.js */
  get groepen() {
    return [...this.mensen.map((L) => ({ vast: true, hond: null, L })), this.reizigers];
  }
  /** van langs en naast het spoor naar een plek in het dorp */
  zet(p, m, draai) {
    const u = p.l.op(m.s, m.o * kant(p), {});
    m.x = u.x;
    m.z = u.z;
    // in de deuropening staat hij op de vloer van de trein
    m.y = m.o < RAND ? HOOG : 0;
    m.weg = m.fase === 'weg';
    if (m.fase === 'staat') {
      const wil = Math.atan2(u.dz, -u.dx) + (kant(p) > 0 ? Math.PI : 0) + m.thuis[2];
      m.kijk += Math.atan2(Math.sin(wil - m.kijk), Math.cos(wil - m.kijk)) * (draai ? klem(draai * 4, 0, 1) : 1);
    }
    return m;
  }
  /** een nieuwe trein, of hij is ergens anders neergezet */
  nieuw(t) {
    Object.assign(t, { klok: 0, geweest: false, open: false, deur: 0 });
  }
  /** de deur die het dichtst bij s is */
  deurBij(t, s) {
    let b = 1e9;
    for (let i = 0; i < t.n; i++)
      for (const d of DEUREN) {
        // de achterste bak staat andersom
        const q = t.s - (i + 0.5) * BAK + (i === t.n - 1 ? -d : d);
        if (Math.abs(q - s) < Math.abs(b - s)) b = q;
      }
    return b;
  }
  /** nieuwe snelheid van een trein die zelf rijdt */
  vaart(t, dt) {
    const over = this.P.doel(this.P.L[t.b], t.n) - t.s,
      door = Math.min(this.top, t.v + 0.9 * dt);
    if (over > 200 && (t.geweest || t.klok)) this.nieuw(t);
    if (t.geweest || !stopt(t) || (over < -8 && !(t.deur > 0))) return door;
    if (t.deur > 0 || over < 0.02) {
      t.klok = (t.klok || 0) + dt;
      const bezig = this.mensen[t.b].some((m) => m.fase === 'in');
      t.open = t.klok > 0.8 && t.klok < (bezig ? LAATST : OPEN);
      if (t.klok > OPEN && !t.open && !t.deur) t.geweest = true;
      return 0;
    }
    return klem(Math.max(0.08, Math.sqrt(2 * REM * over)), Math.max(0, t.v - 1.2 * dt), door);
  }
  /** elk beeld, nadat de treinen verschoven zijn; jij = {x, z} als je te voet bent */
  tik(dt, stellen, jij) {
    stellen.forEach((t, b) => {
      const was = t.deur || 0,
        p = this.P.L[b],
        L = this.mensen[b];
      t.deur = klem(was + (t.open && t.v === 0 ? dt : -dt) / 1.6, 0, 1);
      if (!was && t.deur) this.opDeur?.(true, ...this.midden(t));
      if (was === 1 && t.deur < 1) {
        this.opDeur?.(false, ...this.midden(t));
        for (const m of L) if (m.fase === 'in' && m.o > RAND) this.ga(m, 'komt', [m.thuis]);
      }
      if (was < 1 && t.deur === 1) this.wissel(t, L, p);
      for (const m of L) this.stap(dt, m, p, jij);
    });
  }
  midden(t) {
    const k = t.bak[1] || t.bak[0];
    return [k.x, k.z];
  }
  ga(m, fase, weg, wacht = 0) {
    Object.assign(m, { fase, weg: false, pad: weg, rust: wacht });
  }
  /** de deuren zijn open: wie eruit moet gaat eerst */
  wissel(t, L, p) {
    L.forEach((m, i) => {
      if (m.thuis) {
        if (m.fase !== 'staat') return;
        const d = this.deurBij(t, m.s) + (i % 2 ? 0.25 : -0.25);
        return this.ga(
          m,
          'in',
          [
            [d, 2.5],
            [d, 0.5],
          ],
          2.5 + i * 0.7,
        );
      }
      if (m.fase !== 'weg') return;
      const d = this.deurBij(t, p.hok + 14 + 24 * (i % STAPPERS));
      Object.assign(m, { s: d, o: 0.5 });
      this.ga(
        m,
        'uit',
        [
          [d, 2.4],
          [uitgang(p), UITGANG + 0.5 * (i % 2)],
        ],
        (i % STAPPERS) * 1.2,
      );
    });
  }
  stap(dt, m, p, jij) {
    m.v = 0;
    if (m.rust > 0) m.rust -= dt;
    else if (m.fase === 'weg') this.terug(m, p);
    else if (m.pad?.length) this.loop(dt, m, p, jij);
    else if (m.fase === 'in') Object.assign(m, { fase: 'weg', rust: 25 + ((m.nr * 13) % 40) });
    else if (m.fase === 'komt') m.fase = 'staat';
    // bij de uitgang ben je pas weg als niemand kijkt
    else if (m.fase === 'uit' && !this.ziet(m.x, m.z)) Object.assign(m, { fase: 'weg', rust: 1e9 });
    this.zet(p, m, dt);
  }
  /** iemand anders komt de helling op, als je daar net niet kijkt */
  terug(m, p) {
    const s = uitgang(p),
      u = p.l.op(s, UITGANG * kant(p), {});
    if (this.ziet(u.x, u.z)) return void (m.rust = 2);
    Object.assign(m, { s, o: UITGANG });
    this.ga(m, 'komt', [[m.thuis[0], UITGANG], m.thuis]);
  }
  loop(dt, m, p, jij) {
    const [s, o] = m.pad[0],
      ds = s - m.s,
      d_o = o - m.o,
      d = Math.hypot(ds, d_o),
      u = p.l.op(m.s, 0, {}),
      opzij = d_o * kant(p),
      vx = u.dx * ds - u.dz * opzij,
      vz = u.dz * ds + u.dx * opzij;
    // niet door jou heen
    if (jij) {
      const jx = jij.x - m.x,
        jz = jij.z - m.z;
      if (Math.hypot(jx, jz) < 0.9 && jx * vx + jz * vz > 0) return;
    }
    const v = Math.min(m.gang, d / dt);
    m.v = m.gang;
    m.loop += v * dt;
    if (d <= v * dt + 1e-6) {
      Object.assign(m, { s, o });
      m.pad.shift();
    } else {
      m.s += (ds / d) * v * dt;
      m.o += (d_o / d) * v * dt;
    }
    if (d < 0.02) return;
    const wil = Math.atan2(-vx, -vz);
    m.kijk += Math.atan2(Math.sin(wil - m.kijk), Math.cos(wil - m.kijk)) * klem(dt * 7, 0, 1);
  }
}
