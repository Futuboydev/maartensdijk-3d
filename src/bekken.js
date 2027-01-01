// De twee bekken van de hakselaar: de brede voor maïs en de smalle met tanden voor gras. Eén hangt aan de hakselaar, de andere
// staat op de grond naast het maïsland.
import { groep } from './maaier.js';
import { BEKPLEK } from './maisplek.js';
import { Voertuig } from './voertuig.js';

const VOUW = 2.72, // zo ver klappen de vleugels om, in radialen
  VOL = 0.28; // zo ver draaien haspel en vijzel ten opzichte van de trommels

/** een van beide bekken aan of uit; de schaduw gaat mee */
const zicht = (delen, aan) => {
  for (const m of delen) m.visible = m.userData.schaduw ? (m.userData.schaduw.visible = aan) : aan;
};

export class Bekken {
  /** W = het voertuig waar ze aan hangen, G = de groep die op en neer gaat */
  constructor(W, G) {
    const { trommels, gras, vleugel } = W.model,
      [hy, hz] = vleugel;
    this.gras = false;
    // de buitenste delen van de maïsbek klappen naar binnen; hun scharnier ligt evenwijdig aan de rijrichting
    this.vleugels = [1, -1].map((kant) => ({ kant, g: groep(G, 0, hy * kant, hz) }));
    this.trommels = trommels.map(([x, y], i) => {
      const v = Math.abs(y) > hy && this.vleugels.find((v) => v.kant * y > 0),
        g = v ? groep(v.g, x, y - hy * v.kant, -hz) : groep(G, x, y, 0);
      return { g, m: W.deel('trommel', g), kant: y > 0 ? 1 : -1, voor: i * 0.4 };
    });
    this.haspel = groep(G, gras.haspel[0], 0, gras.haspel[1]);
    this.vijzel = groep(G, gras.vijzel[0], 0, gras.vijzel[1]);
    this.delen = {
      mais: [
        W.deel('bek', G),
        ...this.vleugels.map((v) => W.deel(v.kant > 0 ? 'vleugell' : 'vleugelr', v.g)),
        ...this.trommels.map((t) => t.m),
      ],
      gras: [W.deel('grasbek', G), W.deel('grashaspel', this.haspel), W.deel('vijzel', this.vijzel)],
    };
    this.zet(false);
  }
  zet(gras) {
    this.gras = gras;
    zicht(this.delen.mais, !gras);
    zicht(this.delen.gras, gras);
  }
  /** 0 = uitgeklapt, 1 = de vleugels liggen omgekeerd boven op het midden */
  vouw(v) {
    for (const { g, kant } of this.vleugels) g.rotation.z = -kant * v * VOUW;
  }
  draai(a) {
    if (!this.gras) for (const t of this.trommels) t.g.rotation.y = t.kant * (a + t.voor);
    else {
      this.haspel.rotation.x = -a * (1 + VOL);
      this.vijzel.rotation.x = -a * 2;
    }
  }
}

/** de bek die er niet aan hangt */
export class LosseBek {
  constructor(M, model, lak, lak2) {
    this.M = M;
    const W = (this.W = new Voertuig(M, model, 0));
    M.voertuigen.add(W.g);
    M.sch?.add(W.sch);
    W.U.uLak.value.copy(lak);
    W.U.uLak2.value.copy(lak2);
    this.B = new Bekken(W, W.g);
    this.zet(true);
  }
  zet(gras) {
    const { W, M } = this,
      { x, z, kijk } = BEKPLEK;
    this.B.zet(gras);
    W.toon(true);
    W.sprong = true;
    W.g.rotation.set(0, kijk, 0);
    W.zet(W.g.position.clone().set(x, (M.ophoging?.(x, z, 0) || 0) + W.model.ophang[1], z), W.g.quaternion.clone());
  }
  bij(oog, f) {
    this.W.g.visible = Math.hypot(oog.x - BEKPLEK.x, oog.z - BEKPLEK.z, oog.y) < 260 * f;
  }
  dingen() {
    return [];
  }
}
