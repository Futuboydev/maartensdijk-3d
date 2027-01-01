// Een brand in het dorp in beeld: het ding dat brandt en zwart wordt, vlammen, een rookpluim die je van ver ziet, de slang van de
// wagen naar je hand, het water en de stoom, en de gloed van vuur en zwaailicht. Wat er gebeurt weet blus.js.
import * as T from 'three';
import { blusding, KLEUR, straalpijp } from './blusding.js';
import { alsModel } from './valscherm.js';
import { stofNr, Voertuig } from './voertuig.js';
import { BLAUW, GLOED, ROET, ROOK, STOOM, Vuurvel } from './vuurvel.js';

const VELLEN = 760, // zoveel vlakjes tegelijk
  VLAMMEN = 4, // per stuk dat brandt
  RINGEN = 60, // van de slang
  ZIJDEN = 9,
  DIK = 0.034,
  BEWEEGT = 19, // nummer voor wat snel verandert, zie beeld.js
  HERSTEL = 150, // zoveel tellen tot de gebouwen weer heel zijn
  VER = 2400; // zo ver zie je de rook

const A = new T.Vector3(),
  B = new T.Vector3(),
  C = new T.Vector3(),
  OP = new T.Vector3(0, 1, 0);

export class Blusbeeld {
  /** W = Blus, S = de speler, wagen() = de brandweerwagen of niets */
  constructor(M, W, S, wagen) {
    Object.assign(this, { M, W, S, wagen });
    this.wolken = [];
    this.rook = this.klok = 0;
    this.veld = new Vuurvel(M, VELLEN);
    this.vel = this.veld.o;
    // de slang en de straalpijp
    const H = (this.H = new Voertuig(M, { delen: {} }, BEWEEGT)),
      buis = new T.TubeGeometry(new T.LineCurve3(new T.Vector3(), OP.clone()), RINGEN, 1, ZIJDEN - 1, false);
    this.vorm = H.model.delen.slang = alsModel(buis, 'dons', 0.85);
    H.model.delen.pijp = straalpijp();
    H.deel('slang', null, { schaduw: false }).frustumCulled = false;
    this.pijp = H.deel('pijp', null, { schaduw: false });
    this.pijp.matrixAutoUpdate = false;
    this.pijp.frustumCulled = false;
    H.g.visible = false;
    M.voertuigen.add(H.g);
    M.leven.push(this);
  }
  /** er is een nieuwe brand, of hij is weg */
  zet() {
    const { M, W } = this;
    if (this.D) {
      this.D.g.removeFromParent();
      this.D.sch.removeFromParent();
      this.D = null;
      M.schp = null;
    }
    this.wolken = [];
    this.veld.leeg();
    this.vel.visible = !!W.plek;
    if (!W.plek) return;
    const { x, z, kijk, soort } = W.plek,
      D = (this.D = new Voertuig(M, blusding(soort), 0));
    this.grond = M.ophoging?.(x, z) || 0;
    for (const naam of ['hout', 'dons', 'bruin']) {
      const v = D.U.uMa.value[stofNr(naam)];
      v.set(...KLEUR[naam], v.w);
    }
    this.kleur = D.U.uMa.value.map((v) => v.clone());
    D.U.uLak.value.set(...KLEUR.lak);
    D.U.uLak2.value.set(...KLEUR.lak2);
    D.U.uLamp.value.set(0, 0, 0, 0);
    this.lak = [D.U.uLak.value.clone(), D.U.uLak2.value.clone()];
    D.deel('romp');
    M.voertuigen.add(D.g);
    M.sch?.add(D.sch);
    D.zet(new T.Vector3(x, this.grond, z), new T.Quaternion().setFromAxisAngle(OP, kijk));
    M.schp = null;
    this.midden = [x, this.grond, z];
    this.veld.midden(x, this.grond, z);
  }
  /** plek in de wereld, gemeten vanaf de brand */
  bijBrand(x, y, z) {
    const [a, b, c] = this.midden;
    return [x - a, y - b, z - c];
  }
  stoom(x, y, z) {
    const r = () => Math.random() - 0.5;
    this.wolk(STOOM, this.bijBrand(x, y, z), [r() * 0.8, 1 + Math.random(), r() * 0.8], 1.8, 0.34, 0.25, 0.7);
  }
  wolk(soort, p, v, duur, sterk, m, groei) {
    if (this.wolken.length < 300) this.wolken.push({ soort, p, v, duur, sterk, m, groei, t: 0, z: Math.random() });
  }
  /** brandschade op de gebouwen; is de brand weg, dan zijn ze na een tijdje weer opgeknapt */
  schroei(dt) {
    const { W, M } = this,
      P = W.panden;
    if (P.length)
      this.schade = P.map((f) => {
        const [x, z] = W.uit(f.x, f.z);
        return { x, z, zwart: f.zwart };
      });
    else if (!this.schade) return;
    else for (const q of this.schade) q.zwart -= dt / HERSTEL;
    const L = this.schade.filter((q) => q.zwart > 0);
    M.U.uSchroeiN.value = L.length;
    L.forEach((q, i) => M.U.uSchroei.value[i]?.set(q.x, q.z, q.zwart));
    if (!L.length) this.schade = null;
  }
  tik(dt) {
    const { W, D } = this;
    if (!W.plek || !D) return;
    this.veld.tik(dt);
    this.klok = (this.klok + dt) % 600;
    // alles wordt zwarter naarmate het langer brandt
    const f = 1 - 0.93 * Math.sqrt(W.roet);
    D.U.uMa.value.forEach((v, i) => {
      const k = this.kleur[i];
      v.set(k.x * f, k.y * f, k.z * f, k.w + (0.95 - k.w) * W.roet);
    });
    D.U.uLak.value.copy(this.lak[0]).multiplyScalar(f);
    D.U.uLak2.value.copy(this.lak[1]).multiplyScalar(f);
    // rook: hoe meer er brandt, hoe dikker. Na het blussen dampt het nog even na
    const s = Math.sin(W.plek.kijk),
      c = Math.cos(W.plek.kijk);
    const panden = W.vuur.reduce((n, f) => n + (f.pand && f.k > 0 ? 1 : 0), 0);
    this.rook += dt * (W.branden ? 5 + 9 * W.kracht + Math.min(6, panden * 0.5) : 1.2);
    for (; this.rook > 1; this.rook--) {
      const v = W.vuur[Math.floor(Math.random() * W.vuur.length)],
        r = () => Math.random() - 0.5,
        [x, z] = [v.x + r() * 0.5, v.z + r() * 0.5],
        p = [x * c - z * s, v.y + 0.6, -x * s - z * c];
      if (v.k > 0)
        this.wolk(
          ROOK,
          p,
          [r() * 0.5, 2.9 + Math.random() * 1.4, r() * 0.5],
          19,
          0.24 + 0.4 * v.k,
          v.pand ? 1.8 : 0.45,
          v.pand ? 0.75 : 0.42,
        );
      else this.wolk(STOOM, p, [r() * 0.3, 0.9, r() * 0.3], 4, 0.13, 0.3, 0.35);
    }
    // de wind neemt de pluim mee, boven meer dan onder
    for (const q of this.wolken) {
      q.t += dt;
      const wind = Math.min(1, q.p[1] / 14) * 1.7;
      q.p[0] += (q.v[0] + wind) * dt;
      q.p[1] += q.v[1] * dt;
      q.p[2] += (q.v[2] + wind * 0.45) * dt;
      q.m += dt * q.groei;
    }
    this.wolken = this.wolken.filter((q) => q.t < q.duur);
  }
  vul(oog) {
    const { W, M, veld } = this,
      { kijk } = W.plek,
      s = Math.sin(kijk),
      c = Math.cos(kijk);
    const { kracht } = W,
      [b, d] = W.ding.maat,
      flakker = 0.85 + 0.15 * Math.sin(this.klok * 11) * Math.sin(this.klok * 7.3);
    // de verste eerst: rook en stoom achter het vuur en het water
    const o = this.bijBrand(oog.x, oog.y, oog.z),
      ver = (q) => (q.p[0] - o[0]) ** 2 + (q.p[1] - o[1]) ** 2 + (q.p[2] - o[2]) ** 2;
    oog = { x: o[0], y: o[1], z: o[2] };
    veld.begin(oog);
    veld.plat([0, 0.035, 0], Math.max(b, d) * 1.75, ROET, Math.min(1, W.roet * 2.4));
    for (const f of W.vuur) {
      if (f.pand && f.k > 0) veld.bol([f.x * c - f.z * s, f.y + 1, -f.x * s - f.z * c], 9, GLOED, 0.5 * f.k * flakker);
      if (!f.gras) continue;
      const [x, z] = [f.x * c - f.z * s, -f.x * s - f.z * c];
      veld.plat([x, 0.04, z], 1.9, ROET, 0.85 * f.zwart);
      if (f.k > 0) veld.plat([x, 0.055, z], 3, GLOED, 0.4 * f.k * flakker);
    }
    if (kracht > 0.02) veld.plat([0, 0.05, 0], 9, GLOED, 0.75 * kracht * flakker);
    for (const q of this.wolken.sort((q, r) => ver(r) - ver(q)))
      veld.bol(q.p, q.m, q.soort, q.sterk * Math.min(1, q.t * 2.5) * (1 - q.t / q.duur), q.z);
    // vlammen staan rechtop en draaien met je mee
    const vlammen = [];
    W.vuur.forEach((f, i) => {
      if (f.k <= 0) return;
      for (let j = 0; j < VLAMMEN; j++) {
        const h = i * 7 + j * 3,
          wijd = f.pand ? 1.2 : 0.36,
          x = f.x + Math.sin(h * 1.7) * wijd * f.m,
          w = f.z + Math.cos(h * 2.3) * wijd * 0.85 * f.m,
          hoog = f.m * (0.95 + 0.35 * Math.sin(h)) * (0.45 + 0.75 * f.k);
        vlammen.push([[x * c - w * s, f.y - 0.42 + hoog, -x * s - w * c], hoog, 0.5 * f.m * (0.6 + 0.4 * f.k), f.k, h]);
      }
    });
    const af = ([m]) => (m[0] - oog.x) ** 2 + (m[2] - oog.z) ** 2;
    for (const [m, hoog, breed, k, h] of vlammen.sort((q, r) => af(r) - af(q))) veld.vlam(m, breed, hoog, k, h);
    if (kracht > 0.02) veld.bol([0, W.ding.maat[2] * 0.7, 0], 4.5, GLOED, 0.4 * kracht * flakker);
    // het zwaailicht straalt van de lampen af
    const w = this.wagen(),
      wat = w?.g.visible ? w.U.uFlits.value : 0;
    if (wat)
      for (const [x, y, hoogte] of w.model.lampen) {
        if (y > 0 !== (wat === 1)) continue;
        A.set(-y, hoogte, -x).applyMatrix4(w.kast.matrixWorld);
        veld.bol(this.bijBrand(A.x, A.y, A.z), 1.5, BLAUW, 0.8);
      }
    for (const q of W.spat)
      for (let i = 0; i < 2; i++) {
        const m = this.bijBrand(...q),
          r = () => Math.random() - 0.5;
        veld.bol(
          [m[0] + r() * 0.2, m[1] + Math.random() * 0.15, m[2] + r() * 0.2],
          0.04 + Math.random() * 0.07,
          STOOM,
          0.45,
        );
      }
    const { S } = this;
    for (const q of W.druppels) {
      const m = this.bijBrand(...q.p),
        weg = Math.hypot(q.p[0] - S.x, q.p[2] - S.z);
      veld.streep(m, q.v, 0.022, 0.018 + 0.0022 * weg);
    }
    veld.klaar();
  }
  /** de slang van de pomp achter op de wagen over de grond naar je hand */
  leg(eind, richting) {
    const w = this.wagen(),
      [px, py, pz] = w.model.pomp,
      a = new T.Vector3(-py, pz, -px).applyMatrix4(w.kast.matrixWorld),
      uit = new T.Vector3(0, 0, 1).applyQuaternion(w.g.quaternion),
      grond = this.grond + DIK + 0.01,
      e = new T.Vector3(...eind),
      r = new T.Vector3(...richting).setY(0).normalize(),
      laag = (p, y = grond) => p.setY(y),
      A2 = laag(a.clone().addScaledVector(uit, 1.1)),
      E2 = laag(e.clone().addScaledVector(r, -1.5)),
      lang = A2.distanceTo(E2),
      dwars = new T.Vector3(A2.z - E2.z, 0, E2.x - A2.x).divideScalar(lang + 1e-6),
      slinger = Math.min(0.9, lang * 0.07),
      tussen = [0.2, 0.4, 0.6, 0.8].map((t, i) =>
        laag(A2.clone().lerp(E2, t)).addScaledVector(dwars, [0.8, -0.6, 0.7, -0.4][i] * slinger),
      ),
      L = new T.CatmullRomCurve3(
        [
          a,
          a
            .clone()
            .addScaledVector(uit, 0.35)
            .setY(a.y - 0.06),
          laag(a.clone().addScaledVector(uit, 0.8), grond + 0.12),
          A2,
          ...tussen,
          E2,
          laag(e.clone().addScaledVector(r, -0.95), grond + 0.25),
          e
            .clone()
            .addScaledVector(r, -0.42)
            .setY(e.y - (e.y - grond) * 0.4),
          e,
        ],
        false,
        'centripetal',
      ).getSpacedPoints(RINGEN),
      { a_p: P, a_n: N } = this.vorm.attributes,
      o = this.H.g.position,
      t = new T.Vector3(),
      u = new T.Vector3(0.3, 1, 0.1),
      v = new T.Vector3(),
      n = new T.Vector3();
    for (let i = 0; i <= RINGEN; i++) {
      t.subVectors(L[Math.min(RINGEN, i + 1)], L[Math.max(0, i - 1)]).normalize();
      u.addScaledVector(t, -u.dot(t)).normalize();
      v.crossVectors(t, u);
      for (let j = 0; j < ZIJDEN; j++) {
        const h = (j / (ZIJDEN - 1)) * 2 * Math.PI,
          q = i * ZIJDEN + j;
        n.copy(u).multiplyScalar(Math.cos(h)).addScaledVector(v, Math.sin(h));
        P.setXYZ(
          q,
          (L[i].x + n.x * DIK - o.x) * 4000,
          (L[i].y + n.y * DIK - o.y) * 4000,
          (L[i].z + n.z * DIK - o.z) * 4000,
        );
        N.setXYZ(q, n.x, n.y, n.z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  // ---- wat de motor van alles wat beweegt wil weten ----
  bij(oog) {
    const { W, S, H } = this;
    if (!W.plek || !this.D) {
      H.g.visible = false;
      return;
    }
    const d = Math.hypot(oog.x - W.plek.x, oog.z - W.plek.z);
    this.vel.visible = d < VER;
    this.D.g.visible = d < 420;
    if (this.vel.visible) this.vul(oog);
    H.g.visible = W.slang && !!this.wagen();
    if (!H.g.visible) return;
    const { p, v } = W.straalpijp(S);
    H.g.position.set(...this.midden);
    C.set(...v)
      .normalize()
      .negate();
    A.crossVectors(OP, C).normalize();
    B.crossVectors(C, A);
    // de punt van de pijp zit 34 cm voor de hand
    const m = p.map((q, i) => q - v[i] * 0.34),
      k = m.map((q, i) => q - this.midden[i]);
    this.pijp.matrix.makeBasis(A, B, C).setPosition(...k);
    this.leg(
      m.map((q, i) => q - v[i] * 0.2),
      v,
    );
    H.g.updateMatrixWorld(true);
  }
  raak(x, z) {
    return this.W.plek && this.W.raak(x, z) ? this : null;
  }
}
