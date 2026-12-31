// De tunnels onder het spoor in Bilthoven, alleen rekenen: hoe diep ligt de weg hier, waar staat een muur en waar ligt een brug
// eroverheen. Opgemeten uit de hoogtekaart, zie bouw/tunnels.py. Wie iets vraagt, geeft zijn eigen hoogte mee: op een brug geldt
// een andere grond dan eronder.
const ONDER = -1.4, // wie lager is dan dit, loopt of rijdt onder de brug door
  STAP = 0.9, // meer dan dit kan de weg niet hoger of lager liggen dan waar je nu staat
  MUUR = 0.25, // zo dicht kom je bij een muur
  RUIM = 3,
  BANK = 0.35; // vanaf dit verschil kun je niet meer van de weg op het hogere pad

export class Tunnels {
  /** lijst = tunnels.json */
  constructor(lijst) {
    this.T = lijst.map((t) => {
      const P = t.P.map(([x, z, l, r, y, g, yf]) => ({ x, z, l, r, y, g, yf })),
        X = P.map((p) => p.x),
        Z = P.map((p) => p.z),
        L = [0];
      for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
      return {
        ...t,
        P,
        L,
        lang: L.at(-1),
        doos: [Math.min(...X) - 14, Math.min(...Z) - 14, Math.max(...X) + 14, Math.max(...Z) + 14],
      };
    });
  }
  /** de doorsnede s meter langs een tunnel: plek op de as, richting (dx, dz) en de maten uit bouw/tunnels.py */
  snede(t, s) {
    const { P, L } = t;
    let i = 0;
    while (i < P.length - 2 && L[i + 1] < s) i++;
    const f = Math.max(0, Math.min(1, (s - L[i]) / (L[i + 1] - L[i]))),
      [a, b] = [P[i], P[i + 1]],
      uit = {};
    for (const k in a) uit[k] = a[k] + (b[k] - a[k]) * f;
    // de richting draait vloeiend mee, dan sluiten de stukken muur op elkaar aan
    const om = (j) => {
        const p = P[Math.max(0, j - 1)],
          q = P[Math.min(P.length - 1, j + 1)],
          l = Math.hypot(q.x - p.x, q.z - p.z);
        return [(q.x - p.x) / l, (q.z - p.z) / l];
      },
      [u, v] = [om(i), om(i + 1)],
      dx = u[0] + (v[0] - u[0]) * f,
      dz = u[1] + (v[1] - u[1]) * f,
      l = Math.hypot(dx, dz);
    return Object.assign(uit, { dx: dx / l, dz: dz / l });
  }
  /**
   * waar je bent ten opzichte van de dichtstbijzijnde bak, of niets: t = de tunnel, s = meters erlangs, o = meters rechts van de as,
   * buiten = meters naast de bak (onder nul = erin), y = hoe diep de weg daar ligt, dek = ligt er een brug boven
   */
  bij(x, z, ruim = 0) {
    for (const t of this.T) {
      const [x0, z0, x1, z1] = t.doos;
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      let beste = null;
      for (let i = 0; i + 1 < t.P.length; i++) {
        const a = t.P[i],
          b = t.P[i + 1],
          l = t.L[i + 1] - t.L[i],
          ux = (b.x - a.x) / l,
          uz = (b.z - a.z) / l,
          s = (x - a.x) * ux + (z - a.z) * uz,
          k = Math.max(0, Math.min(l, s)),
          d = Math.hypot(x - a.x - ux * k, z - a.z - uz * k);
        if (!beste || d < beste.d)
          beste = { d, i, f: k / l, o: (z - a.z) * ux - (x - a.x) * uz, over: Math.abs(s - k) };
      }
      const { i, f, o, over } = beste,
        [a, b] = [t.P[i], t.P[i + 1]],
        m = (k) => a[k] + (b[k] - a[k]) * f;
      // voorbij het begin of het eind; in een bocht zit er tussen twee stukken een smalle kier
      if (over > 0.05 && ((i === 0 && f === 0) || (i === t.P.length - 2 && f === 1))) continue;
      const l = m('l'),
        r = m('r'),
        g = m('g'),
        buiten = Math.max(l - o, o - r);
      if (buiten > ruim) continue;
      const pad = r - g > 0.5 && o > g,
        // zoveel meter binnen de rand van een brugdek
        kap = Math.max(...t.dek.map(([u, v, dx, dz, h]) => h - Math.abs((x - u) * -dz + (z - v) * dx)));
      return {
        t,
        s: t.L[i] + (t.L[i + 1] - t.L[i]) * f,
        o,
        buiten,
        y: pad ? m('yf') : m('y'),
        rand: r - g > 0.5 ? Math.abs(o - g) : 9,
        trede: m('yf') - m('y'),
        dek: kap > 0,
        kap,
      };
    }
    return null;
  }
  /** de tunnel waar je op deze hoogte in staat, of niets; op een brug sta je er niet in */
  in(x, z, h = 0) {
    const p = this.bij(x, z);
    return p && !(p.dek && h > ONDER) ? p : null;
  }
  /** ligt hier de weg in de tunnel, of de betonnen rand ernaast: daar groeit niets */
  kaal(x, z, h = 0) {
    const p = this.bij(x, z, 0.8);
    return !!p && !(p.kap > 0.9 && h > ONDER);
  }
  /** hoogte van de weg, of niets als je hier op de gewone grond staat */
  hoogte(x, z, h) {
    return this.in(x, z, h)?.y;
  }
  /** true = hier staat een muur of een hek, false = hier ligt de weg in de tunnel, niets = vraag het de kaart */
  vast(x, z, h = 0) {
    const p = this.bij(x, z, RUIM);
    if (!p) return undefined;
    if (p.dek && h > ONDER) return undefined;
    if (p.buiten > 0)
      // vanuit de bak is alles ernaast muur; van boven staat er een hek langs de rand
      return h < -0.6 || (p.y < -0.4 && !p.dek && p.buiten < MUUR) ? true : undefined;
    if (Math.abs(p.y - h) > STAP) return true;
    if (p.y < -0.4 && p.buiten > -MUUR) return true;
    return p.trede > BANK && p.rand < MUUR;
  }
  naam(x, z, h) {
    return this.in(x, z, h)?.t.naam || '';
  }
}
