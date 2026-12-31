// Jezelf in beeld te voet: van achteren meekijken, met de kleren en het haar die je kiest. Je bent een wandelaar uit
// wandelbeeld.js die je eigen stappen zet. Weet niets van toetsen of van de pagina.
import * as T from 'three';
import { laadModel } from './voertuig.js';
import { KEUS } from './garderobe.js';
import { VAN, Wandelbeeld } from './wandelbeeld.js';

// nummer voor de bewegingsvector, zie beeld.js: dat van de parachute, want wie daaraan hangt loopt niet
const NR = 45,
  // zo ver achter je, zo hoog, en iets over je rechterschouder
  ACHTER = { ver: 3.1, op: 1.5, opzij: 0.42, neer: -0.1 },
  DICHT = 0.75, // is er minder ruimte, bijvoorbeeld met je rug tegen een muur, dan kijk je door je eigen ogen
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  naar = (dt, k) => 1 - Math.exp(-dt * k),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** de pop van de wandelaars, met erbij wat alleen in de winkel te koop is */
async function pop(L) {
  const [mensen, spullen] = await Promise.all([laadModel(L, 'mensen'), laadModel(L, 'spullen')]);
  return { ...mensen, delen: { ...mensen.delen, ...spullen.delen } };
}
/** van een keuze uit garderobe.js naar wat wandelbeeld.js tekent */
const kleren = (u) => ({
  romp: u.model,
  hoofd: u.kapsel,
  bril: u.bril,
  rug: u.rug,
  schoen: u.schoen,
  maat: 1,
  // de kleur van de muts en de tas zit achter de komma
  k: [
    VAN.jas + u.jas + ((u.jas + 3) % KEUS.jas.length) / 100,
    VAN.broek + u.broek,
    VAN.haar + u.haar,
    VAN.huid + u.huid,
  ],
});

export class Jezelf {
  static async laad(M, uiterlijk) {
    // zonder de daken weet de camera niet waar de huizen staan
    const [model] = await Promise.all([pop(M.L), M.laadDak()]);
    return new Jezelf(M, model, uiterlijk);
  }
  constructor(M, model, uiterlijk) {
    this.M = M;
    this.p = { x: 0, y: 0, z: 0, kijk: 0, om: 0, v: 0, loop: 0, nr: 0, trein: NR };
    this.beeld = new Wandelbeeld(M, { G: [{ L: [this.p] }] }, model);
    this.beeld.grond = () => this.p.y;
    this.nu = new T.Matrix4();
    this.vorig = new T.Matrix4();
    this.a = new T.Vector3();
    this.uit = { x: 0, y: 0, z: 0, kijk: 0, hoogte: 0, o: {} };
    this.weg();
    this.kleed(uiterlijk);
    M.leven.push(this);
  }
  kleed(u) {
    this.p.kleren = kleren(u);
  }
  /** voor elk beeld, tik() zet hem weer aan; was hij er vorig beeld ook al niet, dan begint hij straks opnieuw */
  weg() {
    if (!this.beeld.aan) this.nieuw = true;
    this.beeld.aan = false;
  }
  toon() {
    const { p, nu, vorig } = this;
    this.beeld.aan = true;
    vorig.copy(nu);
    nu.makeRotationY(p.kijk).setPosition(p.x, p.y, p.z);
    if (this.nieuw) vorig.copy(nu);
    this.nieuw = false;
  }
  /** elk beeld dat je loopt; geeft waar de camera staat, of niets als daar geen plek voor is */
  tik(dt, S) {
    const { p, a, uit } = this;
    if (Math.hypot(S.x - p.x, S.z - p.z) > 3 || this.pas) this.nieuw = true;
    this.pas = false;
    const { nieuw } = this,
      v = Math.hypot(S.vx, S.vz);
    if (nieuw) {
      Object.assign(p, { kijk: S.kijk, om: 0, y: S.h, v: 0 });
      this.afst = 0;
    }
    [p.x, p.z] = [S.x, S.z];
    p.y += (S.h - p.y) * naar(dt, 14); // een stoeprand is geen sprong
    p.v = v;
    // je draait naar waar je heen loopt; je hoofd draait mee met de camera, ook als je stilstaat
    if (v > 0.4) p.kijk += hoekje(Math.atan2(-S.vx, -S.vz) - p.kijk) * naar(dt, 11);
    p.om += (klem(hoekje(S.kijk - p.kijk), -1, 1) * (v > 0.4 ? 0.5 : 0.8) - p.om) * naar(dt, 6);
    // hoe harder je gaat, hoe groter de stap
    p.loop += (v * dt) / (1 + 0.36 * Math.max(0, v - 1.3));
    const h = klem(S.hoogte + ACHTER.neer, -1.3, 0.55),
      c = Math.cos(S.kijk),
      s = Math.sin(S.kijk),
      hoog = p.y + ACHTER.op;
    // eerst opzij, dan naar achteren, allebei zover als er plek is
    const zij = this.ruimte(a.set(p.x, hoog, p.z), c, 0, -s, ACHTER.opzij);
    a.set(p.x + c * zij, hoog, p.z - s * zij);
    const vrij = this.ruimte(a, s * Math.cos(h), -Math.sin(h), c * Math.cos(h), ACHTER.ver);
    this.afst = this.afst && vrij > this.afst ? this.afst + (vrij - this.afst) * naar(dt, 4) : vrij;
    if (this.afst < DICHT) {
      this.weg();
      return null;
    }
    this.toon();
    Object.assign(uit, {
      x: a.x + s * Math.cos(h) * this.afst,
      y: Math.max(a.y - Math.sin(h) * this.afst, p.y + 0.3),
      z: a.z + c * Math.cos(h) * this.afst,
      kijk: S.kijk,
      hoogte: h,
    });
    return uit;
  }
  /**
   * In de winkel: je draait je naar de camera, met de winkel achter je. uit = de richting de straat op, vak = [breed, hoog] het deel
   * van het beeld rechts en onderaan waar het venster staat
   */
  spiegel(dt, S, [a, b], [breed, hoog]) {
    const { p, uit } = this,
      { cam } = this.M,
      half = Math.tan((cam.fov * Math.PI) / 360),
      ver = Math.max(2.5, 1.25 / (half * (1 - hoog))),
      midden = p.y + 0.93;
    if (Math.hypot(S.x - p.x, S.z - p.z) > 3 || !this.pas) {
      Object.assign(p, { kijk: Math.atan2(-a, -b), y: S.h, v: 0 });
      this.nieuw = true;
    }
    this.pas = true;
    [p.x, p.z] = [S.x, S.z];
    p.v = 0;
    p.om = 0.22 * Math.sin((this.tijd = (this.tijd || 0) + dt) * 0.7);
    this.toon();
    const d = this.ruimte(this.a.set(p.x, midden + 0.4, p.z), a, 0, b, ver),
      // zo ver opzij en zo ver omlaag dat je midden in het vrije deel staat
      opzij = d * half * cam.aspect * breed,
      zak = Math.atan(half * hoog);
    return Object.assign(uit, {
      x: p.x + a * d + b * opzij,
      y: midden + d * Math.tan(0.06),
      z: p.z + b * d - a * opzij,
      kijk: Math.atan2(a, b),
      hoogte: -0.06 - zak,
    });
  }
  /** hoe ver de camera die kant op kan zonder in een gebouw te komen; onder een dakrand of over een heg mag wel */
  ruimte(p, dx, dy, dz, ver) {
    const { M } = this;
    for (let t = 0.2; t <= ver + 0.3; t += 0.2) {
      const x = p.x + dx * t,
        y = p.y + dy * t,
        z = p.z + dz * t;
      if (y < M.dakhoogte(x, z, y) + 0.2 && M.vast(x, z, this.p.y)) return Math.max(0, t - 0.5);
    }
    return ver;
  }
  /** de fotostand zet de wereld stil */
  stil() {
    this.vorig.copy(this.nu);
  }
  bij(oog, f) {
    this.beeld.bij(oog, f);
  }
  dingen() {
    return this.beeld.aan ? [[NR, this.nu, this.vorig]] : [];
  }
}

