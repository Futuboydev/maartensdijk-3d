// De kuilplaat: groeit de kuil met elke vracht, kun je er met elke trekker overheen, houden de wanden je tegen en telt een vracht
// gras van de gewone kipper ook mee? Dat de maïs er komt, testen mais.mjs en hakselen.mjs.
//   node test/kuil.mjs
import assert from 'node:assert/strict';
import { TREKKERS } from '../src/trekkerkeuze.js';
import { Boer, VORMEN } from '../src/boer.js';
import { naar, uit } from '../src/erf.js';
import { GeleKipper } from '../src/gelekipper.js';
import { Kipper } from '../src/kipper.js';
import { dikte, Kuilplaat, losplek, PLAAT, VAK, wand } from '../src/kuilplaat.js';
import { Land } from '../src/land.js';
import { laadModel } from '../src/voertuig.js';
import { Rijdek } from '../src/rijdek.js';
import { dorp, json } from './dorp.mjs';
import { browser, luister, server } from './gereedschap.mjs';

const DT = 1 / 30,
  mid = (PLAAT.a0 + PLAAT.a1) / 2;
// ---- rekenen ----
{
  const K = new Kuilplaat();
  assert.equal(K.hoogte(...uit(-32, 17.5)), 0);
  let was = 0;
  for (let i = 1; i <= 8; i++) {
    K.erbij('mais', 1);
    assert.equal(K.stand.mais.los, 1);
    K.wagens = () => [{ ...losplek('mais'), v: 2 }];
    for (let j = 0; j < 300; j++) K.tik(DT);
    assert.equal(K.stand.mais.los, 0, 'de berg wordt niet aangereden');
    assert.ok(K.stand.mais.h > was + 0.03 && Math.abs(K.stand.mais.h - dikte(i)) < 0.01, 'de kuil groeit niet');
    was = K.stand.mais.h;
  }
  assert.ok(was < PLAAT.muur - 0.3, 'de kuil komt boven de wand uit');
  assert.equal(K.stand.gras.h, 0);
  // nergens een trede: je rijdt er rustig op en af
  for (let a = PLAAT.a0 - 2; a < PLAAT.a1 + 2; a += 0.25) {
    const stap = Math.abs(K.hoogte(...uit(a + 0.25, 17.5)) - K.hoogte(...uit(a, 17.5)));
    assert.ok(stap < 0.09, `te steil bij ${a}: ${stap}`);
  }
  // een ander in de kamer bracht ook iets
  K.zet('mais', 10);
  assert.equal(K.stand.mais.vrachten, 10);
  const { b } = VAK.mais;
  assert.ok(wand(...uit(mid, b - 3.65)) && wand(...uit(mid, b + 3.65)) && !wand(...uit(mid, b)));
}
// ---- rijden en lossen ----
const dek = new Rijdek(json('a27.json').stroken, [-9e4, -9e4, 9e4, 9e4], () => false),
  M0 = dorp(),
  [mens, geel, wagen] = await Promise.all(['leven', 'gelekipper', 'trekker'].map((n) => laadModel(M0.L, n)));
for (const vorm of TREKKERS) {
  const model = await laadModel(M0.L, VORMEN[vorm].model);
  for (const wat of ['mais', 'gras']) {
    const M = dorp(),
      v = new Boer(M, model, mens, vorm),
      W = wat === 'gras' ? new Kipper(M, wagen, wagen, new Land(), {}) : new GeleKipper(M, geel, wagen, new Land(), {}),
      K = (M.kuilplaat = new Kuilplaat()),
      { b } = VAK[wat],
      { kijk } = losplek(wat);
    // met het viaduct erbij: wie hoog staat zonder brug onder zich, kan daar niet verder
    M.dek = dek;
    M.muurBij = wand;
    K.erbij(wat, 9);
    K.stand[wat].los = 0;
    K.wagens = () => [v, W];
    for (let i = 0; i < 200; i++) K.tik(DT);
    v.motor = v.aanwezig = true;
    v.neerzetten(...uit(PLAAT.a0 - 14, b), kijk);
    W.toon(true);
    W.koppel(v);
    assert.ok(v.hang(W), 'de kipper past er niet achter');
    W.vol = 1;
    const tik = () => {
        v.tik(DT);
        W.tik(DT);
        K.tik(DT);
      },
      achter = () => naar(...W.uit(W.los, 0))[0];
    let top = 0;
    // van het westen af de kuil op, tot de achterkant goed staat
    for (let i = 0; i < 1500 && achter() < 63; i++) {
      v.in.gas = v.v < 2.5 ? 0.6 : 0;
      tik();
      top = Math.max(top, v.h);
    }
    assert.ok(achter() >= 63, `${vorm} komt niet over de kuil: ${achter()}`);
    assert.ok(top > 1.1, 'de trekker gaat niet omhoog');
    assert.ok(!M.vast(...uit(63, b), 1.3) && M.vast(...uit(mid, b + 3.6), 1.3), 'boven op de kuil');
    Object.assign(v.in, { gas: 0, rem: 1 });
    for (let i = 0; i < 60 && v.v > 0.01; i++) tik();
    v.in.rem = 0;
    v.v = 0;
    assert.equal(W.vak, wat);
    assert.equal(W.waarom(), null);
    W.wil = true;
    for (let i = 0; i < 420; i++) tik();
    assert.equal(W.vrachten, 1);
    assert.ok(Math.abs(K.stand[wat].vrachten - 10) < 1e-6, 'de vracht telt niet mee');
    assert.ok(K.stand[wat].los > 0.95 && W.H.g.visible, 'er ligt geen losse berg');
    // en er aan de andere kant weer af
    for (let i = 0; i < 1500 && achter() < PLAAT.a1 + 1; i++) {
      v.in.gas = v.v < 2.5 ? 0.6 : 0;
      v.in.stuur = 0;
      tik();
      if (v.x > uit(-9, b)[0]) break;
    }
    assert.ok(naar(v.x, v.z)[0] > PLAAT.a1 + 3, vorm + ' komt er niet af');
    assert.ok(v.h < 0.4);
    // opzij kom je er niet uit
    v.neerzetten(...uit(mid, b), kijk + Math.PI / 2);
    assert.ok(M.vast(...uit(mid, b + 3.6)) && M.vast(...uit(mid, b - 3.6)));
  }
}
console.log('rekenen, rijden en lossen goed met', TREKKERS.length, 'trekkers');

