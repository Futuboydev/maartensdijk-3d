// De helikopter met twee achterdeuren die echt opengaan, voor de rondvluchten. Vliegen doet hij als heli.js; hier staat alleen wat er
// aan de cabine beweegt. Het model komt uit bouw/helikopter.py.
import * as T from 'three';
import { Heli } from './heli.js';

/** zo ver gaan de deuren open, in radialen */
export const OPEN = 1.25;

export class Rondheli extends Heli {
  bouw(model) {
    super.bouw(model);
    const [voor, opzij] = model.scharnier;
    // rechts en links
    this.deuren = ['r', 'l'].map((naam, i) => {
      const k = i ? -1 : 1,
        g = new T.Group();
      g.position.set(k * opzij, 0, -voor);
      this.g.add(g);
      // de delen staan in het model op hun plek in de cabine
      for (const deel of ['deur', 'glas']) {
        const m = this.deel(deel + naam, g);
        m.position.set(-k * opzij, 0, voor);
      }
      return { g, k, open: 0 };
    });
  }
  /** wacht = er stapt iemand in of uit: dan blijft hij staan */
  stap(dt) {
    if (this.wacht && this.staat) Object.assign(this.in, { v: 0, z: 0, d: 0, h: 0 });
    super.stap(dt);
  }
  /** voor het plaatsen, want zijn schaduw draait mee */
  plaats(dt) {
    for (const d of this.deuren) d.g.rotation.y = d.k * OPEN * d.open;
    super.plaats(dt);
  }
}
