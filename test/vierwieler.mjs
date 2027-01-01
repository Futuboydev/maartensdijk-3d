// De trekker met vier even grote wielen: klopt het model, draait hij kort met alle wielen, past alles erachter, en speel je hem
// vrij met loonwerk?
//   node test/vierwieler.mjs
import assert from 'node:assert/strict';
import { Akker } from '../src/akker.js';
import { Boer, VORMEN } from '../src/boer.js';
import { Kar } from '../src/kar.js';
import { Ploegtuig } from '../src/ploegtuig.js';
import { Progressie } from '../src/progressie.js';
import { trekkerVrij, volgendeTrekker } from '../src/trekkerkeuze.js';
import { meesturen } from '../src/vierwieler.js';
import { laadModel } from '../src/voertuig.js';
import { Voerwerk } from '../src/voerwerk.js';
import { Mengwagen } from '../src/mengwagen.js';
import { dorp } from './dorp.mjs';
import { browser, luister, server } from './gereedschap.mjs';

const M = dorp(),
  model = await laadModel(M.L, 'vierwieler'),
  mens = await laadModel(M.L, 'leven'),
  A = new Akker(),
  V = VORMEN.vierwieler;
M.hinder = () => null;
// ---- model ----
const { voor, achter } = model.wielen;
assert.deepEqual(voor.slice(1), achter.slice(1), 'de wielen zijn niet even groot');
assert.equal(voor[0], V.wat.basis);
let som = 0;
for (const [naam, d] of Object.entries(model.delen))
  som += (d.i?.length ?? d[1] ?? 0) * (naam.endsWith('wiel') ? 2 : 1);
if (som) assert.ok(som / 3 < 30000, 'te zwaar: ' + som / 3);
assert.equal(meesturen(0), 1);
assert.equal(meesturen(-3), 1);
assert.equal(meesturen(12), 0);
// ---- draaicirkel ----
const nieuw = () => {
    const v = new Boer(M, model, mens, 'vierwieler');
    v.motor = v.aanwezig = true;
    return v;
  },
  vrij = A.uit(12, 42),
  cirkel = (recht) => {
    const v = nieuw(),
      { wat } = v;
    v.eigen = v.wat = { ...wat, achterStuurt: !recht };
    v.neerzetten(...vrij, 0);
    let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < 30 * 40; i++) {
      v.in.stuur = 1;
      v.in.gas = v.v < 2 ? 0.4 : 0;
      v.tik(1 / 30);
      if (i < 240) continue;
      [x0, x1, z0, z1] = [Math.min(x0, v.x), Math.max(x1, v.x), Math.min(z0, v.z), Math.max(z1, v.z)];
    }
    assert.ok(Math.abs(x1 - x0 - (z1 - z0)) < 0.5, 'hij rijdt geen rondje');
    return x1 - x0;
  };
const kort = cirkel(false),
  lang = cirkel(true);
