import { leesModel, modelLader } from './modelbestand.mjs';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { werktuigen, toonbank } from './werktuigen.js';

const L = modelLader();
const M = { L, leven: [], voertuigen: new Group(), ophoging: () => 0 };
const bank = toonbank(M);
for (const item of werktuigen) {
  await bank.zet(item, { x: 10, z: 20, kijk: 0 });
  const w = M.leven.at(-1);
  const standen = new Set();
  for (let i = 0; i < 100; i++) {
    const p = bank.beeld(0.05, true);
    if (i === 40 && item.model === 'hakselaar') assert.ok(w.toeren > 0 && w.pijp > 0 && w.laag > 0);
    if (item.model === 'gelekipper') {
      assert.equal(w.vracht.visible, false);
      if (i === 40) assert.ok(w.kiep > 0.7);
    }
    assert.ok(Object.values(p).every(Number.isFinite));
    w.W.g.updateMatrixWorld(true);
    const stand = [];
    w.W.g.traverse((o) => {
      if (!o.isMesh) return;
      assert.ok(o.geometry.getAttribute('a_p').count > 0);
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
      stand.push(...o.matrixWorld.elements);
    });
    assert.ok(stand.length);
    standen.add(stand.join(','));
  }
  assert.ok(standen.size > 1, item.naam + ' beweegt niet');
  const stil = bank.beeld(0, false);
  const moment = w.draai;
  assert.deepEqual(bank.beeld(1, false), stil);
  assert.equal(w.draai, moment);
  bank.draai(Math.PI / 2, 0);
  assert.notDeepEqual(bank.beeld(0, false), stil);
  const afstand = (p) => Math.hypot(p.x - w.x, p.z - w.z, p.y - w.h - item.doel);
  for (const [factor, grens] of [
    [100, 24],
    [0.001, 3],
  ]) {
    bank.zoom(factor);
    assert.ok(Math.abs(afstand(bank.beeld(0, false)) - grens) < 1e-6);
  }
  bank.weg();
  assert.equal(bank.actief, false);
  const aantal = M.leven.length;
  await bank.zet(item, { x: 20, z: 30, kijk: 0 });
  assert.equal(M.leven.length, aantal);
  assert.equal(w.W.g.visible, true);
  assert.ok(Math.abs(afstand(bank.beeld(0, false)) - item.afstand) < 1e-6);
  bank.weg();
  assert.equal(w.W.g.visible, false);
  console.log(item.naam, 'geslaagd');
}

// Extra modellen zijn ook te controleren voordat ze in de keuzelijst staan.
for (const naam of process.argv.slice(2)) {
  const { aantal } = await leesModel(naam);
  console.log(naam, aantal, 'driehoeken in de afzonderlijke onderdelen');
}
