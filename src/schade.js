// Schade na een botsing: deuken in je eigen voertuig en in geparkeerde auto's, en palen, borden en hekken die omgaan. Hier
// staat wat er gebeurt; hoe dat eruitziet staat in schadebeeld.js.
import { welk } from './conditie.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  VAK = 8, // meter, om snel te vinden wat er in de buurt staat
  // vanaf deze vaart (m/s) gaat het om, en zoveel vaart kost dat
  OM = {
    paaltje: [3.5, 0.06],
    bord: [3.5, 0.07],
    naambord: [3.5, 0.07],
    bak: [3.5, 0.1],
    kombord: [6, 0.14],
    brievenbus: [6, 0.18],
    lamp: [9, 0.3],
  },
  HEK = 5.5, // zo hard moet je tegen een hek of schutting rijden
  GAT = 1.25, // meter naar elke kant
  TERUG = 90, // zoveel tellen later staat alles er weer, als je er niet bij bent
  VER = 110,
  GATEN = 6, // meer past er niet in het beeld, zie wereld.js
  VERS = 6, // zo lang na de klap van een ander zie je het nog vallen
  DEUKEN = 6,
  RUST = 0.8, // zoveel tellen na een klap in de lucht telt de volgende pas
  // zo hard ergens recht tegenaan (m/s) en hij is meteen niet meer te maken; een trekker haalt dat niet
  TOTAAL = {
    auto: 33,
    vrachtwagen: 30,
    bak_kast: 30,
    bak_kipper: 30,
    bak_laadbak: 30,
    motorfiets: 25,
    heli: 22,
    chinook: 22,
    f35: 22,
  },
  LICHT = 0.16; // zachter dan dit is aantikken: geen schade

/** wat een klap kost, van 0 tot 1; een trekker kan meer hebben dan een auto */
export const kosten = (k, soort) =>
  k < LICHT ? 0 : (k - LICHT) * (soort === 'trekker' || soort === 'hakselaar' ? 0.22 : 0.42);

/** is dit voorbij? Van één keer heel hard, of omdat alle klappen samen te veel zijn */
export const totaal = (v, vaart = 0) => (v.schade || 0) >= 1 || vaart >= (TOTAAL[welk(v)] ?? Infinity);

/** met veel schade trekt hij minder goed; hij rijdt altijd nog */
export const trek = (schade) => 1 - 0.45 * klem((schade - 0.5) * 2, 0, 1);

