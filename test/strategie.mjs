import assert from 'node:assert/strict';
import {
  beurt,
  denk,
  DOEL,
  totaal,
  huur,
  leesPartij,
  opties,
  partij,
  RONDEN,
  stand,
  vermogen,
  zet,
} from '../src/strategie.js';
import { ingangen, FABRIEK } from '../src/ingangen.js';
import { maakToestel } from '../src/rit.js';
import { dorp } from './dorp.mjs';
import { Dorp } from '../src/dorp.js';
import { Progressie } from '../src/progressie.js';

// De kas van een partij begint voor elk dorp gelijk, ook in Sandbox.
for (const samen of [true, false]) {
  for (let aantal = 1; aantal < 6; aantal++) {
    const g = partij(1, [0], aantal, samen);
    while (beurt(g)) {
      const p = beurt(g);
      assert.ok(!zet(g, (p.id + 1) % 6, 'werk', 0));
      assert.ok(zet(g, p.id, ...denk(g)));
      assert.ok(p.geld >= 0 && p.oogst >= 0 && p.krat >= 0);
    }
    if (samen) {
      // De robots kunnen samen met een actieve speler winnen, maar niet als die alleen werkt.
      const doel = DOEL * g.mensen.length;
      assert.ok(totaal(g) >= doel);
      const passief = partij(1, [0], aantal, true);
      while (beurt(passief)) {
        const lid = beurt(passief);
        assert.ok(zet(passief, lid.id, ...(lid.robot ? denk(passief) : ['werk', 0])));
      }
      assert.ok(totaal(passief) < doel);
    }
    assert.equal(g.zetten.length, (1 + aantal) * RONDEN);
    assert.deepEqual(leesPartij(stand(g)), g);
    assert.equal(zet(g, 0, 'werk', 0), false);
    assert.ok(g.mensen.every((p) => vermogen(g, p) > 500));
  }
}
assert.equal(partij(1, [0, 0], 1, false), null);
assert.equal(leesPartij([1, [0, 1], 0, false, [['geld', 1000]]]), null);
assert.equal(leesPartij([1, [0], 6, true, []]), null);
const g = partij(2, [0, 2], 0, false);
assert.ok(zet(g, 0, 'woon', 5));
assert.ok(zet(g, 2, 'akker', 6));
assert.ok(!zet(g, 0, 'koop', 6), 'laatste wijk blijft behouden');
assert.ok(!zet(g, 0, 'bouw', 11), 'geen buurwijk');
assert.equal(huur(g, g.kaart[5]), 23);
assert.ok(zet(g, 0, 'park', 4));
assert.equal(huur(g, g.kaart[5]), 43);
assert.ok(zet(g, 2, 'bouw', 2));
assert.equal(g.mensen[1].krat, 1);
assert.ok(zet(g, 0, 'sper', 2));
assert.ok(!zet(g, 2, 'lever', 0));
assert.ok(zet(g, 2, 'werk', 0));
assert.ok(zet(g, 0, 'werk', 0));
assert.ok(zet(g, 2, 'lever', 0));
assert.ok(zet(g, 0, 'koop', 6));
assert.equal(g.kaart[6].eigenaar, 0);
const team = partij(3, [0, 1], 0, true);
assert.ok(zet(team, 0, 'maak', 0));
assert.ok(!opties(team).some(([a]) => a === 'sper'));
assert.ok(zet(team, 1, 'help', 0));
assert.deepEqual(
  team.mensen.map((p) => p.geld),
  [600, 400],
);
assert.ok(zet(team, 0, 'deel', 1));
assert.ok(zet(team, 1, 'lever', 0));
assert.equal(team.mensen[1].geld, 535);
assert.deepEqual(leesPartij(stand(team)), team);
for (const samen of [true, false]) {
  const vracht = partij(4, [0, 3], 0, samen);
  assert.ok(!zet(vracht, 0, 'samen', 3));
  for (const actie of ['oogst', 'maak']) {
    assert.ok(zet(vracht, 0, actie, 0));
    assert.ok(zet(vracht, 3, actie, 0));
  }
  assert.ok(!zet(vracht, 0, 'samen', 0));
  assert.equal(zet(vracht, 0, 'samen', 3), samen);
  for (const p of vracht.mensen) {
    assert.equal(p.krat, samen ? 1 : 4);
    assert.equal(p.geld, samen ? 500 + 3 * (90 + 25) : 500);
  }
  assert.deepEqual(leesPartij(stand(vracht)), vracht);
}
const kas = new Progressie({ sandbox: true });
assert.ok(kas.koopVastgoed('studio'));
assert.equal(kas.huur, 0);
assert.ok(kas.verkoopVastgoed('studio'));
assert.equal(kas.geld, 0);
assert.ok(!kas.verkoopVastgoed('studio'));
const M = dorp();
for (const p of [...ingangen(), FABRIEK]) assert.ok(!M.vast(p.x, -p.y), p.naam);
const v = await maakToestel(M, 'auto', 0);
for (const soort of ['motorfiets', 'vrachtwagen', 'auto']) {
  v.wisselAuto(soort);
  v.neerzetten(-1282.58, -154.92, -1.9693);
  v.motor = true;
  v.in.gas = 1;
  for (let i = 0; i < 100; i++) v.tik(1 / 60);
  assert.ok(v.v > 4, soort);
}
// Een echte rit telt alleen doorlopende stukken en keert één keer loon uit.
const wagen = { x: 0, z: 0, v: 0, kijk: 0, variant: 'vrachtwagen' };
const rit = () => ({
  wagen,
  doel: { x: 100, y: 0, naam: 'Tolakkerweg' },
  loon: 55,
  x: 0,
  z: 0,
  nodig: 60,
  afgelegd: 0,
});
const dorpeling = Object.assign(Object.create(Dorp.prototype), {
  R: { v: wagen },
  PR: new Progressie(),
  SM: { aan: false },
  raad: {},
  M: {},
  deuren: [],
  hoofd: {},
  vracht: {},
  d: { close() {} },
  melding() {},
  ververs() {},
  rit: rit(),
});
wagen.x = 100;
dorpeling.tik(1 / 60, false);
assert.equal(dorpeling.rit, null);
assert.equal(dorpeling.PR.geld, 0);
dorpeling.rit = rit();
for (let x = 0; x <= 100; x++) {
  wagen.x = x;
  dorpeling.tik(1 / 20, false);
}
dorpeling.loket();
assert.equal(dorpeling.rit, null);
assert.equal(dorpeling.PR.geld, 55);
console.log('Strategie, robots, spelgeld, ingangen en wegvoertuigen goed');
