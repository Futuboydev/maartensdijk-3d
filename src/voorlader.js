// De voorlader voorop je eigen trekker: twee armen die omhoog en omlaag gaan, en een klem met tanden. Rijd de tanden in een baal
// en hij zit eraan; je legt hem weer op de grond, boven op twee andere of op de balenwagen, ook op die van een ander. De knoppen staan in laadklus.js.
import { VORMEN } from './boer.js';
import { groep, Maaier } from './maaier.js';
import { Voertuig } from './voertuig.js';

const NR = 52, // nummer voor de bewegingsvector, zie beeld.js
  DRAAG = 0.95, // hoogte van een baal onderweg, tot zijn midden
  LEEG = 2, // zo hoog gaan de armen zonder baal
  LAGEN = 2, // zoveel lagen mogen er op de onderste
  BOVEN = 0.28, // zoveel ruimte onder de baal als hij over de hoogste laag gaat
  SNEL = 0.62, // m/s omhoog en omlaag
  HARD = 3, // m/s; wie harder rijdt duwt de baal weg
  HOOG = 1.3, // vanaf hier steken de armen boven een losse baal uit
  LEGT = 0.7, // zo lang schuift hij nog naar zijn plek, in seconden
  GEDULD = 2.5, // zo lang mag een ander erover doen om hem van je aan te nemen
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  naar = (v, doel, stap) => v + klem(doel - v, -stap, stap),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  /** een baal is van voren en van achteren gelijk: de kleinste draai naar deze stand */
  keer = (a) => {
    const h = hoekje(a);
    return Math.abs(h) > Math.PI / 2 ? h - Math.sign(h) * Math.PI : h;
  };

/** hoe hoog zit het midden van een baal op deze laag? */
export const laaghoogte = (straal, laag) => straal + laag * straal * 1.68;

