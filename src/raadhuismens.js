// De mensen in het raadhuis: een lijf voor iedereen, in een keer getekend, met per persoon een houding en eigen kleren.
// Niemand lijkt op een bestaand persoon.
import * as T from 'three';

const klem = (q, a, b) => Math.max(a, Math.min(b, q)),
  A = new T.Vector3(),
  B = new T.Vector3(),
  M = new T.Matrix4(),
  Q = new T.Quaternion(),
  Q2 = new T.Quaternion(),
  E = new T.Euler(0, 0, 0, 'YXZ'),
  RECHT = new T.Vector3(0, -1, 0),
  NUL = new T.Matrix4().makeScale(0, 0, 0),
  AFSTAND = 0.00025;
/** onderdelen, met wat het voor de kleren is: 0 = lijf, 1 = bovenarm, 2 = onderarm, 3 = onderbeen, 4 = bovenbeen */
const DELEN = { romp: 0, hoofd0: 0, dij: 4, scheen: 3, bovenarm: 1, onderarm: 2 };

export class Mensen {
  /** model = speler.json, aantal = mensen, mat(deel) = materiaal voor dat soort onderdeel */
  constructor(model, aantal, mat) {
    this.model = model;
    this.g = new T.Group();
    // kleren per persoon: trui (en hoe lang de mouw is), broek (en of er een pak bij hoort), haar, huid
    this.kleur = ['c_trui', 'c_broek', 'c_haar', 'c_huid'].map(
      () => new T.InstancedBufferAttribute(new Float32Array(aantal * 4), 4),
    );
    this.kleurDubbel = this.kleur.map(() => new T.InstancedBufferAttribute(new Float32Array(aantal * 8), 4));
    this.d = {};
    this.driehoeken = 0;
    for (const [n, soort] of Object.entries(DELEN)) {
      const g = new T.BufferGeometry(),
        twee = n === 'romp' || n === 'hoofd0' ? 1 : 2,
        bron = model.delen[n];
      for (const a of ['a_p', 'a_n', 'a_m']) g.setAttribute(a, bron.getAttribute(a));
      g.setIndex(bron.index);
      ['c_trui', 'c_broek', 'c_haar', 'c_huid'].forEach((a, i) =>
        g.setAttribute(a, (twee > 1 ? this.kleurDubbel : this.kleur)[i]),
      );
      g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
      const q = new T.InstancedMesh(g, mat(soort), aantal * twee);
      q.frustumCulled = false;
      this.d[n] = q;
      this.g.add(q);
      this.driehoeken += (bron.index.count / 3) * aantal * twee;
    }
    const p = model.delen.onderarm.getAttribute('a_p');
    let laag = 0;
    for (let i = 0; i < p.count; i++) laag = Math.min(laag, p.getY(i));
    this.L1 = model.boven;
    this.L2 = -laag * AFSTAND - 0.05; // tot in de palm
    // een geraamte dat voor iedereen om de beurt goed gezet wordt
    const groep = ([x, y, z], ouder) => {
      const g = new T.Object3D();
      g.position.set(-y, z, -x);
      ouder?.add(g);
      return g;
    };
    this.lijf = new T.Object3D();
    this.romp = groep([0, 0, model.heup[2]], this.lijf);
    this.hoofd = groep([0, 0, 0], this.romp);
    this.been = [1, -1].map((k) => {
      const h = groep([0, model.heup[1] * k, model.heup[2]], this.lijf);
      return { k, h, n: groep([0, 0, -model.dij], h) };
    });
    this.arm = [1, -1].map((k) => {
      const h = groep([0, model.schouder[1] * k, model.schouder[2] - model.heup[2]], this.romp);
      return { k, h, n: groep([0, 0, -model.boven], h) };
    });
  }
  /** kleren van een persoon: { trui, mouw, broek, pak, haar, huid } */
  kleed(i, w) {
    [
      [...w.trui, w.mouw ?? 1],
      [...w.broek, w.pak ? 1 : 0],
      [...w.haar, 0],
      [...w.huid, 0],
    ].forEach((c, a) => {
      this.kleur[a].array.set(c, i * 4);
      this.kleurDubbel[a].array.set(c, i * 8);
      this.kleurDubbel[a].array.set(c, i * 8 + 4);
      this.kleur[a].needsUpdate = this.kleurDubbel[a].needsUpdate = true;
    });
  }
  weg(i) {
    for (const [n, q] of Object.entries(this.d)) {
      if (n === 'romp' || n === 'hoofd0') q.setMatrixAt(i, NUL);
      else for (const j of [0, 1]) q.setMatrixAt(i * 2 + j, NUL);
    }
  }
  /**
   * Zet een persoon neer. l, r = plek, y = hoogte van de vloer, h = richting (0 = verder de zaal in), zit 0..1, stap = fase van het lopen, loopt 0..1,
   * draai en knik = hoofd, buig = voorover. hand = [links, rechts], elk [punt in de zaal, hoeveel 0..1] of niets.
   */
  zet(i, { l, r, y = 0, h, zit = 0, stap = 0, loopt = 0, draai = 0, knik = 0, buig = 0, hand = [] }) {
    const { lijf, romp, hoofd, been, arm, d, model } = this;
    lijf.position.set(l, y - (model.heup[2] - 0.57) * zit + 0.018 * loopt * Math.abs(Math.sin(stap)), r);
    lijf.rotation.y = -h - Math.PI / 2;
    romp.rotation.x = -0.02 - buig;
    hoofd.rotation.set(-knik, klem(draai, -1.05, 1.05), 0, 'YXZ');
    // het hoofd draait om de nek, niet om de heup
    hoofd.position.copy(NEK).sub(A.copy(NEK).applyEuler(hoofd.rotation));
    for (const q of been) {
      const f = stap + (q.k > 0 ? Math.PI : 0),
        w = Math.sin(f) * loopt;
      q.h.rotation.x = w * 0.45 * (1 - zit) + (Math.PI / 2 - 0.04) * zit;
      q.n.rotation.x = -(0.05 + 0.6 * Math.max(0, Math.cos(f)) * loopt) * (1 - zit) - 1.52 * zit;
      q.h.rotation.z = -q.k * (0.02 + 0.05 * zit);
    }
    lijf.updateMatrix();
    romp.updateMatrix();
    M.multiplyMatrices(lijf.matrix, romp.matrix).invert();
    arm.forEach((q, j) => {
      E.set(Math.sin(stap + (q.k > 0 ? 0 : Math.PI)) * loopt * 0.4 + 0.05 + buig, 0, -q.k * 0.09);
      let knak = 0.22 + 0.2 * loopt;
      Q.setFromEuler(E);
      const doel = hand[j];
      if (doel && doel[1] > 0) {
        // twee stukken arm naar een punt: de elleboog buigt zoveel als nodig is
        A.set(...doel[0])
          .applyMatrix4(M)
          .sub(q.h.position);
        const { L1, L2 } = this,
          m = klem(A.length(), 0.14, L1 + L2 - 0.004),
          k = Math.PI - Math.acos(klem((L1 * L1 + L2 * L2 - m * m) / (2 * L1 * L2), -1, 1));
        B.set(0, -L1 - L2 * Math.cos(k), -L2 * Math.sin(k)).normalize();
        Q2.setFromUnitVectors(B, A.normalize());
        // ellebogen iets naar buiten
        Q2.premultiply(new T.Quaternion().setFromAxisAngle(A, -q.k * 0.35));
        Q.slerp(Q2, doel[1]);
        knak += (k - knak) * doel[1];
      }
      q.h.quaternion.copy(Q);
      q.n.rotation.x = knak;
    });
    lijf.updateMatrixWorld(true);
    d.romp.setMatrixAt(i, romp.matrixWorld);
    d.hoofd0.setMatrixAt(i, hoofd.matrixWorld);
    been.forEach((q, j) => {
      d.dij.setMatrixAt(i * 2 + j, q.h.matrixWorld);
      d.scheen.setMatrixAt(i * 2 + j, q.n.matrixWorld);
    });
    arm.forEach((q, j) => {
      d.bovenarm.setMatrixAt(i * 2 + j, q.h.matrixWorld);
      d.onderarm.setMatrixAt(i * 2 + j, q.n.matrixWorld);
    });
  }
  /** jouw eigen onderarm: van de hand naar de elleboog; niets = niet in beeld */
  eigen(i, hand, elleboog) {
    this.weg(i);
    if (!hand) return;
    B.set(...elleboog)
      .sub(A.set(...hand))
      .normalize();
    A.addScaledVector(B, this.L2);
    this.d.onderarm.setMatrixAt(i * 2 + 1, M.compose(A, Q.setFromUnitVectors(RECHT, B.negate()), E1));
  }
  /** waar een hand is van wie het laatst is neergezet: 0 = links, 1 = rechts */
  handVan(j) {
    return new T.Vector3(0, -this.L2, 0).applyMatrix4(this.arm[j].n.matrixWorld);
  }
  klaar() {
    for (const q of Object.values(this.d)) q.instanceMatrix.needsUpdate = true;
  }
}
const NEK = new T.Vector3(0, 0.56, 0),
  E1 = new T.Vector3(1, 1, 1);
