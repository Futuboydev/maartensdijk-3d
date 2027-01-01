// De zelfrijdende maïshakselaar: het model met alles wat eraan beweegt. Boerderijmissie 2 stuurt hem via maiswerk.js. Zet per beeld de standen hieronder en roep dan tik() aan.
import * as T from 'three';
import { Bekken, LosseBek } from './bekken.js';
import { groep } from './maaier.js';
import { kleedAan } from './trekker.js';
import { Voertuig } from './voertuig.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  naar = (v, doel, stap) => v + klem(doel - v, -stap, stap),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  zacht = (t) => t * t * (3 - 2 * t),
  SMAL = 3.3, // zo breed is de ingeklapte maïsbek
  OP = 0.42, // zo ver kantelt de maïsbek omhoog, in radialen
  ZAK = 0.42, // zo ver zakt de uitwerppijp, in radialen
  PIJP = 1.95, // verder draait de uitwerppijp niet, naar links en naar rechts
  NR = 19; // er is geen eigen bewegingsnummer meer vrij, zie AGENTS.md

export class Hakselaar {
  /** model uit hakselaar.bin */
  constructor(M, model, nr = NR) {
    Object.assign(this, { M, model, nr });
    this.soort = 'hakselaar';
    this.x = this.z = this.kijk = this.h = 0;
    this.v = 0; // m/s vooruit, voor de lampen en het verkeer
    // ---- de standen: `wil` is waar het heen gaat, de rest is hoe het nu staat ----
    this.wil = { pijp: 0, klep: 0.3, laag: 0, toeren: 0, stuur: 0, vouw: 0, buis: 0 };
    this.pijp = 0; // 0 = naar achteren, plus = naar links, min = naar rechts, in radialen
    this.buis = 0; // 1 = de uitwerppijp ligt laag over de motorkap
    this.klep = 0.3; // 0 = ver weg spuiten, 1 = recht omlaag
    this.laag = 0; // de bek: 0 = opgetild, 1 = vlak boven de grond
    this.toeren = 0; // trommels en messen, 0 tot 1
    this.vouw = 0; // de vleugels van de maïsbek: 1 = ingeklapt voor op de weg
    this.stuur = 0; // van de achterwielen, plus = hij gaat naar links
    this.draai = this.gerold = 0;
    this.p = new T.Vector3();
    this.q = new T.Quaternion();
    this.e = new T.Euler(0, 0, 0, 'YXZ');
    this.sch = new T.Group();
    M.sch?.add(this.sch);
    this.bouw();
    this.toon(false);
  }
  bouw() {
    const { M, model } = this,
      { wielen, voet, eind, ophang, stuur, stuurhoek } = model,
      W = (this.W = new Voertuig(M, model, this.nr));
    M.voertuigen.add(W.g);
    this.sch.add(W.sch);
    W.U.uLak.value.set(0.012, 0.135, 0.022); // landbouwgroen, met geel op de velgen en de streep
    W.U.uLak2.value.set(0.83, 0.55, 0.004);
    W.deel('hakselaar');
    this.G = {
      pijp: groep(W.g, voet[0], 0, voet[1]),
      bek: groep(W.g, ophang[0], 0, ophang[1]),
    };
    W.deel('pijp', this.G.pijp);
    this.G.klep = groep(this.G.pijp, eind[0], 0, eind[1]);
    W.deel('uitwerpklep', this.G.klep);
    this.bekken = new Bekken(W, this.G.bek);
    // het stuur staat schuin op zijn kolom
    const kolom = groep(W.g, ...stuur);
    kolom.rotation.x = stuurhoek;
    this.G.stuur = new T.Group();
    kolom.add(this.G.stuur);
    W.deel('stuur', this.G.stuur);
    this.wielen = ['voor', 'achter'].flatMap((naam) => {
      const [x, y, r] = wielen[naam];
      return [1, -1].map((s) => {
        const g = groep(W.g, x, y * s, r),
          k = new T.Group();
        if (s < 0) k.rotation.y = Math.PI;
        g.add(k);
        return { g, m: W.deel(naam + 'wiel', k), k: -s / r, stuurt: naam === 'achter' };
      });
    });
    W.deel('glas');
  }
  /** de andere bek eraan: de grasbek of de maïsbek */
  zetBek(gras) {
    if (gras === this.gras) return;
    this.bekken.zet(gras);
    this.los?.zet(!gras);
    this.baas?.zetBek(gras);
  }
  get gras() {
    return this.bekken.gras;
  }
  /** de bek die er niet aan hangt staat op de grond */
  zetLos() {
    const { uLak, uLak2 } = this.W.U;
    return (this.los = new LosseBek(this.M, this.model, uLak.value, uLak2.value));
  }
  get breed() {
    return this.gras ? this.model.gras.breed : this.smal ? SMAL : this.model.breed;
  }
  /** is de maïsbek ingeklapt? */
  get smal() {
    return !this.gras && this.vouw > 0.5;
  }
  get voor() {
    return this.gras ? this.model.gras.voor : this.model.voor;
  }
  /** een personeelslid op de stoel; mens uit leven.bin */
  bestuurder(mens) {
    const { W } = this,
      { uLak, uLak2 } = W.U,
      kleur = [uLak.value.clone(), uLak2.value.clone()];
    this.mens = kleedAan(W, W.g, mens);
    uLak.value.copy(kleur[0]);
    uLak2.value.copy(kleur[1]);
  }
  toon(a) {
    this.zichtbaar = a;
    this.W.toon(a);
    this.sch.visible = a;
  }
  /** naar een plek { x, z, kijk }; de wielen rollen mee */
  verzet(p) {
    this.gerold += -(p.x - this.x) * Math.sin(p.kijk) - (p.z - this.z) * Math.cos(p.kijk);
    Object.assign(this, p);
    this.h = this.M.ophoging?.(p.x, p.z, this.h) || 0;
  }
  /** plek op de machine naar de wereld: v = vooruit, l = naar links */
  uit(v, l) {
    const s = Math.sin(this.kijk),
      c = Math.cos(this.kijk);
    return [this.x - s * v - c * l, this.z - c * v + s * l];
  }
  /** de lijn waar de maïs verdwijnt: [linker eind, rechter eind] */
  get messen() {
    const v = this.model.ophang[0] + 1.1,
      h = this.breed / 2;
    return [this.uit(v, h), this.uit(v, -h)];
  }
  /** haalt hij nu iets van het land? */
  get haalt() {
    return this.laag === 1 && this.toeren > 0.7;
  }
  /** waar het haksel uit de pijp komt en waar het heen gaat: { plek: [x, y, z], heen: [x, y, z] } */
  get straal() {
    const { voet, eind } = this.model,
      s = Math.sin(this.pijp),
      c = Math.cos(this.pijp),
      // de pijp wijst naar achteren; draait hij, dan gaat het eind naar links, en zakt hij, dan komt het lager
      zak = zacht(this.buis) * ZAK,
      ver = -eind[0] * Math.cos(zak) + eind[1] * Math.sin(zak) + 0.3,
      hoog = eind[1] * Math.cos(zak) + eind[0] * Math.sin(zak),
      [x, z] = this.uit(voet[0] - c * ver, s * ver),
      [nx, nz] = this.uit(voet[0] - c * (ver + 1), s * (ver + 1)),
      omlaag = 0.35 + this.klep * 0.95;
    return {
      plek: [x, this.h + voet[1] + hoog - 0.12, z],
      heen: [(nx - x) * Math.cos(omlaag), -Math.sin(omlaag), (nz - z) * Math.cos(omlaag)],
    };
  }
  /** laat de pijp naar deze plek wijzen; geeft of hij zo ver kan draaien */
  richt(x, z) {
    const [vx, vz] = this.uit(this.model.voet[0], 0),
      dx = x - vx,
      dz = z - vz,
      s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      hoek = hoekje(Math.atan2(-c * dx + s * dz, s * dx + c * dz));
    this.wil.pijp = klem(hoek, -PIJP, PIJP);
    return Math.abs(hoek) <= PIJP;
  }
  tik(dt) {
    if (!this.zichtbaar) return;
    const { wil } = this;
    this.pijp = naar(this.pijp, klem(wil.pijp, -PIJP, PIJP), dt * 0.7);
    this.buis = naar(this.buis, wil.buis, dt / 1.8);
    this.klep = naar(this.klep, klem(wil.klep, 0, 1), dt * 0.9);
    // ingeklapt zakt hij niet, en in het werk klapt hij niet in
    this.vouw = this.gras ? 0 : naar(this.vouw, this.laag ? 0 : wil.vouw, dt / 3.2);
    this.laag = naar(this.laag, this.vouw ? 0 : wil.laag, dt / 1.8);
    this.toeren = naar(this.toeren, this.vouw ? 0 : wil.toeren, dt / (wil.toeren ? 1.6 : 3));
    this.stuur = naar(this.stuur, wil.stuur, dt * 0.9);
    this.draai = (this.draai + this.toeren * dt * 5) % (Math.PI * 2);
    this.plaats();
  }
  /** alles op zijn plek zetten om te tekenen */
  plaats() {
    const { W, G, M } = this,
      as = this.model.wielen.achter[0],
      [ax, az] = this.uit(as, 0),
      y = M.ophoging?.(this.x, this.z, this.h) || 0,
      ya = M.ophoging?.(ax, az, this.h) || 0;
    G.pijp.rotation.set(zacht(this.buis) * ZAK, -this.pijp, 0, 'YXZ');
    G.klep.rotation.x = this.klep * 0.75;
    G.bek.rotation.x = (1 - this.laag) * OP;
    this.bekken.draai(this.draai);
    this.bekken.vouw(zacht(this.vouw));
    G.stuur.rotation.y = this.stuur * 4;
    for (const w of this.wielen) {
      if (w.stuurt) w.g.rotation.y = -this.stuur;
      w.m.rotation.x = (w.m.rotation.x + w.k * this.gerold) % (2 * Math.PI);
    }
    this.gerold = 0;
    this.p.set(this.x, y, this.z);
    this.q.setFromEuler(this.e.set(Math.atan2(y - ya, -as), this.kijk, 0));
    W.zet(this.p, this.q);
    this.vers = true;
    // van binnen kijk je door zijn ogen
    if (this.mens) this.mens.g.visible = !W.U.uBinnen.value;
    const werkt = this.toeren > 0.1;
    W.U.uLamp.value.set(werkt ? 1 : 0, 0.35, 0, werkt ? 1 : 0);
  }
  set sprong(a) {
    if (a) this.W.sprong = true;
  }
  // ---- wat de motor van alles wat beweegt wil weten ----
  bij(oog, f) {
    this.W.g.visible = this.zichtbaar && Math.hypot(oog.x - this.x, oog.z - this.z, oog.y) < (this.ver || 900) * f;
  }
  dingen() {
    if (!this.vers) this.W.vorig.copy(this.W.nu);
    this.vers = false;
    return this.zichtbaar ? [[this.nr, this.W.nu, this.W.vorig]] : [];
  }
  /** donkere vlek op de grond eronder, zie baalbeeld.js */
  get vlek() {
    const [x, z] = this.uit(-1.4, 0);
    return [x, this.M.ophoging?.(x, z, this.h) || 0, z, this.kijk, 1.4, 2.9, 0.6, 0.7];
  }
  /** staat hij hier? de romp, en vooraan de brede maïsbek */
  raak(x, z, h, zelf) {
    if (!this.zichtbaar || zelf === this || (zelf && zelf === this.baas) || Math.abs((h || 0) - this.h) > 2)
      return null;
    const { achter, ophang } = this.model,
      { voor, breed } = this,
      dx = x - this.x,
      dz = z - this.z,
      s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      v = -s * dx - c * dz,
      l = Math.abs(-c * dx + s * dz);
    return v > achter && v < voor && l < (v > ophang[0] ? breed / 2 + 0.1 : 1.52) ? this : null;
  }
  /** voor het verkeer */
  hindernis() {
    if (!this.zichtbaar) return [];
    const { achter } = this.model,
      { voor, breed } = this,
      [x, z] = this.uit((achter + voor) / 2, 0),
      { v } = this;
    return [
      { x, z, vx: -Math.sin(this.kijk) * v, vz: -Math.cos(this.kijk) * v, maat: [voor - achter, breed + 0.2, 3.8] },
    ];
  }
}
