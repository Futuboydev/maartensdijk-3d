// Drones onderscheppen met de F-35: de golven, hoe een drone vliegt en uitwijkt, het zoeken van een doel, raketten, het kanon en de
// sterren. Weet niets van beeld, geluid of geld. Wat een drone mist, geeft hij door als inslag; wat daar gebeurt zegt verdwaald.js.
export const GOLVEN = [
  { drones: 4, tijd: 110, vaart: 45, wijkt: 0 },
  { drones: 6, tijd: 140, vaart: 55, wijkt: 0.5 },
  { drones: 8, tijd: 170, vaart: 65, wijkt: 1 },
];
const TOTAAL = GOLVEN.reduce((n, g) => n + g.drones, 0);
/** wat er onder het toestel hangt. ver = tot hier zoekt hij een doel, draai = hoe scherp hij kan sturen in rad/s */
export const WAPENS = {
  amraam: { naam: 'AIM-120', aantal: 4, ver: 4000, top: 640, draai: 1.7 },
  sidewinder: { naam: 'AIM-9X', aantal: 2, ver: 2200, top: 540, draai: 3 },
  kanon: { naam: 'GAU-22/A', aantal: 180, ver: 900, top: 950 },
};
/** middens boven de velden rond het dorp */
export const PLEKKEN = [
  [900, -700],
  [1100, 1100],
  [300, 1500],
].map(([x, z]) => ({ x, z }));
const SPAN = 9, // zo dichtbij raak je hem met je eigen toestel, in meter
  RAKET_RAAK = 11, // zo dichtbij ontploft een raket
  KOGEL_RAAK = 6,
  TAAI = 5, // kogels
  PER_TEL = 30, // schoten
  SPREID = 0.005,
  LOCK = 0.7, // zo lang moet een doel voor je neus blijven, in seconden
  DICHTBIJ = 700, // hier neemt het kanon het over
  PAUZE = 4,
  LAAG = 110, // lager komt een drone niet
  ZAKT = 0.25; // zo snel buigt een raket zonder doel naar de grond
const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  ver = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
// Eerste contact in deze stap. Doelen zijn ellipsoïden, met een eigen straal per as.
// Ook een doel dat tussen twee beelden beweegt telt mee.
export function eerste(q, dt, grond, doelen) {
  const dx = q.vx * dt,
    dy = q.vy * dt,
    dz = q.vz * dt;
  let t = Infinity,
    doelwit;
  for (const d of doelen) {
    if (d.af) continue;
    const { rx, ry, rz } = d;
    const a = (dx - (d.vx || 0) * dt) / rx,
      b = (dy - (d.vy || 0) * dt) / ry,
      c = (dz - (d.vz || 0) * dt) / rz,
      x = (q.x - d.x) / rx - a,
      y = (q.y - d.y) / ry - b,
      z = (q.z - d.z) / rz - c;
    const breed = Math.max(rx, rz);
    if (Math.abs(x) > breed / rx + Math.abs(a) || Math.abs(z) > breed / rz + Math.abs(c)) continue;
    const cos = Math.cos(d.kijk || 0),
      sin = Math.sin(d.kijk || 0),
      u = a * cos - (c * sin * rz) / rx,
      w = c * cos + (a * sin * rx) / rz,
      p = x * cos - (z * sin * rz) / rx,
      k = z * cos + (x * sin * rx) / rz;
    const l = u * u + b * b + w * w,
      h = p * u + y * b + k * w,
      r = p * p + y * y + k * k - 1,
      disc = h * h - l * r;
    if (r > 0 && (h >= 0 || disc < 0 || !l)) continue;
    const f = r <= 0 ? 0 : (-h - Math.sqrt(disc)) / l;
    if (f <= 1 && f < t) {
      t = f;
      doelwit = d;
    }
  }
  const punt = (f) => ({ x: q.x + (f - 1) * dx, y: q.y + (f - 1) * dy, z: q.z + (f - 1) * dz });
  if (Math.min(q.y, q.y - dy) < 120) {
    // De hoogtekaart bevat ook de daken. Verfijn bij het eerste volle vak.
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) * 2));
    const onder = (f) => q.y + (f - 1) * dy <= grond(q.x + (f - 1) * dx, q.z + (f - 1) * dz);
    for (let i = 0; i <= n; i++) {
      let hi = Math.min(i / n, t);
      if (onder(hi)) {
        let lo = Math.max(0, (i - 1) / n);
        for (let j = 0; j < 7; j++) {
          const m = (lo + hi) / 2;
          if (onder(m)) hi = m;
          else lo = m;
        }
        return punt(hi);
      }
      if (hi === t) break;
    }
  }
  return doelwit ? { ...punt(t), doelwit } : null;
}

