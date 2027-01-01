// Twee canvas fietstassen op de bagagedrager en op straat de afhaalstapel, brievenbussen en ringen.
import * as T from 'three';
import { ring } from './bezorgbeeld.js';
import { Voertuig } from './voertuig.js';
import { net } from './wegmodellen.js';

function tassen() {
  const n = net();
  for (const kant of [-1, 1]) {
    const x = kant * 0.172;
    n.doos('stof', x, 0.574, 0.56, 0.18, 0.32, 0.414);
    n.doos('plaat', x, 0.635, 0.56, 0.188, 0.21, 0.426);
    n.doos('stof', x, 0.712, 0.56, 0.19, 0.035, 0.43);
    for (const z of [0.435, 0.685]) {
      n.doos('rubber', x, 0.601, z, 0.194, 0.292, 0.026);
      n.doos('metaal', x + kant * 0.1, 0.57, z, 0.012, 0.035, 0.038);
    }
    n.doos('hemel', x, 0.493, 0.772, 0.135, 0.036, 0.009);
    n.doos('achterlicht', x, 0.565, 0.778, 0.113, 0.044, 0.009);
    n.doos('rubber', kant * 0.088, 0.763, 0.55, 0.176, 0.019, 0.042);
  }
  return n.klaar();
}
function krant() {
  const n = net();
  n.doos('hemel', 0, 0, 0, 0.022, 0.256, 0.324);
  for (const s of [-1, 1]) {
    n.doos('kop', s * 0.012, 0.082, 0, 0.004, 0.034, 0.28);
    for (let i = 0; i < 3; i++) n.doos('dons', s * 0.012, 0.04 - i * 0.018, 0, 0.004, 0.009, 0.26);
  }
  return n.klaar();
}
function stapel() {
  const n = net();
  n.doos('stof', 0, 0.23, 0, 0.62, 0.46, 0.42);
  for (let i = 0; i < 7; i++) n.doos(i % 2 ? 'dons' : 'hemel', 0, 0.48 + i * 0.034, 0, 0.54, 0.031, 0.35);
  for (const s of [-1, 1]) n.doos('plaat', 0.15 * s, 0.588, 0, 0.032, 0.255, 0.36);
  n.doos('kop', 0, 0.705, -0.1, 0.24, 0.006, 0.06);
  return n.klaar();
}
function bus() {
  const n = net();
  n.doos('metaal', 0, 0.415, 0, 0.072, 0.83, 0.072);
  n.doos('kop', 0, 0.982, 0, 0.46, 0.36, 0.2);
  n.doos('kunststof', 0, 1.176, 0, 0.5, 0.04, 0.245);
  n.doos('kunststof', 0, 1.065, 0.105, 0.36, 0.065, 0.014);
  n.doos('metaal', 0, 1.11, 0.125, 0.38, 0.012, 0.066, 0.18);
  n.doos('hemel', 0, 0.925, 0.105, 0.2, 0.048, 0.013);
  return n.klaar();
}

const OP = new T.Vector3(0, 1, 0),
  POS = new T.Vector3(),
  Q = new T.Quaternion();
export class Krantbeeld {
  constructor(M) {
    this.M = M;
    const delen = { stapel: stapel(), bus: bus(), ...ring() };
    this.merk = new Voertuig(M, { delen }, 0);
    for (const naam of Object.keys(delen))
      if (naam !== 'stapel' && naam !== 'bus') this.merk.deel(naam, null, { schaduw: false });
    this.plek = new Voertuig(M, { delen }, 0);
    this.bus = this.plek.deel('bus', null, { schaduw: false });
    this.stapel = this.plek.deel('stapel', null, { schaduw: false });
    M.voertuigen.add(this.merk.g, this.plek.g);
    this.weg();
  }
  hang(fiets) {
    // De tassen gebruiken de bestaande belichting en beweging van de fiets, zonder het gedeelde fietsmodel te veranderen.
    this.tas = new T.Group();
    fiets.g.add(this.tas);
    this.tas.add(new T.Mesh(tassen(), fiets.mat));
    const papier = krant();
    this.papier = Array.from({ length: 3 }, (_, i) => {
      const p = new T.Mesh(papier, fiets.mat);
      p.position.set([0.155, -0.17, 0.203][i], 0.736 + i * 0.017, 0.56);
      p.rotation.x = (i - 1) * 0.07;
      this.tas.add(p);
      return p;
    });
  }
  tik(S, fiets, doel, aantal) {
    if (fiets && !this.tas) this.hang(fiets);
    if (this.tas) {
      this.tas.visible = aantal > 0;
      this.papier.forEach((p, i) => (p.visible = i < aantal));
    }
    const dichtbij = Math.hypot(doel.x - S.x, doel.z - S.z) < 260;
    this.merk.toon(dichtbij);
    this.plek.toon(dichtbij);
    if (!dichtbij) return;
    this.bus.visible = aantal > 0;
    this.stapel.visible = !this.bus.visible;
    const [x, z] = doel.pak;
    this.merk.zet(POS.set(doel.x, this.M.ophoging(doel.x, doel.z) || 0, doel.z), Q.identity());
    this.plek.zet(POS.set(x, this.M.ophoging(x, z) || 0, z), Q.setFromAxisAngle(OP, doel.kijk));
  }
  weg() {
    if (this.tas) this.tas.visible = false;
    this.merk.toon(false);
    this.plek.toon(false);
  }
}
