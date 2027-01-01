// De wrakken van de andere spelers. Na een total loss staat de ander er te voet naast; zijn kapotte voertuig blijft hier staan roken
// zolang het bij hem ook staat. Het is een eigen toestel, want hij kan intussen alweer in een nieuw zitten.
import { LUCHT, MAAT, Medespeler } from './medespeler.js';
import { KLEUREN, PLEK } from './samen.js';
import { Schaduwen } from './verkeer.js';

const ROOKT = 45, // tellen, net als bij jezelf: zie crash in schadebeeld.js
  ZIEN = 250, // verder weg geen rook
  ZICHT = 900,
  BEURT = 0.5; // zo vaak nakijken of het model er al is

export class Samenwrak {
  /** SD = Schadebeeld, verstopt() = nu geen andere spelers in beeld */
  constructor(M, SD, verstopt = () => false) {
    Object.assign(this, { M, SD, verstopt });
    this.L = new Map(); // nummer -> { s: stand, t: hoe oud, d: deuken, wie: Medespeler }
    this.wie = new Map(); // de toestellen blijven bewaard voor een volgende keer
    this.schaduw = new Schaduwen(M, PLEK - 1);
    M.voertuigen.add(this.schaduw.o);
    M.leven.push(this);
  }
  /** wrak = { s, t, d } of niets; geeft of dit een nieuw wrak is */
  hoor(id, wrak) {
    const was = this.L.get(id);
    if (!wrak) return (this.weg(id), false);
    if (was && Math.hypot(was.s[2] - wrak.s[2], was.s[4] - wrak.s[4]) < 1) {
      was.t = Math.max(was.t, wrak.t);
      return false;
    }
    this.weg(id);
    let wie = this.wie.get(id);
    // nummer 0: hij staat stil, net als de huizen
    if (!wie) this.wie.set(id, (wie = new Medespeler(this.M, id, 0, KLEUREN[id][2])));
    this.L.set(id, { ...wrak, wie, wacht: 0 });
    return true;
  }
  weg(id) {
    this.L.get(id)?.wie.weg();
    this.L.delete(id);
  }
  leeg() {
    for (const id of [...this.L.keys()]) this.weg(id);
  }
  /** x en z = waar jij bent */
  tik(dt, x, z) {
    for (const q of this.L.values()) {
      q.t += dt;
      if ((q.wacht -= dt) <= 0) {
        q.wacht = BEURT;
        this.zet(q);
      }
      const { v } = q.wie;
      if (v && q.t < ROOKT && Math.hypot(v.x - x, v.z - z) < ZIEN && !this.verstopt())
        this.SD.walm(dt, v, 6 + (ROOKT - q.t) * 0.6, q);
    }
  }
  /** neerzetten zoals hij bij de ander staat: motor uit en met dezelfde deuken */
  zet(q) {
    const { wie, s, d } = q;
    wie.stand(s, 0.03, true);
    const { v } = wie;
    if (!v) return;
    v.motor = false;
    if (v.U?.uDeuk && v.deuken !== d) {
      v.deuken = d;
      this.SD.deukBij(v);
    }
  }
  // ---- voor motor.js, vlak voor het tekenen ----
  bij(oog) {
    const L = [],
      dicht = this.verstopt();
    for (const { wie } of this.L.values()) {
      const { v, x, y, z, kijk, soort } = wie;
      if (!v) continue;
      const ver = Math.hypot(x - oog.x, y - oog.y, z - oog.z);
      wie.detail(!dicht && ver < ZICHT, ver);
      if (v.g.visible) L.push({ x, z, kijk, v: 0, maat: v.maten || MAAT[soort] || LUCHT[soort] });
    }
    this.schaduw.zet(L, oog);
  }
}