/** iemand anders te voet in de kleren die hij koos; doet zich voor als een toestel van medespeler.js */
export class Gekleed {
  static async laad(M, nr, uiterlijk) {
    return new Gekleed(M, await pop(M.L), nr, uiterlijk);
  }
  constructor(M, model, nr, uiterlijk) {
    this.nr = nr;
    this.model = { delen: {} }; // ver weg minder detail regelt wandelbeeld.js zelf
    // de schaduw onder hem komt al van gasten.js
    this.p = { x: 0, y: 0, z: 0, kijk: 0, om: 0, v: 0, loop: 0, nr, trein: nr, zonder: true };
    this.s = {};
    this.g = new T.Group();
    this.nu = new T.Matrix4();
    this.vorig = new T.Matrix4();
    this.beeld = new Wandelbeeld(M, { G: [{ L: [this.p] }] }, model);
    this.beeld.grond = () => this.p.y;
    this.kleed(uiterlijk);
    M.leven.push(this);
  }
  kleed(u) {
    this.p.kleren = kleren(u);
  }
  toon(aan) {
    this.aan = aan;
  }
  /** zelfde als bij de voetballers in spelers.js */
  beweeg(x, z, y, _, dt) {
    const { p, s, g, nu, vorig } = this;
    Object.assign(p, { x, z, y: this.sprong ? y : p.y + (y - p.y) * naar(dt, 14), kijk: s.kijk, v: s.v });
    p.loop += (s.v * dt) / (1 + 0.36 * Math.max(0, s.v - 1.3));
    g.position.set(x, p.y, z);
    vorig.copy(nu);
    nu.makeRotationY(p.kijk).setPosition(x, p.y, z);
    if (this.sprong) vorig.copy(nu);
    this.sprong = false;
  }
  bij(oog, f) {
    this.beeld.aan = this.aan && this.g.visible;
    this.beeld.bij(oog, f);
  }
  dingen() {
    return []; // staat al in de lijst van gasten.js
  }
}
