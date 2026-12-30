// De echte modellen en trekker, zonder browser: koppelen, laden naast de rijdende hakselaar en alleen lossen op de kuilplaat.
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';
import { Maiskipper } from '../src/maiskipper.js';
import { Maiswerk } from '../src/maiswerk.js';
import { Hakselaar } from '../src/hakselaar.js';
import { Land } from '../src/land.js';
import { Gastwerktuigen, werktuigStand } from '../src/gastwerktuig.js';
import { keurLand } from '../src/samenland.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';
import { AKKER, KUIL, LAADPLEK } from '../src/maisplek.js';
import { plek } from '../src/erf.js';

for (const vorm of ['klein', 'groot', 'akkerpro', 'ultra']) {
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
  const p = plek(5);
  W.verzet(p);
  W.toon(true);
  W.plaats();
  assert.equal(W.vol, 0);
  assert.equal(W.wielen.length, 4);
  for (let x = AKKER.begin; x <= AKKER.eind; x += 0.5)
    for (let z = AKKER.z - 2.1; z <= AKKER.z + 2.1; z += 0.5) {
      assert.ok(!M.vast(x, z) && M.bodem(x, z) === 4, 'de maïsakker is niet vrij');
      assert.equal(land.bij(x, z), null, 'maïs ligt op het hooiland');
    }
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
  wacht(30, () => {
    const [x] = W.mond;
    const mis = H.x - 0.8 - x;
    t.in.gas = mis > 0.1 && t.v < 1.6 ? 0.3 : 0;
    t.in.rem = mis < -1 ? 0.4 : 0;
  });
  assert.equal(
    W.vol,
    1,
    'laden bij de hakselaar: ' + JSON.stringify({ vol: W.vol, wagen: W.mond, hakselaar: H.x, kijk: W.kijk, v: t.v }),
  );
  assert.ok(H.x > -37, 'hakselaar heeft niet gereden');
  assert.equal(W.waarom(), 'kuil');
  W.wil = true;
  wacht(2);
  assert.equal(W.vol, 1);
  assert.equal(W.vrachten, 0);
  t.in.gas = t.in.rem = 0;
  t.v = 0;
  // Achterkant op de gemarkeerde kuil: dezelfde richting, de trekker een wagenlengte verderop.
  const kijk = -Math.PI / 2;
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
  W.samenOpslag(2.5);
  assert.ok(Math.abs(W.H.g.scale.x - Math.cbrt(2.5)) < 1e-6);
  assert.equal(W.vrachten, 1, 'gedeelde kuil geeft geen extra persoonlijke beloning');
  assert.ok(Math.abs(W.opslag - 1) < 1e-6);
  W.samenOpslag(0);
  assert.equal(W.hoop, undefined);
  W.samenOpslag(null);
  assert.ok(W.hoop && W.H.g.visible, 'na verlaten van de kamer keert de eigen kuil terug');
  // Netwerkstand van het echte gele model, zonder browser: de andere speler heeft geen eigen maïshoop.
  const G = new Gastwerktuigen(M, {
    maak: () => new Maiskipper(M, k, tr, land, {}),
    gast: () => null,
    vrij: () => [19],
  });
  W.vol = 0.6;
  W.kiep = 0.7;
  W.gelost = 0.3;
  const d = keurLand({ t: 1000, w: werktuigStand(W, 1000) });
  assert.ok(d);
  G.stand(1, d.w, 1000);
  G.tik(0.05, 1200, false);
  const g = G.werktuig(1);
  assert.equal(g.soort, 'gelekipper');
  assert.equal(g.vol, 0.6);
  assert.equal(g.kiep, 0.7);
  assert.equal(g.hoop, undefined);
  G.bij({ x: g.x, y: 0, z: g.z }, 1);
  G.weg(1);
  assert.equal(G.werktuig(1), null);
  console.log(vorm, 'VGM-kipper gevuld, gereden en gelost');
}

// Wisselen gebruikt de echte modelkeuze, ook wanneer dezelfde carrosserie een andere uitvoering krijgt.
{
  const M = dorp(),
    S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
    R = Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm: 'groot' }),
    t = await R.haal('trekker');
  t.neerzetten(-23.2, -145.2, (-77 * Math.PI) / 180);
  const trek = t.wat.trek[0],
    lak = t.U.uLak.value.toArray();
  assert.ok(await R.wissel('akkerpro'));
  assert.equal(t.vorm, 'akkerpro');
  assert.ok(t.wat.trek[0] > trek);
  assert.notDeepEqual(t.U.uLak.value.toArray(), lak);
  const akker = t.wat.trek[0];
  assert.ok(await R.wissel('ultra'));
  assert.equal(t.vorm, 'ultra');
  assert.ok(t.wat.trek[0] > akker);
  assert.deepEqual(t.U.uLak.value.toArray(), [0.025, 0.08, 0.36]);
  assert.ok(await R.wissel('klein'));
  assert.equal(t.vorm, 'klein');
  console.log('Alle trekkeruitvoeringen wisselen op het erf');
}
