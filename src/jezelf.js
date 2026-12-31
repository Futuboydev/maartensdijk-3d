// Jezelf in beeld te voet: van achteren meekijken, met de kleren en het haar die je kiest. Je bent een wandelaar uit
// wandelbeeld.js die je eigen stappen zet. Weet niets van toetsen of van de pagina.
import * as T from 'three';
import { laadModel } from './voertuig.js';
import { KLEDING, VAN, Wandelbeeld } from './wandelbeeld.js';

// nummer voor de bewegingsvector, zie beeld.js: dat van de parachute, want wie daaraan hangt loopt niet
const NR = 45,
  // zo ver achter je, zo hoog, en iets over je rechterschouder
  ACHTER = { ver: 3.1, op: 1.5, opzij: 0.42, neer: -0.1 },
  DICHT = 0.75, // is er minder ruimte, bijvoorbeeld met je rug tegen een muur, dan kijk je door je eigen ogen
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  naar = (dt, k) => 1 - Math.exp(-dt * k),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** waar je uit kunt kiezen; kleuren zijn lineair, zoals de wandelaars ze dragen */
export const KEUS = {
  jas: KLEDING.jas,
  broek: KLEDING.broek,
  haar: KLEDING.haar,
  huid: KLEDING.huid,
  model: ['Trui', 'Jas', 'Lange jas'],
  kapsel: ['Kort haar', 'Lang haar', 'Muts'],
};
const BEGIN = { jas: 6, broek: 0, haar: 1, huid: 0, model: 1, kapsel: 0 };
/** maakt van iets uit de opslag altijd een geldige keuze */
export const keurig = (u) =>
  Object.fromEntries(
    Object.entries(BEGIN).map(([k, v]) => [k, Number.isInteger(u?.[k]) && KEUS[k][u[k]] !== undefined ? u[k] : v]),
  );

export class Jezelf {
  static async laad(M, uiterlijk) {
    // zonder de daken weet de camera niet waar de huizen staan
    const [model] = await Promise.all([laadModel(M.L, 'mensen'), M.laadDak()]);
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
    this.p.kleren = {
      romp: u.model,
      hoofd: u.kapsel,
      maat: 1,
      // de kleur van de muts zit achter de komma
      k: [
        VAN.jas + u.jas + ((u.jas + 3) % KEUS.jas.length) / 100,
        VAN.broek + u.broek,
        VAN.haar + u.haar,
        VAN.huid + u.huid,
      ],
    };
  }
  /** voor elk beeld, tik() zet hem weer aan; was hij er vorig beeld ook al niet, dan begint hij straks opnieuw */
  weg() {
    if (!this.beeld.aan) this.nieuw = true;
    this.beeld.aan = false;
  }
  /** elk beeld dat je loopt; geeft waar de camera staat, of niets als daar geen plek voor is */
  tik(dt, S) {
    const { p, a, uit } = this;
    if (Math.hypot(S.x - p.x, S.z - p.z) > 3) this.nieuw = true;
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
    this.beeld.aan = true;
    this.nieuw = false;
    this.vorig.copy(this.nu);
    this.nu.makeRotationY(p.kijk).setPosition(p.x, p.y, p.z);
    if (nieuw) this.vorig.copy(this.nu);
    Object.assign(uit, {
      x: a.x + s * Math.cos(h) * this.afst,
      y: Math.max(a.y - Math.sin(h) * this.afst, p.y + 0.3),
      z: a.z + c * Math.cos(h) * this.afst,
      kijk: S.kijk,
      hoogte: h,
    });
    return uit;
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
