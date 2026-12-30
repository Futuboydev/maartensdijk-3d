// De visite zit in de kamer van de kijker. De korte kant bij de keuken blijft vrij voor de gastheer.
import * as T from 'three';
import { HAP, TAFEL, naarMond, pakken } from './koffie.js';

const PLEKKEN = [
  [3.32, -0.32, 0],
  [4.42, -0.34, 0],
  [2.67, -1.17, -Math.PI / 2],
  [3.26, -2, Math.PI],
  [4.44, -2, Math.PI],
];

// Een bericht beschrijft wat iemand nu doet. Hetzelfde bericht een tel later is geen tweede hap.
export function schik(bezoek, lijst, maak) {
  const aanwezig = new Set(lijst.map((q) => q.id)),
    bezet = new Set();
  for (const [id, p] of bezoek) {
    if (!aanwezig.has(id)) p.g.visible = false;
    if (p.g.visible) bezet.add(p.plek);
  }
  for (const { id, saldo } of lijst) {
    let p = bezoek.get(id);
    if (!p?.g.visible) {
      const i = PLEKKEN.findIndex((_, n) => !bezet.has(n));
      if (i < 0) continue;
      const [x, z, hoek] = PLEKKEN[i];
      p ??= maak(id);
      Object.assign(p, { plek: i, signaal: 1, doe: 1, sinds: HAP, happen: 0, slokken: 0 });
      p.g.visible = true;
      p.stoel.visible = i !== 0; // de stoel bij de bloemen staat er altijd
      p.g.position.set(x, 0, z);
      p.g.rotation.y = hoek;
      bezet.add(i);
    }
    if (p.signaal === saldo.stoel) continue;
    p.signaal = saldo.stoel;
    if (p.signaal === 2 || p.signaal === 3) {
      p.doe = p.signaal;
      p.sinds = 0;
      if (p.doe === 2) p.slokken = Math.min(3, p.slokken + 1);
      else p.happen = Math.min(3, p.happen + 1);
    }
  }
}

export function dekTafel(p, d) {
  // Deel de vormen en materialen, nooit de huidige stand van het eigen kopje of gebak.
  const maak = (naam, ouder = p.g) => {
    const m = new T.Mesh(d[naam].geometry, d[naam].material);
    ouder.add(m);
    return m;
  };
  p.schotel = maak('schotel');
  p.schotel.position.set(0.13, TAFEL.hoog, -0.53);
  p.kop = maak('kop');
  p.koffie = maak('koffie', p.kop);
  p.bord = maak('bord');
  p.bord.position.set(-0.09, TAFEL.hoog, -0.54);
  p.gebak = [0, 1, 2].map((i) => maak('gebak' + i, p.bord));
  p.vork = maak('vork');
  p.hap = maak('hap', p.vork);
  p.mw = new T.Matrix4();
}

const doel = new T.Vector3(),
  richting = new T.Vector3(),
  buiging = new T.Vector3(),
  draai = new T.Quaternion(),
  kantel = new T.Quaternion();
const { clamp } = T.MathUtils;

// Zowel de gastheer als de visite buigt de elleboog tot de hand het doel bereikt.
export function reik(p, arm, punt, na) {
  const { L1, L2 } = p;
  richting.copy(punt).applyMatrix4(p.mw).sub(arm.h.position);
  const l = clamp(richting.length(), 0.14, L1 + L2 - 0.004);
  const buig = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - l * l) / (2 * L1 * L2), -1, 1));
  buiging.set(0, -L1 - L2 * Math.cos(buig), -L2 * Math.sin(buig)).normalize();
  draai.setFromUnitVectors(buiging, richting.normalize());
  draai.premultiply(kantel.setFromAxisAngle(richting, -arm.k * 0.35));
  arm.h.quaternion.slerp(draai, na);
  arm.n.rotation.x += (buig - arm.n.rotation.x) * na;
}

export function geniet(p, id, dt, tijd) {
  const t = (p.sinds = Math.min(HAP, p.sinds + dt));
  const hap = p.doe === 3,
    slok = p.doe === 2;
  const mond = naarMond(t),
    hand = pakken(t);
  const drink = slok ? mond : 0,
    eet = hap ? mond : 0;
  p.romp.rotation.x = -0.07 + 0.013 * Math.sin(tijd * 2 + id) - 0.045 * mond;
  p.hoofd.rotation.y = 0.1 * Math.sin(tijd + id) * (1 - mond);
  p.hoofd.rotation.x = 0.105 * drink - 0.04 * eet;
  p.mens.updateMatrix();
  p.romp.updateMatrix();
  p.hoofd.updateMatrix();
  p.mw.multiplyMatrices(p.mens.matrix, p.romp.matrix);
  // Mond van het spelermodel in bouw/voetbal.py, ook als het hoofd meedraait.
  mondpunt.set(0, 0.681, -0.103).applyMatrix4(p.hoofd.matrix).applyMatrix4(p.mw);
  p.mw.invert();

  const y = TAFEL.hoog;
  // Laat de bovenrand de lippen raken. Het middelpunt van het kopje ligt lager.
  p.kop.position.copy(p.schotel.position);
  p.kop.position.y += 0.008;
  p.kop.position.lerp(doel.copy(mondpunt).sub(rand), drink);
  p.kop.rotation.set(0.42 * drink, Math.PI, 0);
  const vol = 1 - (p.slokken - (slok ? clamp((1.22 - t) / 0.46, 0, 1) : 0)) / 3;
  p.koffie.visible = vol > 0;
  p.koffie.position.y = 0.012 + 0.046 * vol;
  p.koffie.scale.set(0.024 + 0.012 * vol, 1, 0.024 + 0.012 * vol);
  p.koffie.rotation.x = 0.3 * drink;
  doel.set(0.19, y + 0.04, -0.42);
  if (slok) doel.lerp(p.kop.position, hand).addScaledVector(oor, hand);
  reik(p, p.arm[1], doel, 1);

  const weg = p.happen - (hap && t < 0.3 ? 1 : 0);
  for (let i = 0; i < 3; i++) p.gebak[i].visible = i >= weg;
  p.vork.position.set(-0.17, y + 0.022, -0.55);
  if (hap) {
    mondpunt.y -= 0.012;
    mondpunt.z -= 0.012;
    doel.copy(p.bord.position);
    doel.x += (p.happen - 2) * 0.035;
    doel.y += 0.054;
    doel.lerp(mondpunt, eet);
    p.vork.position.lerp(doel, hand);
  }
  p.vork.rotation.set(0.42 * eet, -0.52 * eet, 0);
  p.hap.visible = hap && t >= 0.3 && t < 0.98;
  doel.set(0, 0, 0.105).applyQuaternion(p.vork.quaternion).add(p.vork.position);
  reik(p, p.arm[0], doel, 1);
}

const oor = new T.Vector3(0.06, 0.035, 0),
  rand = new T.Vector3(0, 0.046, 0.065),
  mondpunt = new T.Vector3();
