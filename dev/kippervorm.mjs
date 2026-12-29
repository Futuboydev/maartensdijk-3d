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

export function controleerKippervorm(w) {
  const { model, W } = w;
  const geel = W.U.uLak.value,
    rood = W.U.uLak2.value;
  assert.ok(geel.x > geel.y && geel.y > 0.25 && geel.z < 0.05, 'gele baklak');
  assert.ok(rood.x > 0.25 && rood.y < 0.08 && rood.z < 0.08, 'rood onderstel');

  const lak = stofNr('lak'),
    lak2 = stofNr('lak2'),
    rubber = stofNr('rubber');
  function vlak(naam, deel, gebied, stof, minsteOppervlak, aandeel) {
    const { totaal, metStof } = oppervlak(model.delen[deel], gebied, stof);
    assert.ok(totaal >= minsteOppervlak, naam + ' ontbreekt of is te klein');
    assert.ok(metStof / totaal >= aandeel, naam + ' heeft niet de gewenste kleur');
  }
  // Meet de buitenkant aan beide zijden, niet de vloer, het rooster of kleine bevestigingen.
  for (const kant of [-1, 1]) {
    const zij = (p) => kant * p.x > 1.18;
    const rib = (p) => kant * p.x > 1.26;
    vlak('Onderwand', 'bak', (p) => zij(p) && p.y > 1.45 && p.y < 2.22, lak, 10, 0.95);
    vlak('Opzetstuk', 'bak', (p) => zij(p) && p.y > 2.45 && p.y < 2.94, lak, 6, 0.95);
    vlak('Ribben onderwand', 'bak', (p) => rib(p) && p.y > 1.45 && p.y < 2.22, lak, 0.5, 0.9);
    vlak('Ribben opzetstuk', 'bak', (p) => rib(p) && p.y > 2.45 && p.y < 2.94, lak, 0.4, 0.9);
  }
  vlak('Achterklep', 'klep', (p) => p.y > 1.4 && p.y < 2.85, lak, 6, 0.95);
  vlak(
    'Chassis',
    'kipper',
    (p) => Math.abs(p.x) < 0.6 && Math.abs(p.z) < 2.4 && p.y > 0.85 && p.y < 1.02,
    lak2,
    2,
    0.8,
  );
  vlak('Dissel', 'kipper', (p) => p.z < -3.1 && p.z > -4.5 && p.y > 0.55 && p.y < 0.92, lak2, 1, 0.7);
  vlak(
    'Steunpoot',
    'kipper',
    (p) => p.z < -3.48 && p.z > -3.76 && Math.abs(p.x) > 0.3 && Math.abs(p.x) < 0.58 && p.y > 0.3 && p.y < 0.74,
    lak2,
    0.15,
    0.7,
  );
  vlak('Band', 'karwiel', (p) => Math.hypot(p.y, p.z) > 0.42, rubber, 3, 0.95);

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