export class Drones {
  /** grond(x, z) = hoogte van wat er staat */
  constructor(kans = Math.random, grond = () => 0) {
    Object.assign(this, { kans, grond });
    this.kies = null; // 'raket' of 'kanon' als de vlieger zelf kiest, anders het beste voor de afstand
    this.vul();
    this.rust();
  }
  rust() {
    this.gast = false; // een ander rekent uit hoe ze vliegen, zie samendrones.js
    this.spel = 0; // nummer van deze missie
    this.mijn = new Set(); // nummers van de drones die jij neerhaalde
    this.af = new Set(); // en van allemaal
    this.teller = 0;
    this.aan = this.klaar = false;
    this.golf = -1;
    this.drones = [];
    this.raketten = [];
    this.kogels = [];
    this.neer = 0;
    this.doel = null;
    this.lock = this.rond = this.pauze = this.tijd = 0;
    this.vast = false;
  }
  vul() {
    this.over = Object.fromEntries(Object.entries(WAPENS).map(([k, w]) => [k, w.aantal]));
  }
  /** zoveel raketten hangen er nog */
  get stuks() {
    return this.over.amraam + this.over.sidewinder;
  }
  get vol() {
    return Object.entries(WAPENS).every(([k, w]) => this.over[k] === w.aantal);
  }
  /** geen drones om achteraan te gaan: dan gaat elk schot rechtdoor */
  get vrij() {
    return !this.aan || this.klaar;
  }
  /** het volgende wapen: zelf laten kiezen, raketten, kanon */
  wissel() {
    return (this.kies = { raket: 'kanon', kanon: null }[this.kies] ?? (this.kies ? null : 'raket'));
  }
  start(nr) {
    this.rust();
    this.vul();
    this.aan = true;
    this.spel = 1 + Math.floor(Math.random() * 1e9);
    this.plek = PLEKKEN[nr ?? Math.floor(this.kans() * PLEKKEN.length)];
    this.volgende();
    return this.plek;
  }
  volgende() {
    const g = GOLVEN[++this.golf],
      van = GOLVEN.slice(0, this.golf).reduce((n, q) => n + q.drones, 0);
    this.tijd = g.tijd;
    this.vul();
    for (let i = 0; i < g.drones; i++) {
      const w = (i / g.drones) * 2 * Math.PI + this.kans(),
        r = 450 + this.kans() * 650,
        x = this.plek.x + Math.cos(w) * r,
        z = this.plek.z + Math.sin(w) * r;
      this.drones.push({
        i: van + i,
        ...{ x, z, y: 190 + this.kans() * 170, r, kijk: 0, rol: 0, neig: 0, vx: 0, vy: 0, vz: 0 },
        ...{ hoog: 190 + this.kans() * 170, kant: this.kans() < 0.5 ? 1 : -1, fase: this.kans() * 6, leven: TAAI },
      });
      const d = this.drones.at(-1);
      d.kijk = Math.atan2(-(x - this.plek.x), -(z - this.plek.z)) + (d.kant * Math.PI) / 2;
    }
  }
  get sterren() {
    const k = this.neer / TOTAAL;
    return k >= 0.9 ? 3 : k >= 0.6 ? 2 : k >= 0.3 ? 1 : 0;
  }
  /** het wapen dat nu schiet: wat de vlieger koos, of anders wat het beste past */
  get wapen() {
    const { over, doel, kies } = this,
      d = doel ? this.afstand : Infinity;
    if (kies === 'kanon' || (!kies && this.vrij && over.kanon)) return 'kanon';
    if (kies === 'raket' && !this.stuks) return 'amraam';
    if (kies === 'raket')
      return over.sidewinder && (d < WAPENS.sidewinder.ver * 0.7 || !over.amraam) ? 'sidewinder' : 'amraam';
    if (over.kanon && d < DICHTBIJ) return 'kanon';
    if (over.sidewinder && (d < WAPENS.sidewinder.ver * 0.7 || !over.amraam)) return 'sidewinder';
    return over.amraam ? 'amraam' : 'kanon';
  }
  /** j = het toestel: plek, vaart en de richting van de neus; vuur = de knop is in. Geeft wat er gebeurde */
  tik(dt, j, vuur) {
    const uit = [];
    if (this.vrij) this.doel = null;
    if (!this.aan) {
      if (j) this.schiet(dt, j, vuur, uit);
      this.was = vuur;
      this.projectielen(dt, uit);
      return uit;
    }
    if (this.gast) this.volgen(dt, j, uit);
    else this.vliegen(dt, j, uit);
    if (j) {
      this.zoek(dt, j, uit);
      this.schiet(dt, j, vuur, uit);
    } else this.doel = null;
    this.was = vuur;
    this.projectielen(dt, uit);
    this.drones = this.drones.filter((d) => !d.af);
    if (this.doel?.af) this.doel = null;
    if (this.klaar) return uit;
    this.tijd = Math.max(0, this.tijd - dt);
    if (this.gast) return uit;
    if (!this.drones.length) {
      this.pauze += dt;
      if (this.golf === GOLVEN.length - 1) {
        this.klaar = true;
        uit.push(['klaar', this.sterren]);
      } else if (this.pauze > PAUZE) {
        this.pauze = 0;
        this.volgende();
        uit.push(['golf', this.golf]);
      }
    }
    return uit;
  }
  vliegen(dt, j, uit) {
    const g = GOLVEN[Math.max(0, this.golf)],
      { plek } = this;
    for (const d of this.drones) {
      d.fase += dt;
      const dx = d.x - plek.x,
        dz = d.z - plek.z,
        r = Math.hypot(dx, dz) || 1,
        naarBuiten = Math.atan2(-dx, -dz),
        // rond het midden blijven cirkelen, en als de tijd om is recht ervandoor
        wil = this.tijd ? naarBuiten + d.kant * (Math.PI / 2 + klem((r - d.r) / 300, -0.8, 0.8)) : naarBuiten,
        gejaagd = this.raketten.some((q) => q.doel === d) || (j && ver(d, j) < 600),
        zwenk = gejaagd ? Math.sin(d.fase * 2.2) * 0.55 * g.wijkt : 0,
        draai = klem(hoekje(wil - d.kijk) * 0.9, -0.4, 0.4) + zwenk,
        vaart = g.vaart * (this.tijd ? 1 : 1.7),
        bodem = this.grond(d.x, d.z) + LAAG,
        hoog = Math.max(bodem, d.hoog + Math.sin(d.fase * 0.5) * 25 + (this.tijd ? 0 : 200));
      d.draai = draai;
      d.kijk += draai * dt;
      d.rol += (klem(draai * 1.6, -1.1, 1.1) - d.rol) * Math.min(1, dt * 4);
      d.vx = -Math.sin(d.kijk) * vaart;
      d.vz = -Math.cos(d.kijk) * vaart;
      d.vy = klem((hoog - d.y) * 0.4, -10, 14);
      d.neig = Math.atan2(d.vy, vaart);
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (this.geramd(d, j, uit)) continue;
      if (!this.tijd && r > 2600) {
        d.af = true;
        uit.push(['weg', d]);
      }
    }
  }
  geramd(d, j, uit) {
    if (!j || ver(d, j) >= SPAN) return false;
    this.haalNeer(d, uit);
    uit.push(['bots', d]);
    return true;
  }
  /** de drones van een ander: rechtdoor of in dezelfde bocht, tot hij vertelt waar ze echt zijn */
  volgen(dt, j, uit) {
    const k = Math.min(1, dt * 4);
    for (const d of this.drones) {
      const vaart = Math.hypot(d.vx, d.vz);
      d.kijk += d.draai * dt;
      [d.vx, d.vz] = [-Math.sin(d.kijk) * vaart, -Math.cos(d.kijk) * vaart];
      const fout = d.fout.map((q) => q * k);
      d.fout = d.fout.map((q, i) => q - fout[i]);
      d.x += d.vx * dt + fout[0];
      d.y += d.vy * dt + fout[1];
      d.z += d.vz * dt + fout[2];
      this.geramd(d, j, uit);
    }
  }
  haalNeer(d, uit) {
    if (d.af) return;
    d.af = true;
    this.neer++;
    this.mijn.add(d.i);
    this.af.add(d.i);
    uit.push(['raak', d]);
  }
  /** een ander haalde drone nummer i neer; geeft hem terug als je hem hier nog zag */
  doorAnder(i) {
    if (this.af.has(i)) return null;
    this.af.add(i);
    this.neer++;
    const d = this.drones.find((q) => q.i === i && !q.af);
    if (d) d.af = true;
    this.drones = this.drones.filter((q) => q !== d);
    if (this.doel === d) this.doel = null;
    return d;
  }
  /** hoe ver een punt naast de neus ligt: opzij en omhoog, in radialen */
  naast(j, d) {
    const [x, y, z] = [d.x - j.x, d.y - j.y, d.z - j.z];
    return [
      hoekje(Math.atan2(-x, -z) - Math.atan2(-j.nx, -j.nz)),
      Math.atan2(y, Math.hypot(x, z)) - Math.asin(klem(j.ny, -1, 1)),
    ];
  }
  zoek(dt, j, uit) {
    let best = null,
      punten = Infinity;
    for (const d of this.drones) {
      if (d.af) continue;
      const [a, b] = this.naast(j, d),
        weg = ver(d, j);
      // wat al een raket achter zich heeft, mag even wachten; het gekozen doel springt niet heen en weer
      let p = Math.abs(a) * 2 + Math.abs(b) + weg / 2500;
      if (this.raketten.some((q) => q.doel === d)) p += 9;
      if (d === this.doel) p -= 0.35;
      if (p < punten) [best, punten] = [d, p];
    }
    if (best !== this.doel) {
      this.doel = best;
      this.lock = 0;
      this.vast = false;
    }
    if (!best) return;
    this.afstand = ver(best, j);
    const w = WAPENS[this.wapen],
      [a, b] = this.naast(j, best),
      voor = Math.abs(a) < 0.42 && Math.abs(b) < 0.6 && this.afstand < w.ver;
    this.lock = klem(this.lock + (voor ? dt / LOCK : -dt * 3), 0, 1);
    const vast = this.lock === 1;
    if (vast && !this.vast) uit.push(['lock', best]);
    this.vast = vast;
  }
  schiet(dt, j, vuur, uit) {
    const w = this.wapen,
      { doel, over } = this;
    if (w === 'kanon') {
      this.rond = vuur ? this.rond + dt * PER_TEL : 0;
      if (vuur && !this.was) this.rond = 1;
      if (vuur && !over.kanon) {
        if (!this.was) uit.push(['leeg', { wapen: w }]);
        return;
      }
      for (; this.rond >= 1 && over.kanon; this.rond--) {
        over.kanon--;
        this.kogel(j, doel);
        uit.push(['schot']);
      }
      return;
    }
    if (!vuur || this.was) return;
    if (!over[w]) return uit.push(['leeg', { wapen: w }]);
    if (!this.vrij && !this.vast) return uit.push(['geenlock']);
    const q = this.valt(w, j, doel);
    if (this.vrij) q.koers = [j.nx, j.ny, j.nz];
    this.lock = 0;
    this.vast = false;
    uit.push(['raket', q]);
  }
  /** een raket laat los van de vleugel */
  valt(soort, j, doel) {
    this.over[soort]--;
    const q = {
      n: ++this.teller,
      ...{
        soort,
        doel,
        x: j.x,
        y: j.y - 1.2,
        z: j.z,
        vx: j.vx,
        vy: j.vy - 4,
        vz: j.vz,
        t: 0,
        plaats: this.over[soort],
      },
    };
    this.raketten.push(q);
    return q;
  }
  /** alle raketten laten vallen, zonder motor; geeft hoeveel het er waren */
  werpAf(j) {
    let n = 0;
    for (const soort of ['amraam', 'sidewinder'])
      while (this.over[soort]) {
        const q = this.valt(soort, j, null);
        q.los = true;
        q.x += (n % 2 ? -1 : 1) * (2 + (n >> 1));
        q.vy -= n++;
      }
    return n;
  }
  /** ligt het doel zo recht voor de neus dat het kanon zelf richt */
  richt(j) {
    if (!this.doel) return false;
    const [a, b] = this.naast(j, this.doel);
    return Math.abs(a) < 0.16 && Math.abs(b) < 0.4;
  }
  kogel(j, doel) {
    let [x, y, z] = [j.nx, j.ny, j.nz];
    const { top } = WAPENS.kanon;
    if (doel) {
      // binnen een paar graden richt hij zelf, met de voorsprong erbij
      if (this.richt(j)) {
        const t = this.afstand / top,
          [p, q, r] = [doel.x + doel.vx * t - j.x, doel.y + doel.vy * t - j.y, doel.z + doel.vz * t - j.z],
          l = Math.hypot(p, q, r) || 1;
        [x, y, z] = [p / l, q / l, r / l];
      }
    }
    const s = () => (this.kans() + this.kans() - 1) * SPREID * top;
    this.kogels.push({
      ...{ x: j.x + j.nx * 6, y: j.y - 1 + j.ny * 6, z: j.z + j.nz * 6, t: 0 },
      ...{ vx: x * top + s(), vy: y * top + s(), vz: z * top + s() },
    });
  }
  projectielen(dt, uit) {
    if (!this.raketten.length && !this.kogels.length) return;
    const doelen = this.doelen?.() || [];
    const drone = (d, r) => ({ ...d, drone: d, rx: r, ry: r, rz: r });
    const kogels = this.drones.length ? [...doelen, ...this.drones.map((d) => drone(d, KOGEL_RAAK))] : doelen;
    for (const q of this.raketten) {
      const w = WAPENS[q.soort],
        { doel } = q;
      if (!q.los && q.t >= (doel ? 9 : 20)) {
        q.af = true;
        continue;
      }
      q.t += dt;
      if (q.los) {
        q.vy -= 9.81 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        this.contact(q, dt, uit, [], true);
        continue;
      }
      let v = Math.hypot(q.vx, q.vy, q.vz) || 1,
        [x, y, z] = [q.vx / v, q.vy / v, q.vz / v];
      // na een halve tel valt hij los en slaat de motor aan
      if (q.t > 0.35) {
        v = Math.min(w.top, v + 300 * dt);
        if (!doel) {
          const { koers } = q;
          if (q.t > 1) koers[1] -= ZAKT * dt;
          const n = Math.hypot(...koers) || 1;
          [x, y, z] = koers.map((k) => k / n);
        } else if (!doel.af) {
          const t = ver(q, doel) / v,
            [a, b, c] = [doel.x + doel.vx * t - q.x, doel.y + doel.vy * t - q.y, doel.z + doel.vz * t - q.z],
            l = Math.hypot(a, b, c) || 1,
            hoek = Math.acos(klem((a * x + b * y + c * z) / l, -1, 1)),
            k = hoek > 0.001 ? Math.min(1, (w.draai * dt) / hoek) : 1;
          [x, y, z] = [x + (a / l - x) * k, y + (b / l - y) * k, z + (c / l - z) * k];
          const n = Math.hypot(x, y, z) || 1;
          [x, y, z] = [x / n, y / n, z / n];
        }
      }
      [q.vx, q.vy, q.vz] = [x * v, y * v, z * v];
      const grens = doel ? 9 : 20,
        stap = Math.min(dt, grens - q.t + dt);
      q.x += q.vx * stap;
      q.y += q.vy * stap;
      q.z += q.vz * stap;
      this.contact(q, stap, uit, doel && !doel.af ? [...doelen, drone(doel, RAKET_RAAK)] : doelen, true);
      if (q.t >= grens) q.af = true;
    }
    this.raketten = this.raketten.filter((q) => !q.af);
    for (const k of this.kogels) {
      const stap = Math.min(dt, Math.max(0, 1.3 - k.t));
      k.t += dt;
      k.x += k.vx * stap;
      k.y += k.vy * stap;
      k.z += k.vz * stap;
      this.contact(k, stap, uit, k.puls ? doelen : kogels, false);
      if (k.t >= 1.3) k.af = true;
    }
    this.kogels = this.kogels.filter((k) => !k.af);
  }
  contact(q, dt, uit, doelen, raket) {
    const p = eerste(q, dt, this.grond, doelen);
    if (!p) return;
    q.af = true;
    // De afzender rekent de schade uit. Kopieën zijn alleen voor het beeld.
    if (q.vreemd) return;
    const d = p.doelwit?.drone;
    if (d) {
      if (!d.af) {
        if (raket || --d.leven <= 0) this.haalNeer(d, uit);
        else uit.push(['treffer', d]);
      }
    } else uit.push(['inslag', { ...p, raket, los: !!q.los, vrij: !q.doel, puls: !!q.puls }]);
  }
}
