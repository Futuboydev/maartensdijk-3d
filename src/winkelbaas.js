// Een winkel waar jij achter de toonbank staat, alleen rekenen: de deur, de klant die binnenkomt en wacht, en welke knop er kan.
// De bloemenwinkel, de snackbar en de
// kapper bouwen hierop. Weet niets van beeld, geluid of knoppen.

const LOOP = 1.25,
  rond = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** rekenen tussen dorp en winkel; deur = midden van de deur en u = de richting recht naar binnen */
export function maten({ x: dx, z: dz, u: [a, b] }) {
  return {
    /** hoe ver naar binnen, en hoe ver naar rechts */
    naarZaal: (x, z) => [(x - dx) * a + (z - dz) * b, -(x - dx) * b + (z - dz) * a],
    naarDorp: (l, r) => [dx + l * a - r * b, dz + l * b + r * a],
    kijk: Math.atan2(-a, -b),
  };
}

/**
 * Wat een winkel zelf doet: nieuw(nr) geeft { lijst, pad } van de volgende klant, mogelijk() geeft alles wat nu kan als
 * [wat, [diepte, rechts, van hoe ver], soort], en doe(x, z) voert het uit.
 */
export class Winkel {
  constructor(deur, vastIn) {
    this.deur = deur;
    this.maat = maten(deur);
    this.binnen = false;
    this.vast = (x, z) => vastIn(...this.maat.naarZaal(x, z));
    this.keer = 0; // hoeveel klanten je hebt geholpen
    this.geenKlant();
  }
  geenKlant(wacht = 3) {
    this.klant = null;
    this.straks = wacht;
  }
  /** wat de knop doet, of niets: [wat, soort] */
  kan(x, z) {
    if (!this.binnen) return null;
    const [l, r] = this.plek({ x, z });
    let best = null,
      ver = 9;
    for (const [wat, [a, b, d], soort] of this.mogelijk()) {
      const q = Math.hypot(l - a, r - b);
      if (q < d && q < ver) [best, ver] = [[wat, soort], q];
    }
    return best;
  }
  /** loopt langs de punten; geeft true als hij er is */
  loop(p, punten, dt, eind) {
    const doel = punten[0];
    if (!doel) {
      p.loopt = Math.max(0, p.loopt - dt * 4);
      this.draai(p, dt, eind);
      return !p.loopt;
    }
    const dl = doel[0] - p.l,
      dr = doel[1] - p.r,
      ver = Math.hypot(dl, dr),
      s = Math.min(ver, LOOP * dt);
    if (ver < 0.03) punten.shift();
    else {
      p.l += (dl / ver) * s;
      p.r += (dr / ver) * s;
      p.stap += s * 4.4;
      this.draai(p, dt, Math.atan2(dr, dl));
    }
    p.loopt = Math.min(1, p.loopt + dt * 4);
    return false;
  }
  draai(p, dt, h) {
    const om = rond(h - p.h);
    p.h = rond(p.h + Math.max(-3.4 * dt, Math.min(3.4 * dt, om)));
  }
  /**
   * Een beeld verder. s = { x, z, vx, vz }. Geeft wat er gebeurde: 'in', 'uit', 'bel' als er een klant binnenkomt en 'vraag' als hij
   * voor de toonbank staat.
   */
  tik(dt, s) {
    const { u } = this.deur,
      [l, r] = this.plek(s),
      vaart = s.vx * u[0] + s.vz * u[1],
      uit = [];
    if (!this.binnen) return l > -0.95 && l < 0.6 && Math.abs(r) < 0.7 && vaart > 0.2 ? ['in'] : uit;
    if (l < 0.5 && Math.abs(r) < 0.7 && vaart < -0.2) return ['uit'];
    const k = this.klant;
    if (!k) {
      if ((this.straks -= dt) < 0) {
        this.klant = {
          nr: this.keer,
          fase: 'komt',
          l: -1.3,
          r: 0,
          h: 0,
          stap: 0,
          loopt: 1,
          t: 0,
          ...this.nieuw(this.keer),
        };
        uit.push('bel');
      }
    } else if (k.fase === 'komt') {
      if (this.loop(k, k.pad, dt, 0)) {
        k.fase = 'wacht';
        uit.push('vraag');
      }
    } else if (k.fase === 'wacht') {
      k.t += dt;
      // hij kijkt mee waar jij loopt, behalve als hij zit
      if (!k.zit) this.draai(k, dt, Math.max(-1.6, Math.min(1.6, Math.atan2(r - k.r, l - k.l))) * 0.6);
    } else if (k.fase === 'weg') {
      this.loop(k, k.weg, dt, Math.PI);
      if (!k.weg.length) this.geenKlant(4);
    }
    return uit;
  }
  plek(s) {
    return this.maat.naarZaal(s.x, s.z);
  }
  /** plek en kijkrichting vlak achter of voor de deur */
  bijDeur(binnen) {
    const { kijk } = this.maat,
      [x, z] = this.maat.naarDorp(binnen ? 0.95 : -1.5, 0);
    return { x, z, kijk: binnen ? kijk : kijk + Math.PI };
  }
  dichtbij(x, z) {
    const [l, r] = this.maat.naarZaal(x, z);
    return !this.binnen && l < 0.6 && Math.hypot(l, r) < 8;
  }
}