// ---- in het spel ----
const fouten = [],
  s = await server(),
  br = await browser(),
  p = await br.newPage({ viewport: { width: 800, height: 450 } });
p.on('pageerror', (e) => fouten.push(e.message));
luister(p);
await p.addInitScript(() => {
  let rij = [],
    t = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      t += 33;
      const l = rij;
      rij = [];
      for (const f of l) f(performance.now() + t);
      window.__md?.M.R.getContext().finish();
    }
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.BK?.klaar && __md.R.vloot.chinook, null, { timeout: 90000, polling: 100 });
await p.evaluate(() => document.querySelector('#b_trekker').click());
await p.waitForFunction(() => __md.R.v?.soort === 'trekker', null, { timeout: 60000, polling: 100 });
await p.waitForFunction(() => (__frame(1), __md.BK.EK.klaar && __md.M.kuilplaat), null, {
  timeout: 90000,
  polling: 200,
});
// allebei de kippers, op een kuil waar al vijf vrachten liggen
for (const [wat, soort] of [
  ['gras', 'kipper'],
  ['mais', 'gelekipper'],
]) {
  const { x, z, kijk } = losplek(wat),
    uitslag = await p.evaluate(
      ([x, z, kijk, wat, soort]) => {
        const { M, R, BK } = __md,
          { v } = R,
          K = M.kuilplaat,
          rijdt = K.wagens;
        K.wagens = () => [];
        K.erbij(wat, 5);
        K.stand[wat].los = 0;
        if (wat === 'mais') BK.GK.W.opslag = 5;
        for (let i = 0; i < 200; i++) K.tik(0.05);
        v.neerzetten(196.2, 76.3, (-107.5 * Math.PI) / 180);
        v.v = 0;
        __frame(1);
        BK.EK.kies(soort);
        const W = BK.EK.machine(soort);
        v.neerzetten(x, z, kijk);
        const [ax, az] = W.uit(W.los, 0);
        v.neerzetten(v.x + x - ax, v.z + z - az, kijk);
        W.vol = 1;
        if (wat === 'mais') W.volGeladen = true;
        __frame(3);
        const mag = W.waarom(),
          hoog = [v.h, W.p.y];
        W.wil = true;
        for (let i = 0; i < 400 && W.vol; i++) __frame(1);
        const { los } = K.stand[wat];
        // eroverheen gereden: dan is de berg aangedrukt
        K.wagens = () => [{ x, z, v: 3 }];
        __frame(100);
        K.wagens = rijdt;
        BK.EK.los(v);
        return {
          mag,
          hoog,
          los,
          vol: W.vol,
          stand: { ...K.stand[wat] },
          beeld: BK.GK.kuil.kuilen.map((k) => k.o.visible),
        };
      },
      [x, z, kijk, wat, soort],
    );
  const zeg = JSON.stringify(uitslag);
  assert.equal(uitslag.mag, null, zeg);
  assert.ok(uitslag.hoog[1] > 0.8, 'de kipper staat niet op de kuil: ' + zeg);
  assert.equal(uitslag.vol, 0, zeg);
  assert.ok(uitslag.los > 0.9 && uitslag.stand.los === 0 && uitslag.stand.h > dikte(5.5), zeg);
  assert.ok(Math.abs(uitslag.stand.vrachten - 6) < 1e-6, zeg);
  assert.ok(uitslag.beeld[wat === 'mais' ? 0 : 1], 'je ziet de kuil niet');
}
assert.deepEqual(fouten, []);
await br.close();
s.stop();
console.log('spel goed');