export class Voorlader extends Maaier {
  maak(model) {
    this.soort = 'voorlader';
    this.nr = NR;
    this.vorm = [[0, 0]]; // hij hangt niet achter de trekker, dus de omtrek van een kar heeft hij niet
    this.maat = 0; // 0 past op de kleine trekker, 1 op de grote
    this.hoog = model.laag; // hoogte van de punt van de arm, dus van het midden van de baal
    this.baal = null;
    this.legt = null; // { x, z, kijk, laag, y, t }: hier komt de baal; op een wagen ook { w, vak, gast }
    this.net = null; // net neergelegd: die pak je pas weer als de tanden eruit zijn
    this.gestapeld = 0; // zoveel balen verplaatst, sinds het begin
    this.kantel = 0;
    this.B = null; // de balen, zie balen.js
  }
  bouw(model) {
    const { M } = this,
      W = (this.W = new Voertuig(M, model, NR));
    M.voertuigen.add(W.g);
    this.sch.add(W.sch);
    W.U.uLak2.value.set(0.045, 0.048, 0.052);
    this.maten = model.maten.map((m, i) => {
      const g = groep(W.g, -VORMEN[i ? 'groot' : 'klein'].wat.basis / 2, 0, 0),
        arm = groep(g, m.as[0], 0, m.as[1]);
      W.deel(`raam${i}`, g);
      W.deel(`arm${i}`, arm);
      const poot = W.deel(`poot${i}`, g),
        cilinders = [1, -1].map((s) => {
          const c = groep(g, m.voet[0], m.opzij * s, m.voet[1]),
            koker = groep(c, 0, 0, 0),
            stang = groep(c, 0, 0, 0);
          W.deel('koker', koker);
          W.deel('stang', stang);
          return { c, koker, stang };
        });
      return { ...m, basis: VORMEN[i ? 'groot' : 'klein'].wat.basis, g, arm, poot, cilinders };
    });
    this.klem = groep(W.g, 0, 0, 0);
    W.deel('klem', this.klem);
    this.kleed('klein');
  }
  /** welke van de twee maten je ziet, in de kleur van de trekker */
  kleed(vorm) {
    const maat = vorm === 'klein' ? 0 : 1;
    this.maat = this.opzij = maat;
    this.maten.forEach((m, i) => {
      m.g.visible = i === maat;
      m.g.traverse((d) => d.userData.schaduw && (d.userData.schaduw.visible = i === maat));
    });
    this.W.U.uLak.value.set(...VORMEN[vorm].lak);
  }
  // ---- maten ----
  get lang() {
    return 0;
  }
  get zij() {
    return 0;
  }
  get messen() {
    return null;
  }
  /** opzij kan hij niet; bij een andere speler staat hier welke maat het is */
  zetOpzij(v) {
    if (this.maten && this.maat !== (v > 0.5 ? 1 : 0)) this.kleed(v > 0.5 ? 'groot' : 'klein');
  }
  get x() {
    return this.trekker?.x ?? this.kar.q.x;
  }
  get z() {
    return this.trekker?.z ?? this.kar.q.z;
  }
  get kijk() {
    return this.trekker?.kijk ?? this.kar.q.kijk;
  }
  /** zo gaat de stand van de arm naar een andere speler, zie gastwerktuig.js */
  get kiep() {
    return this.hoog / 2;
  }
  /** hoek van de arm als zijn punt op deze hoogte zit */
  hoek(hoog = this.hoog) {
    const { as, lang } = this.maten[this.maat];
    return Math.asin(klem((hoog - as[1]) / lang, -1, 1));
  }
  /** de punt van de arm, zoveel meter voor het midden van de trekker */
  punt(hoog = this.hoog) {
    const { as, lang, basis } = this.maten[this.maat];
    return as[0] - basis / 2 + lang * Math.cos(this.hoek(hoog));
  }
  /** en het bord waar de baal tegenaan zit */
  get bord() {
    return this.punt() + this.model.plaat;
  }
  /** zoveel steekt een baal in de lengte van de trekker uit vanaf zijn midden */
  diep(kijk) {
    const { straal, breed } = this.B.maat,
      a = Math.abs(Math.cos(kijk - this.kijk)),
      b = Math.abs(Math.sin(kijk - this.kijk));
    return Math.max(straal * a, (breed / 2) * b);
  }
  /** een punt in de wereld als [vooruit, links] vanaf de trekker */
  in(x, z) {
    const s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      dx = x - this.x,
      dz = z - this.z;
    return [-s * dx - c * dz, -c * dx + s * dz];
  }
  /** hiermee duw je balen weg, zie balen.js: het midden en de halve maten */
  get midden() {
    return this.baal ? [this.bord + 0.62, 0] : [this.bord - 0.08, 0];
  }
  get half() {
    // met de armen omhoog ga je eroverheen
    if (this.hoog > HOOG) return [-9, -9];
    return this.baal ? [0.55, 0.55] : [0.6, 0.08];
  }
  get hooguit() {
    return 0;
  }
  // ---- vast aan de trekker ----
  /** steekt er voor de trekker iets in de weg als hij zo staat? punten zoals in auto.js: [rechts, achteruit] */
  raakt(x, z, kijk, ruim = 0) {
    const { bord, baal, model, M, trekker: t } = this,
      s = Math.sin(kijk),
      c = Math.cos(kijk),
      ver = bord + (baal ? 1.24 : model.tand),
      zij = baal ? 0.6 : 0.36,
      laag = this.hoog < HOOG,
      r = [];
    for (const [a, v] of [
      [0.62, bord],
      [-0.62, bord],
      [0.62, bord - 0.9],
      [-0.62, bord - 0.9],
      [zij, (bord + ver) / 2],
      [-zij, (bord + ver) / 2],
      [zij, ver],
      [0, ver],
      [-zij, ver],
    ]) {
      const e = 1 + ruim,
        X = x + c * a * e - s * v * e,
        Z = z - s * a * e - c * v * e;
      if (M.vast(X, Z, t.h) || (laag && M.hinder(X, Z, t))) r.push([a, -v]);
    }
    return r;
  }
  koppel(trekker) {
    const { M } = this,
      was = this.trekker;
    this.wil = false;
    if (trekker) {
      if (!this.zichtbaar) this.toon(true);
      this.kleed(trekker.vorm);
      this.hoog = this.model.laag;
      trekker.sch.add(this.sch);
      this.sprong = true;
    } else {
      if (this.baal) this.laatVallen();
      if (was) this.verzet({ x: was.x, z: was.z, kijk: was.kijk });
      this.hoog = this.model.laag;
      this.losVan = was; // die staat er nog in, en moet eerst achteruit
      M.sch.add(this.sch);
    }
    this.legt = this.net = null;
    this.trekker = trekker;
    was?.zetVoorop(null);
    trekker?.zetVoorop(this);
    M.schp = null;
  }
  // ---- balen ----
  /** staat deze wagen stil met alles in rust? gast = het nummer van die speler, of -1 voor je eigen wagen */
  rustig(w, gast) {
    return !(w.kiep || w.wilKiep || (gast < 0 && !w.kraan.rust) || Math.abs(w.vaart ?? w.v) > 0.3);
  }
  /** op welke wagen ligt deze baal, als je hem er nu af kunt pakken? */
  vanWagen(b) {
    const { B } = this,
      eigen = b.waar === 'kar';
    if (!eigen && !(b.waar === 'ver' && b.opKar)) return null;
    const w = eigen ? B.wagen : B.gasten?.G.get(b.van);
    return w?.zichtbaar && w !== this.trekker?.kar && this.rustig(w, eigen ? -1 : b.van) ? w : null;
  }
  /** welke baal zit er tegen het bord? */
  zoek() {
    const { B, bord, hoog, trekker: t } = this;
    if (t.v > HARD || t.v < -0.3) return null;
    // wie harder rijdt is een beeld later al verder
    const ruim = 0.09 + 0.17 * Math.max(0, t.v);
    const bezet = new Set(B.kring.bezet.values());
    for (const b of B.L) {
      // bij trage beelden heeft het bord hem al een duwtje gegeven: dan rolt hij net
      const los = b.waar === 'ligt' || (b.waar === 'rolt' && !(b.val > 0 || b.vers > 0 || b.naarSchuur));
      if (b.draagt || b === this.net || bezet.has(b.i) || B.thuis(b)) continue;
      if (!los && !this.vanWagen(b)) continue;
      const [v, l] = this.in(b.p.x, b.p.z);
      if (Math.abs(l) > 0.45 || v < bord - 0.3 || v > bord + this.diep(b.kijk) + ruim) continue;
      if (Math.abs(b.p.y - this.h - hoog) < 0.3) return b;
    }
    return null;
  }
  prik(b) {
    const { B } = this,
      [v, l] = this.in(b.p.x, b.p.z);
    const wagen = b.waar === 'kar' || b.waar === 'ver';
    if (b.waar === 'ver') {
      // van de wagen van een ander: vanaf nu is hij van jou
      b.n++;
      b.van = B.kring.ik;
    }
    B.verlies(b);
    Object.assign(b, { laag: 0, val: 0, opWeg: false, opKar: false });
    b.zet('lader');
    this.baal = b;
    this.scheef = { l, kijk: hoekje(b.kijk - this.kijk), d: v - this.bord - this.diep(b.kijk) };
    this.van = [b.p.x, b.p.z];
    this.net = null;
    B.beeld.schaduw(B.L);
    this.op.zeg?.(wagen ? 'vanwagen' : 'geprikt');
    this.op.geluid?.('plof', 0.35, b.p.x, b.p.z);
  }
  /** twee balen naast elkaar met een plek erboven, vlak bij (x, z): { x, z, kijk, laag, y } */
  zadel(x, z) {
    const { B } = this,
      { straal } = B.maat,
      L = B.L.filter(
        (b) =>
          b.waar === 'ligt' && b.laag < LAGEN && b.draagt < 2 && Math.hypot(b.p.x - x, b.p.z - z) < 1.7 && !B.thuis(b),
      );
    let beste = null,
      dichtst = 0.85;
    for (const [i, a] of L.entries())
      for (const b of L.slice(i + 1)) {
        if (a.laag !== b.laag || Math.abs(keer(a.kijk - b.kijk)) > 0.3) continue;
        const dx = b.p.x - a.p.x,
          dz = b.p.z - a.p.z,
          langs = Math.abs(dx * Math.sin(a.kijk) + dz * Math.cos(a.kijk)),
          opzij = Math.abs(dx * Math.cos(a.kijk) - dz * Math.sin(a.kijk));
        // de bovenste zakt ertussen: niet te ver uit elkaar en netjes naast elkaar
        if (langs < 1 || langs > 1.6 || opzij > 0.4) continue;
        const mx = (a.p.x + b.p.x) / 2,
          mz = (a.p.z + b.p.z) / 2,
          d = Math.hypot(mx - x, mz - z),
          laag = a.laag + 1;
        if (d > dichtst) continue;
        if (B.L.some((o) => o.waar === 'ligt' && o.laag === laag && Math.hypot(o.p.x - mx, o.p.z - mz) < 1)) continue;
        dichtst = d;
        beste = { x: mx, z: mz, kijk: a.kijk, laag, y: laaghoogte(straal, laag) };
      }
    return beste;
  }
  /** hangt de baal bij een balenwagen, dan een leeg vak aan jouw kant, of waarom het niet kan */
  opWagen() {
    const { B, baal: b, hoog } = this,
      { x, z } = b.p,
      { wagen: eigen, gasten } = B,
      L = [[eigen, -1], ...[...(gasten?.G || [])].map(([id, w]) => [w, id])];
    for (const [w, gast] of L) {
      if (!w?.zichtbaar || w === this.trekker?.kar) continue;
      const [v, l] = w.in(x, z);
      if (v < -2.6 || v > 3.1 || Math.abs(l) > 1.7) continue;
      const [, hier] = w.in(this.x, this.z),
        kant = Math.sign(hier);
      if (Math.abs(hier) < 2.4) return 'vanopzij';
      if (!this.rustig(w, gast)) return 'wagenbezig';
      const { vakken, bed } = w.model,
        vol = B.bezet(w, gast),
        vrij = vakken.map(([vx, vy], i) => [Math.hypot(vx - v, vy - l), i, vy]).filter(([, i]) => !vol.has(i));
      if (!vrij.length) return 'wagenvol';
      const [beste] = vrij.filter(([, , vy]) => vy * kant > 0).sort((p, q) => p[0] - q[0]);
      if (!beste) return 'anderekant';
      const [d, vak] = beste,
        y = w.h - this.h + bed[2] + B.maat.straal;
      if (d > 0.9) return Math.abs(l) > 1.2 ? 'dichter' : 'vakvol';
      if (hoog < y - 0.15) return 'hogerwagen';
      const [px, pz] = w.uit(...vakken[vak]);
      return { x: px, z: pz, kijk: w.kijk, laag: 0, y, w, vak, gast };
    }
    return null;
  }
  /** waar komt de baal als je hem nu neerlegt? Geeft een plek, of waarom het niet kan */
  plek() {
    const wagen = this.opWagen();
    if (wagen) return wagen;
    const { B, baal: b, hoog } = this,
      { x, z } = b.p,
      op = this.zadel(x, z);
    if (op) return hoog > op.y - 0.15 ? op : 'hoger';
    if (B.L.some((o) => o !== b && o.waar === 'ligt' && Math.hypot(o.p.x - x, o.p.z - z) < 1.05)) return 'bezet';
    if (!B.staatVrij(b, x, z)) return 'geenplek';
    return { x, z, kijk: b.kijk, laag: 0, y: laaghoogte(B.maat.straal, 0) };
  }
  /** de knop: leg de baal neer. Geeft waarom het niet kan */
  leg() {
    if (!this.baal) return 'leeg';
    if (this.legt) return null;
    if (Math.abs(this.v) > 0.6) return 'stilstaan';
    const p = this.plek();
    if (typeof p === 'string') return p;
    const { x, z } = this.baal.p;
    this.legt = { ...p, t: 0, van: [x, z, this.baal.kijk] };
    return null;
  }
  klaar() {
    const { B, baal: b, legt: p } = this;
    if (p.w) {
      if (B.bezet(p.w, p.gast).has(p.vak)) return void (this.legt = null);
      // op de wagen van een ander blijft hij aan de tanden tot die hem aanneemt, zie krijgt() in balen.js
      if (p.gast >= 0) return;
      B.opVak(b, p.vak);
      return this.geladen(p);
    }
    b.p.x = p.x;
    b.p.z = p.z;
    b.kijk = p.kijk;
    B.neer(b);
    if (p.laag) B.opStapel(b, p.laag);
    this.baal = this.legt = null;
    this.net = b;
    if (Math.hypot(p.x - this.van[0], p.z - this.van[1]) > 3 || p.laag) this.gestapeld++;
    B.beeld.schaduw(B.L);
    this.op.geluid?.('plof', 0.6, p.x, p.z);
    this.op.zeg?.(p.laag ? 'gestapeld' : 'gelegd');
  }
  geladen({ x, z, gast }) {
    // de tanden zitten er nog in: niet meteen weer oppakken
    this.net = this.baal;
    this.net.opKar = gast >= 0;
    this.baal = this.legt = null;
    this.gestapeld++;
    this.op.geluid?.('plof', 0.6, x, z);
    this.op.zeg?.('opwagen');
  }
  /** je gaat iets anders doen: de baal ligt dan gewoon op de grond */
  laatVallen() {
    const { B, baal: b } = this;
    this.baal = this.legt = null;
    if (b.waar !== 'lader') return;
    B.neer(b);
    B.beeld.schaduw(B.L);
  }
  /** daar moeten de armen heen */
  get doel() {
    const { B, baal, legt, net, model } = this,
      { straal } = B.maat;
    if (legt) return legt.y;
    // zolang de tanden nog in de baal zitten blijven ze op hoogte, anders til je hem weer op
    if (net) return Math.max(model.laag, net.p.y - this.h);
    if (baal) return this.wil ? laaghoogte(straal, LAGEN) + BOVEN : DRAAG;
    if (!this.wil) return model.laag;
    // ligt er een baal boven op een stapel of op een wagen voor je, dan gaan de tanden naar zijn midden
    let beste = LEEG,
      dichtst = 9;
    for (const b of B.L) {
      if (b.draagt || !((b.waar === 'ligt' && b.laag) || this.vanWagen(b))) continue;
      const [v, l] = this.in(b.p.x, b.p.z),
        d = v - this.bord;
      if (d < -0.4 || d > dichtst || Math.abs(l) > 0.9) continue;
      dichtst = d;
      beste = b.p.y - this.h;
    }
    return beste;
  }
  beweeg(dt) {
    const { B, net, legt } = this;
    if (this.legt?.gast >= 0) {
      if (this.baal.waar === 'ver') this.geladen(this.legt);
      else if (this.legt.t === 1 && (this.legt.wacht = (this.legt.wacht || 0) + dt) > GEDULD) {
        this.legt = null;
        this.op.zeg?.('wagenbezig');
      }
    }
    if (this.baal && (this.baal.waar !== 'lader' || !B.L.includes(this.baal))) this.baal = this.legt = null;
    if (net) {
      const [v, l] = this.in(net.p.x, net.p.z);
      if ((net.waar === 'ver' && !net.opKar) || v > this.bord + this.model.tand + 0.5 || Math.abs(l) > 1.1)
        this.net = null;
    }
    // wegrijden tijdens het neerleggen: dan blijft hij aan de tanden
    if (legt && Math.abs(this.v) > 0.6) this.legt = null;
    const was = this.hoog,
      { doel } = this;
    this.hoog = naar(was, doel, SNEL * dt);
    this.kantel = naar(this.kantel, this.baal && !this.legt ? 0.09 : 0, dt * 0.3);
    this.werkt = this.hoog > was ? 1 : this.hoog < was ? 0.35 : 0;
    if (this.legt) {
      this.legt.t = Math.min(1, this.legt.t + dt / LEGT);
      if (this.legt.t === 1 && this.hoog === doel) this.klaar();
    }
  }
  tik(dt) {
    if (!this.zichtbaar) return;
    const t = this.trekker,
      { losVan: uit } = this;
    this.v = t ? t.v : 0;
    if (uit && Math.hypot(uit.x - this.x, uit.z - this.z) > 5.5) this.losVan = null;
    this.poot = naar(this.poot, t ? 0 : 1, dt * 1.6);
    if (t) {
      this.h = t.h;
      // met de armen omhoog kruipt hij, en met een baal voorop rijd je rustig
      t.wat.top = this.hoog > HOOG ? 2.6 : this.baal ? 6.5 : 9;
      if (t.motor) this.beweeg(dt);
      else this.werkt = 0;
      if (!this.baal) {
        const b = this.zoek();
        if (b) this.prik(b);
      }
      if (this.baal) this.neem(dt);
      this.zwaar = this.baal ? 0.4 : 0.1;
    } else this.werkt = 0;
    this.plaats();
  }
  /** de baal gaat mee met de tanden */
  neem(dt) {
    const { baal: b, scheef: s, legt } = this;
    s.l = naar(s.l, 0, dt * 0.25);
    s.d = naar(s.d, 0, dt * 1.5);
    b.kijk = this.kijk + s.kijk;
    [b.p.x, b.p.z] = this.uit(this.bord + this.diep(b.kijk) + s.d, s.l);
    if (legt) {
      const k = legt.t * legt.t * (3 - 2 * legt.t);
      b.p.x += (legt.x - b.p.x) * k;
      b.p.z += (legt.z - b.p.z) * k;
      b.kijk += keer(legt.kijk - b.kijk) * k;
    }
    b.grond = this.M.ophoging?.(this.x, this.z, this.h) || 0;
    b.leg(this.hoog);
  }
  // ---- beeld ----
  plaats() {
    const { W, M, maten, maat } = this,
      m = maten[maat],
      a = this.hoek(),
      y = M.ophoging?.(this.x, this.z, this.h) || 0;
    m.arm.rotation.x = a;
    // de poten klappen weg als hij aan de trekker zit
    m.poot.visible = this.poot > 0.02;
    m.poot.scale.y = Math.max(0.02, this.poot);
    if (m.poot.userData.schaduw) m.poot.userData.schaduw.visible = m.poot.visible;
    // de cilinder wijst van zijn voet naar het oog onder de arm
    const s = Math.sin(a),
      c = Math.cos(a),
      dx = m.as[0] + m.oog[0] * c - m.oog[1] * s - m.voet[0],
      dz = m.as[1] + m.oog[0] * s + m.oog[1] * c - m.voet[1],
      d = Math.hypot(dx, dz);
    for (const { c: g, koker, stang } of m.cilinders) {
      g.rotation.x = Math.atan2(dz, dx);
      koker.scale.z = m.koker ||= d * 0.88;
      stang.position.z = -d;
      stang.scale.z = m.koker * 0.95;
    }
    // de klem blijft recht, wat de arm ook doet
    this.klem.position.set(0, this.hoog, -this.punt());
    this.klem.rotation.x = this.kantel;
    this.p.set(this.x, y, this.z);
    const t = this.trekker;
    if (t) this.q.copy(t.g.quaternion);
    else this.q.setFromEuler(this.e.set(0, this.kijk, 0));
    W.zet(this.p, this.q);
    this.gerold = 0;
    this.vers = true;
    if (t?.U) W.U.uKubus.value = t.U.uKubus.value;
  }
  get vlek() {
    const [x, z] = this.uit(this.trekker ? this.bord : this.bord * 0.6, 0);
    return [x, this.M.ophoging?.(x, z, this.h) || 0, z, this.kijk, 0.85, this.trekker ? 0.6 : 2, 0.5, 0.55];
  }
  raak(x, z, h, zelf) {
    if (!this.zichtbaar || Math.abs((h || 0) - this.h) > 2 || zelf === this) return null;
    if (zelf && (zelf === this.trekker || zelf === this.losVan)) return null;
    const [v, l] = this.in(x, z);
    return v > 0.1 && v < this.bord + (this.baal ? 1.25 : 0.2) && Math.abs(l) < 0.95 ? this : null;
  }
  hindernis() {
    if (!this.zichtbaar) return [];
    const [x, z] = this.uit(2.4, 0),
      v = this.v || 0;
    return [{ x, z, vx: -Math.sin(this.kijk) * v, vz: -Math.cos(this.kijk) * v, maat: [4.6, 1.8, 1.8] }];
  }
}
