// De machines en de boer achter de witte boerderij in beeld, en de knop waarmee je werk van hem aanneemt. Waar alles staat weet
// dorpswegerf.js; het venster met klussen is dat van loonklus.js. Doet zich voor als een gebouw, zie HZ in app.js.
import * as T from 'three';
import { Boer } from './boer.js';
import { BOER, bijBoer, MACHINES, MIDDEN, opErf, raak } from './dorpswegerf.js';
import { Hark } from './hark.js';
import { Kipper } from './kipper.js';
import { Medespeler } from './medespeler.js';
import { Pers } from './pers.js';
import { Ploegtuig } from './ploegtuig.js';
import { SOORTEN } from './samen.js';
import { t } from './taal.js';
import { Schaduwen } from './verkeer.js';
import { grof, laadModel, Voertuig } from './voertuig.js';

const NR = 19, // nummer voor de bewegingsvector van dingen die stilstaan
  STAP = 4000, // een meter in het model
  HAAL = 330, // vanaf hier haalt hij de modellen op
  VER = 420, // verder weg teken je niets
  DICHT = 40, // tot hier met alle details
  FIJN = 0.03,
  GROF = 0.12,
  JAS = [0.03, 0.09, 0.2],
  LOOP = SOORTEN.indexOf('loop');

/** alle zichtbare delen van een machine als een net, gezien vanaf zijn midden; wat = 'glas' of iets anders, cel in meters */
function net(g, glas, cel, stoffen = true) {
  const terug = new T.Matrix4().makeTranslation(-g.position.x, -g.position.y, -g.position.z),
    m = new T.Matrix4(),
    N3 = new T.Matrix3(),
    v = new T.Vector3(),
    [P, N, Q, U, I] = [[], [], [], [], []];
  g.updateMatrixWorld(true);
  g.traverseVisible((o) => {
    if (!o.geometry?.attributes.a_p || !!o.material.transparent !== glas) return;
    const w = cel ? grof(o.geometry, cel, stoffen) : o.geometry,
      { a_p: p, a_n: n, a_m: s, a_u: u } = w.attributes,
      nieuw = new Map();
    m.multiplyMatrices(terug, o.matrixWorld);
    N3.getNormalMatrix(m);
    for (const i of w.index.array) {
      if (!nieuw.has(i)) {
        nieuw.set(i, P.length / 4);
        v.fromBufferAttribute(p, i).divideScalar(STAP).applyMatrix4(m);
        P.push(v.x * STAP, v.y * STAP, v.z * STAP, p.getW(i));
        v.fromBufferAttribute(n, i).applyMatrix3(N3).normalize();
        N.push(v.x, v.y, v.z, n.getW(i));
        Q.push(s.getX(i), s.getY(i), s.getZ(i), s.getW(i));
        U.push(u.getX(i), u.getY(i));
      }
      I.push(nieuw.get(i));
    }
  });
  const uit = new T.BufferGeometry();
  for (const [naam, w, k] of [
    ['a_p', P, 4],
    ['a_n', N, 4],
    ['a_m', Q, 4],
    ['a_u', U, 2],
  ])
    uit.setAttribute(naam, new T.Float32BufferAttribute(w, k));
  uit.setIndex(I);
  uit.boundingSphere = new T.Sphere(new T.Vector3(), 7);
  return uit;
}

