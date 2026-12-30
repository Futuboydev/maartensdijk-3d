// De robots in een race via de kamer. Ze rijden en vliegen zoals de tegenstanders van de computer in race.js en luchtrace.js,
// maar starten op hetzelfde moment als jij, vanaf hun eigen plek, en tellen mee in de uitslag. Weet niets van beeld.
import { BANEN } from './racebaan.js';
import { LUCHTBANEN, Luchtrace } from './luchtrace.js';
import { Race } from './race.js';
import { inStappen } from './stappen.js';
import { maakStand } from './samen.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  WACHT = 3, // zoveel seconden voor de start vliegt iedereen al naast elkaar
  PLEK = [
    [-0.42, 0.22],
    [0.45, 0.1],
    [0.02, -0.4],
    [-0.1, 0.45],
    [0.4, -0.3],
  ];

export class Robotrace {
  /** n = nummer van het parcours; hulp = { wegen, vast, hoogte, banen, dek(), verkeer() } */
  constructor(n, hulp) {
    Object.assign(this, { n, hulp });
    this.lucht = n >= BANEN.length;
    this.wat = this.lucht ? LUCHTBANEN[n - BANEN.length] : BANEN[n];
    this.soort = this.wat.soort || 'auto';
    this.R = this.lucht ? new Luchtrace({}, hulp.hoogte) : new Race({}, hulp.vast, null, hulp);
    // het parcours uitrekenen kost even, dus delen we het met de race van de speler
    if (!this.lucht && hulp.banen) this.R.banen = hulp.banen;
    this.L = new Map(); // nummer -> waar hij rijdt
    this.tijd = null;
  }
  /** een robot op zijn startplek; geeft het ding waar hij in zit */
  erbij(id) {
    const { R, n, wat } = this,
      samen = { plek: (id + n) % 6, tel: () => null, anderen: () => [] };
    if (this.lucht) R.begin(n, wat, 3, samen);
    else R.begin(n, this.hulp.wegen, this.soort === 'trekker' ? 4 : 5, samen);
    const i = this.L.size,
      [rechts, omhoog] = PLEK[i % PLEK.length].map((p) => p * (wat.r || 0)),
      a = {
        i,
        id,
        s: R.jij.s,
        o: R.jij.o || 0,
        rechts: this.lucht ? R.jij.rechts : 0,
        omhoog: 0,
        wil: [rechts, omhoog],
        v: this.lucht ? R.start : 0,
        kijk: this.lucht ? null : 0,
        rem: 0,
        rol: 0,
        neig: 0,
        baan: 0,
        kunde: wat.snel * (1 - i * 0.025),
        klaar: 0,
      };
    this.L.set(id, a);
    this.schik();
    R.zet(a, 0);
    return a;
  }
  eraf(id) {
    this.L.delete(id);
    this.schik();
  }
  schik() {
    this.R.L = [...this.L.values()];
    this.R.samen = null;
  }
  get leeg() {
    return !this.L.size;
  }
  /**
   * tijd = seconden sinds de start (min = nog wachten, null = nog niet bekend), mensen = wie er nog meer rijdt:
   * [{ ver, x, z, v }]
   */
  tik(dt, tijd, mensen = []) {
    const { R } = this,
      eerste = Math.max(-1e9, ...mensen.map((m) => m.ver));
    this.tijd = tijd;
    if (tijd === null || !this.L.size) return;
    if (this.lucht) {
      if (tijd < -WACHT) return;
      R.jij = { s: mensen.length ? eerste : R.L[0].s };
      for (const a of R.L) {
        // van naast elkaar bij de start naar een eigen lijntje door de ringen
        const k = 1 - Math.exp(-dt * (tijd < 0 ? 0 : 0.5));
        a.rechts += (a.wil[0] - a.rechts) * k;
        a.omhoog += (a.wil[1] - a.omhoog) * k;
        if (tijd >= 0) {
          R.tijd = tijd;
          R.vlieg(a, dt);
        } else {
          a.s += R.start * dt;
          R.zet(a, dt);
        }
      }
      return;
    }
    if (tijd < 0) return;
    R.tijd = tijd;
    // wie na de start blijft staan, houdt niemand op
    const M = mensen
      .filter((m) => m.v > 2 || tijd < 1.5)
      .map((m) => ({ s: m.ver, o: R.B.bij(m.x, m.z, m.ver)[1], v: m.v || 0, half: 2.2 }));
    M.sort((a, b) => b.s - a.s);
    // alleen de voorste mens telt voor hoe hard ze rijden; zonder mensen rijden ze gewoon hun eigen tempo
    R.jij = M.shift() || { s: Math.max(...R.L.map((a) => a.s)), o: 99, v: 0 };
    R.kijkUit(dt);
    if (!R.B.wat.a27) R.V = M;
    inStappen(dt, (h) => {
      for (const a of R.L) R.stuur(a, h);
    });
    for (const a of R.L) {
      const was = a.kijk;
      R.zet(a, dt);
      const krom = a.v > 1 ? Math.atan2(Math.sin(a.kijk - was), Math.cos(a.kijk - was)) / (a.v * dt || 1) : 0;
      a.stuur = (a.stuur || 0) + (klem(krom * 2.7, -0.5, 0.5) - (a.stuur || 0)) * Math.min(1, dt * 8);
    }
  }
  /** waar deze robot is, als bericht naar de anderen */
  stand(a, nu) {
    const { soort } = this;
    if (this.lucht)
      return maakStand(soort, nu, {
        x: a.x,
        y: a.y,
        z: a.z,
        kijk: a.kijk,
        neig: a.neig,
        rol: a.rol,
        vaart: a.v,
        extra: [1, 0, 0, 0],
      });
    return maakStand(soort, nu, {
      x: a.x,
      y: a.y || 0,
      z: a.z,
      kijk: a.kijk,
      vaart: a.v,
      extra:
        soort === 'fiets'
          ? [a.v > 0.4 ? 1 : 0, 0, 0, 0, 0]
          : [a.stuur || 0, a.rem, 0, soort === 'trekker' ? 1 : 0, a.toetert > this.tijd ? 1 : 0],
    });
  }
}
