// Een bosbrand in beeld: vlammen onder en in de bomen, een rookpluim die je kilometers ver ziet, en de oranje waterzak aan zijn
// kabel met het water dat eruit stort. Wat er gebeurt weten bosbrand.js en waterzak.js.
import * as T from 'three';
import { STRAAL } from './waterzak.js';
import { alsModel } from './valscherm.js';
import { stofNr, Voertuig } from './voertuig.js';
import { GLOED, ROET, ROOK, STOOM, Vuurvel } from './vuurvel.js';

const VELLEN = 1500, // zoveel vlakjes tegelijk
  WOLKEN = 330,
  BEWEEGT = 19, // nummer voor wat snel verandert, zie beeld.js
  VER = 6000, // zo ver zie je de rook
  HOOG = 1.9, // van bodem tot rand
  TOP = 4.1, // waar de banden bij elkaar komen
  BANDEN = 8,
  // de stoffen zijn van de eenden en van de lading, en hier dus vrij: het doek, de banden, het beslag en het water
  KLEUR = {
    snavel: [0.78, 0.13, 0.012, 0.62],
    dons: [0.5, 0.5, 0.46, 0.8],
    borst: [0.02, 0.02, 0.022, 0.6],
    kop: [0.012, 0.03, 0.035, 0.05],
  };
const OP = new T.Vector3(0, 1, 0),
  A = new T.Vector3(),
  Q = new T.Quaternion(),
  r = () => Math.random() - 0.5;

/** de zak: een bolle emmer van doek met een ring erom, onderin de klep, en banden naar de haak; de bodem ligt op nul */
function zakmodel() {
  const uit = {},
    draai = (punten) =>
      new T.LatheGeometry(
        punten.map(([x, y]) => new T.Vector2(x, y)),
        26,
      ),
    vorm = [
      [0.42, 0],
      [0.95, 0.12],
      [1.24, 0.5],
      [STRAAL, 1],
      [1.32, 1.5],
      [1.22, HOOG],
    ];
  // buiten en binnen, zodat je in de lege zak kunt kijken
  uit.doek = alsModel(draai(vorm), 'snavel');
  uit.voering = alsModel(draai(vorm.map(([x, y]) => [x - 0.03, y + 0.02]).reverse()), 'borst', 0.6);
  uit.ring = alsModel(new T.TorusGeometry(1.22, 0.05, 8, 26).rotateX(Math.PI / 2).translate(0, HOOG, 0), 'borst');
  uit.klep = alsModel(new T.CylinderGeometry(0.46, 0.4, 0.24, 18).translate(0, -0.02, 0), 'borst');
  uit.water = alsModel(new T.CylinderGeometry(1, 1, 0.02, 26), 'kop');
  uit.band = alsModel(
    new T.CylinderGeometry(0.018, 0.018, 1, 5).translate(0, 0.5, 0), // van 0 tot 1, wordt op maat getrokken
    'dons',
  );
  uit.kabel = alsModel(new T.CylinderGeometry(0.035, 0.035, 1, 7).translate(0, 0.5, 0), 'borst');
  uit.haak = alsModel(new T.SphereGeometry(0.17, 12, 8), 'borst');
  return uit;
}

/** een waterzak aan zijn kabel; Z = Waterzak */
export class Zakbeeld {
  constructor(M, Z) {
    this.Z = Z;
    const V = (this.V = new Voertuig(M, { delen: zakmodel() }, BEWEEGT)),
      o = { schaduw: false };
    for (const [n, k] of Object.entries(KLEUR)) V.U.uMa.value[stofNr(n)].set(...k);
    this.zak = new T.Group();
    V.g.add(this.zak);
    for (const n of ['doek', 'voering', 'ring', 'klep']) V.deel(n, this.zak, o);
    this.water = V.deel('water', this.zak, o);
    for (let i = 0; i < BANDEN; i++) {
      const w = (i / BANDEN) * 2 * Math.PI,
        van = new T.Vector3(Math.cos(w) * 1.22, HOOG, Math.sin(w) * 1.22),
        lijn = new T.Vector3(0, TOP, 0).sub(van),
        m = V.deel('band', this.zak, o);
      m.scale.y = lijn.length();
      m.position.copy(van);
      m.quaternion.setFromUnitVectors(OP, lijn.normalize());
      // en langs de zak naar beneden
      const naad = V.deel('band', this.zak, o);
      naad.scale.set(1.6, HOOG - 0.45, 1.6);
      naad.position.set(Math.cos(w) * (STRAAL + 0.005), 0.45, Math.sin(w) * (STRAAL + 0.005));
    }
    this.haak = V.deel('haak', V.g, o);
    this.kabel = V.deel('kabel', V.g, o);
    V.g.visible = false;
    M.voertuigen.add(V.g);
  }
  /** de zak hangt in het verlengde van de kabel */
  zet() {
    const { Z, V } = this;
    const zichtbaar = Z.hangt || (Z.los && Z.uit > 0);
    V.toon(zichtbaar);
    if (!zichtbaar) return;
    this.kabel.visible = !Z.los;
    if (Z.los) A.set(0, TOP + 1, 0);
    else A.set(Z.haak[0] - Z.p[0], Z.haak[1] - Z.p[1], Z.haak[2] - Z.p[2]);
    const lang = A.length();
    Q.setFromUnitVectors(OP, A.normalize());
    // leeg hangt het doek slap
    const b = 0.84 + 0.16 * Math.sqrt(Z.vol);
    // nog aan het uitrollen: dan is er geen ruimte voor de hele zak onder de haak
    const s = Math.min(1, lang / (TOP + 0.4));
    this.zak.scale.set(b * s, s, b * s);
    this.haak.position.y = TOP * s;
    this.kabel.position.y = TOP * s;
    this.kabel.scale.y = Math.max(0.01, lang - TOP * s);
    this.water.visible = Z.vol > 0.02;
    const y = 0.1 + 1.68 * Z.vol;
    this.water.position.y = y;
    this.water.scale.set(y < 0.6 ? 0.9 : 1.2, 1, y < 0.6 ? 0.9 : 1.2);
    V.zet(A.set(...Z.p), Q);
  }
}