export class Dorpswegerf {
  /** op = zie huizenAan in app.js; hier ook werk() = open het venster met klussen */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, op, binnen: false, zit: false });
    this.L = [];
    this.vlekken = [{ x: BOER.x, z: BOER.z, kijk: 0, v: 0, maat: [0.34, 0.5, 1.75] }];
    this.schaduw = new Schaduwen(M, MACHINES.length + 1);
    M.voertuigen.add(this.schaduw.o);
    this.oog = 1e9;
    this.stand = [LOOP, 0, BOER.x, 0, BOER.z, Math.PI, 0, 0, 0, 0, 0, 0, 0];
    M.leven.push(this);
  }
  /** de machines een keer neerzetten en er stilstaande netten van maken */
  haal() {
    const { M } = this;
    return (this.bezig ||= Promise.all(
      ['trekker', 'grotetrekker', 'pers', 'hark', 'ploeg', 'leven'].map((n) => laadModel(M.L, n)),
    )
      .then(([k, g, pers, hark, ploeg, mens]) => {
        const maak = {
          pers: () => new Pers(M, pers, k, M.weiland),
          hark: () => new Hark(M, hark, k, M.weiland),
          ploeg: () => new Ploegtuig(M, ploeg, 'ploeg', null),
          kipper: () => new Kipper(M, k, k, M.weiland),
          trekker: () => new Boer(M, g, mens, 'groot'),
        };
        for (const wat of MACHINES) this.zet(wat, maak[wat.soort]());
        this.boer = new Medespeler(M, 3, NR, JAS);
      })
      .catch((e) => {
        console.error(e);
        setTimeout(() => (this.bezig = null), 5000);
      }));
  }
  zet({ soort, x, z, kijk, half, voor, achter, hoog }, A) {
    const { M } = this,
      W = A.W || A;
    if (soort === 'trekker') {
      A.mens.visible = false;
      A.neerzetten(x, z, kijk);
      A.plaats(0);
    } else {
      A.toon(true);
      A.tijd ??= 0;
      A.verzet({ x, z, kijk });
      A.plaats(0);
    }
    W.g.visible = true;
    const o = new T.Group(),
      hier = W.g.position,
      netten = [net(W.g, false, FIJN), net(W.g, false, GROF)],
      ruit = net(W.g, true, 0),
      V = new Voertuig(M, W.model, NR);
    V.U.uLak.value.copy(W.U.uLak.value);
    V.U.uLak2.value.copy(W.U.uLak2.value);
    o.add(new T.Mesh(netten[0], V.mat));
    if (ruit.index.count) {
      const r = new T.Mesh(ruit, V.glas);
      r.renderOrder = 12;
      o.add(r);
    }
    o.position.copy(hier);
    W.g.removeFromParent();
    W.sch.removeFromParent();
    A.sch?.removeFromParent();
    M.sc.add(o);
    this.L.push({ o, netten });
    // het midden van de schaduw is het midden van de machine, niet zijn as
    const m = (voor - achter) / 2;
    this.vlekken.push({
      x: x - Math.sin(kijk) * m,
      z: z - Math.cos(kijk) * m,
      kijk,
      v: 0,
      maat: [voor + achter, half * 2, hoog],
    });
  }
  /** voor motor.js, vlak voor het tekenen */
  bij(oog, f = 1) {
    const ver = (this.oog = Math.hypot(oog.x - MIDDEN[0], oog.z - MIDDEN[1], oog.y));
    for (const { o, netten } of this.L) {
      o.visible = ver < VER * f;
      o.children[0].geometry = netten[Math.hypot(oog.x - o.position.x, oog.z - o.position.z, oog.y) < DICHT ? 0 : 1];
    }
    this.boer?.detail(ver < 160 * f, ver);
    this.schaduw.zet(this.boer && ver < VER * f ? this.vlekken : [], oog);
  }
  dingen() {
    return [];
  }
  /** je loopt en rijdt er niet doorheen */
  raak(x, z, h) {
    return this.L.length && raak(x, z, h) !== null ? { x, z, v: 0, vast: true } : null;
  }
  kan() {
    return !!this.boer && this.op.vrij() && bijBoer(this.S.x, this.S.z);
  }
  /** de knop in beeld, of de toets E */
  doe() {
    if (!this.kan()) return false;
    this.op.werk();
    return true;
  }
  uit() {}
  naarBuiten() {}
  tik(dt) {
    const { S, op, boer, stand } = this,
      kan = this.kan();
    if (this.oog < HAAL) this.haal();
    if (op.knop.hidden === kan) op.knop.hidden = !kan;
    if (!boer) return;
    if (this.oog < 200) {
      // hij kijkt naar je als je dichtbij bent
      const bij = Math.hypot(S.x - BOER.x, S.z - BOER.z) < 9;
      stand[5] = bij ? Math.atan2(BOER.x - S.x, BOER.z - S.z) : Math.atan2(...BOER.u);
      boer.stand(stand, dt);
    }
    if (!this.gezien && opErf(S.x, S.z) && op.vrij()) {
      this.gezien = true;
      op.melding(t('Het erf van de witte boerderij. De boer bij de trekker heeft werk voor je.'), 4500);
    }
  }
}
