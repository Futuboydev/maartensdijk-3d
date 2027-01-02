// Dezelfde schoten in een missie, vrij en in een kamer. Zonder browser.
import assert from 'node:assert/strict';
import { Drones, eerste } from '../src/drones.js';
import { Progressie, PULS } from '../src/progressie.js';
import { Treffers, keurTreffer, losPand } from '../src/treffers.js';
import { SOORTEN } from '../src/samen.js';
import { Schade } from '../src/schade.js';
import { maakOpslag } from '../src/opslag.js';

const huis = { dakhoogte: (x, z) => (Math.abs(x) <= 3 && Math.abs(z) <= 4 ? 7 : 0) };
assert.deepEqual(losPand(huis, 2, 1), [-4, -5, 4, 5]);
assert.equal(losPand({ dakhoogte: () => 8 }, 0, 0), null);
assert.equal(losPand({ dakhoogte: (x, z) => (x === 4 && z === 5 ? 5 : huis.dakhoogte(x, z)) }, 0, 0), null);
const bewaar = maakOpslag(false, undefined, true);
const pr = new Progressie({ bewaar });
pr.verdien(3000 + PULS.prijs - 1);
assert.ok(!pr.koopPuls());
assert.ok(pr.koop('chinook'));
assert.ok(!pr.koopPuls());
pr.verdien(1);
assert.ok(pr.koopPuls());
assert.equal(pr.geld, 0);
assert.ok(!pr.koopPuls());
assert.ok(new Progressie({ bewaar }).puls);
pr.verlies('chinook');
assert.ok(!pr.puls);
assert.ok(new Progressie({ sandbox: true }).puls);

// De kogel gaat in één beeld door een gevel van één meter en daarna een speler.
const k = { x: 20, y: 1, z: 0, vx: 200, vy: 0, vz: 0, t: 0 };
const persoon = { x: 14, y: 1, z: 0, id: 1, rx: 0.3, ry: 0.9, rz: 0.3 };
const muur = (x) => (x >= 7 && x < 8 ? 5 : 0);
const inslag = eerste(k, 0.1, muur, [persoon]);
assert.ok(!inslag.doelwit && Math.abs(inslag.x - 7) < 0.01);
assert.equal(eerste(k, 0.1, () => 0, [persoon]).doelwit, persoon);
assert.equal(
  eerste({ ...k, z: 1 }, 0.1, () => 0, [persoon]),
  null,
);
assert.equal(eerste({ ...k, x: 6 }, 0.1, muur, [persoon]), null);
for (const missie of [false, true]) {
  const w = new Drones(() => 0.5);
  if (missie) w.start(0);
  w.doelen = () => [persoon];
  w.kogels.push({ ...k, x: 0 });
  const raak = w.tik(0.1, null, false).filter(([a]) => a === 'inslag');
  assert.equal(raak.length, 1);
  assert.equal(raak[0][1].doelwit, persoon);
  assert.equal(w.kogels.length, 0);
  w.kogels.push({ ...k, x: 0, vreemd: true });
  assert.ok(!w.tik(0.1, null, false).some(([a]) => a === 'inslag'));
}
const berichten = [],
  beelden = [],
  piloot = [SOORTEN.indexOf('f35')];
const sm = {
  aan: true,
  id: 0,
  gasten: { G: new Map([[1, { x: 14, y: 0, z: 0, soort: 'loop' }]]) },
  lees: () => ({ weg: false }),
  saldi: new Map(),
  lijn: { laatste: new Map([[1, piloot]]), stuurTreffer: (b) => berichten.push(b) },
};
const bot = {
  id: 2,
  x: 14,
  y: 0,
  z: 0,
  begin(n) {
    this.stil = n;
  },
  sta: (n) => n,
};
const R = {},
  g = { L: [{ x: 12, y: 0, z: 1 }] },
  a = { x: 6, z: 0, maat: [4, 2, 1.5] };
const op = {
  bewaar,
  M: { dakhoogte: muur, W: { littekens() {} } },
  S: { x: 14, z: 0 },
  R,
  leven: () => ({ aan: true, mensen: { G: [g] }, verkeer: { L: [a] } }),
  spel: () => sm,
  schade: () => ({ S: { aan: true, erbij: Schade.prototype.erbij } }),
  robots: () => ({ R: [bot] }),
  melding() {},
  vrij: () => true,
  beeld: (q) => beelden.push(q),
};
const tr = new Treffers(op);
const b = { id: 0, x: 14, y: 1, z: 0, n: 1, wapen: 'kanon' };
for (const fout of [{ x: NaN }, { id: 6 }, { n: 0 }, { wapen: 'vals' }])
  assert.equal(keurTreffer({ ...b, ...fout }), null);
tr.hoor(1, b);
tr.hoor(1, b);
assert.equal(tr.hp, 92);
assert.equal(beelden.length, 1);
tr.hoor(1, { ...b, n: 2, x: -100 });
assert.equal(tr.hp, 92);
R.v = { soort: 'auto', x: 14, z: 0 };
tr.hoor(1, { ...b, n: 3, wapen: 'raket' });
assert.equal(R.v.schade, 1);
assert.ok(R.v.total);
R.v = null;
tr.hoor(1, { ...b, n: 4, id: 2, wapen: 'raket' });
assert.equal(bot.hp, 0);
assert.equal(bot.stil, 5);
piloot[0] = SOORTEN.indexOf('chinook');
const puls = { ...b, n: 5, wapen: 'puls' };
tr.hoor(1, puls);
assert.equal(tr.hp, 92);
sm.saldi.set(1, { puls: true });
tr.hoor(1, puls);
tr.hoor(1, puls);
assert.equal(tr.hp, 67);
const [gast, voet, auto] = tr.doelen();
assert.equal(gast.id, 1);
tr.raak({ ...b, raket: true, doelwit: voet });
tr.raak({ ...b, raket: true, doelwit: auto });
assert.equal(g.L[0].hp, 0);
assert.equal(a.hp, 0);
tr.raak({ ...inslag, raket: true });
assert.equal(new Treffers(op).lijst.length, 1);
tr.tik(5);
assert.equal(bot.hp, 100);
assert.equal(g.L[0].hp, 100);
assert.equal(berichten.length, 6);
assert.deepEqual(berichten.slice(0, 3), berichten.slice(3));
const spel2 = new Treffers({ ...op, M: huis });
spel2.raak({ x: 0, y: 7, z: 0, raket: true });
const opAfstand = new Treffers({ ...op, M: huis });
assert.deepEqual(opAfstand.lijst.at(-1).puin, [-4, -5, 4, 5]);
opAfstand.onthoud([{ x: 45, y: 10, z: 36, r: 4, puin: [-9000, -9000, 9000, 9000] }]);
assert.equal(opAfstand.lijst.at(-1).puin, null);
assert.equal(keurTreffer({ ...b, id: -3, wapen: 'raket', puin: [-5, -1, 50, 5] }).puin, null);
console.log('Shop, terrein, spelers, verkeer, robots, dubbele berichten en schade goed');
