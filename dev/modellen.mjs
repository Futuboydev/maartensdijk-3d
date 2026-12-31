import { leesModel, modelLader } from './modelbestand.mjs';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { werktuigen, toonbank } from './werktuigen.js';
import { proefwaarden } from './machineproef.js';
import { modelgegevens } from './modelgegevens.js';
import { controleerHakselvorm } from './hakselvorm.mjs';
import { controleerKippervorm } from './kippervorm.mjs';

const L = modelLader();
const M = { L, leven: [], voertuigen: new Group(), ophoging: () => 0 };
const bank = toonbank(M);
for (const item of werktuigen) {
  await bank.zet(item, { x: 10, z: 20, kijk: 0 });
  const w = M.leven.at(-1);
  const standen = new Set();
  bank.beeld(0, false);
  const eerste = modelgegevens(bank.modelvoertuig);
  assert.ok(eerste.driehoeken > 0);
  assert.ok(eerste.regels.every((r) => r.aantal > 0 && r.driehoeken > 0 && Number.isInteger(r.driehoeken)));
  assert.equal(
    eerste.driehoeken,
    eerste.regels.reduce((som, r) => som + r.driehoeken, 0),
  );
  if (item.model === 'hakselaar') {
    controleerHakselvorm(w.model);
    assert.equal(eerste.driehoeken, 20788);
    assert.deepEqual(
      eerste.regels.find((r) => r.naam === 'trommel'),
      { naam: 'trommel', aantal: 4, driehoeken: 3248 },
    );
    assert.equal(eerste.regels.find((r) => r.naam === 'voorwiel').aantal, 2);
    assert.equal(eerste.regels.find((r) => r.naam === 'achterwiel').aantal, 2);
  }
  if (item.model === 'gelekipper') {
    controleerKippervorm(w);
    // De eerste plaatsing bepaalt of de voorbeeldlading getoond wordt.
    bank.beeld(0, false);
    const leeg = modelgegevens(w);
    assert.equal(leeg.driehoeken, 13016);
    assert.deepEqual(
      leeg.regels.find((r) => r.naam === 'karwiel'),
      { naam: 'karwiel', aantal: 4, driehoeken: 7632 },
    );
    assert.ok(!leeg.regels.some((r) => r.naam === 'vracht' || r.naam === 'hoop'));
  }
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
  if (item.model === 'hakselaar') {
    // De handstand beweegt ook wanneer de automatische animatie stilstaat.
    bank.handmatig({ pijp: -1000, klep: 100, laag: 100, toeren: 1000 });
    for (let i = 0; i < 140; i++) bank.beeld(0.05, false);
    assert.ok(Math.abs(w.pijp + (110 * Math.PI) / 180) < 1e-8);
    assert.equal(w.klep, 1);
    assert.equal(w.laag, 1);
    assert.equal(w.toeren, 1);
    assert.equal(w.haalt, true);
    bank.handmatig(proefwaarden(item.model));
    for (let i = 0; i < 140; i++) bank.beeld(0.05, false);
    assert.equal(w.pijp, 0);
    assert.equal(w.klep, 0.3);
    assert.equal(w.laag, 0);
    assert.equal(w.toeren, 0);
    bank.automatisch();
    for (let i = 0; i < 40; i++) bank.beeld(0.05, true);
    assert.ok(w.toeren > 0 && w.pijp > 0);
  }
  if (item.model === 'gelekipper') {
    bank.handmatig({ kiep: 100, vol: 65 });
    bank.beeld(0.05, false);
    assert.equal(w.kiep, 0.84);
    assert.equal(w.vol, 0.65);
    assert.equal(w.vracht.visible, true);
    assert.equal(w.gelost, 0);
    assert.equal(w.H.g.visible, false);
    const vol = modelgegevens(w);
    assert.equal(vol.driehoeken, 14498);
    assert.equal(vol.regels.find((r) => r.naam === 'vracht').driehoeken, 1482);
    bank.handmatig({ kiep: -5, vol: NaN });
    bank.beeld(0.05, false);
    assert.equal(w.kiep, 0);
    assert.equal(w.vol, 0);
    assert.equal(w.vracht.visible, false);
    bank.automatisch();
  }
  bank.weg();
  assert.equal(bank.actief, false);
  assert.equal(bank.modelvoertuig, null);
  assert.equal(modelgegevens(w).driehoeken, 0);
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
