// De Akkerpro en de Ultra hebben een eigen model. Past alles er nog aan: de trekhaak, de werktuigen en de voorlader?
//   node test/trekkervormen.mjs
import assert from 'node:assert/strict';
import { Boer, VORMEN } from '../src/boer.js';
import { laadModel } from '../src/voertuig.js';
import { Voorlader } from '../src/voorlader.js';
import { dorp } from './dorp.mjs';

const M = dorp(),
  groot = await laadModel(M.L, VORMEN.groot.model),
  mens = await laadModel(M.L, 'leven'),
  lader = new Voorlader(M, await laadModel(M.L, 'voorlader'), await laadModel(M.L, 'trekker'), M.weiland),
  gezien = new Set([VORMEN.groot.model]),
  /** grenzen van een deel: [van, tot] langs x, y en z van de site */
  doos = (m, deel) => {
    const p = m.delen[deel].attributes.a_p,
      b = [0, 1, 2].map(() => [1e9, -1e9]);
    for (let i = 0; i < p.count; i++)
      ['getX', 'getY', 'getZ'].forEach((k, j) => {
        const w = p[k](i) * 0.00025; // zo staat het in het bestand, zie voertuig.js
        b[j] = [Math.min(b[j][0], w), Math.max(b[j][1], w)];
      });
    return b;
  };
for (const vorm of ['akkerpro', 'ultra']) {
  const V = VORMEN[vorm],
    m = await laadModel(M.L, V.model);
  assert.ok(!gezien.has(V.model), vorm + ' heeft geen eigen model');
  gezien.add(V.model);
  // wat voor de werktuigen en de bestuurder telt is gelijk aan de grote trekker
  for (const k of ['haak', 'stoel', 'stuur', 'stuurhoek']) assert.deepEqual(m[k], groot[k], `${vorm}: ${k}`);
  assert.deepEqual(m.wielen.achter, groot.wielen.achter);
  assert.equal(m.wielen.voor[0], V.wat.basis);
  // hij steekt nergens buiten de ruimte waar het botsen mee rekent
  const half = V.wat.basis / 2,
    hoek = (i) => V.wat.hoeken.map((h) => h[i]),
    [x, , z] = doos(m, 'trekker');
  assert.ok(Math.max(-x[0], x[1]) < Math.max(...hoek(0)) + 0.12, `${vorm} is te breed: ${x}`);
  assert.ok(z[0] + half > Math.min(...hoek(1)) - 0.1 && z[1] + half < Math.max(...hoek(1)) + 0.1, `${vorm}: ${z}`);
  let n = 0;
  for (const [naam, d] of Object.entries(m.delen)) n += (d.index.count / 3) * (naam.endsWith('wiel') ? 2 : 1);
  assert.ok(n > 8000 && n < 41000, `${vorm}: ${n} driehoeken`);
  // de voorlader krijgt de grote maat en de kleur van de trekker
  const t = new Boer(M, m, mens, vorm);
  lader.koppel(t);
  assert.equal(lader.maat, 1, vorm + ': de voorlader is te klein');
  lader.W.U.uLak.value.toArray().forEach((k, i) => assert.ok(Math.abs(k - V.lak[i]) < 1e-6));
  lader.koppel(null);
  console.log(vorm, n, 'driehoeken, goed');
}
