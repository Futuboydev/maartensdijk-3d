// Controleer de gele kipper aan de hand van de gewenste vorm en kleur, los van het dorpslicht.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { stofNr } from '../src/voertuig.js';

function oppervlak(net, gebied, stof) {
  const pos = net.getAttribute('a_p'),
    mat = net.getAttribute('a_m'),
    index = net.index;
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    midden = new Vector3(),
    ab = new Vector3(),
    ac = new Vector3();
  let totaal = 0,
    metStof = 0;
  for (let i = 0; i < index.count; i += 3) {
    const ia = index.getX(i),
      ib = index.getX(i + 1),
      ic = index.getX(i + 2);
    a.fromBufferAttribute(pos, ia).multiplyScalar(0.00025);
    b.fromBufferAttribute(pos, ib).multiplyScalar(0.00025);
    c.fromBufferAttribute(pos, ic).multiplyScalar(0.00025);
    midden
      .copy(a)
      .add(b)
      .add(c)
      .multiplyScalar(1 / 3);
    if (!gebied(midden)) continue;
    const maat = ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2;
    totaal += maat;
    // De voertuigshader gebruikt de stof van de laatste hoek van de driehoek.
    if (mat.getX(ic) === stof) metStof += maat;
  }
  return { totaal, metStof };
}

const VOUWEN = [
  [1.52, 0.98],
  [1.74, 1.075],
  [2.24, 1.165],
  [2.82, 1.195],
  [3.62, 1.205],
];

/** Afstand tot het midden van de bak, tussen twee vouwen van de gele buitenwand. */
function wandbreedte(y) {
  const i = VOUWEN.findIndex(([hoogte]) => hoogte >= y);
  const [laag, a] = VOUWEN[i - 1],
    [hoog, b] = VOUWEN[i];
  return a + ((b - a) * (y - laag)) / (hoog - laag);
}

// De hoge silagekipper heeft gladde, gevouwen zijwanden en een naar voren hellende voorwand.
// Controleer elke vouw over de lengte van de bak, aan beide zijden en op de werkelijke hoogte.
function controleerWanden(model) {
  const pos = model.delen.bak.getAttribute('a_p'),
    mat = model.delen.bak.getAttribute('a_m'),
    lak = stofNr('lak'),
    [achter, voor, halfbreedte, hoogte] = model.bak;
  assert.deepEqual(model.bak, [-2.72, 4.62, 1.275, 4]);
  assert.equal(model.vloer, 1.62);
  for (const kant of [-1, 1]) {
    for (const [y, breedte] of [...VOUWEN, [3.62, halfbreedte], [hoogte, halfbreedte]]) {
      const lengtes = [];
      for (let i = 0; i < pos.count; i++) {
        if (
          mat.getX(i) === lak &&
          Math.abs(kant * pos.getX(i) * 0.00025 - breedte) < 0.001 &&
          Math.abs(pos.getY(i) * 0.00025 - y) < 0.001
        )
          lengtes.push(-pos.getZ(i) * 0.00025);
      }
      const neus = voor + (0.6 * (y - model.vloer)) / (hoogte - model.vloer);
      for (const eind of [achter, neus]) {
        assert.ok(
          lengtes.some((x) => Math.abs(x - eind) < 0.001),
          `Zijwand ${kant} op hoogte ${y} mist hoek bij ${eind}`,
        );
      }
    }
  }
}

export function controleerKippervorm(w) {
  const { model, W } = w;
  controleerWanden(model);
  const geel = W.U.uLak.value,
    rood = W.U.uLak2.value;
  assert.ok(geel.x === 0.74 && geel.y === 0.25 && geel.z === 0.001, 'gele baklak');
  assert.ok(rood.x > 0.25 && rood.y < 0.08 && rood.z < 0.08, 'rood onderstel');

  const lak = stofNr('lak'),
    lak2 = stofNr('lak2'),
    rubber = stofNr('rubber');
  function vlak(naam, deel, gebied, stof, minsteOppervlak, aandeel) {
    const { totaal, metStof } = oppervlak(model.delen[deel], gebied, stof);
    assert.ok(totaal >= minsteOppervlak, naam + ' ontbreekt of is te klein');
    assert.ok(metStof / totaal >= aandeel, naam + ' heeft niet de gewenste kleur');
  }
  // Geel aan de buitenkant, blank staal drie centimeter verder naar binnen.
  for (const kant of [-1, 1]) {
    const wand = (p) => kant * p.x > 0.96 && p.y > 1.62 && p.y < 3.62 && p.z < 2.6 && p.z > -4.55;
    const buiten = (p) => kant * p.x > wandbreedte(p.y) - 0.015;
    vlak('Buitenwand', 'bak', (p) => wand(p) && buiten(p), lak, 12, 0.95);
    vlak('Binnenwand', 'bak', (p) => wand(p) && !buiten(p), stofNr('metaal'), 12, 0.95);
    vlak('Bovenrand', 'bak', (p) => kant * p.x > 1.27 && p.y > 3.62 && p.y < 4, lak, 2.9, 0.95);
    vlak(
      'Schuine staander',
      'bak',
      (p) => p.z < -1.7 && p.z > -2.6 && p.y > 1.7 && p.y < 3.6 && kant * p.x > wandbreedte(p.y) + 0.01,
      lak,
      0.8,
      0.95,
    );
  }
  // De graanschuif onderaan en de rood-witte borden zijn afzonderlijke delen van de klep.
  vlak(
    'Achterklep',
    'klep',
    (p) =>
      p.z > 2.74 &&
      p.y > 1.5 &&
      p.y < 4 &&
      !(p.y < 2.1 && Math.abs(p.x) < 0.27) &&
      !(p.y > 2 && p.y < 2.5 && Math.abs(p.x) > 1),
    lak,
    6,
    0.95,
  );
  for (const kant of [-1, 1]) {
    const bord = (p) => p.z > 2.77 && p.y > 2.03 && p.y < 2.47 && kant * p.x > 1.02;
    for (const stof of ['wit', 'remklauw'])
      assert.ok(oppervlak(model.delen.klep, bord, stofNr(stof)).metStof > 0.07, 'Strepen op het bord');
  }
  vlak(
    'Chassis',
    'kipper',
    (p) => Math.abs(p.x) < 0.6 && Math.abs(p.z) < 2.4 && p.y > 1.08 && p.y < 1.38,
    lak2,
    2,
    0.8,
  );
  vlak('Dissel', 'kipper', (p) => p.z < -4.1 && p.z > -5.7 && p.y > 0.66 && p.y < 1.3, lak2, 1, 0.7);
  vlak(
    'Steunpoot',
    'kipper',
    (p) => p.z < -3.8 && p.z > -4.35 && Math.abs(p.x) < 0.18 && p.y > 0.4 && p.y < 0.92,
    lak2,
    0.4,
    0.95,
  );
  vlak('Band', 'karwiel', (p) => Math.hypot(p.y, p.z) > 0.5, rubber, 3, 0.95);

  assert.equal(model.assen.length, 2, 'tandemassen');
  assert.ok(Math.abs(model.assen[0] - model.assen[1]) > 1, 'afstand tussen de twee assen');
  assert.equal(w.wielen.length, 4);
  const wiel = model.delen.karwiel,
    pos = wiel.getAttribute('a_p'),
    mat = wiel.getAttribute('a_m');
  let links = Infinity,
    rechts = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    if (mat.getX(i) !== rubber) continue;
    const x = pos.getX(i) * 0.00025;
    links = Math.min(links, x);
    rechts = Math.max(rechts, x);
  }
  assert.ok(rechts - links >= 0.45, 'brede zwarte band');
}