console.log(`draaicirkel van het midden: ${kort.toFixed(1)} m, zonder achterwielen ${lang.toFixed(1)} m`);
assert.ok(kort < 11 && lang > kort * 1.8, 'de achterwielen helpen niet');
{
  // de wielen staan tegengesteld, en op de weg staan de achterste recht
  const v = nieuw(),
    hoek = (voor) => v.wielen.find((r) => r.voor === voor).n.rotation.y;
  v.neerzetten(...vrij, 0);
  v.stuur = 0.3;
  v.plaats(0.01);
  assert.ok(Math.abs(hoek(true) - 0.3) < 1e-6 && Math.abs(hoek(false) + 0.3) < 1e-6);
  v.v = 12;
  v.plaats(0.01);
  assert.ok(Math.abs(hoek(false)) < 1e-6);
}
{
  // hard op de weg blijft hij rustig
  const v = nieuw();
  v.neerzetten(...A.uit(12, 80), Math.atan2(A.langs[0], A.langs[1]));
  let top = 0;
  for (let i = 0; i < 30 * 9; i++) {
    v.in.gas = 1;
    v.in.stuur = 0;
    v.tik(1 / 30);
    top = Math.max(top, v.v);
  }
  assert.ok(top > 8 && Math.abs(v.vz) < 0.2, 'hij komt niet op gang: ' + top);
}
// ---- werktuigen ----
for (const soort of ['ploeg', 'kopeg', 'zaaier']) {
  const v = nieuw(),
    W = new Ploegtuig(M, await laadModel(M.L, soort), soort, A);
  v.neerzetten(...A.uit(12, 60), Math.atan2(A.langs[0], A.langs[1]));
  W.toon(true);
  W.koppel(v);
  assert.ok(v.hang(W), soort + ' past er niet achter');
}
{
  // met de mengwagen rondrijden en recht achteruit steken: hij klapt niet dubbel
  const v = nieuw(),
    W = new Mengwagen(M, await laadModel(M.L, 'mengwagen'), new Voerwerk(), { zeg() {} });
  v.neerzetten(...A.uit(12, 30), Math.atan2(A.langs[0], A.langs[1]));
  W.toon(true);
  W.koppel(v);
  assert.ok(v.hang(W), 'de mengwagen past er niet achter');
  assert.ok(W.kar instanceof Kar);
  const knik = () => Math.abs(Math.atan2(Math.sin(v.kijk - W.kar.q.kijk), Math.cos(v.kijk - W.kar.q.kijk)));
  let ergst = 0;
  const rijd = (s, gas, rem, stuur) => {
    for (let i = 0; i < s * 30; i++) {
      Object.assign(v.in, { gas, rem, stuur });
      v.tik(1 / 30);
      W.tik(1 / 30);
      ergst = Math.max(ergst, knik());
    }
  };
  rijd(12, 0.4, 0, 1);
  rijd(3, 0, 0.4, 0);
  rijd(8, 0, 0.5, 0);
  assert.ok(ergst < 1.35, 'de kar klapt dubbel: ' + ergst);
  assert.ok(knik() < 0.35, 'achteruit komt hij niet recht: ' + knik());
}
// ---- vrijspelen ----
{
  const P = new Progressie();
  assert.equal(trekkerVrij('vierwieler', P), false);
  P.loonwerk(100, 1);
  assert.equal(trekkerVrij('vierwieler', P), false);
  P.loonwerk(100, 2);
  assert.ok(trekkerVrij('vierwieler', P));
  assert.equal(volgendeTrekker('groot', P), 'vierwieler');
  assert.ok(trekkerVrij('vierwieler', new Progressie({ sandbox: true })));
}
console.log('rijden, werktuigen en vrijspelen goed');

// ---- in het spel ----
const fouten = [],
  s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 800, height: 450 } });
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
  // de keuze van de vorige keer, en de beloning voor het loonwerk
  if (!localStorage.getItem('md_trekker')) {
    localStorage.setItem('md_trekker', '"vierwieler"');
    localStorage.setItem(
      'md_progressie',
      JSON.stringify({ geld: 0, voertuigen: ['trekker'], missies: { vakman: { beloning: 0, op: 1 } } }),
    );
  }
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.BK?.klaar && __md.R.vloot.chinook, null, { timeout: 90000, polling: 100 });
await p.evaluate(() => document.querySelector('#b_trekker').click());
await p.waitForFunction(() => __md.R.v?.soort === 'trekker', null, { timeout: 60000, polling: 100 });
assert.equal(await p.evaluate(() => __md.R.v.vorm), 'vierwieler');
await p.waitForFunction(() => (__frame(1), __md.BK.EK.klaar), null, { timeout: 90000, polling: 200 });
// elke machine op het erf past erachter
const niet = await p.evaluate(async () => {
  const { EK, B } = __md.BK,
    { v } = __md.R,
    fout = [];
  v.v = 0;
  for (const m of EK.machines) {
    v.neerzetten(196.2, 76.3, (-107.5 * Math.PI) / 180);
    __frame(1);
    EK.kies(m);
    if (EK.machine(m).trekker !== v && !(m === 'balen' && B.trekker === v)) fout.push(m);
    else EK.los(v);
  }
  return fout;
});
assert.deepEqual(niet, [], 'deze machines passen er niet achter');
await p.evaluate(() => __md.BK.toon());
// wisselen gaat gewoon door naar de volgende
await p.evaluate(() => (__md.R.v.neerzetten(82, 335, 0), document.querySelector('#d_vorm').click()));
await p.waitForFunction(() => (__frame(1), __md.R.v.vorm === 'klein'), null, { timeout: 30000, polling: 100 });
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('spel goed');