export class Bosbeeld {
  /** W = Bosbrand, Z = Waterzak, hoog(x, z) = hoe hoog de bomen daar zijn */
  constructor(M, W, Z, hoog) {
    Object.assign(this, { M, W, Z, hoog });
    this.wolken = [];
    this.rook = this.klok = this.meet = 0;
    this.midden = [0, 0, 0];
    this.veld = new Vuurvel(M, VELLEN);
    this.zak = new Zakbeeld(M, Z);
    this.anderen = []; // de waterzakken van de andere spelers, zie samenbos.js
    M.leven.push(this);
  }
  /** er is een nieuwe brand, of hij is weg */
  zet() {
    const { plek } = this.W;
    this.wolken = [];
    this.veld.leeg();
    this.kronen = [];
    this.meet = 0;
    if (plek) this.midden = [plek.x, 0, plek.z];
    this.veld.midden(...this.midden);
  }
  bij_(x, y, z) {
    const [a, b, c] = this.midden;
    return [x - a, y - b, z - c];
  }
  wolk(soort, p, v, duur, sterk, m, groei) {
    if (this.wolken.length < WOLKEN)
      this.wolken.push({ soort, p, v, duur, sterk, m, groei, t: 0, z: Math.random(), laag: p[1] });
  }
  /** water op het vuur, in de wereld */
  stoom(x, z, hoog = 0) {
    this.wolk(
      STOOM,
      this.bij_(x + r() * 3, 1 + hoog, z + r() * 3),
      [r(), 3 + Math.random() * 2, r()],
      5,
      0.4,
      1.2,
      1.1,
    );
  }
  /** de wind van de rotoren waait nevel van het water af */
  nevel(x, z, hoog) {
    const w = Math.random() * 6.28,
      s = 1 - hoog / 24,
      R = 5 + Math.random() * 6;
    this.wolk(
      STOOM,
      this.bij_(x + Math.cos(w) * R, 0.3, z + Math.sin(w) * R),
      [Math.cos(w) * 7, 0.6, Math.sin(w) * 7],
      1.6,
      0.22 * s,
      0.7,
      1.5,
    );
  }
  plons(x, z, k) {
    for (let i = 0; i < 7 * k; i++)
      this.wolk(
        STOOM,
        this.bij_(x + r() * 2, 0.2, z + r() * 2),
        [r() * 3, 1.5 + Math.random(), r() * 3],
        1,
        0.5,
        0.4,
        1,
      );
  }
  tik(dt) {
    const { W, wolken } = this;
    this.veld.tik(dt);
    this.klok = (this.klok + dt) % 600;
    if (W.plek) {
      // de bomen komen pas als je in de buurt bent
      this.meet -= dt;
      if (this.meet < 0) {
        this.meet = 2;
        this.kronen = W.vuur.map((f) => this.hoog(f.x, f.z) || 0);
      }
      // een grotere brand geeft dikkere wolken, niet meer: anders is het veld te vol
      const dik = Math.sqrt(W.maat);
      this.rook += dt * (W.branden ? 5 + 9 * W.kracht : W.klaar ? 1.5 : 0);
      for (; this.rook > 1; this.rook--) {
        const i = Math.floor(Math.random() * W.vuur.length),
          f = W.vuur[i],
          top = this.kronen[i] || 6,
          p = this.bij_(f.x + r() * 3, f.k > 0 ? top * (0.5 + 0.4 * Math.random()) : 0.8, f.z + r() * 3);
        if (f.k > 0) this.wolk(ROOK, p, [r(), 4 + Math.random() * 2, r()], 24, 0.24 + 0.4 * f.k, 2.5 * dik, 0.62 * dik);
        else this.wolk(STOOM, p, [r() * 0.5, 1.6, r() * 0.5], 7, 0.16, 1, 0.7);
      }
    }
    // de wind neemt de pluim mee, boven meer dan onder
    for (const q of wolken) {
      q.t += dt;
      const wind = q.soort === ROOK ? Math.min(1, (q.p[1] - q.laag + 4) / 30) * 2.6 : 0.4,
        rem = Math.exp(-dt * (q.soort === ROOK ? 0.02 : 0.9));
      for (let i = 0; i < 3; i++) q.v[i] *= rem;
      q.p[0] += (q.v[0] + wind) * dt;
      q.p[1] += q.v[1] * dt;
      q.p[2] += (q.v[2] + wind * 0.45) * dt;
      q.m += dt * q.groei;
    }
    this.wolken = wolken.filter((q) => q.t < q.duur);
    this.zak.zet();
  }
  /** rook tussen jou en de zak blijft dun: anders zie je niet waar je lost */
  dun(d2, zak) {
    const k = Math.min(1, Math.max(0, (Math.sqrt(d2) - zak) / 34));
    return 0.07 + 0.93 * k * k * (3 - 2 * k);
  }
  vul(oog) {
    const { W, Z, veld } = this,
      { kracht } = W,
      o = this.bij_(oog.x, oog.y, oog.z),
      ver = (p) => (p[0] - o[0]) ** 2 + (p[1] - o[1]) ** 2 + (p[2] - o[2]) ** 2,
      flakker = 0.85 + 0.15 * Math.sin(this.klok * 9) * Math.sin(this.klok * 6.1);
    veld.begin({ x: o[0], y: o[1], z: o[2] });
    // de zwarte plek en de gloed op de grond
    if (W.plek)
      for (const f of W.vuur) {
        const m = this.bij_(f.x, 0.06, f.z);
        veld.plat(m, 5.4, ROET, Math.min(0.8, 0.25 + W.roet));
        if (f.k > 0) veld.plat([m[0], 0.09, m[2]], 7, GLOED, 0.5 * f.k * flakker);
      }
    const zak = Z.hangt ? Math.sqrt(ver(this.bij_(...Z.p))) : -34;
    // alles van ver naar dichtbij door elkaar: rook, vlammen en water
    const L = this.wolken.map((q) => [ver(q.p), 0, q]);
    if (W.plek)
      W.vuur.forEach((f, i) => {
        if (f.k <= 0) return;
        const top = this.kronen[i] || 0;
        for (let j = 0; j < 5; j++) {
          const h = i * 7 + j * 3,
            // de eerste drie aan de grond, de rest in de kroon als het hard brandt
            boven = j > 2;
          if (boven && (f.k < 0.3 || top < 4)) continue;
          const hoog = (boven ? 3.6 : 2.3) * (1 + 0.3 * Math.sin(h)) * (0.45 + 0.75 * f.k),
            m = this.bij_(
              f.x + Math.sin(h * 1.7) * 2.1,
              hoog - 0.3 + (boven ? top * (0.5 + 0.2 * (j - 3)) : 0),
              f.z + Math.cos(h * 2.3) * 2.1,
            );
          L.push([ver(m), 1, m, hoog * 0.62, hoog, f.k, h]);
        }
      });
    for (const q of [Z, ...this.anderen].flatMap((z) => z.water)) {
      const m = this.bij_(...q.p);
      L.push([ver(m), 2, m, q]);
    }
    for (const [d2, wat, a, b, c, d, e] of L.sort((p, q) => q[0] - p[0]))
      if (!wat) {
        const sterk = a.sterk * Math.min(1, a.t * 2.5) * (1 - a.t / a.duur);
        veld.bol(a.p, a.m, a.soort, sterk * (a.soort === ROOK ? this.dun(d2, zak) : 1), a.z);
      } else if (wat === 1) veld.vlam(a, b, c, d, e);
      else {
        // een pluk begint als dikke straal en waait uit tot nevel
        const m = 0.5 + b.t * 1.05;
        veld.bol(a, m, STOOM, 0.95 / (1 + b.t * 0.7), (b.l * 7.13) % 1);
        veld.streep(a, b.v, 0.07, 0.16 + 0.08 * b.t, 1.6);
      }
    if (W.plek && kracht > 0.02) veld.bol([0, 7, 0], 26 * Math.sqrt(W.maat), GLOED, 0.42 * kracht * flakker);
    veld.klaar();
  }
  // ---- wat de motor van alles wat beweegt wil weten ----
  bij(oog) {
    const { W, Z, veld } = this,
      aan = !!W.plek || Z.water.length > 0 || this.wolken.length > 0;
    veld.o.visible = aan && (!W.plek || Math.hypot(oog.x - W.plek.x, oog.z - W.plek.z) < VER);
    if (veld.o.visible) this.vul(oog);
  }
}
