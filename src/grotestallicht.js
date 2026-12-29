// Het licht in de grote stal. De zon draait, dus bouw/grotestal.py rekende het in delen uit: de hemel, de zon van drie kanten en
// op het dak, en de lampen. Hier worden ze opgeteld voor de zon van dit moment. Weet niets van beeld.
const VOL = 7.7, // sterkte van de zon waar de delen voor gemaakt zijn, groen uit uZonkleur
  KLEIN = 0.02; // zoveel mag de zon draaien of sterker worden voordat het opnieuw moet

export class Stallicht {
  /** d = grotestal_licht.bin, m = licht uit grotestal.json, stal = Grotestal */
  constructor(d, m, stal) {
    const [ns, nz, nl] = m.maat,
      n = ns * nz * nl;
    Object.assign(this, { m, stal, n });
    /** maten van het vak dat de shader leest: vier plakken boven elkaar, zie glsl.js */
    this.maat = [ns, nz * 4, nl];
    this.A = new Uint8Array(n * 16);
    this.delen = Object.fromEntries(m.delen.map((b, i) => [b, d.subarray(i * n * 6, (i + 1) * n * 6)]));
    const binnen = d.subarray(m.delen.length * n * 6),
      { lamp } = this.delen;
    /** waar vakje i begint in plak p */
    this.naar = (i, p) => (Math.floor(i / (ns * nz)) * 3 * nz * ns + p * nz * ns + i) * 4;
    for (let i = 0; i < n; i++) {
      const c = this.naar(i, 2),
        e = this.naar(i, 3);
      for (let k = 0; k < 4; k++) this.A[c + k] = lamp[k * n + i];
      this.A[e] = lamp[4 * n + i];
      this.A[e + 1] = lamp[5 * n + i];
      this.A[this.naar(i, 1) + 3] = binnen[i];
    }
    this.som = new Float32Array(n * 6);
  }
  /** hoe sterk elk deel van de zon telt, voor zonrichting z (three.js) */
  gewicht({ x, y, z }) {
    const { sx, sz, lx, lz } = this.stal,
      { west, oost, zuid } = this.m.zon,
      s = x * sx + z * sz,
      l = x * lx + z * lz;
    return {
      west: Math.max(0, s / west[0]),
      oost: Math.max(0, s / oost[0]),
      zuid: Math.max(0, l / zuid[1]),
      dak: Math.max(0, y),
    };
  }
  /**
   * Telt alles op als er genoeg veranderd is, en geeft dan true. zon = richting, kleur = van de zon en hemel = van het
   * strooilicht (rood, groen, blauw), nat = hoe hard het regent
   */
  bij(zon, kleur, hemel, nat = 0) {
    const vaart = (kleur.y * (1 - 0.95 * nat)) / VOL / hemel.y,
      nu = [zon.x * vaart, zon.y * vaart, zon.z * vaart];
    if (this.was?.every((v, i) => Math.abs(v - nu[i]) < KLEIN)) return false;
    this.was = nu;
    const { A, n, som, delen, naar } = this,
      { warm } = this.m,
      W = this.gewicht(zon);
    som.set(delen.hemel);
    let rood = 0,
      alles = 0;
    for (const b in W) {
      const f = W[b] * vaart,
        d = delen[b];
      if (f < 0.004) continue;
      let q = 0;
      for (let i = 0; i < som.length; i++) {
        som[i] += d[i] * f;
        q += d[i];
      }
      rood += q * f * warm[b];
      alles += q * f;
    }
    // hoeveel roder dan het licht buiten: zon die binnen rondkaatst is warmer dan de hemel
    const tint = alles ? ((rood / alles) * kleur.x * hemel.z) / (kleur.z * hemel.x) : 1;
    for (let i = 0; i < n; i++) {
      const a = naar(i, 0),
        b = a + this.maat[0] * (this.maat[1] / 4) * 4,
        zuiver = delen.hemel[i] + delen.hemel[n + i] + delen.hemel[2 * n + i] + delen.hemel[4 * n + i],
        heel = som[i] + som[n + i] + som[2 * n + i] + som[4 * n + i] || 1,
        r = (zuiver * warm.hemel + (heel - zuiver) * tint) / heel;
      for (let k = 0; k < 4; k++) A[a + k] = Math.min(255, som[k * n + i]);
      A[b] = Math.min(255, som[4 * n + i]);
      A[b + 1] = Math.min(255, som[5 * n + i]);
      A[b + 2] = 255 * (0.5 + 0.5 * Math.max(-1, Math.min(1, Math.sqrt(r) - 1)));
    }
    return true;
  }
}