export class Schade {
  /**
   * M is het dorp. op = wat de rest ervan merkt: om(ding, dx, dz, vaart), op(ding) als het er weer staat, hek(gat), auto(ding,
   * x, y, z, k) voor een geparkeerde auto en deuk(voertuig) als jouw deuken veranderen
   */
  constructor(M, op = {}) {
    this.M = M;
    this.op = op;
    this.stuk = []; // wat er om ligt: { i, soort, cellen, t }
    this.gaten = []; // in hekken: { x, z, cellen, t }
    this.vakken = new Map();
    this.lijsten = 0;
    this.v0 = 0; // hoe hard je ging net voor een klap
    this.aan = true;
    this.klok = 0;
  }
  /** alles wat om kan en alle geparkeerde auto's, per vak; er komt later nog land bij met zijn eigen dingen */
  zoekvak() {
    const { L } = this.M.D;
    if (this.lijsten === L.length) return;
    const gehad = (this.gehad ||= new Set());
    for (const q of L.slice(this.lijsten)) {
      if ((!OM[q.naam] && q.naam !== 'auto') || gehad.has(q.l)) continue;
      gehad.add(q.l);
      for (const i of q.l) {
        const k = Math.floor(i[0] / VAK) + ',' + Math.floor(i[1] / VAK);
        if (!this.vakken.has(k)) this.vakken.set(k, []);
        this.vakken.get(k).push({ i, soort: q.naam, lijst: q });
      }
    }
    this.lijsten = L.length;
  }
  *bij(x, z, ver) {
    this.zoekvak();
    const [a, b, c, d] = [x - ver, x + ver, z - ver, z + ver].map((q) => Math.floor(q / VAK));
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) yield* this.vakken.get(i + ',' + j) || [];
  }
  /** voordat het voertuig beweegt: wat om kan, gaat om nog voor hij ertegenaan stilvalt */
  voor(v, dt) {
    this.v0 = v.v;
    if (!this.aan || v.lucht || !v.voet || Math.abs(v.v) < 3.5 || v.wat?.soepel || v.hop > 1) return;
    const [hb, hl] = v.voet,
      s = Math.sin(v.kijk),
      c = Math.cos(v.kijk),
      stap = Math.abs(v.v) * Math.max(dt, 1 / 60) + 0.35;
    for (const q of this.bij(v.x, v.z, hl + stap)) {
      const w = OM[q.soort];
      if (!w || q.om || Math.abs(v.v) < w[0]) continue;
      const dx = q.i[0] - v.x,
        dz = q.i[1] - v.z,
        opzij = dx * c - dz * s,
        voor = -(dx * s + dz * c) * Math.sign(v.v);
      if (Math.abs(opzij) > hb + 0.14 || voor < 0 || voor > hl + stap) continue;
      if (Math.abs(v.h || 0) > 2) continue; // op het viaduct rijd je eroverheen
      this.gaatOm(q, v, opzij, Math.sign(v.v));
      v.v *= 1 - w[1];
    }
  }
  gaatOm(q, v, opzij, kant) {
    const vaart = Math.abs(v.v),
      // hij valt met je mee, en een beetje naar de kant waar je hem raakt
      hoek = v.kijk - klem(opzij, -1, 1) * 0.5 * kant,
      dx = -Math.sin(hoek) * kant,
      dz = -Math.cos(hoek) * kant;
    this.leg(q, dx, dz, vaart);
    const k = klem((vaart * OM[q.soort][1]) / 4, 0.12, 0.6);
    this.deuk(v, [klem(opzij, -v.voet[0], v.voet[0]), 0.55, -v.voet[1] * kant], k * 0.6);
    this.erbij(v, k * 0.1);
    v.schok = Math.max(v.schok || 0, k);
    v.opStoot?.(k, true);
  }
  /** het ligt om. van = het nummer van de speler die het deed, niets als jij het was; t = hoe lang geleden */
  leg(q, dx, dz, vaart, van, t = 0) {
    q.om = { schaal: q.i[3], cellen: this.vrij(q.i[0], q.i[1], 0.3), t, dx, dz, vaart, van };
    this.stuk.push(q);
    q.i[3] = 0;
    this.M.D.ververs(q.i);
    this.op.om?.(q, dx, dz, vaart);
  }
  /**
   * Wat een andere speler heeft omgereden, zie samenschade.js. Zolang hij het noemt, blijft het liggen; daarna komt het terug als jij
   * er niet bij bent. Een plek waar bij jou niets staat, telt niet.
   */
  vanAnder(id, { om, hek }) {
    const nog = new Set();
    for (const [x, z, dx, dz, vaart, t] of om)
      for (const q of this.bij(x, z, 1)) {
        if (!OM[q.soort] || Math.hypot(q.i[0] - x, q.i[1] - z) > 0.1) continue;
        nog.add(q);
        if (!q.om) this.leg(q, dx, dz, vaart, id, t);
        else if (q.om.van === id) q.om.t = Math.min(q.om.t, TERUG / 2);
        break;
      }
    for (const q of this.stuk) if (q.om.van === id && !nog.has(q)) q.om.t = Math.max(q.om.t, TERUG);
    for (const [x, z, dx, dz, vaart, t] of hek) {
      const al = this.gaten.find((g) => Math.hypot(g.x - x, g.z - z) < 0.1);
      if (al) {
        nog.add(al);
        if (al.van === id) al.t = Math.min(al.t, TERUG / 2);
        continue;
      }
      const p = this.gaten.length < GATEN && this.M.W?.hekBij(x, z, 0.7);
      if (!p) continue;
      const [, , lx, lz, laag] = p,
        g = {
          x,
          z,
          dx,
          dz,
          lx,
          lz,
          laag,
          vaart,
          cellen: this.vrij(x, z, GAT, [lx, lz]),
          t: Math.min(t, TERUG / 2),
          van: id,
        };
      this.gaten.push(g);
      nog.add(g);
      // wat al een tijd stuk is, vliegt niet nog eens in het rond
      this.op.hek?.(t < VERS ? g : null, this.gaten);
    }
    for (const g of this.gaten) if (g.van === id && !nog.has(g)) g.t = Math.max(g.t, TERUG);
  }
  /** maakt de botsingskaart hier leeg; geeft wat er stond */
  vrij(x, z, straal, langs) {
    const { bots, I } = this.M.terrein,
      [x0, y0, w, h, r] = I.h,
      rij = Math.ceil(w / 8),
      n = Math.ceil(straal / r),
      i0 = Math.floor((x - x0) / r),
      j0 = Math.floor((-z - y0) / r),
      uit = [];
    for (let j = j0 - n; j <= j0 + n; j++)
      for (let i = i0 - n; i <= i0 + n; i++) {
        if (i < 0 || j < 0 || i >= w || j >= h) continue;
        const dx = (i + 0.5) * r + x0 - x,
          dz = -((j + 0.5) * r + y0) - z;
        // van een hek alleen het hek zelf, niet wat er vlak naast staat
        if (Math.hypot(dx, dz) > straal || (langs && Math.abs(dx * langs[1] - dz * langs[0]) > 0.45)) continue;
        const b = j * rij + (i >> 3),
          m = 1 << (i & 7);
        if (!(bots[b] & m)) continue;
        bots[b] &= ~m;
        uit.push([b, m]);
      }
    return uit;
  }
  /** een klap van k (0 tot 1) tegen iets dat blijft staan, of tegen een hek of een andere auto */
  klap(v, k) {
    if (!this.aan || v.wat?.soepel || v.total) return;
    const vaart = v.raakvaart || 0;
    v.raakvaart = 0;
    if (v.lucht) return this.luchtklap(v, k, vaart);
    const p = this.raakpunt(v);
    if (p) {
      const { x, z, a, b } = p,
        gat = Math.abs(this.v0) >= HEK && this.hek(v, x, z);
      if (gat) {
        k *= 0.5;
        // je vliegt erdoorheen, maar het remt flink
        v.v = this.v0 * 0.6;
        v.vz = v.draai = 0;
        v.schade = Math.min(0.99, (v.schade || 0) + kosten(k, v.soort));
        this.deuk(v, [a, 0.6, b], k);
        return;
      } else if (k >= LICHT) this.geparkeerd(v, x, z, k);
      this.deuk(v, [a, 0.6, b], k);
    }
    this.erbij(v, kosten(k, v.soort), vaart);
  }
  /** een harde landing, een boom of een dak. Schuren geeft elk beeld een stoot, dus daarna telt hij even niet */
  luchtklap(v, k, vaart) {
    if (k < LICHT || this.klok < (v.klapNa || 0)) return;
    v.klapNa = this.klok + RUST;
    const [hb, hl] = v.voet,
      n = v.deuken?.length || 0,
      kant = n % 2 ? -1 : 1;
    this.deuk(v, [hb * 0.55 * kant, v.pos.y <= v.grond + 0.1 ? 0.5 : 1.3, -hl * (n % 3 ? 0.35 : 0.75)], k);
    this.erbij(v, kosten(k, v.soort), vaart);
  }
  /** waar raakt hij iets? In de wereld, en op het voertuig zelf: a naar rechts, b naar achteren */
  raakpunt(v) {
    const was = v.geraakt,
      s = Math.sin(v.kijk),
      c = Math.cos(v.kijk),
      kant = Math.sign(this.v0) || 1;
    let beste = null;
    for (const d of [0.12, 0.3])
      for (const h of [0, 0.7, -0.7, 1.5, -1.5]) {
        if (beste) break;
        const w = v.kijk + h,
          raak = v.vast(v.x - Math.sin(w) * d * kant, v.z - Math.cos(w) * d * kant, v.kijk);
        if (raak.length) beste = [0, 1].map((n) => raak.reduce((t, q) => t + q[n], 0) / raak.length);
      }
    const wie = v.geraakt;
    v.geraakt = was;
    if (!beste) return null;
    const [a, b] = beste;
    return { a, b, wie, x: v.x + c * a + s * b, z: v.z - s * a + c * b };
  }
  /** staat hier een hek of schutting waar je doorheen kunt? Dan komt er een gat in */
  hek(v, x, z) {
    const kant = Math.sign(this.v0) || 1,
      dx = -Math.sin(v.kijk) * kant,
      dz = -Math.cos(v.kijk) * kant,
      { M } = this,
      p = M.W?.hekBij(x + dx * 0.2, z + dz * 0.2, 0.7);
    if (!p) return false;
    // het gat komt midden voor de auto; wie er alleen langs schuurt, gaat er niet doorheen
    const [px, pz, lx, lz, laag] = p,
      haaks = dx * -lz + dz * lx;
    if (Math.abs(haaks) < 0.45) return false;
    const t = ((px - v.x) * -lz + (pz - v.z) * lx) / haaks,
      gx = v.x + dx * t,
      gz = v.z + dz * t;
    if (t < 0 || t > v.voet[1] + 2) return false;
    // erachter moet het vrij zijn: een huis of een heg geeft niet mee
    for (const d of [1.4, 1.8, 2.2]) if (M.vast(gx + dx * d, gz + dz * d, v.h)) return false;
    const gat = {
      x: gx,
      z: gz,
      dx,
      dz,
      lx,
      lz,
      laag,
      vaart: Math.abs(this.v0),
      cellen: this.vrij(gx, gz, GAT, [lx, lz]),
      t: 0,
    };
    this.gaten.push(gat);
    // is het vol, dan gaat eerst een gat van een ander weer dicht
    if (this.gaten.length > GATEN) {
      const n = Math.max(
        0,
        this.gaten.findIndex((g) => g.van !== undefined),
      );
      this.dicht(this.gaten.splice(n, 1)[0]);
    }
    this.op.hek?.(gat, this.gaten);
    return true;
  }
  dicht(g) {
    for (const [b, m] of g.cellen) this.M.terrein.bots[b] |= m;
  }
  /** een geparkeerde auto krijgt een deuk en schuift een stukje op */
  geparkeerd(v, x, z, k) {
    for (const q of this.bij(x, z, 3)) {
      if (q.soort !== 'auto') continue;
      const [ax, az, r] = q.i,
        c = Math.cos(r),
        s = Math.sin(r),
        dx = x - ax,
        dz = z - az;
      // het model kijkt langs x
      if (Math.abs(dx * c - dz * s) > 2.35 || Math.abs(dx * s + dz * c) > 1.2) continue;
      const kant = Math.sign(this.v0) || 1,
        ver = klem(k * 0.16, 0, 0.12 - (q.schoof || 0));
      q.schoof = (q.schoof || 0) + ver;
      q.i[0] -= Math.sin(v.kijk) * ver * kant;
      q.i[1] -= Math.cos(v.kijk) * ver * kant;
      this.M.D.ververs(q.i, ax, az);
      this.op.auto?.(q, x, 0.55, z, k);
      return q;
    }
    return null;
  }
  /** een deuk op het voertuig zelf: [opzij, hoog, naar achteren] */
  deuk(v, [a, y, b], k) {
    if (k < LICHT * 0.6) return;
    const D = (v.deuken ||= []),
      diep = klem(k * 0.3, 0.04, 0.2),
      al = D.find((d) => Math.hypot(d[0] - a, d[2] - b) < 0.35);
    if (al) al[3] = Math.min(0.24, al[3] + diep * 0.5);
    else if (D.push([a, y, b, diep]) > DEUKEN) D.splice(D.indexOf(D.reduce((p, q) => (q[3] < p[3] ? q : p))), 1);
    this.op.deuk?.(v);
  }
  /** v.total = dit komt niet meer goed; het spel haalt je er een beeld later uit, zie crash.js */
  erbij(v, n, vaart) {
    v.schade = klem((v.schade || 0) + n, 0, 1);
    v.total = totaal(v, vaart);
  }
  heel(v) {
    v.schade = 0;
    v.deuken = [];
    this.op.deuk?.(v);
  }
  /** zet terug wat lang genoeg om ligt en ver weg is */
  tik(dt, x, z) {
    this.klok += dt;
    this.stuk = this.stuk.filter((q) => {
      q.om.t += dt;
      if (q.om.t < TERUG || Math.hypot(q.i[0] - x, q.i[1] - z) < VER) return true;
      q.i[3] = q.om.schaal;
      for (const [b, m] of q.om.cellen) this.M.terrein.bots[b] |= m;
      q.om = null;
      this.M.D.ververs(q.i);
      this.op.op?.(q);
      return false;
    });
    const n = this.gaten.length;
    this.gaten = this.gaten.filter((g) => {
      g.t += dt;
      if (g.t < TERUG || Math.hypot(g.x - x, g.z - z) < VER) return true;
      this.dicht(g);
      return false;
    });
    if (n !== this.gaten.length) this.op.hek?.(null, this.gaten);
  }
}
