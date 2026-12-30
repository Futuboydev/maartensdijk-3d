// De echte modellen en trekker, zonder browser: koppelen, laden naast de rijdende hakselaar, wegrijden terwijl hij blijft staan, en
// alleen lossen op de kuilplaat. En of de hakselaar de hele akker af kan zonder de sloot in te rijden.
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';
import { Maiskipper } from '../src/maiskipper.js';
import { Maiswerk } from '../src/maiswerk.js';
import { Hakselaar } from '../src/hakselaar.js';
import { Land } from '../src/land.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';
import { KUIL, LAADPLEK, MAIS, uitPerceel } from '../src/maisplek.js';
import { plek } from '../src/erf.js';

const M0 = dorp(),
  land0 = new Land();
for (let p = MAIS.p; p <= MAIS.p + MAIS.breed; p += 0.5)
  for (let q = MAIS.q; q <= MAIS.q + MAIS.lang; q += 0.5) {
    const [x, z] = uitPerceel(p, q);
    assert.ok(!M0.vast(x, z) && M0.bodem(x, z) === 4, 'de maïsakker is niet vrij');
    assert.equal(land0.bij(x, z), null, 'maïs ligt op het hooiland');
  }

for (const vorm of ['klein', 'groot']) {
  const M = dorp(),
    land = new Land(),
    S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
    R = Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm }),
    t = await R.haal('trekker'),
    [k, tr, h] = await Promise.all(['gelekipper', 'trekker', 'hakselaar'].map((n) => laadModel(M.L, n))),
    W = new Maiskipper(M, k, tr, land, {}),
    H = new Hakselaar(M, h),
    A = new Maiswerk(H, W);
  M.leven = [W, H];
  M.vloot = [t];
  W.verzet(plek(5));
  W.toon(true);
  W.plaats();
  assert.equal(W.vol, 0);
  assert.equal(W.wielen.length, 4);
  t.motor = true;
  t.toon(true);
  t.neerzetten(LAADPLEK.x, LAADPLEK.z, LAADPLEK.kijk);
  W.koppel(t);
  assert.ok(t.hang(W), 'VGM-kipper past niet achter de trekker');
  assert.equal(W.vol, 0, 'aankoppelen mag geen lading maken');
  const wacht = (s, doe) => {
    for (let i = 0; i < Math.round(s * 30); i++) {
      doe?.();
      t.tik(1 / 30);
      W.tik(1 / 30);
      A.tik(1 / 30);
    }
  };
  // naast de hakselaar blijven rijden, met het midden van de bak ongeveer naast de cabine
  const vooruit = () => {
    const [x, z] = W.mond;
    return -Math.sin(H.kijk) * (x - H.x) - Math.cos(H.kijk) * (z - H.z);
  };
  wacht(60, () => {
    const mis = -1 - vooruit();
    t.in.gas = !W.volGeladen && mis > 0.2 && t.v < 2.6 ? 0.35 : 0;
    t.in.rem = W.volGeladen || mis < -1.5 ? 0.4 : 0;
    if (t.v < 0.1 && t.in.rem) t.in.rem = 0;
  });
  assert.equal(W.vol, 1, 'laden bij de hakselaar: ' + JSON.stringify({ vol: W.vol, s: A.s, naast: A.naast(), v: t.v }));
  assert.ok(A.s > 40, 'hakselaar heeft niet gereden');
  assert.equal(W.waarom(), 'kuil');
  W.wil = true;
  wacht(2);
  assert.equal(W.vol, 1);
  assert.equal(W.vrachten, 0);
  t.in.gas = t.in.rem = 0;
  t.v = 0;
  // Achterkant op de gemarkeerde kuil: dezelfde richting, de trekker een wagenlengte verderop.
  const stond = [H.x, H.z, H.kijk, A.veld.over],
    kijk = -Math.PI / 2;
  t.neerzetten(KUIL.x + W.lang - W.los + 3, KUIL.z, kijk);
  // Stem de exacte achterzijde af op de kuil: de lange en korte trekker hebben een andere haakafstand.
  const [x, z] = W.uit(W.los, 0);
  t.neerzetten(t.x + KUIL.x - x, t.z + KUIL.z - z, kijk);
  wacht(0.1);
  assert.ok(W.bijKuil, 'de kuil is onbereikbaar');
  assert.equal(W.waarom(), null);
  W.wil = true;
  wacht(10);
  assert.equal(W.vol, 0);
  assert.equal(W.vrachten, 1);
  assert.ok(Math.abs(W.opslag - 1) < 1e-6);
  assert.ok(W.hoop && W.H.g.visible);
  assert.deepEqual(
    [H.x, H.z, H.kijk, A.veld.over],
    stond,
    'de hakselaar hoort te blijven staan tot de kipper terug is',
  );
  console.log(vorm, 'VGM-kipper gevuld, gereden en gelost');

  if (vorm === 'groot') continue;
  // de hele akker af, met een kipper die er steeds goed naast rijdt en meteen leeg is
  A.naast = () => H.richt(...H.uit(-1, A.weg.bij(A.s).baan % 2 ? -4.5 : 4.5));
  A.versperd = () => false;
  for (let i = 0; i < 40000 && !A.klaar; i++) {
    A.tik(1 / 30);
    W.vol = 0;
    W.volGeladen = false;
    if (i % 10) continue;
    for (const [v, l] of [
      [H.model.voor, 2.2],
      [H.model.voor, -2.2],
      [0, 1.4],
      [0, -1.4],
      [H.model.achter, 1.2],
      [H.model.achter, -1.2],
    ]) {
      const p = H.uit(v, l);
      assert.ok(!M.vast(...p), `de hakselaar rijdt ergens tegenaan bij ${A.s.toFixed(1)} m, ${p.map(Math.round)}`);
    }
  }
  assert.ok(A.klaar, 'de hakselaar komt niet klaar');
  assert.ok(A.veld.deel > 0.99, `er bleef maïs staan: ${A.veld.deel}`);
  // je bent bij de kuil, dus er staat nieuwe maïs en hij begint opnieuw
  A.tik(1 / 30);
  assert.ok(!A.klaar && A.veld.deel === 0 && A.s === 0);
  console.log('hele akker gehakseld, banen en bochten vrij');
}
